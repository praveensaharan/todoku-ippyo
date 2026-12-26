<div align="center">

<img src="img/logo.svg" width="64" height="64" alt="">

# とどく一票

**車のない高齢者が投票所まで何分かかるかを測り、移動期日前投票所の巡回計画をつくる、選挙管理委員会向けのオープンツール**

Votes Within Reach · 愛知県豊田市 · アーバンデータチャレンジ2026

[地図を開く](https://praveensaharan.github.io/todoku-ippyo/map.html) ·
[プロジェクトの説明](https://praveensaharan.github.io/todoku-ippyo/) ·
[English](https://praveensaharan.github.io/todoku-ippyo/en/) ·
[検証結果](pipeline/VALIDATION.md)

![Code: MIT](https://img.shields.io/badge/code-MIT-1f6feb)
![Python 3.12](https://img.shields.io/badge/python-3.12-3776ab)
![GTFS](https://img.shields.io/badge/built%20on-GTFS-2da44e)

</div>

![住所を入れると、投票日の投票所・期日前投票所・移動投票所までの分数と行き方が分かる](img/app-addr.webp)

## 概要

豊田市の75歳以上 **45,820人** のうち **33,302人（73%）** は、車がないと期日前投票所まで20分を超えます。投票日の日曜には、地域バス31路線のうち27路線が走りません。

とどく一票は、市内全域の250 mメッシュについて徒歩・バス・鉄道での所要時間を時刻表どおりに計算し、選挙管理委員会の問いに数字で答えます。

- **だれが届かないのか**：投票所・期日前投票所まで20分／45分を超える75歳以上と、そのうち免許のない人（推計）
- **どう変わるのか**：2050年までの将来推計人口で見た変化
- **何が効くのか**：移動期日前投票所（何か所必要か）、日曜のバス運行、投票所の統合の影響
- **どう知らせるのか**：停車地と時間割、やさしい日本語の告示文案

> [!NOTE]
> 市の公式情報ではありません。投票所と日時は、選挙ごとに豊田市選挙管理委員会のお知らせで確かめてください。

## 主な数字

| 豊田市の75歳以上 | 人数 | うち免許のない人（推計） |
|---|---:|---:|
| 全体（2020年国勢調査） | 45,820 | 約25,100 |
| 投票日、投票所まで20分超 | 14,380（31%） | 約8,000 |
| 期日前投票所まで20分超 | 33,302（73%） | 約18,200 |
| 期日前投票所まで45分超 | 10,001 | 約5,500 |

| シナリオ | 結果 |
|---|---|
| 移動期日前投票所 12か所・3日間（市街化区域の外を重視） | 45分超が 10,001人 → 8,418人 |
| 停車地を126の投票所すべてに | それでも 6,542人 は45分超 |
| 日曜も地域バスを平日ダイヤで運行 | 投票日に20分超が 837人 減（14,380 → 13,543） |
| 根川小学校の投票所をなくすと | 新たに 486人 が20分超（2050年は966人） |
| 2050年 | 75歳以上 75,868人、期日前投票所まで20分超 54,151人 |

## 機能

| 機能 | 内容 | 共有用URL |
|---|---|---|
| 所要時間マップ | 投票日／期日前／移動投票所あり／日曜もバス の4表示。20分超だけの表示も | `?view=day\|early\|after\|sunbus`、`&over=1` |
| 住所検索 | その場所の投票所・期日前投票所・停車地と時刻、行き方、投票所がなくなった場合 | `?q=住所`、`?at=緯度,経度` |
| 移動期日前投票所の案 | 12か所×3日間を3つの基準で比較。停車地は既存の投票所なので、告示文案をそのままコピー | `?plan=rural\|time\|reach` |
| 将来推計 | 2020〜2050年を5年ごとに | `&year=2050` |
| 投票所の統合 | 126の投票所それぞれで、なくした場合に遠くなる人と移り先 | `&close=投票区番号` |
| 停車地の数 | 停車地1〜30か所で、45分を超えたままの人数 | — |
| オープンデータ | 投票区別の集計、移動投票所の案など CSV 9点 | [`download/`](download/) |

英語表示は `?lang=en`。スマートフォンでも、ログインなしで使えます。

## 仕組み

```text
人口        国勢調査2020 250 mメッシュ（75歳以上）、2025〜2050年は国土数値情報の将来推計人口（R6）
 → 投票区    町丁の境界でメッシュに投票区を割り当て
 → 区域区分  PLATEAU 都市計画決定情報（市街化区域の内外）
 → 時刻表    GTFS 44路線、鉄道は運行間隔からの近似ダイヤ
 → 所要時間  Connection Scan Algorithm。9:00〜16:00に5分ごとに出発したうち最も早い便
 → 移動投票所 既存の投票所から12か所を貪欲法で選び、3日×4か所に配分
 → シナリオ  年、投票所の統合、日曜のバス、停車地の数
```

歩く速さは毎秒0.8 m（道のりは直線の1.3倍）、バス停・駅までは1,000 mまで。計算に使った日は、投票日が2026年12月6日（日）、期日前が11月30日〜12月5日です。

### データの作り直し

すべての数字は `pipeline/` の Python でオープンデータから作り直せます。

```sh
python3 -m venv .venv && .venv/bin/pip install geopandas lxml requests mapbox-vector-tile
.venv/bin/python -m pipeline.run --fetch   # 取得 → data/ と download/（約10分）
.venv/bin/python -m pipeline.validate      # 最初の版と比較 → pipeline/VALIDATION.md
```

最初の公開版との比較（[VALIDATION.md](pipeline/VALIDATION.md)）：メッシュの投票区は 2,831 / 2,843（99.6%）が同じ、所要時間の相関は投票日 0.977・期日前 0.992、移動投票所の案は12か所中11か所が同じ。

### API

`server/` は、静的サイトと読み取り専用の JSON API を1つのコンテナで配信します（FastAPI、Cloud Run 向け）。何も保存せず、座標は POST で送るため URL やログに残りません。

| エンドポイント | 返すもの |
|---|---|
| `POST /api/answer` | 地点からの投票日・期日前の分数、投票所がなくなった場合、日曜バスの場合、最寄りの停車地、そのメッシュの75歳以上 |
| `GET /api/closure/{id}?year=` | その投票所をなくした場合に20分を超える人、移り先、増える分数 |
| `GET /api/stops?k=&year=` | 停車地 k か所で45分を超えたままの人 |
| `GET /api/years` | 2020〜2050年の集計と、最も増える投票区 |
| `GET /api/plans/{plan}` | 移動投票所の案（`rural`・`time`・`reach`） |

```sh
pip install -r server/requirements.txt
uvicorn server.app:app --port 8080         # http://localhost:8080/api/docs
```

デプロイ手順は [server/README.md](server/README.md) を見てください。

## 前提と限界

- 鉄道（名鉄三河線・豊田線、愛知環状鉄道）は時刻表のオープンデータがないため、運行間隔からの近似です。名鉄バスは含みません。
- メッシュの中心を住まいとみなした目安です。
- 免許のない人は、愛知県の年齢別の免許保有率（警察庁 2025年末、愛知県 2026年10月1日）からの推計です。家族の車に乗れる人もいます。
- 期日前投票所は市選管の立会人募集ページ（2026年9月15日）の13か所で、開設時間は推定です。

## セキュリティとプライバシー

- 静的サイトです。ログイン、クッキー、アクセス解析はありません。
- 住所検索は、入力を国土地理院の住所検索APIに送るだけです。保存せず、URLにも書きません。
- 地図ライブラリ（MapLibre GL JS 4.7.1）はサブリソース完全性（SRI）で固定し、Content-Security-Policy で読み込み先を限っています。
- ページを開くと Google Fonts、unpkg、国土地理院に接続します。これらのサービスには閲覧者の IP アドレスが送られます。

## データ出典

| データ | 提供 |
|---|---|
| 投票所一覧、投票区町別選挙人名簿登録者数 | 豊田市（BODIK、CC BY 4.0） |
| GTFS（とよたおいでんバス、地域バス） | 豊田市（GTFSデータリポジトリ、CC BY 4.0） |
| 国勢調査 250 mメッシュ人口、小地域の境界 | 総務省統計局（e-Stat） |
| 250 mメッシュ別将来推計人口（R6）、鉄道 | 国土交通省（国土数値情報） |
| 都市計画決定情報（区域区分） | 国土交通省（PLATEAU） |
| 運転免許統計 | 警察庁 |
| あいちの人口 | 愛知県 |
| 地理院タイル、住所検索API | 国土地理院 |

## ライセンス

コードは [MIT License](LICENSE) です。データはそれぞれの出典のライセンスに従います。

---

## English

**Votes Within Reach** measures how long residents aged 75+ in Toyota City, Aichi, need to reach a place to vote without a car, and plans where a mobile early-voting station should stop. An Urban Data Challenge 2026 entry. [Map](https://praveensaharan.github.io/todoku-ippyo/map.html?lang=en) · [About](https://praveensaharan.github.io/todoku-ippyo/en/)

- **The problem.** Of 45,820 residents aged 75+, 33,302 (73%) are more than 20 minutes from early voting without a car. 27 of the 31 community bus routes do not run on election Sunday.
- **What it answers.** Who cannot reach the polls, how that grows by 2050 (54,151 over 20 minutes), and which action helps most:
  - **Mobile early voting.** 12 stops over 3 days cut the group over 45 minutes from 10,001 to 8,418. Even a stop at all 126 polling places leaves 6,542.
  - **Sunday buses.** Running the suspended routes on their weekday timetable removes only 837 people from the group over 20 minutes.
  - **Keeping a polling station open.** Closing 根川小学校 would push 486 people over 20 minutes.
- **How.** Every 250 m cell is routed by walking, the city's GTFS buses and approximated rail with the Connection Scan Algorithm: the earliest arrival over departures every 5 minutes from 9:00 to 16:00. Stops are existing polling places, so the generated plain-Japanese notice can be used as is.
- **Rebuild.** `python -m pipeline.run --fetch` (about 10 minutes) rebuilds `data/` and `download/` from open data. `python -m pipeline.validate` writes [VALIDATION.md](pipeline/VALIDATION.md). Against the first version: 99.6% of cells keep their voting district, and minutes correlate at 0.977 (election day) and 0.992 (early voting).
- **API.** `server/` serves the site and a read-only JSON API (FastAPI, for Cloud Run). See [server/README.md](server/README.md).
- **Limits.** Rail times are approximated from service intervals. People without a licence are estimated. Cell centres stand in for homes. Not official: check each election's notice from the Toyota City election board.
- **License.** Code: MIT. Data: each source's licence.
