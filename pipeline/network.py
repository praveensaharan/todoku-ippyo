"""Timetabled network for one service day: Toyota GTFS buses plus generated rail trips.

Connections are (dep_s, arr_s, from_stop, to_stop, trip) tuples sorted by departure.
"""
import csv
import datetime as dt
import io
import json
import zipfile
from collections import defaultdict

import geopandas as gpd
from shapely.ops import linemerge, unary_union

from .common import CONFIG, PARAMS, RAW, metres, walk_s

FEEDS = {"chiiki": "gtfs_chiikibus.zip", "kikan": "gtfs_kikanbus.zip"}
DOW = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def _secs(t):
    h, m, s = (int(x) for x in t.split(":"))
    return h * 3600 + m * 60 + s


def _read(z, name):
    if name not in z.namelist():
        return []
    return list(csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig")))


class Feed:
    def __init__(self, key, path):
        self.key = key
        z = zipfile.ZipFile(path)
        self.stops = {}
        for r in _read(z, "stops.txt"):
            if (r.get("location_type") or "0") in ("", "0"):
                self.stops[f"{key}:{r['stop_id']}"] = (float(r["stop_lon"]), float(r["stop_lat"]), r["stop_name"])
        self.routes = {f"{key}:{r['route_id']}": (r.get("route_short_name") or "", r.get("route_long_name") or "") for r in _read(z, "routes.txt")}
        self.trips = {f"{key}:{r['trip_id']}": (f"{key}:{r['route_id']}", r["service_id"]) for r in _read(z, "trips.txt")}
        self.calendar = {r["service_id"]: r for r in _read(z, "calendar.txt")}
        self.exceptions = defaultdict(dict)
        for r in _read(z, "calendar_dates.txt"):
            self.exceptions[r["date"]][r["service_id"]] = r["exception_type"]
        st = defaultdict(list)
        for r in _read(z, "stop_times.txt"):
            st[f"{key}:{r['trip_id']}"].append((int(r["stop_sequence"]), f"{key}:{r['stop_id']}",
                                               _secs(r["arrival_time"] or r["departure_time"]),
                                               _secs(r["departure_time"] or r["arrival_time"])))
        self.stop_times = {t: sorted(v) for t, v in st.items()}

    def services_on(self, date):
        d = dt.datetime.strptime(date, "%Y%m%d").date()
        dow = DOW[d.weekday()]
        on = set()
        for sid, r in self.calendar.items():
            if r["start_date"] <= date <= r["end_date"] and r[dow] == "1":
                on.add(sid)
        for sid, ex in self.exceptions.get(date, {}).items():
            if ex == "1":
                on.add(sid)
            elif ex == "2":
                on.discard(sid)
        return on

    def trips_on(self, date):
        on = self.services_on(date)
        return {t for t, (_, s) in self.trips.items() if s in on}


def load_feeds():
    return {k: Feed(k, RAW / v) for k, v in FEEDS.items()}


def rail_lines(bounds):
    """[(line name, [(station name, lon, lat, chainage_m), ...]), ...] for the configured lines."""
    cfg = json.loads((CONFIG / "rail.json").read_text(encoding="utf-8"))
    z = "zip://" + str(RAW / "N02-24.zip")
    sec = gpd.read_file(z + "!UTF-8/N02-24_RailroadSection.geojson")
    sta = gpd.read_file(z + "!UTF-8/N02-24_Station.geojson")
    w, s, e, n = bounds
    pad = 0.06
    out = []
    for ln in cfg["lines"]:
        ls = sec[(sec["N02_003"] == ln["line"]) & (sec["N02_004"] == ln["operator"])]
        geom = linemerge(unary_union(ls.geometry.values))
        if geom.geom_type == "MultiLineString":
            geom = max(geom.geoms, key=lambda g: g.length)
        ss = sta[(sta["N02_003"] == ln["line"]) & (sta["N02_004"] == ln["operator"])]
        pts = {}
        for _, r in ss.iterrows():
            c = r.geometry.centroid
            if not (w - pad <= c.x <= e + pad and s - pad <= c.y <= n + pad):
                continue
            pts[r["N02_005"]] = (c.x, c.y, geom.project(c))
        seq = sorted(pts.items(), key=lambda kv: kv[1][2])
        # chainage in metres along the line
        stations, prev, acc = [], None, 0.0
        for name, (x, y, _) in seq:
            if prev is not None:
                acc += metres(prev, (x, y)) * 1.1
            stations.append((name, x, y, acc))
            prev = (x, y)
        out.append((ln, stations))
    return out, cfg


def day_type(date):
    d = dt.datetime.strptime(date, "%Y%m%d").date().weekday()
    return "sunday" if d == 6 else "saturday" if d == 5 else "weekday"


class Network:
    """Stops (bus + rail), footpaths and the connections of one service day."""

    def __init__(self, feeds, rail, rail_cfg):
        self.feeds = feeds
        self.rail, self.rail_cfg = rail, rail_cfg
        self.stop_ids, self.stop_xy, self.stop_name = [], [], []
        idx = {}
        for f in feeds.values():
            for sid, (x, y, nm) in f.stops.items():
                idx[sid] = len(self.stop_ids)
                self.stop_ids.append(sid)
                self.stop_xy.append((x, y))
                self.stop_name.append(nm)
        for ln, stations in rail:
            for name, x, y, _ in stations:
                sid = f"rail:{ln['line']}:{name}"
                idx[sid] = len(self.stop_ids)
                self.stop_ids.append(sid)
                self.stop_xy.append((x, y))
                self.stop_name.append(f"{name}駅")
        self.idx = idx
        self._footpaths()

    def _footpaths(self):
        lim = PARAMS["footpath_m"]
        n = len(self.stop_xy)
        cell = 0.004
        grid = defaultdict(list)
        for i, (x, y) in enumerate(self.stop_xy):
            grid[(int(x / cell), int(y / cell))].append(i)
        self.foot = [[] for _ in range(n)]
        for i, (x, y) in enumerate(self.stop_xy):
            gx, gy = int(x / cell), int(y / cell)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for j in grid.get((gx + dx, gy + dy), ()):
                        if j != i:
                            d = metres((x, y), self.stop_xy[j])
                            if d <= lim:
                                self.foot[i].append((j, d * PARAMS["circuity"] / PARAMS["walk_ms"]))

    def connections(self, date, extra_trips=None):
        """Sorted connections for the date; extra_trips adds GTFS trips that do not run that day."""
        conns, trip_no = [], 0
        for f in self.feeds.values():
            trips = f.trips_on(date) | {t for t in (extra_trips or ()) if t in f.trips}
            for t in sorted(trips):
                st = f.stop_times.get(t)
                if not st:
                    continue
                for a, b in zip(st, st[1:]):
                    if a[1] in self.idx and b[1] in self.idx:
                        conns.append((a[3], b[2], self.idx[a[1]], self.idx[b[1]], trip_no))
                trip_no += 1
        dtp = day_type(date)
        sp = self.rail_cfg["speed_kmh"] / 3.6
        dwell = self.rail_cfg["dwell_s"]
        for ln, stations in self.rail:
            hw = ln["headway"][dtp] * 60
            for direction in (stations, list(reversed(stations))):
                t0 = self.rail_cfg["service_start_min"] * 60
                while t0 <= self.rail_cfg["service_end_min"] * 60:
                    t = t0
                    for a, b in zip(direction, direction[1:]):
                        run = abs(b[3] - a[3]) / sp
                        ia, ib = self.idx[f"rail:{ln['line']}:{a[0]}"], self.idx[f"rail:{ln['line']}:{b[0]}"]
                        conns.append((t, t + run, ia, ib, trip_no))
                        t += run + dwell
                    trip_no += 1
                    t0 += hw
        conns.sort()
        return conns

    def route_days(self, dates):
        """{route_id: {date: n_trips}} for the local and trunk bus routes."""
        out = defaultdict(dict)
        for f in self.feeds.values():
            for d in dates:
                cnt = defaultdict(int)
                for t in f.trips_on(d):
                    cnt[f.trips[t][0]] += 1
                for r in f.routes:
                    out[r][d] = cnt.get(r, 0)
        return out
