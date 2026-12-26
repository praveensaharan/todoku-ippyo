"""Download every raw input into pipeline/raw/. Safe to rerun: existing files are kept.

Sources (all open data):
- e-Stat 2020 census, quarter-mesh (250 m) population by age, first mesh 5237 (statsId T001142)
- e-Stat 2020 small-area boundaries for Toyota City (code 23211)
- 国土数値情報 R6 future population by 250 m mesh, Aichi (m250r6-24)
- 国土数値情報 rail (N02-24)
- GTFS data repository: Toyota City 地域バス (chiikibus) and とよたおいでんバス (kikanbus)
- BODIK: Toyota City polling stations, and voters by district and town
"""
import sys
import zipfile
from pathlib import Path

import requests

from .common import RAW

SOURCES = {
    "estat_T001142_5237.zip": "https://www.e-stat.go.jp/gis/statmap-search/data?statsId=T001142&code=5237&downloadType=2",
    "estat_boundary_23211.zip": "https://www.e-stat.go.jp/gis/statmap-search/data?dlserveyId=A002005212020&code=23211&coordSys=1&format=shape&downloadType=5&datum=2011",
    "fpop250_23.zip": "https://nlftp.mlit.go.jp/ksj/gml/data/m250r6/m250r6-24/250m_mesh_2024_23_GML.zip",
    "N02-24.zip": "https://nlftp.mlit.go.jp/ksj/gml/data/N02/N02-24/N02-24_GML.zip",
    "gtfs_chiikibus.zip": "https://api.gtfs-data.jp/v2/organizations/toyotacity/feeds/chiikibus/files/feed.zip?rid=current",
    "gtfs_kikanbus.zip": "https://api.gtfs-data.jp/v2/organizations/toyotacity/feeds/kikanbus/files/feed.zip?rid=current",
    "bodik_polling_stations.csv": "https://data.bodik.jp/ja/dataset/bcdadb98-471a-4d1c-8495-4ca6a57b066f/resource/ae3eab6b-292b-44c5-8494-986136f38642/download/202629.csv",
    "bodik_voters_by_town.csv": "https://data.bodik.jp/dataset/69a478bc-0d6d-481f-b384-ac678de68324/resource/8e1b331b-4021-4ca9-9ea9-5ea7cb2c51bb/download/2026121.csv",
}
UNZIP = {"estat_T001142_5237.zip", "estat_boundary_23211.zip", "fpop250_23.zip"}


def fetch(force=False):
    RAW.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        path = RAW / name
        if path.exists() and not force:
            print("have", name)
            continue
        print("get ", name)
        with requests.get(url, stream=True, timeout=600) as r:
            r.raise_for_status()
            with open(path, "wb") as f:
                for chunk in r.iter_content(1 << 20):
                    f.write(chunk)
        if name in UNZIP:
            with zipfile.ZipFile(path) as z:
                z.extractall(RAW)


if __name__ == "__main__":
    fetch(force="--force" in sys.argv)
