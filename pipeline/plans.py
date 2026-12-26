"""Mobile early-voting station: where to stop, in what order, and how many stops are worth it.

A stop is an existing polling station. A resident is served when the stop is within mobile_walk_min on
foot; their minutes become min(early-voting minutes, walk to the stop). Stops are picked greedily (each
objective is monotone and submodular, so greedy is within 63% of the best possible).
- rural: time saved (people x minutes) for residents outside the 市街化区域
- time:  time saved for everyone
- reach: residents newly within mobile_walk_min of voting
The 12 stops are split into 3 days of 4 by trying every split and keeping the shortest drive.
"""
import itertools
import statistics
from collections import defaultdict

from .common import PARAMS, metres, walk_s

WALK_MAX = PARAMS["mobile_walk_min"]


def walk_table(cells, cands):
    """{cell index: [(cand index, walk minutes)]} for walks within WALK_MAX."""
    lim_m = WALK_MAX * 60 * PARAMS["walk_ms"] / PARAMS["circuity"]
    g = defaultdict(list)
    for j, c in enumerate(cands):
        g[(round(c["lon"] / 0.01), round(c["lat"] / 0.01))].append(j)
    out = {}
    for i, c in enumerate(cells):
        gx, gy = round(c["lon"] / 0.01), round(c["lat"] / 0.01)
        lst = []
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in g.get((gx + dx, gy + dy), ()):
                    d = metres((c["lon"], c["lat"]), (cands[j]["lon"], cands[j]["lat"]))
                    if d <= lim_m:
                        lst.append((j, d * PARAMS["circuity"] / PARAMS["walk_ms"] / 60))
        out[i] = lst
    return out


def _gain(kind, c, cur, w, pop):
    if w >= cur:
        return 0.0
    if kind == "rural":
        return 0.0 if c["urban"] else pop * (cur - w)
    if kind == "time":
        return pop * (cur - w)
    if kind == "reach":
        return pop if cur > WALK_MAX else 0.0
    if kind == "beyond45":
        return pop if cur > 45 else 0.0
    raise ValueError(kind)


def greedy(kind, cells, cands, wt, k, pop_key="pop"):
    cur = [c["early_min"] for c in cells]
    by_cand = defaultdict(list)
    for i, lst in wt.items():
        for j, w in lst:
            by_cand[j].append((i, w))
    chosen = []
    for _ in range(k):
        best, bj = 0.0, None
        for j, lst in by_cand.items():
            if j in chosen:
                continue
            g = sum(_gain(kind, cells[i], cur[i], w, cells[i][pop_key]) for i, w in lst)
            if g > best:
                best, bj = g, j
        if bj is None:
            break
        chosen.append(bj)
        for i, w in by_cand[bj]:
            cur[i] = min(cur[i], w)
    return chosen, cur


def after_minutes(cells, wt, chosen):
    s = set(chosen)
    out = []
    for i, c in enumerate(cells):
        best = c["early_min"]
        for j, w in wt[i]:
            if j in s and w < best:
                best = w
        out.append(round(best, 1))
    return out


def _drive_min(a, b):
    return metres((a["lon"], a["lat"]), (b["lon"], b["lat"])) * PARAMS["drive_circuity"] / (PARAMS["drive_kmh"] / 3.6) / 60


def _path(stops):
    best = None
    for perm in itertools.permutations(stops):
        if perm[0]["j"] > perm[-1]["j"]:
            continue
        d = sum(_drive_min(a, b) for a, b in zip(perm, perm[1:]))
        if best is None or d < best[0]:
            best = (d, perm)
    return best


def schedule(stops):
    """Split 12 stops into 3 days of 4 with the shortest total drive; order each day."""
    n = PARAMS["stops_per_day"]
    idx = list(range(len(stops)))
    best = None
    first = idx[0]
    for g1 in itertools.combinations(idx[1:], n - 1):
        g1 = (first,) + g1
        rest = [i for i in idx if i not in g1]
        f2 = rest[0]
        for g2 in itertools.combinations(rest[1:], n - 1):
            g2 = (f2,) + g2
            g3 = tuple(i for i in rest if i not in g2)
            tot, days = 0.0, []
            for g in (g1, g2, g3):
                d, perm = _path([stops[i] for i in g])
                tot += d
                days.append(perm)
            if best is None or tot < best[0]:
                best = (tot, days)
    days = sorted(best[1], key=lambda p: statistics.mean(s["lon"] for s in p))
    out = []
    for di, perm in enumerate(days):
        perm = list(perm)
        if perm[0]["lon"] > perm[-1]["lon"]:
            perm.reverse()
        prev = None
        for si, s in enumerate(perm):
            out.append(dict(s, day=f"{di + 1}日目", time=PARAMS["slots"][si],
                            drive_from_previous_min=None if prev is None else round(_drive_min(prev, s), 1)))
            prev = s
    return out


def wmedian(pairs):
    pairs = sorted(p for p in pairs if p[1] > 0)
    tot = sum(w for _, w in pairs)
    acc = 0.0
    for v, w in pairs:
        acc += w
        if acc >= tot / 2:
            return v
    return None


def build_plan(kind, cells, cands, wt):
    chosen, _ = greedy(kind, cells, cands, wt, PARAMS["stops"])
    stops = schedule([dict(cands[j], j=j) for j in chosen])
    after = after_minutes(cells, wt, [s["j"] for s in stops])
    # who each stop serves: residents whose nearest chosen stop (on foot) is this one and that beats today
    serve = defaultdict(list)
    sel = {s["j"] for s in stops}
    for i, c in enumerate(cells):
        opts = [(w, j) for j, w in wt[i] if j in sel]
        if opts:
            w, j = min(opts)
            if w < c["early_min"]:
                serve[j].append(i)
    out_stops = []
    for s in stops:
        who = serve[s["j"]]
        out_stops.append({
            "day": s["day"], "time": s["time"], "place": s["name"], "address": s["address"],
            "lat": s["lat"], "lon": s["lon"], "station": s["id"],
            "served_75": round(sum(cells[i]["pop"] for i in who)),
            "served_nolicence_est": round(sum(cells[i]["nolic"] for i in who)),
            "median_before_min": wmedian([(cells[i]["early_min"], cells[i]["pop"]) for i in who]),
            "drive_from_previous_min": s["drive_from_previous_min"],
        })
    return out_stops, after


def curve(cells, wt, pop_key, kmax):
    """People still over 45 min after k = 0..kmax stops, adding each time the stop that brings the most people to 45 min or less."""
    by_cand = defaultdict(list)
    for i, lst in wt.items():
        for j, w in lst:
            by_cand[j].append((i, w))
    cur = [c["early_min"] for c in cells]
    pops = [c[pop_key] for c in cells]
    res = [round(sum(p for p, m in zip(pops, cur) if m > 45))]
    chosen = set()
    for _ in range(kmax):
        best, bj = 0.0, None
        for j, lst in by_cand.items():
            if j in chosen:
                continue
            g = sum(pops[i] for i, w in lst if cur[i] > 45 and w <= 45)
            if g > best:
                best, bj = g, j
        if bj is None:
            res.append(res[-1])
            continue
        chosen.add(bj)
        for i, w in by_cand[bj]:
            cur[i] = min(cur[i], w)
        res.append(round(sum(p for p, m in zip(pops, cur) if m > 45)))
    # floor: every polling station used as a stop
    allj = set(by_cand)
    floor = 0.0
    for i, c in enumerate(cells):
        m = min([c["early_min"]] + [w for j, w in wt[i] if j in allj])
        if m > 45:
            floor += pops[i]
    return res, round(floor)
