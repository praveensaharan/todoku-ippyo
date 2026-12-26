"""Shared paths, parameters and geometry helpers for the とどく一票 pipeline."""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
RAW = ROOT / "raw"
OUT = ROOT / "out"
CONFIG = ROOT / "config"
DATA = REPO / "data"
DOWNLOAD = REPO / "download"

PARAMS = json.loads((CONFIG / "params.json").read_text(encoding="utf-8"))
WALK_MS = PARAMS["walk_ms"]
CIRCUITY = PARAMS["circuity"]


def metres(a, b):
    """Great-circle distance in metres between (lon, lat) points; same formula as map.js."""
    k = math.pi / 180
    s1 = math.sin((b[1] - a[1]) * k / 2)
    s2 = math.sin((b[0] - a[0]) * k / 2)
    h = s1 * s1 + math.cos(a[1] * k) * math.cos(b[1] * k) * s2 * s2
    return 2 * 6371008.8 * math.asin(math.sqrt(min(1.0, h)))


def walk_s(a, b):
    """Walking seconds between two (lon, lat) points: straight line x circuity at walk_ms."""
    return metres(a, b) * CIRCUITY / WALK_MS


def mesh_box(c):
    """[west, south, east, north] of a 250 m (quarter) mesh code; port of meshBox in map.js."""
    c = str(c)
    lat = int(c[0:2]) / 1.5
    lon = int(c[2:4]) + 100
    lat += int(c[4]) * (5 / 60)
    lon += int(c[5]) * (7.5 / 60)
    lat += int(c[6]) * (30 / 3600)
    lon += int(c[7]) * (45 / 3600)
    dl, dn = 30 / 3600, 45 / 3600
    for d in c[8:10]:
        dl /= 2
        dn /= 2
        k = int(d)
        if k in (3, 4):
            lat += dl
        if k in (2, 4):
            lon += dn
    return [lon, lat, lon + dn, lat + dl]


def mesh_center(c):
    b = mesh_box(c)
    return ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)


def mesh_of(lat, lon):
    """250 m mesh code of a point; port of meshOf in map.js."""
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


def write_json(path, obj, compact=True):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    if compact:
        txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    else:
        txt = json.dumps(obj, ensure_ascii=False, indent=1)
    path.write_text(txt, encoding="utf-8")


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))
