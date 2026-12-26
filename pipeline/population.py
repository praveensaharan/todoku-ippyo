"""Residents aged 75+ by 250 m mesh: 2020 census, plus the R6 future projections to 2050.

2020: e-Stat 2020 census, quarter mesh (T001142): 75歳以上 (T001142022) and 85歳以上 (T001142025).
2025-2050: 国土数値情報 R6 250 m mesh future population, bands 75-79, 80-84, 85-89, 90-94, 95+.
Licence holding rates by band (params.licence.bands) give the estimate of residents without a licence.
"""
import csv
import io
import re

import geopandas as gpd
from lxml import etree
from shapely.geometry import Point
from shapely.ops import unary_union

from .common import PARAMS, RAW, mesh_center

YEARS = PARAMS["years"]
CITY = PARAMS["city_code"]


def city_boundary():
    shp = gpd.read_file(RAW / "r2ka23211.shp")
    if shp.crs is None or shp.crs.to_epsg() != 4326:
        shp = shp.to_crs(4326)
    return shp, unary_union(shp.geometry.values)


def census_2020(boundary):
    """{mesh: (pop75, pop85)} for quarter meshes whose centre lies in the city."""
    raw = (RAW / "tblT001142Q5237.txt").read_bytes().decode("cp932")
    rows = list(csv.reader(io.StringIO(raw)))
    head = rows[0]
    i75, i85 = head.index("T001142022"), head.index("T001142025")
    out = {}
    prepared = boundary.buffer(0)
    for r in rows[2:]:
        if not r or not r[0].isdigit() or len(r[0]) != 10:
            continue
        num = lambda s: float(s) if re.fullmatch(r"[0-9.]+", s or "") else 0.0
        p75, p85 = num(r[i75]), num(r[i85])
        lon, lat = mesh_center(r[0])
        if prepared.contains(Point(lon, lat)):
            out[r[0]] = (p75, p85)
    return out


def projections(mesh_set):
    """{mesh: {year: (b75_79, b80_84, b85p)}} from the R6 250 m projections (streamed; the file is ~1 GB)."""
    path = RAW / "250m_mesh_2024_23.xml"
    ns = "{http://nlftp.mlit.go.jp/ksj/schemas/ksj-app}"
    out = {}
    tags = {}
    for y in YEARS:
        if y == 2020:
            continue
        tags[y] = [f"populationOfAge75To79In{y}", f"populationOfAge80To84In{y}",
                   f"populationOfAge85To89In{y}", f"populationOfAge90To94In{y}", f"over95YearsOldPopulationIn{y}"]
    for _, el in etree.iterparse(str(path), events=("end",), tag=ns + "estimatedPopulationMesh250m", huge_tree=True):
        mesh = el.findtext(ns + "meshCode")
        admin = el.findtext(ns + "administrativeAreaCode")
        if admin == CITY or mesh in mesh_set:
            rec = out.setdefault(mesh, {})
            for y, t in tags.items():
                v = [float(el.findtext(ns + k) or 0) for k in t]
                a, b, c = rec.get(y, (0.0, 0.0, 0.0))
                rec[y] = (a + v[0], b + v[1], c + v[2] + v[3] + v[4])
        el.clear()
        while el.getprevious() is not None:
            del el.getparent()[0]
    return out


def no_licence(b7579, b8084, b85p):
    r = PARAMS["licence"]["bands"]
    return b7579 * (1 - r["75-79"]) + b8084 * (1 - r["80-84"]) + b85p * (1 - r["85+"])


def build():
    shp, boundary = city_boundary()
    census = census_2020(boundary)
    proj = projections(set(census))
    # keep projection meshes that fall inside the city (aging in place creates new 75+ meshes)
    inside = {}
    for m in proj:
        lon, lat = mesh_center(m)
        if m in census or boundary.contains(Point(lon, lat)):
            inside[m] = proj[m]
    meshes = sorted(set(census) | set(inside))
    cells = {}
    city_ratio = None
    tot_a = sum(v[2025][0] for v in inside.values() if 2025 in v)
    tot_b = sum(v[2025][1] for v in inside.values() if 2025 in v)
    city_ratio = tot_a / (tot_a + tot_b) if tot_a + tot_b else 0.55
    for m in meshes:
        p75, p85 = census.get(m, (0.0, 0.0))
        pr = inside.get(m, {})
        a25, b25, _ = pr.get(2025, (0.0, 0.0, 0.0))
        ratio = a25 / (a25 + b25) if a25 + b25 > 0 else city_ratio
        y = {2020: (max(0.0, p75 - p85) * ratio, max(0.0, p75 - p85) * (1 - ratio), p85)}
        for yr in YEARS:
            if yr != 2020:
                y[yr] = pr.get(yr, (0.0, 0.0, 0.0))
        if all(sum(v) < 0.05 for v in y.values()):
            continue
        cells[m] = {
            "pop75_2020": p75,
            "pop75": {yr: round(sum(v), 2) for yr, v in y.items()},
            "nolic": {yr: round(no_licence(*v), 2) for yr, v in y.items()},
        }
    return shp, boundary, cells


if __name__ == "__main__":
    _, _, cells = build()
    print(len(cells), "cells")
    for yr in YEARS:
        print(yr, round(sum(c["pop75"][yr] for c in cells.values())), round(sum(c["nolic"][yr] for c in cells.values())))
