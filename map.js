const params = new URLSearchParams(location.search);
const LANG = params.get("lang") === "en" ? "en" : "ja";
const T = {
  ja: {
    title: "とどく一票 地図", home: "とどく一票", tagline: "車のない75歳以上の人は、投票所まで何分かかるか。豊田市の地図と、移動期日前投票所の案。",
    official: "市の公式情報ではありません。投票所と日時は、選挙ごとに市選挙管理委員会のお知らせで確かめてください。",
    checkHead: "住所で調べる", checkBtn: "調べる", clickHint: "地図をクリックしても調べられます。入力した住所は国土地理院の住所検索に送られ、このサイトには残りません。", address: "住所",
    placeholder: "住所を入力（例：豊田市足助町）", searching: "検索中です。", notFound: "見つかりませんでした。町名や番地を変えて試してください。",
    outside: "豊田市の外のようです。", noCell: "この地点から800 m以内に、75歳以上の人が住む250 mメッシュがありません。番地まで入れると、住まいの近くで調べられます。",
    nearCell: d => `この地点のメッシュには75歳以上の人がいないため、約${d} m先のメッシュで表示しています。`,
    viewHead: "地図に出すもの", vDay: "投票日（日曜）", vEarly: "期日前投票", vAfter: "移動投票所あり", vSun: "日曜もバスが走ったら",
    yearHead: "いつの人口で見る",
    yearNote: y => y === 2020 ? "2020年国勢調査の75歳以上人口。" : `${y}年の75歳以上人口の推計（国土数値情報 250 mメッシュ別将来推計人口 R6）。分数は今のダイヤのままです。`,
    viewNote: {
      day: "自分の投票所（または共通投票所）までの分数。2026年12月6日（日）のバス・鉄道で計算。",
      early: "いちばん早く着ける期日前投票所までの分数。月〜土曜のうち最も早い日。",
      after: "期日前投票所か、移動投票所の停車地（徒歩）の早い方。下で選んだ案を使います。",
      sunbus: "投票日の日曜に運休している地域バスが、平日のダイヤで走ったときの分数。",
    },
    legend: ["〜10分", "10〜20", "20〜30", "30〜45", "45〜60", "60分〜"],
    over: "20分を超える所だけ表示", kSite: "期日前投票所", kStation: "投票日の投票所", kStop: "移動投票所の停車地（案）",
    numHead: "数字で見る",
    stats: (m, y) => [
      [fmt(y.pop75) + "人", `75歳以上の住民（${y.year === 2020 ? "2020年国勢調査" : y.year + "年の推計"}）。うち免許のない人は推計 約${fmtK(y.nolic)}人`],
      [`${fmt(y.day_over20)}人`, `投票日、投票所まで20分を超える（${pct(y.day_over20, y.pop75)}）`],
      [`${fmt(y.early_over20)}人`, `期日前投票所まで20分を超える（${pct(y.early_over20, y.pop75)}）`],
      [`${m.sunday.local_routes - m.sunday.local_running} / ${m.sunday.local_routes}`, "地域バスのうち、投票日の日曜に走らない路線"],
    ],
    planHead: "移動期日前投票所の案", planPick: "重視すること",
    planIntro: "投票箱を積んだ車が、3日間で12か所を回ります。停車地は既存の投票所（集会所や学校）なので、そのまま告示に書けます。",
    pRural: "市街化区域の外（集落や山間部）", pTime: "短くなる時間の合計", pReach: "徒歩15分で届く人数",
    planDesc: {
      rural: "市街化区域の外に住む人の、短くなる時間の合計が最も大きくなる停車地。お知らせの文案はこの案です。",
      time: "全員の、短くなる時間（人×分）の合計が最も大きくなる停車地。遠い所から順に選ばれます。",
      reach: "20分を超える人のうち、停車地まで徒歩15分以内になる人数が最も多くなる停車地。",
    },
    cmpHead: ["期日前投票所まで45分超の75歳以上", "今", "案の後"], cmpYear: y => `（${y}年の人口）`, cmpRows: ["全体", "市街化区域の外", "免許のない人（推計）"],
    thWhen: "日時と場所", thServed: "届く人数（2020年）", served: n => `${fmt(n)}人`, before: m => `今は中央値 ${m}分`,
    drive: d => `前の場所から車で約${d}分`,
    noticeHead: "告示・お知らせの文案（やさしい日本語）", copy: "文案をコピー", copied: "コピーしました。",
    methodHead: "データと方法",
    resDay: "投票日（日曜）", resEarly: "期日前投票", resMobile: "移動投票所（この案）", resPeople: y => `このメッシュの75歳以上（${y}年）`,
    resTyp: (dep, typ) => `最短は ${hhmm(dep)}ごろ出発。待ち時間を含めると、ふつうは約${Math.round(typ)}分。`,
    resTypE: typ => `待ち時間を含めると、ふつうは約${Math.round(typ)}分。`,
    resAlt: (alt, name) => `この投票所がなくなると：約${Math.round(alt)}分（${name}）`,
    resSun: v => `日曜も地域バスが走れば：約${Math.round(v)}分`,
    curveHead: "移動投票所は、何か所あれば足りる？", curveAxis: ["停車地の数", "45分超の人"],
    curveRes: (y, v0, v12, floor, need) => `${y}年：停車地なしで ${fmt(v0)}人、12か所で ${fmt(v12)}人。${need ? `減らせる人数の半分までは ${need}か所。` : ""}126の投票所すべてに止めても ${fmt(floor)}人は45分を超えたままです。停車地まで歩けない人には、送迎や郵便等投票など別の方法が要ります。この曲線は、45分以内になる人が最も多い停車地を1か所ずつ選んだ場合です。上の案は重視することが違うため、12か所でも人数が違います。`,
    curveIntro: "停車地を1か所ずつ増やしたとき、期日前投票所まで45分を超える75歳以上が何人残るか。選んだ年の人口で計算します。",
    closeHead: "投票所をなくすと、だれが遠くなる？", closeIntro: "投票所を統合・廃止したとき、その投票区の人はほかの投票所へ移ります。投票所を選ぶか、地図の投票所をクリックしてください。",
    closePick: "なくす投票所",
    closeNone: "（選ばない）", closeOpt: (name, id, n) => `${name}（第${id}区・新たに20分を超える人 ${fmt(n)}人）`,
    closeRes: (r, y) => `<div class="card note"><div class="place">${esc(r.name)}（第${r.id}投票区）をなくした場合・${y}年の人口</div><dl>
      <dt>この投票区で、投票日に20分を超える75歳以上</dt><dd><span class="big">${fmt(r.before)}人 → ${fmt(r.after)}人</span>（投票区の75歳以上 ${fmt(r.pop)}人）</dd>
      <dt>新たに20分を超える人</dt><dd><span class="big">${fmt(r.pushed)}人</span>（免許のない人 推計 約${fmt(r.pushedN)}人）</dd>
      <dt>多くの人の移り先</dt><dd>${esc(r.moved || "–")}　ふえる時間は中央値で約${Math.round(r.extra)}分</dd></dl>
      <div class="why">投票区の人は別の投票所へ移るとして計算（今より早く着けることはないとして数えます。共通投票所を使っている人は変わりません）。地図の太線がこの投票区です。 <button type="button" class="linkbtn" id="closeClear">元に戻す</button></div></div>`,
    closeBtn: "この投票所をなくすと？",
    min: v => `約${Math.round(v)}分`, mode: { w: "徒歩", b: "公共交通と徒歩" },
    yourStation: (n, d) => `${n}（第${d}投票区）`, common: n => `共通投票所の${n}の方が早く着きます。`,
    hours: h => `開設 ${h}、推定`,
    mobileHit: (s, k, w) => `<span class="hit">${esc(s.day)} ${esc(s.time)}</span> ${esc(s.place)}（停車地${k}、徒歩約${w}分）`,
    mobileMiss: "この案では、徒歩15分以内に停車地がありません。",
    people: (p, nl) => `${fmt(p)}人（免許のない人 推計 約${fmt(nl)}人）`,
    cellNote: "250 mメッシュの中心から計算した目安です。",
    tipMin: v => `約${Math.round(v)}分`, tipPeople: p => `75歳以上 ${fmt(p)}人`,
    stopPop: (s, k) => `<b>停車地${k}：${esc(s.place)}</b><br>${esc(s.day)} ${esc(s.time)}<br>${esc(s.address)}<br>徒歩15分以内の75歳以上 ${fmt(s.served_75)}人`,
    sitePop: s => `<b>期日前投票所：${esc(s[0])}</b><br>${esc(s[1])}<br>開設 ${esc(s[2])}（推定）`,
    stationPop: s => s[0] ? `<b>${esc(s[1])}</b><br>第${s[0]}投票区の投票所<br>${esc(s[2])}<br><button type="button" class="linkbtn closeBtn" data-id="${s[0]}">この投票所をなくすと？</button>` : `<b>${esc(s[1])}</b><br>共通投票所（市内のどの投票区の人も投票日に使えます）<br>${esc(s[2])}`,
    noticeTitle: "【移動期日前投票所のお知らせ（案）】", noticeLead: "投票所を乗せた車が、近くの場所に来ます。",
    noticeTail: ["・投票所入場券がなくても投票できます。", "・期日前投票の宣誓書は、その場で書けます。", "・日付は告示で決まります。"],
    dayLabel: d => d,
    method: (m) => `
      <p><b>移動の計算</b>　歩く速さは毎秒0.8 m（75歳以上を想定）、道のりは直線距離の1.3倍。バス停・駅までは1 kmまで歩き、300 m以内の停留所の間は歩いて乗り換えます。9時から16時まで5分ごとに家を出る場合を調べ（Connection Scan Algorithm）、いちばん早く着く便の分数を「分数」、待ち時間を含めた中央値を「ふつうの分数」としました。</p>
      <p><b>バスと鉄道</b>　豊田市の GTFS（とよたおいでんバス、地域バス）。投票日は2026年12月6日（日）、期日前は11月30日（月）〜12月5日（土）のダイヤで、期日前はいちばん早い日の分数です。名鉄三河線・豊田線と愛知環状鉄道は時刻表のオープンデータがないため、運行間隔からの近似ダイヤです。名鉄バスは入っていないので、その沿線では時間が長めに出ます。</p>
      <p><b>人と場所</b>　2020年国勢調査の250 mメッシュ（75歳以上人口）。2025〜2050年は国土数値情報「250 mメッシュ別将来推計人口（R6）」の75歳以上。メッシュの中心を住まいとみなします。投票区と投票所は豊田市のオープンデータ（BODIK）で、メッシュの投票区は町丁の境界（e-Stat）から決めました。共通投票所（Ｔ－ＦＡＣＥ Ａ館）は投票日にだれでも使えるものとしました。期日前投票所13か所の開設時間は推定です。選挙ごとに告示で確かめてください。</p>
      <p><b>免許のない人（推計）</b>　免許の統計は都道府県別しかないため、愛知県の年齢別の保有率（75〜79歳 ${Math.round(m.licence.bands["75-79"] * 100)}%、80〜84歳 ${Math.round(m.licence.bands["80-84"] * 100)}%、85歳以上 ${Math.round(m.licence.bands["85+"] * 100)}%。警察庁「運転免許統計」2025年末、愛知県「あいちの人口」）を、メッシュの年齢別人口に掛けました。2020年は全体の${(m.licence.share_without * 100).toFixed(1)}%です。免許がなくても家族の車に乗れる人もいます。</p>
      <p><b>移動投票所の案</b>　候補は投票所126か所。停車地まで徒歩15分以内の人は、期日前投票所と停車地の早い方で投票するとして、3つの基準で12か所を1か所ずつ選びました（貪欲法）。3日×4か所への分け方は、すべての組み合わせのうち車の移動が最も短いものです。市街化区域は PLATEAU 都市計画決定情報（区域区分）。</p>
      <p><b>何か所あれば</b>　45分を超える人を最も減らす停車地を1か所ずつ足したときの残りの人数です。</p>
      <p><b>投票所をなくすと</b>　その投票区の人は、ほかの投票所のうち最も早く着ける所へ移るとして計算しました。ただし、今より早く着けることはないとして数えます（移り先は市が決めるため）。共通投票所を使っている人は変わりません。</p>
      <p><b>日曜もバスが走ったら</b>　投票日の日曜に運休している地域バス ${m.sunday.scenario_routes_added}路線に、その週で便数の多い平日のダイヤを当てはめました。</p>
      <p><b>20分という目安</b>　2017年衆院選の調査を分析した研究（畑農・竹下 2024『公共選択』81号）では、投票所までの時間が20分までは当日の投票を下げる効果がはっきりあり、20分を超えると効果は限られていました。期日前投票所にも同じ目安を使っています。</p>
      <p><b>作り直せる処理</b>　すべての数字は、<a href="https://github.com/praveensaharan/todoku-ippyo/tree/main/pipeline">pipeline/</a> の Python でオープンデータから作り直せます。最初の版との比べ方は <a href="https://github.com/praveensaharan/todoku-ippyo/blob/main/pipeline/VALIDATION.md">VALIDATION.md</a>。</p>
      <p><b>出典</b>　豊田市 投票所一覧・投票区町別選挙人名簿登録者数（BODIK、CC BY 4.0）、GTFSデータリポジトリ（豊田市）、総務省統計局 e-Stat（国勢調査、境界）、国土数値情報（将来推計人口、鉄道）、国土交通省 PLATEAU（都市計画決定情報）、警察庁、愛知県、国土地理院（地図・住所検索）。</p>
      <p><b>ダウンロード（CSV）</b>　<a href="download/access_by_district.csv">投票区別の集計</a>、<a href="download/years.csv">年ごとの数字</a>、<a href="download/closure_by_station.csv">投票所をなくした場合</a>、<a href="download/stops_curve.csv">停車地の数と残る人</a>、<a href="download/mobile_plan_rural.csv">案（市街化区域の外）</a>、<a href="download/mobile_plan_time.csv">案（時間）</a>、<a href="download/mobile_plan_reach.csv">案（人数）</a>、<a href="download/licence_estimate.csv">免許の推計</a>、<a href="download/bus_sunday.csv">日曜に走るバス路線</a></p>`,
    foot: "アーバンデータチャレンジ2026 応募作品。データはそれぞれの出典のライセンスに従います。",
    mapLabel: "地図",
  },
  en: {
    title: "Votes Within Reach: map", home: "Votes Within Reach", tagline: "How long Toyota residents aged 75+ without a car take to reach the polls, and where a mobile polling station should stop.",
    official: "Not official city information. Check each election's polling places and times in the election board's own notices.",
    checkHead: "Check an address", checkBtn: "Check", clickHint: "You can also click the map. The address you type goes to the GSI address search and is not kept by this site.", address: "Address",
    placeholder: "Japanese address, e.g. 豊田市足助町", searching: "Searching.", notFound: "Not found. Try a different town or block name, in Japanese.",
    outside: "This looks outside Toyota City.", noCell: "No 250 m census cell with residents aged 75+ within 800 m of this point. Add the block number to look nearer home.",
    nearCell: d => `No residents aged 75+ in this point's own cell, so the nearest one, about ${d} m away, is shown.`,
    viewHead: "What the map shows", vDay: "Election day (Sun)", vEarly: "Early voting", vAfter: "With mobile stops", vSun: "If Sunday buses ran",
    yearHead: "Population year",
    yearNote: y => y === 2020 ? "Residents aged 75+ in the 2020 census." : `Projected residents aged 75+ in ${y} (National Land Numerical Information, 250 m mesh projections R6). Minutes use today's timetables.`,
    viewNote: {
      day: "Minutes to your own polling station (or the common one), by the Sunday 6 Dec 2026 bus and rail service.",
      early: "Minutes to the quickest early-voting site, on the best day from Monday to Saturday.",
      after: "The quicker of an early-voting site and a walk to a mobile-station stop, for the plan picked below.",
      sunbus: "Election-day minutes if the local bus routes that stop on Sundays ran on their weekday timetable.",
    },
    legend: ["<10", "10–20", "20–30", "30–45", "45–60", "60+"],
    over: "Show only places over 20 minutes", kSite: "Early-voting site", kStation: "Election-day station", kStop: "Mobile-station stop (plan)",
    numHead: "The numbers",
    stats: (m, y) => [
      [fmt(y.pop75), `residents aged 75+ (${y.year === 2020 ? "2020 census" : "projection for " + y.year}); about ${fmtK(y.nolic)} without a licence (estimate)`],
      [fmt(y.day_over20), `more than 20 minutes from their polling station on election day (${pct(y.day_over20, y.pop75)})`],
      [fmt(y.early_over20), `more than 20 minutes from any early-voting site (${pct(y.early_over20, y.pop75)})`],
      [`${m.sunday.local_routes - m.sunday.local_running} of ${m.sunday.local_routes}`, "local bus routes that do not run on a Sunday, which is election day"],
    ],
    planHead: "A plan for the mobile early-voting station", planPick: "Optimise for",
    planIntro: "A car with a ballot box visits 12 places over 3 days. Every stop is an existing polling place (a hall or a school), so it can go straight into the official notice.",
    pRural: "Residents outside the urbanisation area", pTime: "Total minutes saved", pReach: "People brought within a 15-minute walk",
    planDesc: {
      rural: "Stops that save the most minutes for residents outside the urbanisation area (hamlets and hills). The notice draft uses this plan.",
      time: "Stops that save the most person-minutes overall. It picks the farthest places first.",
      reach: "Stops that bring the most people now over 20 minutes within a 15-minute walk.",
    },
    cmpHead: ["Aged 75+ over 45 min from early voting", "Now", "With plan"], cmpYear: y => ` (${y} population)`, cmpRows: ["All", "Outside the urbanisation area", "Without a licence (estimate)"],
    thWhen: "When and where", thServed: "In reach (2020)", served: n => fmt(n), before: m => `median now ${m} min`,
    drive: d => `about ${d} min drive from the last stop`,
    noticeHead: "Draft notice for residents (plain Japanese)", copy: "Copy the Japanese text", copied: "Copied.",
    methodHead: "Data and method",
    resDay: "Election day (Sun)", resEarly: "Early voting", resMobile: "Mobile station (this plan)", resPeople: y => `Aged 75+ in this cell (${y})`,
    resTyp: (dep, typ) => `Fastest when leaving around ${hhmm(dep)}. Counting the wait, usually about ${Math.round(typ)} min.`,
    resTypE: typ => `Counting the wait, usually about ${Math.round(typ)} min.`,
    resAlt: (alt, name) => `If this station closed: about ${Math.round(alt)} min (${name})`,
    resSun: v => `If local buses ran on Sunday: about ${Math.round(v)} min`,
    curveHead: "How many mobile stops are enough?", curveAxis: ["Stops", "Over 45 min"],
    curveRes: (y, v0, v12, floor, need) => `${y}: ${fmt(v0)} people with no stops, ${fmt(v12)} with 12.${need ? ` Half of the possible reduction takes ${need} stops.` : ""} Even stopping at all 126 polling stations leaves ${fmt(floor)} over 45 minutes: they cannot walk to any stop and need lifts or postal voting. The curve adds, one at a time, the stop that brings the most people within 45 minutes; the plans above weigh other things, so their 12-stop figures differ.`,
    closeNone: "(none)", closeOpt: (name, id, n) => `${name} (district ${id}; ${fmt(n)} pushed over 20 min)`,
    closeRes: (r, y) => `<div class="card note"><div class="place">If ${esc(r.name)} (district ${r.id}) closed, ${y} population</div><dl>
      <dt>Aged 75+ in this district over 20 min on election day</dt><dd><span class="big">${fmt(r.before)} → ${fmt(r.after)}</span> (of ${fmt(r.pop)} aged 75+)</dd>
      <dt>Newly over 20 minutes</dt><dd><span class="big">${fmt(r.pushed)}</span> (about ${fmt(r.pushedN)} without a licence, estimate)</dd>
      <dt>Where most would vote instead</dt><dd>${esc(r.moved || "–")}; median extra time about ${Math.round(r.extra)} min</dd></dl>
      <div class="why">Voters move to another station; nobody is counted as getting there faster than today, and those who already use the common station are not affected. The thick outline on the map is this district. <button type="button" class="linkbtn" id="closeClear">Reset</button></div></div>`,
    curveIntro: "Add stops one at a time: how many people aged 75+ are still more than 45 minutes from early voting? Uses the population of the chosen year.",
    closeHead: "Close a polling station: who ends up farther away?", closeIntro: "When stations are merged or closed, their voters move to another one. Pick a station, or click one on the map.",
    closePick: "Station to close",
    closeBtn: "What if this station closed?",
    min: v => `about ${Math.round(v)} min`, mode: { w: "on foot", b: "public transport and walking" },
    yourStation: (n, d) => `${n} (district ${d})`, common: n => `The common polling station at ${n} is quicker.`,
    hours: h => `open ${h}, estimated`,
    mobileHit: (s, k, w) => `<span class="hit">${esc(dayEn(s.day))}, ${esc(s.time.replace("〜", "–"))}</span> ${esc(s.place)} (stop ${k}, about ${w} min walk)`,
    mobileMiss: "No stop in this plan within a 15-minute walk.",
    people: (p, nl) => `${fmt(p)} (about ${fmt(nl)} without a licence, estimate)`,
    cellNote: "A guide, computed from the centre of the 250 m census cell.",
    tipMin: v => `about ${Math.round(v)} min`, tipPeople: p => `${fmt(p)} aged 75+`,
    stopPop: (s, k) => `<b>Stop ${k}: ${esc(s.place)}</b><br>${esc(dayEn(s.day))}, ${esc(s.time.replace("〜", "–"))}<br>${esc(s.address)}<br>${fmt(s.served_75)} aged 75+ within a 15-minute walk`,
    sitePop: s => `<b>Early-voting site: ${esc(s[0])}</b><br>${esc(s[1])}<br>open ${esc(s[2])} (estimated)`,
    stationPop: s => s[0] ? `<b>${esc(s[1])}</b><br>Polling station, district ${s[0]}<br>${esc(s[2])}<br><button type="button" class="linkbtn closeBtn" data-id="${s[0]}">What if this station closed?</button>` : `<b>${esc(s[1])}</b><br>Common polling station: any voter in the city may use it on election day<br>${esc(s[2])}`,
    noticeTitle: "【移動期日前投票所のお知らせ（案）】", noticeLead: "投票所を乗せた車が、近くの場所に来ます。",
    noticeTail: ["・投票所入場券がなくても投票できます。", "・期日前投票の宣誓書は、その場で書けます。", "・日付は告示で決まります。"],
    dayLabel: d => dayEn(d),
    method: (m) => `
      <p><b>Travel times</b>: walking at 0.8 m/s (a pace for people aged 75+), over 1.3 times the straight-line distance. People walk up to 1 km to a stop or station and change between stops up to 300 m apart on foot. Departures from home every 5 minutes, 9:00–16:00, are scanned (Connection Scan Algorithm): the fastest trip gives the minutes; the median with waiting gives the "usual" minutes.</p>
      <p><b>Buses and rail</b>: Toyota City's GTFS feeds (Toyota Oiden Bus and the local community buses), for Sunday 6 Dec 2026 and for Mon 30 Nov to Sat 5 Dec; early voting takes the best day. The Meitetsu Mikawa and Toyota lines and the Aichi Loop Line publish no open timetable, so they run on one generated from their headways. Meitetsu buses are missing, so times along their routes are too long.</p>
      <p><b>People and places</b>: 2020 census, 250 m mesh, residents aged 75+. 2025–2050: the National Land Numerical Information 250 m mesh projections (R6). Each cell's centre stands in for its residents. Districts and stations come from the city's open data (BODIK); each cell's district follows from its town (e-Stat boundaries). The common polling station (T-FACE A) is open to every voter on election day. Opening hours of the 13 early-voting sites are estimated.</p>
      <p><b>Without a licence (estimate)</b>: licence counts exist only by prefecture, so Aichi's share by age is applied to each cell's residents by age: ${Math.round(m.licence.bands["75-79"] * 100)}% hold one at 75–79, ${Math.round(m.licence.bands["80-84"] * 100)}% at 80–84 and ${Math.round(m.licence.bands["85+"] * 100)}% at 85+ (National Police Agency, end of 2025; Aichi Prefecture). In 2020 that leaves ${(m.licence.share_without * 100).toFixed(1)}% without one. Some can still get a lift.</p>
      <p><b>The mobile-station plan</b>: candidates are the 126 polling stations. Residents within a 15-minute walk of a stop vote at the quicker of the stop and an early-voting site. Twelve stops are picked one at a time (greedy) for each of three goals, then split into 3 days of 4 by trying every split and keeping the shortest drive. The urbanisation area comes from PLATEAU urban-planning data.</p>
      <p><b>How many stops</b>: people still over 45 minutes as stops are added one at a time, each the one that helps most.</p>
      <p><b>If a station closed</b>: its voters move to the quickest other station, but nobody is counted as faster than today (the city assigns the new station). Voters who already use the common station are not affected.</p>
      <p><b>If Sunday buses ran</b>: the ${m.sunday.scenario_routes_added} local routes that stop on Sundays get the busiest weekday timetable of that week.</p>
      <p><b>Why 20 minutes</b>: a study of the 2017 general election (Hatano and Takeshita, 2024, <i>Public Choice Studies</i> 81) found that travel time to the polling station lowers election-day voting up to about 20 minutes, with little further effect beyond that. The map uses the same line for early-voting sites.</p>
      <p><b>Reproducible</b>: every figure is rebuilt from open data by the Python in <a href="https://github.com/praveensaharan/todoku-ippyo/tree/main/pipeline">pipeline/</a>; the comparison with the first version is in <a href="https://github.com/praveensaharan/todoku-ippyo/blob/main/pipeline/VALIDATION.md">VALIDATION.md</a>.</p>
      <p><b>Sources</b>: Toyota City polling places and voters by town (BODIK, CC BY 4.0), the GTFS Data Repository (Toyota City), e-Stat (census, boundaries), National Land Numerical Information (projections, rail), MLIT PLATEAU (urban planning), National Police Agency, Aichi Prefecture, GSI (maps and address search).</p>
      <p><b>Downloads (CSV)</b>: <a href="download/access_by_district.csv">by district</a>, <a href="download/years.csv">by year</a>, <a href="download/closure_by_station.csv">station closures</a>, <a href="download/stops_curve.csv">stops vs. people</a>, <a href="download/mobile_plan_rural.csv">plan: rural</a>, <a href="download/mobile_plan_time.csv">plan: minutes</a>, <a href="download/mobile_plan_reach.csv">plan: reach</a>, <a href="download/licence_estimate.csv">licence estimate</a>, <a href="download/bus_sunday.csv">Sunday bus routes</a>.</p>`,
    foot: "An Urban Data Challenge 2026 entry. Data are under their sources' licences.",
    mapLabel: "Map",
  },
}[LANG];

const nf = new Intl.NumberFormat(LANG === "en" ? "en-US" : "ja-JP");
const fmt = n => n == null ? "–" : nf.format(Math.round(n));
const fmtK = n => nf.format(Math.round(n / 100) * 100);
const pct = (a, b) => `${Math.round(a / b * 100)}%`;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dayEn = d => "Day " + String(d).replace("日目", "");
const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const YEARS = [2020, 2025, 2030, 2035, 2040, 2045, 2050];
// colour tokens may be oklch(); MapLibre parses rgb, so each token is resolved through a 1px canvas
const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const css = n => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"; px.fillStyle = v; px.fillRect(0, 0, 1, 1);
  const [r, g, b] = px.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- page text and the language link ---
document.documentElement.lang = LANG;
document.title = T.title;
document.querySelectorAll("[data-t]").forEach(el => { const v = T[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
const q = document.getElementById("q");
q.placeholder = T.placeholder; q.setAttribute("aria-label", T.address);
document.getElementById("map").setAttribute("aria-label", T.mapLabel);
document.getElementById("foot").textContent = T.foot;
document.getElementById("home").href = document.querySelector(".home-logo").href = LANG === "en" ? "en/" : "./";
const langLink = document.getElementById("lang");
function syncLang() {
  const p = new URLSearchParams(location.search);
  if (LANG === "en") p.delete("lang"); else p.set("lang", "en");
  const s = p.toString();
  langLink.href = (s ? "?" + s : "map.html") + location.hash;
}
langLink.textContent = LANG === "en" ? "日本語" : "English";
langLink.hreflang = LANG === "en" ? "ja" : "en";
syncLang();
function setParam(k, v) { const p = new URLSearchParams(location.search); if (v === "" || v == null) p.delete(k); else p.set(k, v); history.replaceState(null, "", "?" + p + location.hash); syncLang(); }

// --- 250 m mesh codes (JIS X 0410, quarter mesh) ---
function meshBox(c) {
  let lat = +c.slice(0, 2) / 1.5, lon = +c.slice(2, 4) + 100;
  lat += +c[4] * (5 / 60); lon += +c[5] * (7.5 / 60);
  lat += +c[6] * (30 / 3600); lon += +c[7] * (45 / 3600);
  let dl = 30 / 3600, dn = 45 / 3600;
  for (const d of c.slice(8, 10)) { dl /= 2; dn /= 2; const k = +d; if (k === 3 || k === 4) lat += dl; if (k === 2 || k === 4) lon += dn; }
  return [lon, lat, lon + dn, lat + dl];
}
function meshOf(lat, lon) {
  const p = Math.floor(lat * 1.5), u = Math.floor(lon - 100);
  let a = lat * 60 - p * 40, b = (lon - 100 - u) * 60;              // minutes inside the first mesh
  const qd = Math.floor(a / 5), v = Math.floor(b / 7.5); a -= qd * 5; b -= v * 7.5;
  a *= 60; b *= 60;                                                    // seconds inside the second mesh
  const r = Math.floor(a / 30), w = Math.floor(b / 45); a -= r * 30; b -= w * 45;
  const h = (a >= 15 ? 2 : 0) + (b >= 22.5 ? 1 : 0) + 1; a %= 15; b %= 22.5;
  const k = (a >= 7.5 ? 2 : 0) + (b >= 11.25 ? 1 : 0) + 1;
  return `${p}${String(u).padStart(2, "0")}${qd}${v}${r}${w}${h}${k}`;
}
function metres(a, b) {
  const k = Math.PI / 180, s1 = Math.sin((b[1] - a[1]) * k / 2), s2 = Math.sin((b[0] - a[0]) * k / 2);
  return 2 * 6371008.8 * Math.asin(Math.sqrt(s1 * s1 + Math.cos(a[1] * k) * Math.cos(b[1] * k) * s2 * s2));
}

async function getJSON(u) { try { const r = await fetch(u); return r.ok ? r.json() : null; } catch { return null; } }

const initialHash = location.hash;
const map = new maplibregl.Map({
  container: "map",
  style: { version: 8,
    sources: { gsi: { type: "raster", tiles: ["https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 18,
      attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>' } },
    layers: [{ id: "gsi", type: "raster", source: "gsi" }] },
  center: [137.3, 35.13], zoom: 10, hash: true, dragRotate: false, pitchWithRotate: false,
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
map.touchZoomRotate.disableRotation();
const whenStyle = () => new Promise(res => map.isStyleLoaded() ? res() : map.once("style.load", res));
const go = (opts) => reduceMotion ? map.jumpTo(opts) : map.flyTo(opts);

const S = { view: ["day", "early", "after", "sunbus"].includes(params.get("view")) ? params.get("view") : "early",
            plan: ["rural", "time", "reach"].includes(params.get("plan")) ? params.get("plan") : "rural", over: params.get("over") === "1",
            year: YEARS.includes(+params.get("year")) ? +params.get("year") : 2020,
            close: /^\d+$/.test(params.get("close") || "") && +params.get("close") > 0 ? +params.get("close") : null };
let D = null, markers = [], marker = null, picked = null;

const field = () => S.view === "day" ? "day_min" : S.view === "early" ? "early_min" : S.view === "sunbus" ? "sun_min" : "after_" + S.plan;
const closing = () => S.close != null && S.view === "day";
// minutes shown for a cell: with a closed station, its district's voters use their next-best station
const fieldExpr = () => closing()
  ? ["case", ["all", ["==", ["get", "dist"], S.close], ["==", ["get", "day_common"], 0]], ["get", "alt_min"], ["get", field()]]
  : ["get", field()];
const valOf = c => closing() && c.dist === S.close && !c.day_common ? c.alt_min : c[field()];
const popF = () => S.year === 2020 ? "pop75" : "p" + S.year;
const popOf = c => +(c[popF()] || 0);
const yearRow = () => D.years.years.find(r => r.year === S.year);
const ramp = e => ["step", ["coalesce", e, 999], css("--m1"), 10, css("--m2"), 20, css("--m3"), 30, css("--m4"), 45, css("--m5"), 60, css("--m6")];

function drawLegend() {
  document.getElementById("legend").innerHTML = T.legend.map((t, i) => `<div><i class="sw${i + 1}"></i><span>${t}</span></div>`).join("");
}
drawLegend();

function applyView() {
  document.getElementById("viewNote").textContent = T.viewNote[S.view];
  document.querySelectorAll('#view input').forEach(i => { i.checked = i.value === S.view; });
  document.getElementById("over").checked = S.over;
  document.getElementById("yearOut").textContent = S.year;
  document.getElementById("year").value = YEARS.indexOf(S.year);
  document.getElementById("yearNote").textContent = T.yearNote(S.year);
  if (!map.getLayer("cells")) return;
  const e = fieldExpr(), has = [">", ["coalesce", ["get", popF()], 0], 0.05];
  map.setPaintProperty("cells", "fill-color", ramp(e));
  map.setFilter("cells", S.over ? ["all", has, [">", ["coalesce", e, 0], 20]] : has);
  const dayish = S.view === "day" || S.view === "sunbus";
  map.setLayoutProperty("sites", "visibility", dayish ? "none" : "visible");
  map.setLayoutProperty("stations", "visibility", dayish ? "visible" : "none");
  map.setFilter("closeLine", ["==", ["get", "dist"], S.close ?? -1]);
  map.setPaintProperty("route", "line-opacity", S.view === "after" ? 1 : 0.55);
}

function drawPlan() {
  const P = D.plans[S.plan], m = D.meta;
  document.getElementById("plan").value = S.plan;
  document.getElementById("planDesc").textContent = T.planDesc[S.plan];
  const [h0, h1, h2] = T.cmpHead;
  const af = "after_" + S.plan, share = D.years.nolic_share[S.year];
  const sumIf = ok => D.cells.reduce((a, c) => a + (ok(c) ? popOf(c) : 0), 0);
  const yr = yearRow() || {}, has = k => yr[k] != null;
  const all0 = has("early_over45") ? yr.early_over45 : sumIf(c => c.early_min > 45);
  const all1 = has(af + "_over45") ? yr[af + "_over45"] : sumIf(c => c[af] > 45);
  const nl0 = has("nolic_early_over45") ? yr.nolic_early_over45 : all0 * share;
  const nl1 = has("nolic_" + af + "_over45") ? yr["nolic_" + af + "_over45"] : all1 * share;
  const rows = [[all0, all1], [sumIf(c => !c.urban && c.early_min > 45), sumIf(c => !c.urban && c[af] > 45)], [nl0, nl1]];
  document.getElementById("compare").innerHTML = `<thead><tr><th>${h0}${T.cmpYear(S.year)}</th><th>${h1}</th><th>${h2}</th></tr></thead><tbody>` +
    rows.map(([a, b], i) => `<tr><td>${T.cmpRows[i]}</td><td>${fmt(a)}</td><td><b>${fmt(b)}</b></td></tr>`).join("") + "</tbody>";
  const tb = document.getElementById("stops"); tb.innerHTML = "";
  let lastDay = null;
  P.stops.forEach((s, k) => {
    if (s.day !== lastDay) { lastDay = s.day; const d = document.createElement("tr"); d.className = "day"; d.innerHTML = `<td colspan="3">${esc(T.dayLabel(s.day))}</td>`; tb.appendChild(d); }
    const tr = document.createElement("tr"); tr.className = "r"; tr.tabIndex = 0; tr.dataset.k = k;
    tr.innerHTML = `<td><span class="badge">${k + 1}</span></td><td>${esc(LANG === "en" ? s.time.replace("〜", "–") : s.time)}　${esc(s.place)}
      <small>${s.median_before_min != null ? esc(T.before(s.median_before_min)) : ""}${s.drive_from_previous_min != null ? (LANG === "en" ? "; " : "、") + esc(T.drive(Math.round(s.drive_from_previous_min))) : ""}</small></td>
      <td class="n">${T.served(s.served_75)}</td>`;
    const open = () => focusStop(k);
    tr.onclick = open; tr.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
    tb.appendChild(tr);
  });
  // notice draft
  const lines = [T.noticeTitle, T.noticeLead, ""];
  let day = null;
  P.stops.forEach(s => { if (s.day !== day) { day = s.day; lines.push(`■ ${s.day}`); } lines.push(`　${s.time}　${s.place}（${s.address}）`); });
  lines.push("", ...T.noticeTail);
  document.getElementById("notice").textContent = lines.join("\n");
  // map: pins and the day routes
  markers.forEach(x => x.remove()); markers = [];
  P.stops.forEach((s, k) => {
    const el = document.createElement("button");
    el.type = "button"; el.className = "stop-pin"; el.textContent = k + 1; el.setAttribute("aria-pressed", "false");
    el.setAttribute("aria-label", LANG === "en" ? `Stop ${k + 1}: ${s.place}, ${dayEn(s.day)} ${s.time}` : `停車地${k + 1}：${s.place}、${s.day} ${s.time}`);
    el.onclick = e => { e.stopPropagation(); focusStop(k, false); };
    markers.push(new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(map));
  });
  if (map.getSource("route")) {
    const byDay = {}; P.stops.forEach(s => (byDay[s.day] ||= []).push([s.lon, s.lat]));
    map.getSource("route").setData({ type: "FeatureCollection", features: Object.values(byDay).map(c => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: c } })) });
  }
  applyView();
  if (picked) detail(picked.cell, picked.pt, picked.title, false, picked.away);
}

let popup = null;
function focusStop(k, fly = true) {
  const s = D.plans[S.plan].stops[k];
  markers.forEach((m, i) => m.getElement().setAttribute("aria-pressed", String(i === k)));
  if (fly) go({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 13) });
  if (popup) popup.remove();
  popup = new maplibregl.Popup({ offset: 18 }).setLngLat([s.lon, s.lat]).setHTML(T.stopPop(s, k + 1)).addTo(map);
}

function nearestStop(c) {
  const b = meshBox(c.mesh), ctr = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  let best = null;
  D.plans[S.plan].stops.forEach((s, k) => {
    const w = metres(ctr, [s.lon, s.lat]) * D.meta.params.circuity / D.meta.params.walk_ms / 60;
    if (w <= D.meta.params.mobile_walk_min && (!best || w < best.w)) best = { s, k: k + 1, w: Math.round(w) };
  });
  return best;
}

function detail(c, pt, title, move = true, away = 0) {
  picked = { cell: c, pt, title, away };
  const el = document.getElementById("result");
  if (marker) marker.remove();
  marker = new maplibregl.Marker({ color: css("--pick") }).setLngLat(pt).addTo(map);
  if (map.getSource("pick")) map.getSource("pick").setData({ type: "FeatureCollection", features: [cellFeature(c)] });
  const st = D.byDist[c.dist], common = D.byDist[0], site = D.sites[c.early_site];
  const hit = nearestStop(c);
  const after = c["after_" + S.plan];
  const alt = D.byDist[c.alt_st], pop = popOf(c);
  el.innerHTML = `<div class="card note">${title ? `<div class="place">${esc(title)}</div>` : ""}
    <dl>
      <dt>${T.resDay}</dt><dd><span class="big">${T.min(c.day_min)}</span>　${T.mode[c.day_mode]}<br>
        ${c.day_common && common ? esc(T.common(common[1])) : st ? esc(T.yourStation(st[1], st[0])) : ""}
        ${c.day_mode === "b" && c.day_typ > c.day_min + 1 ? `<span class="alt">${esc(T.resTyp(c.day_dep, c.day_typ))}</span>` : ""}
        ${!c.day_common && alt ? `<span class="alt">${esc(T.resAlt(c.alt_min, alt[1]))}</span>` : ""}
        ${c.sun_min < c.day_min - 0.5 ? `<span class="alt">${esc(T.resSun(c.sun_min))}</span>` : ""}</dd>
      <dt>${T.resEarly}</dt><dd><span class="big">${T.min(c.early_min)}</span><br>${site ? (LANG === "en" ? `${esc(site[0])} (${esc(T.hours(site[2]))})` : `${esc(site[0])}（${esc(T.hours(site[2]))}）`) : ""}
        ${c.early_typ > c.early_min + 1 ? `<span class="alt">${esc(T.resTypE(c.early_typ))}</span>` : ""}</dd>
      <dt>${T.resMobile}</dt><dd>${hit ? T.mobileHit(hit.s, hit.k, hit.w) : T.mobileMiss}${hit && after < c.early_min ? `<br><span class="big">${T.min(after)}</span>` : ""}</dd>
      <dt>${T.resPeople(S.year)}</dt><dd>${esc(T.people(pop, pop * D.years.nolic_share[S.year]))}</dd>
    </dl>
    <div class="why">${away ? esc(T.nearCell(away)) + " " : ""}${T.cellNote}</div></div>`;
  if (move && matchMedia("(max-width: 760px)").matches) el.scrollIntoView({ block: "nearest" });
}

function cellFeature(c) {
  const [w, s, e, n] = meshBox(c.mesh);
  return { type: "Feature", properties: c, geometry: { type: "Polygon", coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] } };
}

function checkPoint(lng, lat, title) {
  const b = D.meta.bounds;
  const el = document.getElementById("result");
  if (lng < b[0] - 0.02 || lng > b[2] + 0.02 || lat < b[1] - 0.02 || lat > b[3] + 0.02) { el.innerHTML = `<div class="card">${T.outside}</div>`; return; }
  let c = D.byMesh[meshOf(lat, lng)], away = 0;
  if (!c) {  // the nearest cell with residents aged 75+, within 800 m
    let bd = 800;
    for (const x of D.cells) { const bx = meshBox(x.mesh), d = metres([lng, lat], [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2]); if (d < bd) { bd = d; c = x; } }
    away = Math.round(bd / 50) * 50;
  }
  if (!c) { if (marker) marker.remove(); el.innerHTML = `<div class="card">${title ? `<div class="place">${esc(title)}</div>` : ""}${T.noCell}</div>`; return; }
  detail(c, [lng, lat], title, true, away);
}

document.getElementById("search").onsubmit = async e => {
  e.preventDefault();
  const v = q.value.trim(); if (!v || !D) return;
  const el = document.getElementById("result");
  el.innerHTML = `<div class="card">${T.searching}</div>`;
  const query = /豊田市/.test(v) ? (/愛知県/.test(v) ? v : "愛知県" + v) : "愛知県豊田市" + v;
  const r = await getJSON("https://msearch.gsi.go.jp/address-search/AddressSearch?q=" + encodeURIComponent(query));
  const b = D.meta.bounds;
  const hit = (r || []).find(x => { const [lo, la] = x.geometry.coordinates; return lo >= b[0] - .02 && lo <= b[2] + .02 && la >= b[1] - .02 && la <= b[3] + .02; });
  if (!hit) { el.innerHTML = `<div class="card">${T.notFound}</div>`; return; }
  const [lo, la] = hit.geometry.coordinates;
  go({ center: [lo, la], zoom: 14 });
  checkPoint(lo, la, hit.properties.title);  // the address is not written into the URL
};

document.querySelectorAll('#view input').forEach(i => i.onchange = () => {
  S.view = i.value; setParam("view", S.view);
  if (S.view !== "day" && S.close != null) setClose(null); else { applyView(); drawClose(); }
});
document.getElementById("year").oninput = e => {
  S.year = YEARS[+e.target.value] || 2020; setParam("year", S.year);
  if (!D) { applyView(); return; }
  drawStats(); drawPlan(); drawCurve(); buildClose(); drawClose();
};
document.getElementById("close").onchange = e => setClose(e.target.value ? +e.target.value : null, true);
document.addEventListener("click", e => {
  const b = e.target.closest(".closeBtn");
  if (b) { setClose(+b.dataset.id, true); if (popup) popup.remove(); document.getElementById("close").scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }); }
  if (e.target.id === "closeClear") setClose(null, false);
});

function drawStats() {
  document.getElementById("stats").innerHTML = T.stats(D.meta, yearRow()).map(([b, s], i) => `<div class="stat${i === 2 ? " plate" : ""}"><b>${b}</b><span>${s}</span></div>`).join("");
}

function drawCurve() {
  const cv = D.years.curve[S.year], v = cv.beyond45, n = v.length - 1, W = 400, H = 170, L = 46, R = 12, Tp = 12, B = 30;
  const ymax = Math.max(...v) * 1.05, x = k => L + (W - L - R) * k / n, y = q => Tp + (H - Tp - B) * (1 - q / ymax);
  const pts = v.map((q, k) => `${x(k).toFixed(1)},${y(q).toFixed(1)}`).join(" ");
  const ticks = [0, Math.round(ymax / 2 / 1000) * 1000, Math.floor(ymax / 1000) * 1000].filter((t, i, a) => a.indexOf(t) === i);
  document.getElementById("curve").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T.curveHead)}">
    ${ticks.map(t => `<line class="ax" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 4}" y="${y(t) + 3}" text-anchor="end">${fmt(t)}</text>`).join("")}
    <line class="fl" x1="${L}" x2="${W - R}" y1="${y(cv.floor)}" y2="${y(cv.floor)}"/>
    <polyline class="ln" points="${pts}"/>
    <circle class="pt" cx="${x(12)}" cy="${y(v[12])}" r="4"/><text class="lab" x="${x(12) + 6}" y="${y(v[12]) - 6}">12 → ${fmt(v[12])}</text>
    ${[0, 10, 20, 30].map(k => `<text x="${x(k)}" y="${H - B + 14}" text-anchor="middle">${k}</text>`).join("")}
    <text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${esc(T.curveAxis[0])}</text>
  </svg>`;
  const half = (v[0] + cv.floor) / 2, need = v.findIndex(q => q <= half);
  document.getElementById("curveNote").textContent = T.curveRes(S.year, v[0], v[12], cv.floor, need > 0 ? need : null);
}

function closeStats(sid) {
  const cs = D.cells.filter(c => c.dist === sid);
  let before = 0, after = 0, pushed = 0, pop = 0; const to = {}, ex = [];
  for (const c of cs) {
    const p = popOf(c), nw = c.day_common ? c.day_min : Math.max(c.alt_min, c.day_min);  // never faster than today
    pop += p; if (c.day_min > 20) before += p; if (nw > 20) after += p; if (c.day_min <= 20 && nw > 20) pushed += p;
    if (!c.day_common) { to[c.alt_st] = (to[c.alt_st] || 0) + p; if (p > 0) ex.push([Math.max(0, c.alt_min - c.day_min), p]); }
  }
  ex.sort((a, b) => a[0] - b[0]); let acc = 0, tot = ex.reduce((a, q) => a + q[1], 0), extra = 0;
  for (const [d, w] of ex) { acc += w; if (acc >= tot / 2) { extra = d; break; } }
  const best = Object.keys(to).sort((a, b) => to[b] - to[a])[0];
  return { id: sid, name: D.byDist[sid][1], pop, before, after, pushed, pushedN: pushed * D.years.nolic_share[S.year], moved: best != null ? D.byDist[best][1] : null, extra, cells: cs };
}

function buildClose() {
  const sel = document.getElementById("close");
  const rows = Object.values(D.byDist).filter(s => s[0] !== 0).map(s => [s, closeStats(s[0]).pushed]).sort((a, b) => b[1] - a[1]);
  sel.innerHTML = `<option value="">${esc(T.closeNone)}</option>` + rows.map(([s, n]) => `<option value="${s[0]}">${esc(T.closeOpt(s[1], s[0], n))}</option>`).join("");
  sel.value = S.close ?? "";
}

function drawClose() {
  const box = document.getElementById("closeRes");
  if (S.close == null || !D.byDist[S.close]) { box.innerHTML = ""; return; }
  box.innerHTML = T.closeRes(closeStats(S.close), S.year);
}

function setClose(id, fly) {
  S.close = id && D && D.byDist[id] ? id : null;
  setParam("close", S.close ?? "");
  if (S.close != null && S.view !== "day") { S.view = "day"; setParam("view", "day"); }
  document.getElementById("close").value = S.close ?? "";
  applyView(); drawClose();
  if (S.close != null && fly) {
    const cs = D.cells.filter(c => c.dist === S.close); if (!cs.length) return;
    const b = new maplibregl.LngLatBounds(); cs.forEach(c => { const m = meshBox(c.mesh); b.extend([m[0], m[1]]); b.extend([m[2], m[3]]); });
    map.fitBounds(b, { padding: 60, maxZoom: 14, duration: reduceMotion ? 0 : 800 });
    if (matchMedia("(max-width: 760px)").matches) document.getElementById("map").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }
}
document.getElementById("over").onchange = e => { S.over = e.target.checked; setParam("over", S.over ? "1" : "0"); applyView(); };
document.getElementById("plan").onchange = e => { S.plan = e.target.value; setParam("plan", S.plan); drawPlan(); };
document.getElementById("copy").onclick = async () => {
  const txt = document.getElementById("notice").textContent;
  try { await navigator.clipboard.writeText(txt); document.getElementById("copied").textContent = T.copied; }
  catch { const r = document.createRange(); r.selectNodeContents(document.getElementById("notice")); getSelection().removeAllRanges(); getSelection().addRange(r); }
};
applyView();

Promise.all([getJSON("data/meta.json"), getJSON("data/cells.json"), getJSON("data/stations.json"), getJSON("data/sites.json"), getJSON("data/plans.json"), getJSON("data/years.json"), whenStyle()])
.then(([meta, cellsRaw, stations, sites, plans, years]) => {
  if (!meta || !cellsRaw) { document.getElementById("result").innerHTML = `<div class="card">${T.notFound}</div>`; return; }
  const F = cellsRaw.fields;
  const cells = cellsRaw.rows.map(r => Object.fromEntries(F.map((f, i) => [f, r[i]])));
  D = { meta, cells, sites, plans, years, byMesh: Object.fromEntries(cells.map(c => [c.mesh, c])), byDist: Object.fromEntries(stations.map(s => [s[0], s])) };

  drawStats();
  document.getElementById("method").innerHTML = T.method(meta);
  if (!initialHash) map.fitBounds([[meta.bounds[0], meta.bounds[1]], [meta.bounds[2], meta.bounds[3]]], { padding: 24, duration: 0 });

  map.addSource("cells", { type: "geojson", data: { type: "FeatureCollection", features: cells.map(cellFeature) } });
  map.addLayer({ id: "cells", type: "fill", source: "cells", paint: { "fill-color": ramp(fieldExpr()), "fill-opacity": 0.82 } });
  map.addLayer({ id: "closeLine", type: "line", source: "cells", filter: ["==", ["get", "dist"], -1], paint: { "line-color": css("--color-ink"), "line-width": 2.5 } });
  map.addSource("pick", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "pick", type: "line", source: "pick", paint: { "line-color": css("--pick"), "line-width": 3 } });
  map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": css("--color-ink"), "line-width": 2, "line-dasharray": [2, 1.5] } });
  map.addSource("stations", { type: "geojson", data: { type: "FeatureCollection", features: stations.map(s => ({ type: "Feature", properties: { i: s[0] }, geometry: { type: "Point", coordinates: [s[4], s[3]] } })) } });
  map.addLayer({ id: "stations", type: "circle", source: "stations",
    paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 3, 14, 6], "circle-color": css("--station"), "circle-stroke-color": css("--station-edge"), "circle-stroke-width": 1.5 } });
  map.addSource("sites", { type: "geojson", data: { type: "FeatureCollection", features: sites.map((s, i) => ({ type: "Feature", properties: { i }, geometry: { type: "Point", coordinates: [s[4], s[3]] } })) } });
  map.addLayer({ id: "sites", type: "circle", source: "sites",
    paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 5, 14, 9], "circle-color": css("--site"), "circle-stroke-color": css("--halo"), "circle-stroke-width": 2 } });

  // hover: minutes and people in a cell
  const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });
  map.on("mousemove", "cells", e => {
    const p = e.features[0].properties, v = valOf(p);
    map.getCanvas().style.cursor = "pointer";
    tip.setLngLat(e.lngLat).setHTML(`<b>${T.tipMin(v)}</b><br>${T.tipPeople(popOf(p))}`).addTo(map);
  });
  map.on("mouseleave", "cells", () => { map.getCanvas().style.cursor = ""; tip.remove(); });
  for (const id of ["sites", "stations"]) {
    map.on("mouseenter", id, () => map.getCanvas().style.cursor = "pointer");
    map.on("mouseleave", id, () => map.getCanvas().style.cursor = "");
  }
  map.on("click", e => {
    tip.remove();
    const f = map.queryRenderedFeatures(e.point, { layers: ["sites", "stations"].filter(l => map.getLayoutProperty(l, "visibility") !== "none") })[0];
    if (f) {
      const html = f.layer.id === "sites" ? T.sitePop(sites[f.properties.i]) : T.stationPop(D.byDist[f.properties.i]);
      if (popup) popup.remove();
      popup = new maplibregl.Popup({ offset: 10 }).setLngLat(f.geometry.coordinates).setHTML(html).addTo(map);
      return;
    }
    checkPoint(e.lngLat.lng, e.lngLat.lat);
  });

  drawPlan(); drawCurve(); buildClose();
  if (S.close != null) {
    setClose(S.close, !initialHash);
    // a shared ?close= link: on a wide screen, bring the result into view in the sidebar (on a phone the map comes first)
    if (S.close != null && !matchMedia("(max-width: 760px)").matches) document.querySelector('[data-t="closeHead"]').scrollIntoView({ block: "start" });
  } else drawClose();
  const q0 = params.get("q");
  if (q0) { q.value = q0; document.getElementById("search").requestSubmit(); }
  const at = (params.get("at") || "").split(",").map(Number);
  if (at.length === 2 && at.every(Number.isFinite)) { map.jumpTo({ center: [at[1], at[0]], zoom: Math.max(map.getZoom(), 14) }); checkPoint(at[1], at[0]); }
});
