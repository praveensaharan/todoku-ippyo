"""Polling stations and voting districts (投票区).

- Stations: BODIK 投票所一覧 (126 districts + the election-day common station, id 0).
- District of a mesh: the mesh centre's town (e-Stat 2020 small areas) -> BODIK 投票区町別 table.
  A town split between districts ("（一部）") goes to the nearest of its candidate stations.
"""
import csv
import re
import unicodedata

from shapely.geometry import Point
from shapely.strtree import STRtree

from .common import RAW, metres, mesh_center


def norm(s):
    s = unicodedata.normalize("NFKC", s or "").replace("ヶ", "ケ").replace("ヵ", "カ")
    s = re.sub(r"[（(]一部[）)]", "", s)
    return re.sub(r"\s", "", s)


def load_stations():
    """[[id, name, address, lat, lon], ...]; id 0 is the common station (共通投票所)."""
    out = []
    with open(RAW / "bodik_polling_stations.csv", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            no = (r.get("投票区番号") or "").strip()
            if not no:
                continue
            sid = 0 if "共通" in no else int(no)
            addr = (r["住所１"] + r["住所２"] + r["住所３"]).strip()
            out.append([sid, r["投票所名"].strip(), addr, float(r["緯度（WGS84）"]), float(r["経度（WGS84）"])])
    out.sort(key=lambda s: s[0])
    return out


def load_town_table():
    """{normalised town name: set(district ids)}"""
    t = {}
    with open(RAW / "bodik_voters_by_town.csv", encoding="utf-8-sig") as f:
        for r in csv.reader(f):
            if not r or not r[0].strip().isdigit() or len(r) < 4:
                continue
            t.setdefault(norm(r[3]), set()).add(int(r[0]))
    return t


def assign(meshes, towns_gdf, stations):
    """{mesh: district id} plus a summary of how each mesh was matched."""
    table = load_town_table()
    names = sorted(table, key=len, reverse=True)
    st = {s[0]: (s[4], s[3]) for s in stations if s[0] != 0}
    geoms = list(towns_gdf.geometry.values)
    tree = STRtree(geoms)
    snames = [norm(x) for x in towns_gdf["S_NAME"].fillna("")]
    town_district = {}
    for i, sn in enumerate(snames):
        hit = next((n for n in names if sn == n or sn.startswith(n)), None)
        town_district[i] = table.get(hit) if hit else None
    out, how = {}, {"town": 0, "split": 0, "nearest": 0}
    for m in meshes:
        c = mesh_center(m)
        p = Point(c)
        idx = [int(i) for i in tree.query(p, predicate="intersects")]
        if not idx:
            idx = [int(tree.nearest(p))]
        cands = None
        for i in idx:
            if town_district.get(i):
                cands = town_district[i]
                break
        if not cands:
            cands = set(st)
            how["nearest"] += 1
        elif len(cands) > 1:
            how["split"] += 1
        else:
            how["town"] += 1
        out[m] = min(cands, key=lambda d: metres(c, st[d]))
    return out, how
