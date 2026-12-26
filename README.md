# とどく一票 / Votes Within Reach

車のない75歳以上の人が、投票所まで何分かかるかを地図で示し、移動期日前投票所の停車地と時間割を提案するウェブマップです（愛知県豊田市）。アーバンデータチャレンジ2026 応募作品。

- **プロジェクトの説明 / About:** https://praveensaharan.github.io/todoku-ippyo/ （English: `/en/`）
- **地図 / Map:** https://praveensaharan.github.io/todoku-ippyo/map.html （`?lang=en` で英語 / English）
- 共有用リンク（地図）: `map.html?q=住所`（住所を調べた状態）、`?at=緯度,経度`、`?view=day|early|after|sunbus`、`?plan=rural|time|reach`、`&over=1`（20分超だけ表示）、`&year=2020〜2050`（5年ごと）、`&close=投票区番号`（その投票所をなくした場合）。以前のトップページのリンク（`/?q=…`）は地図に転送されます。
- 市の公式情報ではありません。投票所と日時は、選挙ごとに豊田市選挙管理委員会のお知らせで確かめてください。

## できること
- 250 mメッシュごとに、投票日（日曜）の投票所まで、期日前投票所まで、移動投票所を入れた後の分数を色分けして表示します。徒歩と、豊田市の GTFS（とよたおいでんバス、地域バス）と鉄道（近似ダイヤ）で計算しています。
- 住所を入力するか地図をクリックすると、その場所の投票所、期日前投票所、移動投票所の停車地と時刻を表示します。
- 移動期日前投票所の案（12か所、3日間）を3通りの考え方で比べられます。停車地は既存の投票所なので、告示の文案（やさしい日本語）をそのままコピーできます。
- 免許のない75歳以上の人数は、愛知県の年齢別の免許保有率（警察庁、2025年末／愛知県、2026年10月1日）から求めた**推計**です。
- **2025〜2050年**の75歳以上を国の250 mメッシュ別将来推計人口（国土数値情報 R6）で見られます（`?year=2040`）。
- **投票所をなくすと**だれが遠くなるかを、126の投票所それぞれで示します（`?close=9`）。
- **日曜もバスが走ったら**：投票日に運休している地域バス27路線を平日ダイヤで走らせた場合（`?view=sunbus`）。
- **移動投票所は何か所あれば足りるか**：停車地を1〜30か所にしたときに残る人数と、126か所すべてでも届かない人数。

## 主な数字（豊田市）
| | 75歳以上 | うち免許のない人（推計） |
|---|---|---|
| 全体 | 45,820 | 約25,100 |
| 投票日、投票所まで20分超 | 14,380（31%） | 約8,000 |
| 期日前投票所まで20分超 | 33,302（73%） | 約18,200 |
| 期日前投票所まで45分超 | 10,001 | 約5,500 |

地域バス31路線のうち27路線は、投票日の日曜に走りません。

| 年 | 75歳以上 | 期日前投票所まで20分超 |
|---|---|---|
| 2020 | 45,820 | 33,302 |
| 2030 | 64,517 | 47,177 |
| 2050 | 75,868 | 54,151 |

## データの作り方（pipeline/）
すべてのデータは `pipeline/` の Python でオープンデータから作り直せます。

```
python3 -m venv .venv && .venv/bin/pip install geopandas lxml requests mapbox-vector-tile
.venv/bin/python -m pipeline.run --fetch   # ダウンロード → data/ と download/ を作る（約10分）
.venv/bin/python -m pipeline.validate      # 最初の版との比較 → pipeline/VALIDATION.md
```
人口（国勢調査・将来推計）→ 投票区（町丁の境界）→ 市街化区域（PLATEAU）→ バスと鉄道の時刻（GTFS、Connection Scan Algorithm）→ 移動投票所の案（貪欲法）→ 年・統合・日曜バス・停車地の数、の順に計算します。

## 注意
- 鉄道（名鉄三河線・豊田線、愛知環状鉄道）は時刻表のオープンデータがないため、運行間隔からの近似です。名鉄バスは含みません。
- 人口は2020年国勢調査と、2025年以降は国の将来推計。メッシュの中心を住まいとみなした目安です。
- 期日前投票所は市選管の立会人募集ページ（2026年9月15日）の13か所で、開設時間は推定です。選挙ごとに告示で確かめてください。

## セキュリティとプライバシー
- 静的サイトで、ログイン、クッキー、アクセス解析はありません。
- 住所検索は、入力した住所を国土地理院の住所検索APIに送ります。サイトは住所を保存せず、URLにも書き込みません。
- 地図ライブラリ（MapLibre GL JS 4.7.1）はサブリソース完全性（SRI）で固定し、Content-Security-Policy で読み込み先を限っています。
- ページを開くと、フォントを Google Fonts から、地図ライブラリを unpkg から、地図と住所検索を国土地理院から読み込みます。これらのサービスには閲覧者の IP アドレスが送られます。

## 出典とライセンス
豊田市 投票所一覧・投票区町別選挙人名簿登録者数（BODIK、CC BY 4.0）、GTFSデータリポジトリ（豊田市、CC BY 4.0）、総務省統計局 e-Stat（国勢調査、境界）、国土数値情報（将来推計人口、鉄道）、国土交通省 PLATEAU（区域区分）、警察庁「運転免許統計」、愛知県「あいちの人口」、国土地理院（地理院タイル、住所検索）。データはそれぞれの出典のライセンスに従います。コードは MIT License です。

---

## English

**Votes Within Reach (とどく一票)** is a web map for Toyota City, Aichi. It shows how many minutes residents aged 75 and over need to reach a place to vote without a car, and proposes where a mobile early-voting station could stop. An Urban Data Challenge 2026 entry. About page: https://praveensaharan.github.io/todoku-ippyo/en/ · Map: `map.html?lang=en`

- **The problem.** Of 45,820 residents aged 75+, 33,302 (73%) are more than 20 minutes from an early-voting site without a car (walking at 0.8 m/s, plus the city's buses and trains). 27 of the 31 community bus routes do not run on Sunday, which is election day.
- **The proposal.** 12 stops over 3 days for a mobile early-voting station. Every stop is an existing polling place, so the stops can go straight into the official notice, and the map gives a plain-Japanese draft of it. Three ways to pick the stops are compared: most minutes saved for people outside the urbanisation area, most person-minutes saved overall, and most people brought within a 15-minute walk. With the first plan, the number of people over 45 minutes falls from 10,001 to 8,418.
- **Also on the map.** Any address: its polling station, early-voting site, nearest stop and times. The years 2025 to 2050, from the national 250 m mesh population projections. What happens if any one of the 126 polling stations closes. Election day with the community buses running on their weekday timetable. How many stops are needed.
- **Estimates.** People without a driving licence are estimated from Aichi's licence rates by age band. Rail times are approximated from service intervals, as there is no open timetable. Each 250 m mesh centre stands in for where its residents live.
- **Rebuild.** Every number is rebuilt from open data by `pipeline/` (`python -m pipeline.run --fetch`, about 10 minutes). `python -m pipeline.validate` compares the result with the first version and writes `pipeline/VALIDATION.md`.
- **Privacy.** A static site with no login, cookies or analytics. Address search sends what you type to the GSI geocoder; the site does not store it or put it in the URL.
- **Not official.** Check polling places and dates in the Toyota City election board's notice for each election.
- **License.** Code: MIT. Data: each source's license (listed under 出典とライセンス).
