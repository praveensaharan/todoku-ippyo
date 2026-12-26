"""Compare the rebuilt data with the first published version -> pipeline/VALIDATION.md.

The first version's files are read from git (commit c7ff7cd, published 2026-11-22), so a fresh clone can rerun this.
"""
import json
import statistics
import subprocess

from .common import DATA, ROOT, read_json

FIRST = "c7ff7cd"


def old(name):
    """A file of data/ as first published."""
    out = subprocess.run(["git", "show", f"{FIRST}:data/{name}"], cwd=ROOT.parent, capture_output=True, check=True)
    return json.loads(out.stdout.decode("utf-8"))


def cells(c):
    return {r[0]: dict(zip(c["fields"], r)) for r in c["rows"]}


def corr(a, b):
    ma, mb = statistics.mean(a), statistics.mean(b)
    num = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    den = (sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b)) ** 0.5
    return num / den if den else 0


def main():
    old_m, new_m = old("meta.json"), read_json(DATA / "meta.json")
    old_c, new_c = cells(old("cells.json")), cells(read_json(DATA / "cells.json"))
    old_p, new_p = old("plans.json"), read_json(DATA / "plans.json")
    both = [m for m in old_c if m in new_c]
    rows = [
        ("75+ residents (2020 census)", old_m["pop75"], new_m["pop75"]),
        ("75+ outside 市街化区域", old_m["rural75"], new_m["rural75"]),
        ("Election day: over 20 min", old_m["day"]["over20"], new_m["day"]["over20"]),
        ("Election day: over 30 min", old_m["day"]["over30"], new_m["day"]["over30"]),
        ("Election day: over 45 min", old_m["day"]["over45"], new_m["day"]["over45"]),
        ("Early voting: over 20 min", old_m["early"]["over20"], new_m["early"]["over20"]),
        ("Early voting: over 45 min", old_m["early"]["over45"], new_m["early"]["over45"]),
        ("Early voting: over 60 min", old_m["early"]["over60"], new_m["early"]["over60"]),
        ("Without a licence (estimate)", old_m["nolic"]["all"], new_m["nolic"]["all"]),
        ("Local bus routes / running on Sunday", f'{old_m["sunday"]["local_routes"]} / {old_m["sunday"]["local_running"]}',
         f'{new_m["sunday"]["local_routes"]} / {new_m["sunday"]["local_running"]}'),
    ]
    for k in ("rural", "time", "reach"):
        rows.append((f"Mobile plan '{k}': over 45 min after", old_p[k]["beyond45"], new_p[k]["beyond45"]))
    same_d = sum(1 for m in both if old_c[m]["dist"] == new_c[m]["dist"])
    same_u = sum(1 for m in both if old_c[m]["urban"] == new_c[m]["urban"])
    dd = [(old_c[m]["day_min"], new_c[m]["day_min"]) for m in both]
    ee = [(old_c[m]["early_min"], new_c[m]["early_min"]) for m in both]
    within = lambda pairs, t: sum(1 for a, b in pairs if abs(a - b) <= t) / len(pairs)
    stops_old = {s["place"] for s in old_p["rural"]["stops"]}
    stops_new = {s["place"] for s in new_p["rural"]["stops"]}

    def pct(a, b):
        try:
            return f"{(b - a) / a * 100:+.1f}%"
        except Exception:
            return ""

    lines = ["# Validation: rebuilt pipeline vs. first published data", "",
             "The first version's processing code was not kept. `python -m pipeline.run` rebuilds every file from the",
             "open sources. This compares its output with the first published files (git commit c7ff7cd, 2026-11-22).", "",
             "| Figure | First version | Rebuilt | Change |", "|---|---:|---:|---:|"]
    for name, a, b in rows:
        lines.append(f"| {name} | {a:,} | {b:,} | {pct(a, b)} |" if isinstance(a, (int, float)) else f"| {name} | {a} | {b} | |")
    lines += ["", "## Per mesh", "",
              f"- Meshes in both: {len(both):,} (rebuilt also has {len(new_c) - len(both):,} meshes that only have residents aged 75+ in the projections).",
              f"- Same voting district: {same_d:,} / {len(both):,} ({same_d / len(both):.1%}).",
              f"- Same 市街化区域 flag: {same_u:,} / {len(both):,} ({same_u / len(both):.1%}).",
              f"- Election-day minutes: correlation {corr(*zip(*dd)):.3f}; within 2 min {within(dd, 2):.0%}; within 5 min {within(dd, 5):.0%}.",
              f"- Early-voting minutes: correlation {corr(*zip(*ee)):.3f}; within 2 min {within(ee, 2):.0%}; within 5 min {within(ee, 5):.0%}.",
              f"- Mobile plan 'rural': {len(stops_old & stops_new)} of 12 stops are the same.", "",
              "## Why the figures differ", "",
              "- Bus timetables: the rebuilt run uses the current GTFS feeds (とよたおいでんバス from 2026-12-01, 地域バス 2026-04-01).",
              "- Rail is generated from approximate headways (config/rail.json); the first version used its own approximation.",
              "- Licence estimate: the rebuilt run applies the licence share of each age band (75-79, 80-84, 85+) instead of one share for all 75+.",
              "- Trip times: the rebuilt run takes the fastest trip among departures every 5 min from 9:00 to 16:00. The first version used",
              "  arrivals every 15 min from 8:00 to 17:00, and allowed transfers between stops up to 400 m apart with 2 min added.",
              "  Walking is 0.8 m/s with a detour factor of 1.3 in both.",
              "- Mobile stops are picked greedily from all 126 polling stations (the first version: 118 stations at least 100 m from an",
              "  early-voting site, with days split by direction from city hall); small changes in minutes can swap a stop.",
              "- Polling-station closures: voters of a closed station move to another station but are never counted as faster than",
              "  today, and voters who already use the common polling station are not affected.",
              "", "The rebuilt figures are now the ones shown on the site."]
    (ROOT / "VALIDATION.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
