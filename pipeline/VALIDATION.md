# Validation: rebuilt pipeline vs. first published data

The first version's processing code was not kept. `python -m pipeline.run` rebuilds every file from the
open sources. This compares its output with the first published files (git commit c7ff7cd, 2026-11-22).

| Figure | First version | Rebuilt | Change |
|---|---:|---:|---:|
| 75+ residents (2020 census) | 45,820 | 45,820 | +0.0% |
| 75+ outside 市街化区域 | 23,138 | 23,138 | +0.0% |
| Election day: over 20 min | 15,390 | 14,380 | -6.6% |
| Election day: over 30 min | 5,731 | 5,245 | -8.5% |
| Election day: over 45 min | 1,597 | 1,518 | -4.9% |
| Early voting: over 20 min | 34,287 | 33,302 | -2.9% |
| Early voting: over 45 min | 10,890 | 10,001 | -8.2% |
| Early voting: over 60 min | 6,114 | 5,851 | -4.3% |
| Without a licence (estimate) | 25,746 | 25,111 | -2.5% |
| Local bus routes / running on Sunday | 31 / 4 | 31 / 4 | |
| Mobile plan 'rural': over 45 min after | 9,078 | 8,418 | -7.3% |
| Mobile plan 'time': over 45 min after | 8,966 | 8,017 | -10.6% |
| Mobile plan 'reach': over 45 min after | 10,006 | 9,445 | -5.6% |

## Per mesh

- Meshes in both: 2,843 (rebuilt also has 1,027 meshes that only have residents aged 75+ in the projections).
- Same voting district: 2,831 / 2,843 (99.6%).
- Same 市街化区域 flag: 2,843 / 2,843 (100.0%).
- Election-day minutes: correlation 0.977; within 2 min 85%; within 5 min 95%.
- Early-voting minutes: correlation 0.992; within 2 min 66%; within 5 min 90%.
- Mobile plan 'rural': 11 of 12 stops are the same.

## Why the figures differ

- Bus timetables: the rebuilt run uses the current GTFS feeds (とよたおいでんバス from 2026-12-01, 地域バス 2026-04-01).
- Rail is generated from approximate headways (config/rail.json); the first version used its own approximation.
- Licence estimate: the rebuilt run applies the licence share of each age band (75-79, 80-84, 85+) instead of one share for all 75+.
- Trip times: the rebuilt run takes the fastest trip among departures every 5 min from 9:00 to 16:00. The first version used
  arrivals every 15 min from 8:00 to 17:00, and allowed transfers between stops up to 400 m apart with 2 min added.
  Walking is 0.8 m/s with a detour factor of 1.3 in both.
- Mobile stops are picked greedily from all 126 polling stations (the first version: 118 stations at least 100 m from an
  early-voting site, with days split by direction from city hall); small changes in minutes can swap a stop.
- Polling-station closures: voters of a closed station move to another station but are never counted as faster than
  today, and voters who already use the common polling station are not affected.

The rebuilt figures are now the ones shown on the site.
