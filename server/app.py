"""とどく一票: the static site plus a small read-only JSON API, for Cloud Run.

    uvicorn server.app:app --port 8080

The site works without the API (GitHub Pages serves the same files). The API answers the same questions
for other tools: a 選管 spreadsheet, a chatbot, another city's dashboard.

- POST /api/answer      {lat, lon, year?, plan?} -> minutes to the polls for people aged 75+ at that spot
- GET  /api/closure/{id} ?year=2020 -> what happens if polling station {id} closes
- GET  /api/stops        ?k=12&year=2020 -> people still over 45 min with k mobile stops
- GET  /api/years        -> 2020-2050 totals
- GET  /api/plans/{plan} -> a 3-day, 12-stop mobile polling plan (rural / time / reach)
- GET  /api/health

Lookups use POST so coordinates stay out of URLs and request logs. Nothing is stored.
"""
import json
import math
import mimetypes
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

HERE = Path(__file__).resolve().parent
SITE = Path(os.environ.get("SITE_DIR", HERE.parent))
DATA = SITE / "data"
PLANS = ("rural", "time", "reach")

# The slim image has no /etc/mime.types, so name the types the site uses that Python does not know.
mimetypes.add_type("image/webp", ".webp")


def _load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def D():
    cells = _load("cells.json")
    fields = cells["fields"]
    rows = [dict(zip(fields, r)) for r in cells["rows"]]
    years = _load("years.json")
    return {
        "meta": _load("meta.json"),
        "cells": rows,
        "by_mesh": {r["mesh"]: r for r in rows},
        "stations": {s[0]: {"id": s[0], "name": s[1], "address": s[2], "lat": s[3], "lon": s[4]} for s in _load("stations.json")},
        "sites": [{"name": s[0], "address": s[1], "hours": s[2], "lat": s[3], "lon": s[4]} for s in _load("sites.json")],
        "plans": _load("plans.json"),
        "years": years,
        "year_list": [y["year"] for y in years["years"]],
    }


# --- geometry: same formulas as map.js and pipeline/common.py ---
def metres(a, b):
    k = math.pi / 180
    s1 = math.sin((b[1] - a[1]) * k / 2)
    s2 = math.sin((b[0] - a[0]) * k / 2)
    h = s1 * s1 + math.cos(a[1] * k) * math.cos(b[1] * k) * s2 * s2
    return 2 * 6371008.8 * math.asin(math.sqrt(min(1.0, h)))


def mesh_of(lat, lon):
    """250 m quarter-mesh code (JIS X 0410)."""
    p = math.floor(lat * 1.5)
    u = math.floor(lon - 100)
    a = lat * 60 - p * 40
    b = (lon - 100 - u) * 60
    qd = math.floor(a / 5)
    v = math.floor(b / 7.5)
    a -= qd * 5
    b -= v * 7.5
    a *= 60
    b *= 60
    r = math.floor(a / 30)
    w = math.floor(b / 45)
    a -= r * 30
    b -= w * 45
    h = (2 if a >= 15 else 0) + (1 if b >= 22.5 else 0) + 1
    a %= 15
    b %= 22.5
    k = (2 if a >= 7.5 else 0) + (1 if b >= 11.25 else 0) + 1
    return f"{p}{u:02d}{qd}{v}{r}{w}{h}{k}"


def mesh_center(c):
    c = str(c)
    lat = int(c[0:2]) / 1.5 + int(c[4]) * (5 / 60) + int(c[6]) * (30 / 3600)
    lon = int(c[2:4]) + 100 + int(c[5]) * (7.5 / 60) + int(c[7]) * (45 / 3600)
    dl, dn = 30 / 3600, 45 / 3600
    for d in c[8:10]:
        dl /= 2
        dn /= 2
        k = int(d)
        if k in (3, 4):
            lat += dl
        if k in (2, 4):
            lon += dn
    return lon + dn / 2, lat + dl / 2


# --- app ---
app = FastAPI(title="とどく一票 API", version="1.0", docs_url="/api/docs", redoc_url=None, openapi_url="/api/openapi.json")
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.middleware("http")
async def headers(request: Request, call_next):
    resp = await call_next(request)
    path = request.url.path
    h = resp.headers
    h.setdefault("X-Content-Type-Options", "nosniff")
    h.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    h.setdefault("Permissions-Policy", "geolocation=(), camera=(), microphone=()")
    if path.startswith("/api/"):
        if not path.startswith("/api/docs"):
            h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        h.setdefault("Cache-Control", "no-store" if request.method == "POST" else "public, max-age=3600")
    else:
        h.setdefault("Content-Security-Policy", "frame-ancestors 'none'")  # the pages' own meta CSP still applies
        page = path.endswith((".html", "/")) or "." not in path.rsplit("/", 1)[-1]
        h.setdefault("Cache-Control", "no-cache" if page else "public, max-age=3600")
    h.setdefault("Strict-Transport-Security", "max-age=31536000")
    return resp


class Point(BaseModel):
    lat: float = Field(..., ge=20, le=46, description="latitude (WGS84 / JGD2011)")
    lon: float = Field(..., ge=122, le=154, description="longitude")
    year: int = Field(2020, description="2020, 2025, ... 2050")
    plan: Literal["rural", "time", "reach"] = "rural"


def _station(i):
    return D()["stations"].get(i)


def _nearest_stop(c, plan):
    meta = D()["meta"]["params"]
    ctr = mesh_center(c["mesh"])
    best = None
    for k, s in enumerate(D()["plans"][plan]["stops"]):
        w = metres(ctr, (s["lon"], s["lat"])) * meta["circuity"] / meta["walk_ms"] / 60
        if w <= meta["mobile_walk_min"] and (best is None or w < best["walk_min"]):
            best = {"stop": k + 1, "day": s["day"], "time": s["time"], "place": s["place"], "address": s["address"], "walk_min": round(w)}
    return best


@app.post("/api/answer")
def answer(p: Point):
    d = D()
    _check_year(p.year)
    b = d["meta"]["bounds"]
    if not (b[0] - 0.02 <= p.lon <= b[2] + 0.02 and b[1] - 0.02 <= p.lat <= b[3] + 0.02):
        raise HTTPException(404, "outside Toyota City")
    c, away = d["by_mesh"].get(mesh_of(p.lat, p.lon)), 0
    if c is None:  # nearest cell with residents aged 75+, within 800 m (as on the map)
        best = 800.0
        for x in d["cells"]:
            m = metres((p.lon, p.lat), mesh_center(x["mesh"]))
            if m < best:
                best, c = m, x
        away = round(best / 50) * 50
    if c is None:
        raise HTTPException(404, "no residents aged 75+ within 800 m")
    pop = _pop(c, p.year)
    share = d["years"]["nolic_share"][str(p.year)]
    site = d["sites"][c["early_site"]] if c.get("early_site") is not None else None
    after = c.get(f"after_{p.plan}")
    stop = _nearest_stop(c, p.plan)
    return {
        "mesh": c["mesh"], "nearest_cell_m": away, "year": p.year,
        "people_75plus": round(pop, 1), "people_75plus_without_licence_est": round(pop * share, 1),
        "election_day": {
            "minutes": c["day_min"], "minutes_typical": c["day_typ"], "mode": {"w": "walk", "b": "public transport and walking"}.get(c["day_mode"], c["day_mode"]),
            "best_departure": f"{c['day_dep'] // 60}:{c['day_dep'] % 60:02d}" if c.get("day_dep") is not None else None,
            "station": _station(0) if c["day_common"] else _station(c["dist"]), "common_station_is_nearer": bool(c["day_common"]),
            "district": c["dist"],
            "if_your_station_closed": None if c["day_common"] else {"minutes": max(c["alt_min"], c["day_min"]), "station": _station(c["alt_st"])},
            "if_sunday_buses_ran": c["sun_min"],
        },
        "early_voting": {"minutes": c["early_min"], "minutes_typical": c["early_typ"], "site": site},
        "mobile_polling": {"plan": p.plan, "nearest_stop": stop, "minutes_with_plan": after if stop else None},
        "urban_area": bool(c["urban"]),
        "notes": [
            "Minutes are door to door without a car: walking at 0.8 m/s and buses/trains on the 2026-12-06 timetable, "
            "fastest trip leaving between 9:00 and 16:00; 'typical' is the median over those departures.",
            "People are census 2020 counts or 国土数値情報 projections for the 250 m mesh; the licence share is an estimate.",
        ],
    }


def _pop(c, year):
    return c["pop75"] if year == 2020 else c.get(f"p{year}") or 0


def _check_year(year):
    if year not in D()["year_list"]:
        raise HTTPException(422, f"year must be one of {D()['year_list']}")


@app.get("/api/closure/{station_id}")
def closure(station_id: int, year: int = 2020):
    """If polling station {id} closes: same arithmetic as closeStats() in map.js."""
    _check_year(year)
    if station_id == 0 or _station(station_id) is None:
        raise HTTPException(404, "unknown station id (0, the common station, cannot be closed here)")
    cs = [c for c in D()["cells"] if c["dist"] == station_id]
    pop = before = after = pushed = 0.0
    to, ex = {}, []
    for c in cs:
        p = _pop(c, year)
        nw = c["day_min"] if c["day_common"] else max(c["alt_min"], c["day_min"])  # never faster than today
        pop += p
        before += p if c["day_min"] > 20 else 0
        after += p if nw > 20 else 0
        pushed += p if c["day_min"] <= 20 and nw > 20 else 0
        if not c["day_common"]:
            to[c["alt_st"]] = to.get(c["alt_st"], 0) + p
            if p > 0:
                ex.append((max(0.0, c["alt_min"] - c["day_min"]), p))
    ex.sort()
    tot, acc, extra = sum(w for _, w in ex), 0.0, 0.0
    for d, w in ex:
        acc += w
        if acc >= tot / 2:
            extra = d
            break
    moved = min(to, key=lambda k: (-to[k], k)) if to else None
    share = D()["years"]["nolic_share"][str(year)]
    return {
        "station": _station(station_id), "year": year, "cells": len(cs), "people_75plus": round(pop, 1),
        "over20_before": round(before, 1), "over20_after": round(after, 1), "pushed_over20": round(pushed, 1),
        "pushed_over20_without_licence_est": round(pushed * share, 1),
        "moved_to": _station(moved) if moved is not None else None, "extra_minutes_median": round(extra, 1),
        "note": "People aged 75+ in the district. If the station closes, each cell goes to its next-nearest station "
                "(never faster than today); 'pushed' = people who were within 20 minutes and no longer are.",
    }


@app.get("/api/stops")
def stops(k: int = Query(12, ge=0), year: int = 2020):
    curve = D()["years"]["curve"].get(str(year))
    if curve is None:
        raise HTTPException(422, f"year must be one of {D()['year_list']}")
    if k > len(curve["beyond45"]) - 1:
        raise HTTPException(422, f"k must be 0 to {len(curve['beyond45']) - 1}")
    return {"year": year, "k": k, "beyond45": curve["beyond45"][k], "without_stops": curve["beyond45"][0],
            "floor": curve["floor"], "curve": curve["beyond45"],
            "note": "People aged 75+ still over 45 minutes from early voting with k mobile stops chosen greedily; "
                    "'floor' is the value with a stop at every candidate."}


@app.get("/api/years")
def years():
    y = D()["years"]
    return {"years": y["years"], "growth_districts": y["growth_districts"], "nolic_share": y["nolic_share"]}


@app.get("/api/plans/{plan}")
def plans(plan: Literal["rural", "time", "reach"]):
    return D()["plans"][plan]


@app.get("/api/health")
def health():
    return {"ok": True, "cells": len(D()["cells"]), "built": D()["meta"].get("built")}


# --- static site (everything else) ---
PRIVATE = {"server", "pipeline", "Dockerfile", "requirements.txt"}


@app.get("/{path:path}", include_in_schema=False)
def static(path: str):
    root = SITE.resolve()
    target = (root / path).resolve()
    if not target.is_relative_to(root):
        raise HTTPException(404)
    if target.is_dir():
        target = target / "index.html"
    parts = target.relative_to(root).parts
    if not target.is_file() or not parts or parts[0] in PRIVATE or any(p.startswith(".") for p in parts):
        return JSONResponse({"detail": "not found"}, status_code=404)
    return FileResponse(target)
