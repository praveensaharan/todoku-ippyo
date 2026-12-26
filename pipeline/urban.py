"""市街化区域 (urbanisation promotion area) from PLATEAU 都市計画決定情報 (urf:AreaClassification) vector tiles.

A cell is "urban" when its centre lies in a 市街化区域 polygon. Tiles are cached in raw/urf_mvt/.
"""
import json
import math

import mapbox_vector_tile
import requests
from shapely.geometry import Point, shape
from shapely.ops import unary_union
from shapely.prepared import prep

from .common import RAW, mesh_center

URL = ("https://assets.cms.plateau.reearth.io/assets/bc/32de72-8206-41aa-8fcd-7fac2331a756/"
       "23211_toyota-shi_city_2023_citygml_2_op_urf_AreaClassification_mvt/{z}/{x}/{y}.mvt")
Z = 13


def _tile(lon, lat, z):
    n = 2 ** z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return x, y


def _lonlat(px, py, x, y, z, extent):
    n = 2 ** z
    lon = (x + px / extent) / n * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + py / extent) / n))))
    return lon, lat


def _conv(coords, x, y, z, ext):
    if isinstance(coords[0], (int, float)):
        return _lonlat(coords[0], coords[1], x, y, z, ext)
    return [_conv(c, x, y, z, ext) for c in coords]


def urban_area(bounds):
    cache = RAW / "urf_mvt"
    cache.mkdir(parents=True, exist_ok=True)
    w, s, e, n = bounds
    x0, y1 = _tile(w, s, Z)
    x1, y0 = _tile(e, n, Z)
    polys = []
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            f = cache / f"{Z}_{x}_{y}.mvt"
            if not f.exists():
                r = requests.get(URL.format(z=Z, x=x, y=y), timeout=60)
                f.write_bytes(r.content if r.ok else b"")
            data = f.read_bytes()
            if not data:
                continue
            t = mapbox_vector_tile.decode(data, default_options={"y_coord_down": True})
            for layer in t.values():
                ext = layer.get("extent", 4096)
                for ft in layer["features"]:
                    if ft["properties"].get("urf_function") != "市街化区域":
                        continue
                    g = ft["geometry"]
                    geom = shape({"type": g["type"], "coordinates": _conv(g["coordinates"], x, y, Z, ext)})
                    if not geom.is_valid:
                        geom = geom.buffer(0)
                    polys.append(geom)
    return unary_union(polys) if polys else None


def flags(meshes, bounds):
    area = urban_area(bounds)
    if area is None:
        return {m: 0 for m in meshes}
    p = prep(area)
    return {m: int(p.contains(Point(mesh_center(m)))) for m in meshes}
