"""Build every data file of the site from open data.  python -m pipeline.run [--fetch]

Steps: population (2020 census + R6 projections) -> districts -> 市街化区域 -> bus/rail network ->
door-to-door minutes (election Sunday, Sunday-with-weekday-buses, each early-voting day) ->
mobile-stop plans -> what-if answers (years, closures, Sunday buses, number of stops) -> data/ and download/.
"""
import csv
import statistics
import sys
import time
from collections import defaultdict

from . import districts, network, plans, population, travel, urban
from .common import CONFIG, DATA, DOWNLOAD, OUT, PARAMS, mesh_center, read_json, write_json

YEARS = PARAMS["years"]
T = time.time()


def log(*a):
    print(f"[{time.time() - T:7.1f}s]", *a, flush=True)


def load_sites():
    rows = list(csv.DictReader(open(CONFIG / "early_sites.csv", encoding="utf-8")))
    for r in rows:
        r["lat"], r["lon"] = float(r["lat"]), float(r["lon"])
    return rows


def sunday_extra_trips(net, week):
    """Weekday trips of local (地域バス) routes that do not run on Sunday: the busiest weekday's trips."""
    days = net.route_days(week)
    sunday = week[-1]
    extra, routes = set(), []
    chiiki = net.feeds["chiiki"]
    for r, cnt in days.items():
        if not r.startswith("chiiki:"):
            continue
        if cnt.get(sunday, 0) == 0 and any(cnt.get(d, 0) for d in week[:5]):
            best = max(week[:5], key=lambda d: cnt.get(d, 0))
            on = chiiki.trips_on(best)
            extra |= {t for t in on if chiiki.trips[t][0] == r}
            routes.append(r)
    return extra, routes, days


def over(cells, key, lim, pop="pop", where=None):
    return round(sum(c[pop] for c in cells if c[key] > lim and (where is None or where(c))))


def main():
    if "--fetch" in sys.argv:
        from .fetch import fetch
        fetch()
    OUT.mkdir(exist_ok=True)

    shp, boundary, pc = population.build()
    log("population cells", len(pc))
    stations = districts.load_stations()
    meshes = sorted(pc)
    dist, how = districts.assign(meshes, shp, stations)
    log("districts", how)
    bounds = [round(x, 4) for x in boundary.bounds]
    urb = urban.flags(meshes, bounds)
    log("urban cells", sum(urb.values()))
    feeds = network.load_feeds()
    rail, rcfg = network.rail_lines(bounds)
    net = network.Network(feeds, rail, rcfg)
    sites = load_sites()
    plan, eg_st, eg_site = travel.prepare(net, meshes, stations, sites, dist)
    log("network stops", len(net.stop_xy))

    eday = PARAMS["election_day"]
    sun, n = travel.run_day(net, eday, plan, eg_st, eg_site, sites, stations=True, do_sites=False)
    log("election day done, connections", n)
    week = PARAMS["early_days"] + [eday]
    extra, sb_routes, route_days = sunday_extra_trips(net, week)
    sunbus, n2 = travel.run_day(net, eday, plan, eg_st, eg_site, sites, stations=True, do_sites=False, extra_trips=extra)
    log("sunday-bus scenario done, routes added", len(sb_routes), "connections", n2)
    early = {}
    for d in PARAMS["early_days"]:
        early[d], _ = travel.run_day(net, d, plan, eg_st, eg_site, sites, stations=False, do_sites=True)
        log("early day", d)

    st_name = {s[0]: s[1] for s in stations}
    cells = []
    for m in meshes:
        p, own = pc[m], dist[m]
        r = sun[m]
        own_t, com_t = r["st"][own], r["st"][0]
        common = int(com_t < own_t)
        chosen = 0 if common else own
        day = min(own_t, com_t)
        alts = {sid: t for sid, t in r["st"].items() if sid != own}
        alt_st = min(alts, key=alts.get)
        best_e = None
        for d in PARAMS["early_days"]:
            e = early[d][m]
            j = min(range(len(e["site"])), key=lambda k: e["site"][k])
            if best_e is None or e["site"][j] < best_e[0]:
                best_e = (e["site"][j], j, min(e["site_typ"]))
        sb = sunbus[m]
        lon, lat = mesh_center(m)
        cells.append({
            "mesh": m, "lon": lon, "lat": lat, "pop": p["pop75_2020"], "urban": urb[m], "dist": own,
            "day_min": day, "day_mode": "w" if abs(day - r["st_walk"][chosen]) < 0.05 else "b",
            "day_common": common, "day_typ": min(r["st_typ"][own], r["st_typ"][0]), "day_dep": r["st_dep"][chosen],
            "early_min": best_e[0], "early_site": best_e[1], "early_typ": best_e[2],
            "sun_min": min(sb["st"][own], sb["st"][0]),
            "alt_min": alts[alt_st], "alt_st": alt_st,
            "py": p["pop75"], "ny": p["nolic"],
            "nolic": p["nolic"][2020],
        })
    log("cells assembled")

    # --- mobile stops ---
    cands = [{"id": s[0], "name": s[1], "address": s[2], "lat": s[3], "lon": s[4]} for s in stations if s[0] != 0]
    wt = plans.walk_table(cells, cands)
    plan_out = {}
    for kind in ("rural", "time", "reach"):
        stops, after = plans.build_plan(kind, cells, cands, wt)
        for c, a in zip(cells, after):
            c["after_" + kind] = a
        plan_out[kind] = {
            "stops": stops,
            "beyond45": over(cells, "after_" + kind, 45),
            "beyond45_rural": over(cells, "after_" + kind, 45, where=lambda c: not c["urban"]),
            "beyond45_nolic": over(cells, "after_" + kind, 45, pop="nolic"),
        }
        log("plan", kind, plan_out[kind]["beyond45"])

    # --- years ---
    years = []
    for y in YEARS:
        for c in cells:
            c["_p"], c["_n"] = c["py"][y], c["ny"][y]
        rural = lambda c: not c["urban"]
        years.append({
            "year": y,
            "pop75": round(sum(c["_p"] for c in cells)),
            "nolic": round(sum(c["_n"] for c in cells)),
            "day_over20": over(cells, "day_min", 20, "_p"), "day_over30": over(cells, "day_min", 30, "_p"),
            "day_over45": over(cells, "day_min", 45, "_p"),
            "early_over20": over(cells, "early_min", 20, "_p"), "early_over45": over(cells, "early_min", 45, "_p"),
            "early_over60": over(cells, "early_min", 60, "_p"),
            "early_over45_rural": over(cells, "early_min", 45, "_p", rural),
            "nolic_day_over20": over(cells, "day_min", 20, "_n"), "nolic_early_over20": over(cells, "early_min", 20, "_n"),
            "nolic_early_over45": over(cells, "early_min", 45, "_n"),
            "after_rural_over45": over(cells, "after_rural", 45, "_p"),
            "after_time_over45": over(cells, "after_time", 45, "_p"), "after_reach_over45": over(cells, "after_reach", 45, "_p"),
            "nolic_after_rural_over45": over(cells, "after_rural", 45, "_n"),
            "nolic_after_time_over45": over(cells, "after_time", 45, "_n"),
            "nolic_after_reach_over45": over(cells, "after_reach", 45, "_n"),
            "sunbus_day_over20": over(cells, "sun_min", 20, "_p"),
        })
    log("years", [(y["year"], y["early_over20"]) for y in years])
    base, last = years[0], years[-1]
    by_d = defaultdict(lambda: [0.0, 0.0])
    for c in cells:
        if c["early_min"] > 20:
            by_d[c["dist"]][0] += c["py"][2020]
            by_d[c["dist"]][1] += c["py"][YEARS[-1]]
    grow = sorted(by_d.items(), key=lambda kv: kv[1][1] - kv[1][0], reverse=True)[:10]
    years_out = {"years": years, "growth_districts": [
        {"dist": d, "station": st_name[d], "early_over20_2020": round(a), f"early_over20_{YEARS[-1]}": round(b), "change": round(b - a)}
        for d, (a, b) in grow]}

    # --- stops curve (every year) ---
    curves = {}
    for y in YEARS:
        for c in cells:
            c["_p"] = c["py"][y]
        res, floor = plans.curve(cells, wt, "_p", PARAMS["curve_max_stops"])
        curves[y] = {"beyond45": res, "floor": floor}
    log("curve 2020", curves[2020]["beyond45"][:13], "floor", curves[2020]["floor"])

    # --- polling-station closures (the map computes the same thing live, for every year) ---
    share_of = {y["year"]: (y["nolic"] / y["pop75"] if y["pop75"] else 0.0) for y in years}
    closure = {}
    by_station = defaultdict(list)
    for c in cells:
        by_station[c["dist"]].append(c)
    for sid, cs in sorted(by_station.items()):
        rec = {"name": st_name[sid], "cells": len(cs), "pop75": round(sum(c["pop"] for c in cs))}
        for y in (2020, 2035, YEARS[-1]):
            pushed = before = after_ = 0.0
            for c in cs:
                p = c["py"][y]
                new = c["day_min"] if c["day_common"] else max(c["alt_min"], c["day_min"])
                if c["day_min"] > 20:
                    before += p
                if new > 20:
                    after_ += p
                if c["day_min"] <= 20 < new:
                    pushed += p
            rec[str(y)] = {"over20_before": round(before), "over20_after": round(after_), "pushed": round(pushed),
                           "pushed_nolic": round(pushed * share_of[y])}
        alts = defaultdict(float)
        for c in cs:
            if not c["day_common"]:
                alts[c["alt_st"]] += c["pop"]
        a = max(alts, key=alts.get) if alts else None
        rec["moved_to"] = {"id": a, "name": st_name.get(a)} if a is not None else None
        deltas = [(max(0.0, c["alt_min"] - c["day_min"]), c["pop"]) for c in cs if not c["day_common"]]
        rec["median_extra_min"] = plans.wmedian(deltas) if deltas else 0
        closure[sid] = rec
    log("closures done")

    # --- Sunday-bus scenario ---
    names = {}
    for f in feeds.values():
        for r, (sn, ln) in f.routes.items():
            names[r] = ln or sn
    sunday_rows = []
    for r, cnt in sorted(route_days.items()):
        wd = sum(cnt.get(d, 0) for d in PARAMS["early_days"][:5])
        sunday_rows.append({"feed": r.split(":")[0], "route_id": r, "route_name": names.get(r, ""),
                            "trips_weekdays_total": wd, "trips_saturday": cnt.get(PARAMS["early_days"][5], 0),
                            "trips_sunday": cnt.get(eday, 0)})
    local = [x for x in sunday_rows if x["feed"] == "chiiki" and (x["trips_weekdays_total"] or x["trips_sunday"] or x["trips_saturday"])]
    trunk = [x for x in sunday_rows if x["feed"] == "kikan" and (x["trips_weekdays_total"] or x["trips_sunday"])]
    sunday = {
        "local_routes": len(local), "local_running": sum(1 for x in local if x["trips_sunday"]),
        "local_running_names": [x["route_name"] for x in local if x["trips_sunday"]],
        "trunk_routes": len(trunk), "trunk_running": sum(1 for x in trunk if x["trips_sunday"]),
        "scenario_routes_added": len(sb_routes),
        "scenario": {str(y["year"]): {"day_over20": y["day_over20"], "with_buses": y["sunbus_day_over20"]} for y in years},
        "helped_cells": sum(1 for c in cells if c["sun_min"] < c["day_min"] - 0.05),
    }
    log("sunday", sunday["local_routes"], sunday["local_running"], sunday["scenario"]["2020"])

    export(cells, stations, sites, plan_out, years_out, curves, closure, sunday, sunday_rows, bounds, how)
    log("done")


def export(cells, stations, sites, plan_out, years_out, curves, closure, sunday, sunday_rows, bounds, how):
    y0 = years_out["years"][0]
    fields = ["mesh", "pop75", "day_min", "day_mode", "day_common", "early_min", "early_site", "after_rural", "after_time",
              "after_reach", "urban", "dist", "sun_min", "alt_min", "alt_st", "day_typ", "early_typ", "day_dep"] + \
             [f"p{y}" for y in YEARS[1:]]
    rows = []
    for c in cells:
        rows.append([c["mesh"], round(c["pop"]), c["day_min"], c["day_mode"], c["day_common"], c["early_min"], c["early_site"],
                     c["after_rural"], c["after_time"], c["after_reach"], c["urban"], c["dist"], c["sun_min"], c["alt_min"],
                     c["alt_st"], c["day_typ"], c["early_typ"], c["day_dep"]] + [round(c["py"][y], 1) for y in YEARS[1:]])
    write_json(DATA / "cells.json", {"fields": fields, "rows": rows})
    write_json(DATA / "stations.json", stations)
    write_json(DATA / "sites.json", [[s["name"], s["address"], s["hours"], s["lat"], s["lon"]] for s in sites])
    write_json(DATA / "plans.json", plan_out)
    share = {str(y["year"]): round(y["nolic"] / y["pop75"], 4) if y["pop75"] else 0 for y in years_out["years"]}
    write_json(DATA / "years.json", dict(years_out, nolic_share=share, curve=curves))
    lic = PARAMS["licence"]
    meta = {
        "city": PARAMS["city"], "city_en": PARAMS["city_en"], "bounds": bounds,
        "pop75": y0["pop75"], "cells": len(cells), "cells_2020": sum(1 for c in cells if c["pop"] > 0),
        "rural75": round(sum(c["pop"] for c in cells if not c["urban"])),
        "day": {"over20": y0["day_over20"], "over30": y0["day_over30"], "over45": y0["day_over45"]},
        "early": {"over20": y0["early_over20"], "over45": y0["early_over45"], "over60": y0["early_over60"],
                  "over45_rural": y0["early_over45_rural"]},
        "nolic": {"all": y0["nolic"], "day_over20": y0["nolic_day_over20"], "early_over20": y0["nolic_early_over20"],
                  "early_over45": y0["nolic_early_over45"]},
        "licence": {k: lic[k] for k in ("holders", "population", "holders_date", "population_date", "bands")} |
                   {"share_without": round(y0["nolic"] / y0["pop75"], 4)},
        "sunday": sunday,
        "params": {k: PARAMS[k] for k in ("walk_ms", "circuity", "max_walk_to_stop_m", "threshold_min", "election_day",
                                         "early_days", "mobile_walk_min", "stops", "stops_per_day")} |
                  {"departures": f"{PARAMS['dep_start_min'] // 60}:00-{PARAMS['dep_end_min'] // 60}:00 every {PARAMS['dep_step_min']} min",
                   "minutes": "fastest trip among the departures; typical = median with waiting"},
        "sites": len(sites), "stations": len(stations), "districts": len(stations) - 1,
        "years": YEARS, "district_match": how,
        "built": time.strftime("%Y-%m-%d"),
    }
    write_json(DATA / "meta.json", meta)

    def wcsv(name, header, rows_):
        with open(DOWNLOAD / name, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(header)
            w.writerows(rows_)

    st_name = {s[0]: s[1] for s in stations}
    agg = defaultdict(list)
    for c in cells:
        agg[c["dist"]].append(c)
    drows = []
    for d, cs in sorted(agg.items()):
        p = sum(c["pop"] for c in cs)
        drows.append([f"{d:010d}", st_name[d], round(p), round(sum(c["pop"] for c in cs if c["day_min"] > 20)),
                      round(sum(c["pop"] for c in cs if c["early_min"] > 20)),
                      plans.wmedian([(c["day_min"], c["pop"]) for c in cs]), plans.wmedian([(c["early_min"], c["pop"]) for c in cs]),
                      round(sum(c["py"][2040] for c in cs)), round(sum(c["py"][2040] for c in cs if c["early_min"] > 20)),
                      closure[d]["2020"]["pushed"], round(sum(c["pop"] for c in cs if c["sun_min"] < c["day_min"] - 0.05))])
    wcsv("access_by_district.csv", ["dist", "station", "pop75_2020", "day_over20", "early_over20", "median_day_min",
                                     "median_early_min", "pop75_2040", "early_over20_2040", "pushed_over20_if_closed",
                                     "pop75_helped_by_sunday_buses"], drows)
    wcsv("bus_sunday.csv", list(sunday_rows[0].keys()), [list(r.values()) for r in sunday_rows])
    lic_rows = [["all 75+ (2020)", y0["pop75"], y0["nolic"], "bands 75-79/80-84/85+ x (1 - licence share); share from config/params.json"]]
    for y in years_out["years"]:
        lic_rows.append([f"75+ in {y['year']}", y["pop75"], y["nolic"], "R6 projection" if y["year"] > 2020 else "2020 census"])
    wcsv("licence_estimate.csv", ["group", "pop75", "nolicence_est", "note"], lic_rows)
    for kind, P in plan_out.items():
        wcsv(f"mobile_plan_{kind}.csv", ["day", "time", "place", "address", "lat", "lon", "served_75", "median_before_min",
                                          "drive_from_previous_min", "served_nolicence_est"],
             [[s["day"], s["time"], s["place"], s["address"], s["lat"], s["lon"], s["served_75"], s["median_before_min"],
               s["drive_from_previous_min"], s["served_nolicence_est"]] for s in P["stops"]])
    ys = years_out["years"]
    wcsv("years.csv", list(ys[0].keys()), [list(y.values()) for y in ys])
    wcsv("closure_by_station.csv", ["dist", "station", "pop75_2020", "pushed_over20_2020", "pushed_over20_2035",
                                    f"pushed_over20_{YEARS[-1]}", "voters_mostly_moved_to", "median_extra_min"],
         [[f"{d:010d}", r["name"], r["pop75"], r["2020"]["pushed"], r["2035"]["pushed"], r[str(YEARS[-1])]["pushed"],
           (r["moved_to"] or {}).get("name"), r["median_extra_min"]] for d, r in sorted(closure.items())])
    wcsv("stops_curve.csv", ["stops"] + [f"over45_{y}" for y in YEARS],
         [[k] + [curves[y]["beyond45"][k] for y in YEARS] for k in range(PARAMS["curve_max_stops"] + 1)])


if __name__ == "__main__":
    main()
