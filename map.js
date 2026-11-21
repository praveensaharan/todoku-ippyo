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
    viewHead: "地図に出すもの", vDay: "投票日（日曜）", vEarly: "期日前投票", vAfter: "移動投票所あり",
    viewNote: {
      day: "自分の投票所（または共通投票所）までの分数。2026年12月6日（日）のバス・鉄道で計算。",
      early: "いちばん早く着ける期日前投票所までの分数。月〜土曜のうち最も早い日。",
      after: "期日前投票所か、移動投票所の停車地（徒歩）の早い方。下で選んだ案を使います。",
    },
    legend: ["〜10分", "10〜20", "20〜30", "30〜45", "45〜60", "60分〜"],
    over: "20分を超える所だけ表示", kSite: "期日前投票所", kStation: "投票日の投票所", kStop: "移動投票所の停車地（案）",
    numHead: "数字で見る",
    stats: m => [
      [fmt(m.pop75) + "人", `75歳以上の住民（2020年国勢調査）。うち免許のない人は推計 約${fmtK(m.nolic.all)}人`],
      [`${fmt(m.day.over20)}人`, `投票日、投票所まで20分を超える（${pct(m.day.over20, m.pop75)}）`],
      [`${fmt(m.early.over20)}人`, `期日前投票所まで20分を超える（${pct(m.early.over20, m.pop75)}）`],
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
    cmpHead: ["期日前投票所まで45分超の75歳以上", "今", "案の後"], cmpRows: ["全体", "市街化区域の外", "免許のない人（推計）"],
    thWhen: "日時と場所", thServed: "届く人数", served: n => `${fmt(n)}人`, before: m => `今は中央値 ${m}分`,
    drive: d => `前の場所から車で約${d}分`,
    noticeHead: "告示・お知らせの文案（やさしい日本語）", copy: "文案をコピー", copied: "コピーしました。",
    methodHead: "データと方法",
    resDay: "投票日（日曜）", resEarly: "期日前投票", resMobile: "移動投票所（この案）", resPeople: "このメッシュの75歳以上",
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
    stationPop: s => s[0] ? `<b>${esc(s[1])}</b><br>第${s[0]}投票区の投票所<br>${esc(s[2])}` : `<b>${esc(s[1])}</b><br>共通投票所（市内のどの投票区の人も投票日に使えます）<br>${esc(s[2])}`,
    noticeTitle: "【移動期日前投票所のお知らせ（案）】", noticeLead: "投票所を乗せた車が、近くの場所に来ます。",
    noticeTail: ["・投票所入場券がなくても投票できます。", "・期日前投票の宣誓書は、その場で書けます。", "・日付は告示で決まります。"],
    dayLabel: d => d,
    method: (m) => `
      <p><b>移動の計算</b>　歩く速さは毎秒0.8 m（75歳以上を想定）、道のりは直線距離の1.3倍。バス停までは1 kmまで歩きます。乗り換えは400 m以内の停留所間で、1回2分を足します。家を出る時刻は最も都合のよい時刻とし、8時から17時まで15分ごとの到着で調べました。</p>
      <p><b>バスと鉄道</b>　豊田市の GTFS（とよたおいでんバス、地域バス）。投票日は2026年12月6日（日）、期日前は11月30日（月）〜12月5日（土）のダイヤです。名鉄三河線・豊田線と愛知環状鉄道は時刻表のオープンデータがないため、15分（名鉄）・20分（愛環）間隔の近似ダイヤにしました。名鉄バスは入っていないので、その沿線では時間が長めに出ます。</p>
      <p><b>人と場所</b>　2020年国勢調査の250 mメッシュ（75歳以上人口）。メッシュの中心を住まいとみなします。投票区と投票所は豊田市のオープンデータ（BODIK）。共通投票所（Ｔ－ＦＡＣＥ Ａ館）は投票日にだれでも使えるものとして計算しました。期日前投票所は、市選管の立会人募集ページ（2026年9月15日）に載る13か所で、開設時間は推定です。選挙ごとに告示で確かめてください。</p>
      <p><b>免許のない人（推計）</b>　免許の統計は都道府県別しかないため、愛知県の値を使いました。75歳以上の免許保有者 ${fmt(m.licence.holders)}人（2025年末、警察庁「運転免許統計」）を、75歳以上人口 ${fmt(m.licence.population)}人（2026年10月1日、愛知県「あいちの人口」）で割ると、免許のない人は ${(m.licence.share_without * 100).toFixed(1)}%。これを各メッシュの75歳以上人口に掛けています。年齢で大きく違い、保有率は75〜79歳 ${Math.round(m.licence.bands["75-79"] * 100)}%、80〜84歳 ${Math.round(m.licence.bands["80-84"] * 100)}%、85歳以上 ${Math.round(m.licence.bands["85+"] * 100)}% です。免許がなくても家族の車に乗れる人もいます。</p>
      <p><b>移動投票所の案</b>　候補は期日前投票所から100 m以上離れた投票所118か所。期日前投票所まで20分を超える人のうち、停車地まで徒歩15分以内の人を「届く」としました。3日×4回の12か所を選び、市役所から見た方角で日ごとに分け、日の中は近い順に回ります。市街化区域は都市計画決定GISデータ（区域区分）。</p>
      <p><b>20分という目安</b>　投票所までの時間が投票率を下げる効果は、おおむね20分以内に集中するという研究（畑農・竹下 2024）によります。</p>
      <p><b>出典</b>　豊田市 投票所一覧・投票区町別選挙人名簿登録者数（BODIK、CC BY 4.0）、GTFSデータリポジトリ（豊田市）、総務省統計局 e-Stat、国土数値情報（鉄道）、都市計画決定GISデータ、警察庁、愛知県、国土地理院（地図・住所検索）。</p>
      <p><b>ダウンロード（CSV）</b>　<a href="download/access_by_district.csv">投票区別の集計</a>、<a href="download/mobile_plan_rural.csv">案（市街化区域の外）</a>、<a href="download/mobile_plan_time.csv">案（時間）</a>、<a href="download/mobile_plan_reach.csv">案（人数）</a>、<a href="download/licence_estimate.csv">免許の推計</a>、<a href="download/bus_sunday.csv">日曜に走るバス路線</a></p>`,
    foot: "アーバンデータチャレンジ2026 応募作品 305。データはそれぞれの出典のライセンスに従います。",
    mapLabel: "地図",
  },
  en: {
    title: "Votes Within Reach: map", home: "Votes Within Reach", tagline: "How long Toyota residents aged 75+ without a car take to reach the polls, and where a mobile polling station should stop.",
    official: "Not official city information. Check each election's polling places and times in the election board's own notices.",
    checkHead: "Check an address", checkBtn: "Check", clickHint: "You can also click the map. The address you type goes to the GSI address search and is not kept by this site.", address: "Address",
    placeholder: "Japanese address, e.g. 豊田市足助町", searching: "Searching.", notFound: "Not found. Try a different town or block name, in Japanese.",
    outside: "This looks outside Toyota City.", noCell: "No 250 m census cell with residents aged 75+ within 800 m of this point. Add the block number to look nearer home.",
    nearCell: d => `No residents aged 75+ in this point's own cell, so the nearest one, about ${d} m away, is shown.`,
    viewHead: "What the map shows", vDay: "Election day (Sun)", vEarly: "Early voting", vAfter: "With mobile stops",
    viewNote: {
      day: "Minutes to your own polling station (or the common one), by the Sunday 6 Dec 2026 bus and rail service.",
      early: "Minutes to the quickest early-voting site, on the best day from Monday to Saturday.",
      after: "The quicker of an early-voting site and a walk to a mobile-station stop, for the plan picked below.",
    },
    legend: ["<10", "10–20", "20–30", "30–45", "45–60", "60+"],
    over: "Show only places over 20 minutes", kSite: "Early-voting site", kStation: "Election-day station", kStop: "Mobile-station stop (plan)",
    numHead: "The numbers",
    stats: m => [
      [fmt(m.pop75), `residents aged 75+ (2020 census); about ${fmtK(m.nolic.all)} without a licence (estimate)`],
      [fmt(m.day.over20), `more than 20 minutes from their polling station on election day (${pct(m.day.over20, m.pop75)})`],
      [fmt(m.early.over20), `more than 20 minutes from any early-voting site (${pct(m.early.over20, m.pop75)})`],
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
    cmpHead: ["Aged 75+ over 45 min from early voting", "Now", "With plan"], cmpRows: ["All", "Outside the urbanisation area", "Without a licence (estimate)"],
    thWhen: "When and where", thServed: "In reach", served: n => fmt(n), before: m => `median now ${m} min`,
    drive: d => `about ${d} min drive from the last stop`,
    noticeHead: "Draft notice for residents (plain Japanese)", copy: "Copy the Japanese text", copied: "Copied.",
    methodHead: "Data and method",
    resDay: "Election day (Sun)", resEarly: "Early voting", resMobile: "Mobile station (this plan)", resPeople: "Aged 75+ in this cell",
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
    stationPop: s => s[0] ? `<b>${esc(s[1])}</b><br>Polling station, district ${s[0]}<br>${esc(s[2])}` : `<b>${esc(s[1])}</b><br>Common polling station: any voter in the city may use it on election day<br>${esc(s[2])}`,
    noticeTitle: "【移動期日前投票所のお知らせ（案）】", noticeLead: "投票所を乗せた車が、近くの場所に来ます。",
    noticeTail: ["・投票所入場券がなくても投票できます。", "・期日前投票の宣誓書は、その場で書けます。", "・日付は告示で決まります。"],
    dayLabel: d => dayEn(d),
    method: (m) => `
      <p><b>Travel times</b>: walking at 0.8 m/s (a pace for people aged 75+), over 1.3 times the straight-line distance. People walk up to 1 km to a bus stop. Transfers are between stops up to 400 m apart and add 2 minutes. Each trip leaves home at the best time, for arrivals every 15 minutes from 8:00 to 17:00.</p>
      <p><b>Buses and rail</b>: Toyota City's GTFS feeds (Toyota Oiden Bus and the local community buses), for Sunday 6 Dec 2026 and for Mon 30 Nov to Sat 5 Dec. The Meitetsu Mikawa and Toyota lines and the Aichi Loop Line publish no open timetable, so they run on an approximate one, every 15 minutes (Meitetsu) or 20 (Aichi Loop). Meitetsu buses are missing, so times along their routes are too long.</p>
      <p><b>People and places</b>: 2020 census, 250 m mesh, residents aged 75+; each cell's centre stands in for its residents. Districts and stations come from the city's open data (BODIK). The common polling station (T-FACE A) is open to every voter on election day. The 13 early-voting sites are those listed on the election board's page recruiting site witnesses (15 Sep 2026); opening hours are estimated. Check them against each election's official notice.</p>
      <p><b>Without a licence (estimate)</b>: licence counts exist only by prefecture, so Aichi's figures are used. ${fmt(m.licence.holders)} licence holders aged 75+ (end of 2025, National Police Agency) over ${fmt(m.licence.population)} residents aged 75+ (1 Oct 2026, Aichi Prefecture) leaves ${(m.licence.share_without * 100).toFixed(1)}% without a licence, applied to each cell's 75+ count. It varies a lot with age: ${Math.round(m.licence.bands["75-79"] * 100)}% hold one at 75–79, ${Math.round(m.licence.bands["80-84"] * 100)}% at 80–84 and ${Math.round(m.licence.bands["85+"] * 100)}% at 85+. Some people without a licence can still get a lift.</p>
      <p><b>The mobile-station plan</b>: candidates are the 118 polling places at least 100 m from an early-voting site. A resident now over 20 minutes away is "in reach" of a stop within a 15-minute walk. Twelve stops (3 days × 4 slots) are chosen, split into days by direction from city hall, and visited nearest-first within a day. The urbanisation area (市街化区域) comes from the national urban-planning GIS data.</p>
      <p><b>Why 20 minutes</b>: research on Japanese elections (Hatano and Takeshita, 2024) finds that the effect of travel time on turnout sits mostly within about 20 minutes.</p>
      <p><b>Sources</b>: Toyota City polling places and voters by town (BODIK, CC BY 4.0), the GTFS Data Repository (Toyota City), e-Stat (Statistics Bureau), National Land Numerical Information (rail), urban-planning GIS data, National Police Agency, Aichi Prefecture, GSI (maps and address search).</p>
      <p><b>Downloads (CSV)</b>: <a href="download/access_by_district.csv">by district</a>, <a href="download/mobile_plan_rural.csv">plan: rural</a>, <a href="download/mobile_plan_time.csv">plan: minutes</a>, <a href="download/mobile_plan_reach.csv">plan: reach</a>, <a href="download/licence_estimate.csv">licence estimate</a>, <a href="download/bus_sunday.csv">Sunday bus routes</a>.</p>`,
    foot: "Urban Data Challenge 2026, entry 305. Data are under their sources' licences.",
    mapLabel: "Map",
  },
}[LANG];

const nf = new Intl.NumberFormat(LANG === "en" ? "en-US" : "ja-JP");
const fmt = n => n == null ? "–" : nf.format(Math.round(n));
const fmtK = n => nf.format(Math.round(n / 100) * 100);
const pct = (a, b) => `${Math.round(a / b * 100)}%`;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dayEn = d => "Day " + String(d).replace("日目", "");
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
document.getElementById("home").href = LANG === "en" ? "en/" : "./";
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
function setParam(k, v) { const p = new URLSearchParams(location.search); p.set(k, v); history.replaceState(null, "", "?" + p + location.hash); syncLang(); }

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

const S = { view: ["day", "early", "after"].includes(params.get("view")) ? params.get("view") : "early",
            plan: ["rural", "time", "reach"].includes(params.get("plan")) ? params.get("plan") : "rural", over: params.get("over") === "1" };
let D = null, markers = [], marker = null, picked = null;

const field = () => S.view === "day" ? "day_min" : S.view === "early" ? "early_min" : "after_" + S.plan;
const ramp = f => ["step", ["coalesce", ["get", f], 999], css("--m1"), 10, css("--m2"), 20, css("--m3"), 30, css("--m4"), 45, css("--m5"), 60, css("--m6")];

function drawLegend() {
  document.getElementById("legend").innerHTML = T.legend.map((t, i) => `<div><i class="sw${i + 1}"></i><span>${t}</span></div>`).join("");
}
drawLegend();

function applyView() {
  document.getElementById("viewNote").textContent = T.viewNote[S.view];
  document.querySelectorAll('#view input').forEach(i => { i.checked = i.value === S.view; });
  document.getElementById("over").checked = S.over;
  if (!map.getLayer("cells")) return;
  const f = field();
  map.setPaintProperty("cells", "fill-color", ramp(f));
  map.setFilter("cells", S.over ? [">", ["coalesce", ["get", f], 0], 20] : null);
  map.setLayoutProperty("sites", "visibility", S.view === "day" ? "none" : "visible");
  map.setLayoutProperty("stations", "visibility", S.view === "day" ? "visible" : "none");
  map.setPaintProperty("route", "line-opacity", S.view === "after" ? 1 : 0.55);
}

function drawPlan() {
  const P = D.plans[S.plan], m = D.meta;
  document.getElementById("plan").value = S.plan;
  document.getElementById("planDesc").textContent = T.planDesc[S.plan];
  const [h0, h1, h2] = T.cmpHead;
  const rows = [[m.early.over45, P.beyond45], [m.early.over45_rural, P.beyond45_rural], [m.nolic.early_over45, P.beyond45_nolic]];
  document.getElementById("compare").innerHTML = `<thead><tr><th>${h0}</th><th>${h1}</th><th>${h2}</th></tr></thead><tbody>` +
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
  el.innerHTML = `<div class="card note">${title ? `<div class="place">${esc(title)}</div>` : ""}
    <dl>
      <dt>${T.resDay}</dt><dd><span class="big">${T.min(c.day_min)}</span>　${T.mode[c.day_mode]}<br>
        ${c.day_common && common ? esc(T.common(common[1])) : st ? esc(T.yourStation(st[1], st[0])) : ""}</dd>
      <dt>${T.resEarly}</dt><dd><span class="big">${T.min(c.early_min)}</span><br>${site ? (LANG === "en" ? `${esc(site[0])} (${esc(T.hours(site[2]))})` : `${esc(site[0])}（${esc(T.hours(site[2]))}）`) : ""}</dd>
      <dt>${T.resMobile}</dt><dd>${hit ? T.mobileHit(hit.s, hit.k, hit.w) : T.mobileMiss}${hit && after < c.early_min ? `<br><span class="big">${T.min(after)}</span>` : ""}</dd>
      <dt>${T.resPeople}</dt><dd>${esc(T.people(c.pop75, c.pop75 * D.meta.licence.share_without))}</dd>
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

document.querySelectorAll('#view input').forEach(i => i.onchange = () => { S.view = i.value; setParam("view", S.view); applyView(); });
document.getElementById("over").onchange = e => { S.over = e.target.checked; setParam("over", S.over ? "1" : "0"); applyView(); };
document.getElementById("plan").onchange = e => { S.plan = e.target.value; setParam("plan", S.plan); drawPlan(); };
document.getElementById("copy").onclick = async () => {
  const txt = document.getElementById("notice").textContent;
  try { await navigator.clipboard.writeText(txt); document.getElementById("copied").textContent = T.copied; }
  catch { const r = document.createRange(); r.selectNodeContents(document.getElementById("notice")); getSelection().removeAllRanges(); getSelection().addRange(r); }
};
applyView();

Promise.all([getJSON("data/meta.json"), getJSON("data/cells.json"), getJSON("data/stations.json"), getJSON("data/sites.json"), getJSON("data/plans.json"), whenStyle()])
.then(([meta, cellsRaw, stations, sites, plans]) => {
  if (!meta || !cellsRaw) { document.getElementById("result").innerHTML = `<div class="card">${T.notFound}</div>`; return; }
  const F = cellsRaw.fields;
  const cells = cellsRaw.rows.map(r => Object.fromEntries(F.map((f, i) => [f, r[i]])));
  D = { meta, cells, sites, plans, byMesh: Object.fromEntries(cells.map(c => [c.mesh, c])), byDist: Object.fromEntries(stations.map(s => [s[0], s])) };

  document.getElementById("stats").innerHTML = T.stats(meta).map(([b, s], i) => `<div class="stat${i === 2 ? " plate" : ""}"><b>${b}</b><span>${s}</span></div>`).join("");
  document.getElementById("method").innerHTML = T.method(meta);
  if (!initialHash) map.fitBounds([[meta.bounds[0], meta.bounds[1]], [meta.bounds[2], meta.bounds[3]]], { padding: 24, duration: 0 });

  map.addSource("cells", { type: "geojson", data: { type: "FeatureCollection", features: cells.map(cellFeature) } });
  map.addLayer({ id: "cells", type: "fill", source: "cells", paint: { "fill-color": ramp(field()), "fill-opacity": 0.82 } });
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
    const p = e.features[0].properties, v = p[field()];
    map.getCanvas().style.cursor = "pointer";
    tip.setLngLat(e.lngLat).setHTML(`<b>${T.tipMin(v)}</b><br>${T.tipPeople(p.pop75)}`).addTo(map);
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

  drawPlan();
  const q0 = params.get("q");
  if (q0) { q.value = q0; document.getElementById("search").requestSubmit(); }
  const at = (params.get("at") || "").split(",").map(Number);
  if (at.length === 2 && at.every(Number.isFinite)) { map.jumpTo({ center: [at[1], at[0]], zoom: Math.max(map.getZoom(), 14) }); checkPoint(at[1], at[0]); }
});
