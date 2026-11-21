# とどく一票 / Votes Within Reach

車のない75歳以上の人が、投票所まで何分かかるかを地図で示し、移動期日前投票所の停車地と時間割を提案するウェブマップです（愛知県豊田市）。アーバンデータチャレンジ2026 応募作品（エントリー番号305）。

- **プロジェクトの説明 / About:** https://praveensaharan.github.io/todoku-ippyo/ （English: `/en/`）
- **地図 / Map:** https://praveensaharan.github.io/todoku-ippyo/map.html （`?lang=en` で英語 / English）
- 共有用リンク（地図）: `map.html?q=住所`（住所を調べた状態）、`?at=緯度,経度`、`?view=day|early|after`、`?plan=rural|time|reach`、`&over=1`（20分超だけ表示）。以前のトップページのリンク（`/?q=…`）は地図に転送されます。
- 市の公式情報ではありません。投票所と日時は、選挙ごとに豊田市選挙管理委員会のお知らせで確かめてください。

## できること
- 250 mメッシュごとに、投票日（日曜）の投票所まで、期日前投票所まで、移動投票所を入れた後の分数を色分けして表示します。徒歩と、豊田市の GTFS（とよたおいでんバス、地域バス）と鉄道（近似ダイヤ）で計算しています。
- 住所を入力するか地図をクリックすると、その場所の投票所、期日前投票所、移動投票所の停車地と時刻を表示します。
- 移動期日前投票所の案（12か所、3日間）を3通りの考え方で比べられます。停車地は既存の投票所なので、告示の文案（やさしい日本語）をそのままコピーできます。
- 免許のない75歳以上の人数は、愛知県の75歳以上の免許保有率（警察庁、2025年末）と人口（愛知県、2026年10月1日）から求めた**推計**です。

## 主な数字（豊田市）
| | 75歳以上 | うち免許のない人（推計） |
|---|---|---|
| 全体 | 45,820 | 約25,700 |
| 投票日、投票所まで20分超 | 15,390（34%） | 約8,600 |
| 期日前投票所まで20分超 | 34,287（75%） | 約19,300 |
| 期日前投票所まで45分超 | 10,890 | 約6,100 |

地域バス31路線のうち27路線は、投票日の日曜に走りません。

## 注意
- 鉄道（名鉄三河線・豊田線、愛知環状鉄道）は時刻表のオープンデータがないため、運行間隔からの近似です。名鉄バスは含みません。
- 人口は2020年国勢調査。メッシュの中心を住まいとみなした目安です。
- 期日前投票所は市選管の立会人募集ページ（2026年9月15日）の13か所で、開設時間は推定です。選挙ごとに告示で確かめてください。

## セキュリティとプライバシー
- 静的サイトで、ログイン、クッキー、アクセス解析はありません。
- 住所検索は、入力した住所を国土地理院の住所検索APIに送ります。サイトは住所を保存せず、URLにも書き込みません。
- 地図ライブラリ（MapLibre GL JS 4.7.1）はサブリソース完全性（SRI）で固定し、Content-Security-Policy で読み込み先を限っています。
- ページを開くと、フォントを Google Fonts から、地図ライブラリを unpkg から、地図と住所検索を国土地理院から読み込みます。これらのサービスには閲覧者の IP アドレスが送られます。

## 出典とライセンス
豊田市 投票所一覧・投票区町別選挙人名簿登録者数（BODIK、CC BY 4.0）、GTFSデータリポジトリ（豊田市、CC BY 4.0）、総務省統計局 e-Stat（国勢調査）、国土数値情報（鉄道）、都市計画決定GISデータ（区域区分）、警察庁「運転免許統計」、愛知県「あいちの人口」、国土地理院（地理院タイル、住所検索）。データはそれぞれの出典のライセンスに従います。コードは MIT License です。

---

**English.** A web map of how long residents of Toyota City (Aichi) aged 75+ without a car take to reach their polling station on election day and the nearest early-voting site, by walking, the city's open bus feeds (GTFS) and approximate rail timetables. It proposes 12 stops over 3 days for a mobile early-voting station, at existing polling places so they can go straight into the official notice, and compares three ways to pick them. The number of residents aged 75+ without a licence is an estimate from Aichi's prefecture-level licence and population figures. Urban Data Challenge 2026, entry 305.
