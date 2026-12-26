"""Door-to-door minutes from every 250 m mesh to its polling stations and to the early-voting sites.

For each departure time (every 15 min, 9:00-16:00) the CSA gives the arrival at every stop; a target is
reached by walking from a stop (<= max_walk_to_stop_m) or by walking all the way. A cell's minutes for
a target = the fastest trip among departures every 5 min from 9:00 to 16:00 (you leave home in time for
the bus), as in the first version of the site; the median over departures (with waiting) is kept as
"typical". Early-voting sites that open later (T-FACE 9:45) make
early arrivals wait.
"""
import multiprocessing as mp
import statistics

from .common import PARAMS, mesh_center, metres, walk_s
from .csa import CSA, INF

_G = {}


def _near(pts, origin, lim):
    out = []
    for i, p in enumerate(pts):
        d = metres(origin, p)
        if d <= lim:
            out.append((i, d * PARAMS["circuity"] / PARAMS["walk_ms"]))
    return out


def prepare(net, cells, stations, sites, district):
    """Per-cell access stops and candidate targets; per-target egress stops."""
    lim = PARAMS["max_walk_to_stop_m"]
    st_xy = {s[0]: (s[4], s[3]) for s in stations}
    site_xy = [(s["lon"], s["lat"]) for s in sites]
    k = PARAMS["candidate_stations"]
    egress_st = {sid: _near(net.stop_xy, xy, lim) for sid, xy in st_xy.items()}
    egress_site = [_near(net.stop_xy, xy, lim) for xy in site_xy]
    plan = {}
    for m in cells:
        c = mesh_center(m)
        own = district[m]
        others = sorted((sid for sid in st_xy if sid not in (0, own)), key=lambda sid: metres(c, st_xy[sid]))[:k]
        cand = [own, 0] + others
        plan[m] = {
            "access": _near(net.stop_xy, c, lim),
            "cand": cand,
            "walk_st": {sid: walk_s(c, st_xy[sid]) for sid in cand},
            "walk_site": [walk_s(c, xy) for xy in site_xy],
        }
    return plan, egress_st, egress_site


def _open_s(hours):
    h, m = hours.split("-")[0].split(":")
    return int(h) * 3600 + int(m) * 60


def _work(m):
    g = _G
    p = g["plan"][m]
    deps = g["deps"]
    horizon = PARAMS["horizon_min"] * 60
    res_st = {sid: [] for sid in p["cand"]} if g["stations"] else None
    res_site = [[] for _ in g["egress_site"]] if g["sites"] else None
    walk_only_st = p["walk_st"]
    for t0 in deps:
        best = g["csa"].run(t0, p["access"], horizon) if p["access"] else None
        if res_st is not None:
            for sid in p["cand"]:
                tt = walk_only_st[sid]
                if best is not None:
                    for s, w in g["egress_st"][sid]:
                        b = best[s]
                        if b < INF and b + w - t0 < tt:
                            tt = b + w - t0
                res_st[sid].append(tt)
        if res_site is not None:
            for j, eg in enumerate(g["egress_site"]):
                arr = t0 + p["walk_site"][j]
                if best is not None:
                    for s, w in eg:
                        b = best[s]
                        if b < INF and b + w < arr:
                            arr = b + w
                arr = max(arr, g["site_open"][j])
                res_site[j].append(arr - t0)
    out = {}
    if res_st is not None:
        out["st"] = {sid: round(min(v) / 60, 1) for sid, v in res_st.items()}
        out["st_typ"] = {sid: round(statistics.median(v) / 60, 1) for sid, v in res_st.items()}
        out["st_dep"] = {sid: deps[v.index(min(v))] // 60 for sid, v in res_st.items()}
        out["st_walk"] = {sid: round(walk_only_st[sid] / 60, 1) for sid in p["cand"]}
    if res_site is not None:
        out["site"] = [round(min(v) / 60, 1) for v in res_site]
        out["site_typ"] = [round(statistics.median(v) / 60, 1) for v in res_site]
    return m, out


def run_day(net, date, plan, egress_st, egress_site, sites, stations=True, do_sites=True, extra_trips=None, procs=4):
    conns = net.connections(date, extra_trips)
    _G.clear()
    _G.update(
        csa=CSA(conns, len(net.stop_xy), net.foot),
        plan=plan,
        egress_st=egress_st,
        egress_site=egress_site,
        stations=stations,
        sites=do_sites,
        site_open=[_open_s(s["hours"]) for s in sites],
        deps=list(range(PARAMS["dep_start_min"] * 60, PARAMS["dep_end_min"] * 60 + 1, PARAMS["dep_step_min"] * 60)),
    )
    cells = list(plan)
    with mp.get_context("fork").Pool(procs) as pool:
        res = dict(pool.imap_unordered(_work, cells, chunksize=16))
    return res, len(conns)
