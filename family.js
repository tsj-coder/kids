/* だれが あそぶか（おとうと・おねえちゃん）と、記録の共有。3つのアプリと入口のページで使う共通の部品。
   ・だれが：開くたびに1回えらぶ（sessionStorage）。記録は子どもごとに別の場所（kids2-<アプリ>-<だれ>）へ残す。
   ・いま だれかは、丸い顔の絵（face/<だれ>.webp、art/face.py で作る）で見せる。押すと えらび直せる。
   ・共有：Firebase の Firestore。つなぎ先と合言葉はこのファイルに書かない（公開ページなので）。端末で1回だけ
     「…/kids/#k=プロジェクトID.合言葉」を開くか、「きろくの きょうゆう」に貼ると、その端末に残る。
   ・1つの文書 tsuri/<合言葉> に、端末ごとの欄 k_<端末> を持つ。自分の欄だけを書くので、同時に遊んでも消し合わない。
     かずの★は多いほう、もじの★と 実績の印（ach。もらった実績 g-…、Sランクの魚 s-…）はどちらかにあれば○、魚の数は足し算。まず端末に保存し、裏で送る。
   ・おねがいコイン（coin。毎日の分）：日ごとにもらった数は、端末ごとに別々に持ち、読むときに足す（ほかの端末の分を自分の記録に混ぜない）。お願い（ask）と買い物（buy）は番号で合わせ、
     お願いは進んだほうの状態をとる。大人が決めること（set）は新しいほうをとる。残りの計算は coin.js。
   ・はこにわ（niwa）：もらった数・使った数・とった数・箱のもとは 端末ごとに別々に持ち、置いた物・はたけ・キャラクターは新しいほう、作り方・家・箱・おくりものを開けた印は どちらかにあれば○。計算は はこにわ/kura.js。
   ・data-adult を付けて読みこむと、「だれが あそぶ？」を出さない（大人用の画面）。
   ・読み書きできるのは合言葉を知っている端末だけ（さかなつり/firestore.rules）。 */
window.Family = (() => {
  const BASE = new URL(".", document.currentScript.src).href, ADULT = !!document.currentScript.dataset && "adult" in document.currentScript.dataset;
  const KIDS = { oto: { name: "おとうと", age: 3, pic: "kazu/img/chara-wave.webp" }, ane: { name: "おねえちゃん", age: 6, pic: "moji/img/chara-wave.webp" } };
  const WHO = Object.keys(KIDS), APPS = ["kazu", "moji", "tsuri", "ach", "coin", "ask", "buy", "niwa"], AGES = [3, 6], SK = "kids2-sync", MK = "kids2-moved";
  const get = (k, d = null) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const keyOf = (app, w) => `kids2-${app}-${w}`;
  const uid = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join("");
  const int = v => Math.min(99999, Math.max(0, Math.floor(+v) || 0));
  let who = null; try { who = sessionStorage.getItem("kids-who"); } catch (e) {} if (!KIDS[who]) who = null;
  const blank = (w, old) => ({ age: KIDS[w].age, 3: { got: {}, seen: {} }, 6: { got: {}, seen: {} }, ...old });

  /* ---- 前の記録（子どもで分けていなかったころ）を引きつぐ。前の記録そのものは消さない ---- */
  const moved = get(MK, {});
  if (!moved.base) {
    const k = get("kazublock-v1", {}), t = get("kids-tsuri-v1");
    WHO.forEach(w => { const a = KIDS[w].age;
      const s = Object.fromEntries(Object.entries(k).filter(([id]) => id.startsWith(a + "-"))); if (Object.keys(s).length && !get(keyOf("kazu", w))) put(keyOf("kazu", w), s);
      if (t && t[a] && !get(keyOf("tsuri", w))) put(keyOf("tsuri", w), blank(w, { [a]: { got: {}, seen: {}, ...t[a] }, place: t.place })); });
    moved.base = 1; put(MK, moved);
  }
  const oldMoji = () => moved.moji ? null : (o => o && Object.keys(o).length ? o : null)(get("hiragana-nazori-v1"));
  function giveMoji(list) { const o = oldMoji(); if (o) list.forEach(w => put(keyOf("moji", w), { ...o, ...get(keyOf("moji", w), {}) })); moved.moji = 1; put(MK, moved); }

  /* ---- コインの記録 ---- */
  const CAP = 20, DAY = /^\d{4}-\d\d-\d\d$/, CID = /^[a-z0-9]{8}$/, isId = s => /^[a-z0-9_-]{1,40}$/.test(s) && s !== "__proto__";
  const str = (v, n) => String(v == null ? "" : v).slice(0, n), when = v => Math.max(0, Math.floor(+v) || 0);
  const arr = o => o && typeof o === "object" ? Object.entries(o).filter(([k, v]) => isId(k) && Array.isArray(v)) : [];
  /* この端末のコインの番号。共有リンクを替えても変えない（変えると、戻したときに自分の分を二重に数える） */
  const coinId = () => { let c = get("kids2-coin-id"); if (!c || !CID.test(c.id)) { c = { id: uid() }; put("kids2-coin-id", c); } return c.id; };
  const cleanDays = o => Object.fromEntries(Object.entries(o || {}).filter(([d, v]) => DAY.test(d) && Array.isArray(v) && int(v[0])).map(([d, v]) => [d, [Math.min(999, int(v[0])), Math.min(999, int(v[1]))]]));
  const cleanAsk = v => [str(v[0], 40), str(v[1], 24), isId(str(v[2], 24)) ? v[2] : "present", int(v[3]), DAY.test(v[4]) ? v[4] : "2027-01-01", Math.min(5, int(v[5])), Math.min(9, int(v[6]))];
  const cleanSet = o => { const r = { w: {} }; if (!o || typeof o !== "object") return r;
    arr(o.w).forEach(([k, v]) => r.w[k] = [str(v[0], 24), isId(str(v[1], 24)) ? v[1] : "present", Math.max(1, int(v[2])), KIDS[v[3]] ? v[3] : "", v[4] ? 1 : 0, when(v[5])]);
    if (Array.isArray(o.cap)) r.cap = [Math.min(999, int(o.cap[0])), when(o.cap[1])]; if (Array.isArray(o.pin) && /^\d{4}$/.test(o.pin[0])) r.pin = [o.pin[0], when(o.pin[1])]; return r; };
  const newer = (a, b) => !a ? b : !b ? a : a.at(-1) !== b.at(-1) ? (a.at(-1) > b.at(-1) ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  const joinSet = (a, b) => { const r = { w: { ...a.w } }; Object.entries(b.w).forEach(([k, v]) => r.w[k] = newer(r.w[k], v)); ["cap", "pin"].forEach(k => { const v = newer(a[k], b[k]); if (v) r[k] = v; }); return r; };
  const further = (a, b) => !a ? b : !b ? a : a[5] !== b[5] ? (a[5] > b[5] ? a : b) : a[6] >= b[6] ? a : b;

  /* ---- はこにわの記録 ---- */
  const MON = 30 * 864e5, IT = /^[a-z0-9_]{1,20}$/, PID = /^[a-z0-9]{1,24}$/, fin = v => Number.isFinite(v) ? Math.max(-9999, Math.min(9999, Math.round(v))) : 0, ents = o => o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o).filter(([k]) => k !== "__proto__") : [];
  /* お試し版（v1、この端末だけの記録）を 共有できる形にする。はじめの持ち物は 表のほうで数えるので、もらった数から引く */
  const V1 = { all: { maruta: 4 }, oto: { isu: 2, tsukue: 1, bed: 1, saku: 2, hachi: 1, hachi2: 1, pan: 2 } };
  function upNiwa(o, w) {
    if (!o || o.v !== 1) return o; const me = coinId(), c = {}, t0 = { ...V1.all, ...V1[w] };
    ents(o.got).forEach(([k, v]) => c[k] = [Math.max(0, int(v) - (t0[k] || 0)), 0]); ents(o.used).forEach(([k, v]) => (c[k] = c[k] || [0, 0])[1] = int(v));
    const day = {}; ents(o.trees).forEach(([i, d]) => { if (DAY.test(d)) (day[d] = day[d] || {})["ki" + i] = 1; });
    return { v: 2, c: { [me]: c }, day: { [me]: day }, put: o.put || {}, chara: Object.fromEntries(ents(o.chara).map(([k, v]) => ["niwa-" + k, [v.x, v.y, v.on, 1]])), rec: o.rec || {}, miss: o.miss || {}, goal: o.goal || 0 };
  }
  const nest = (o, f) => Object.fromEntries(ents(o).filter(([c]) => CID.test(c)).map(([c, v]) => [c, f(v)]));
  function cleanNiwa(o) {
    const r = { c: {}, day: {}, box: {}, put: {}, chara: {}, rec: {}, tane: {}, gift: {}, open: {}, house: {}, goal: 0 }; if (!o || o.v !== 2) return r; r.v = 2; r.goal = Math.min(99, int(o.goal)); const old = Date.now() - MON;
    r.c = nest(o.c, v => Object.fromEntries(ents(v).filter(([k, x]) => IT.test(k) && Array.isArray(x)).map(([k, x]) => [k, [int(x[0]), int(x[1])]])));
    r.day = nest(o.day, v => Object.fromEntries(ents(v).filter(([k]) => DAY.test(k)).map(([k, x]) => [k, Object.fromEntries(ents(x).filter(([s]) => IT.test(s)).map(([s, n]) => [s, int(n)]))])));
    r.box = nest(o.box, v => Object.fromEntries(ents(v).filter(([k, n]) => DAY.test(k) && int(n)).map(([k, n]) => [k, Math.min(99, int(n))])));
    ents(o.put).forEach(([k, v]) => { if (PID.test(k) && Array.isArray(v) && IT.test(v[0]) && (v[5] === "" ? when(v[4]) > old : IT.test(v[5]))) r.put[k] = [v[0], fin(v[1]), fin(v[2]), PID.test(v[3]) && v[3] ? v[3] : null, when(v[4]), v[5]]; });
    ents(o.chara).forEach(([k, v]) => { if (isId(k) && Array.isArray(v)) r.chara[k] = [fin(v[0]), fin(v[1]), typeof v[2] === "string" && PID.test(v[2]) ? v[2] : null, when(v[3])]; });
    ents(o.tane).forEach(([k, v]) => { if (/^\d$/.test(k) && Array.isArray(v)) r.tane[k] = [IT.test(v[0]) ? v[0] : "", DAY.test(v[1]) ? v[1] : "", when(v[2])]; });
    ents(o.gift).forEach(([k, v]) => { if (PID.test(k) && Array.isArray(v) && IT.test(v[0]) && KIDS[v[1]] && DAY.test(v[2])) r.gift[k] = [v[0], v[1], v[2], v[3] ? 1 : 0]; });
    ["rec", "open", "house"].forEach(m => ents(o[m]).forEach(([k]) => { if (isId(k)) r[m][k] = 1; })); return r;
  }
  const later = (a, b, i) => !a ? b : !b ? a : a[i] !== b[i] ? (a[i] > b[i] ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  /* 自分の記録に ほかの端末の分を合わせる。数（c・day・box）は混ぜない。miss（手がかりの数）は この端末だけ */
  function joinNiwa(raw, list) {
    const a = cleanNiwa(raw); list = list.filter(b => b && b.v === 2); if (!list.length && a.v !== 2) return null; a.v = 2;
    list.forEach(b => { [["put", 4], ["chara", 3], ["tane", 2]].forEach(([k, i]) => Object.entries(b[k]).forEach(([id, v]) => a[k][id] = later(a[k][id], v, i))); ["rec", "open", "house"].forEach(k => Object.assign(a[k], b[k]));
      Object.entries(b.gift).forEach(([id, v]) => { const g = a.gift[id]; if (!g) a.gift[id] = [...v]; else if (v[3]) g[3] = 1; }); a.goal = Math.max(a.goal, b.goal); });
    return { ...a, miss: (raw && raw.miss) || {} };
  }
  WHO.forEach(w => { const o = get(keyOf("niwa", w)); if (o && o.v === 1) put(keyOf("niwa", w), upNiwa(o, w)); });

  /* ---- 共有 ---- */
  /* 受けとった記録は、決まった形のものだけを通す */
  const clean = o => Object.fromEntries([["set", cleanSet(o && o.set)], ...WHO.map(w => { const s = (o && o[w]) || {}, r = { kazu: {}, moji: {}, ach: {}, coin: {}, ask: {}, buy: {}, niwa: cleanNiwa(s.niwa), tsuri: { 3: { got: {}, seen: {} }, 6: { got: {}, seen: {} } } };
    Object.entries(s.kazu || {}).forEach(([k, v]) => { if (/^[36]-\d{1,3}$/.test(k) && int(v)) r.kazu[k] = Math.min(3, int(v)); });
    Object.keys(s.moji || {}).forEach(k => { if (k.length <= 8) r.moji[k] = 1; });
    Object.keys(s.ach || {}).forEach(k => { if (/^[gs]-[a-z0-9_-]{1,30}$/.test(k)) r.ach[k] = 1; });
    Object.entries(s.coin || {}).forEach(([c, d]) => { if (CID.test(c)) r.coin[c] = cleanDays(d); });
    arr(s.ask).forEach(([k, v]) => r.ask[k] = cleanAsk(v)); arr(s.buy).forEach(([k, v]) => r.buy[k] = [str(v[0], 40), int(v[1])]);
    AGES.forEach(a => { const t = (s.tsuri && s.tsuri[a]) || {}, ok = id => /^[a-z0-9_]{1,24}$/.test(id) && id !== "__proto__";
      Object.entries(t.got || {}).forEach(([id, g]) => { if (ok(id) && g && int(g[0])) r.tsuri[a].got[id] = [int(g[0]), int(g[1])]; });
      Object.keys(t.seen || {}).forEach(id => { if (ok(id)) r.tsuri[a].seen[id] = 1; }); });
    return [w, r]; })]);
  /* さかなつりだけ共有していたころの形（3さい・6さい）を読みかえる */
  const fromOld = o => clean({ oto: { tsuri: { 3: o && o[3] } }, ane: { tsuri: { 6: o && o[6] } } });
  let S = get(SK), timer = 0, busy = null, again = false, state = "";
  if (!S) { const o = get("kids-tsuri-sync-v1"); if (o && o.proj && o.code && o.dev) { S = { proj: o.proj, code: o.code, dev: o.dev, others: Object.fromEntries(Object.entries(o.others || {}).map(([d, v]) => [d, fromOld(v)])) }; put(SK, S); } }
  if (S && !(S.proj && S.code && S.dev && S.others)) S = null;
  const parse = t => { const m = /(?:#k=|^)\s*([a-z][a-z0-9-]{4,29})\.([A-Za-z0-9]{24,64})\s*$/.exec(t || ""); return m && { proj: m[1], code: m[2] }; };
  const url = () => `https://firestore.googleapis.com/v1/projects/${S.proj}/databases/(default)/documents/tsuri/${S.code}`;
  const fishOf = (others, w, a, id) => Object.values(others).reduce((r, d) => { const g = d[w].tsuri[a].got[id]; return g ? [r[0] + g[0], Math.max(r[1], g[1])] : r; }, [0, 0]);
  /* この端末の分。魚の数は「図鑑の数 − ほかの端末の分」 */
  const mine = () => Object.fromEntries([...WHO.map(w => { const t = blank(w, get(keyOf("tsuri", w), {})), r = { kazu: get(keyOf("kazu", w), {}), moji: get(keyOf("moji", w), {}), ach: get(keyOf("ach", w), {}), coin: { [coinId()]: get(keyOf("coin", w), {}).d || {} }, ask: get(keyOf("ask", w), {}), buy: get(keyOf("buy", w), {}), niwa: cleanNiwa(get(keyOf("niwa", w))), tsuri: {} };
    AGES.forEach(a => { const g = {}; Object.entries(t[a].got).forEach(([id, x]) => { const n = x.n - fishOf(S.others, w, a, id)[0]; if (n > 0) g[id] = [n, x.max]; }); r.tsuri[a] = { got: g, seen: t[a].seen }; });
    return [w, r]; }), ["set", cleanSet(get("kids2-set"))]]);
  const hooks = {};
  let any = null;
  function merge(fields = {}) {
    const own = mine(), next = {};
    Object.entries(fields).forEach(([k, v]) => { const m = /^([dk])_([a-z0-9]{8})$/.exec(k); if (!m || m[2] === S.dev || (m[1] === "d" && fields["k_" + m[2]])) return; try { const o = JSON.parse(v.stringValue); next[m[2]] = m[1] === "k" ? clean(o) : fromOld(o); } catch (e) {} });
    const all = Object.values(next); S.others = next;
    WHO.forEach(w => {
      const k = own[w].kazu, j = own[w].moji, h = own[w].ach, t = blank(w, get(keyOf("tsuri", w), {}));
      all.forEach(d => { Object.entries(d[w].kazu).forEach(([id, v]) => k[id] = Math.max(k[id] || 0, v)); Object.assign(j, d[w].moji); Object.assign(h, d[w].ach); });
      const q = own[w].ask, b = own[w].buy; all.forEach(d => { Object.entries(d[w].ask || {}).forEach(([id, v]) => q[id] = further(q[id], v)); Object.entries(d[w].buy || {}).forEach(([id, v]) => { if (!b[id]) b[id] = v; }); });
      put(keyOf("ask", w), q); put(keyOf("buy", w), b); const nw = joinNiwa(get(keyOf("niwa", w)), all.map(d => d[w].niwa)); if (nw) put(keyOf("niwa", w), nw);
      AGES.forEach(a => { const ids = new Set([...Object.keys(own[w].tsuri[a].got), ...Object.keys(t[a].got), ...all.flatMap(d => Object.keys(d[w].tsuri[a].got))]);
        ids.forEach(id => { const me = own[w].tsuri[a].got[id] || [0, 0], o = fishOf(next, w, a, id), n = me[0] + o[0]; if (n) t[a].got[id] = { n, max: Math.max(me[1], o[1]) }; else delete t[a].got[id]; });
        all.forEach(d => Object.assign(t[a].seen, d[w].tsuri[a].seen)); });
      put(keyOf("kazu", w), k); put(keyOf("moji", w), j); put(keyOf("ach", w), h); put(keyOf("tsuri", w), t);
    });
    put("kids2-set", all.reduce((r, d) => d.set ? joinSet(r, d.set) : r, own.set));
    put(SK, S); if (any) any(); if (who) Object.keys(hooks).forEach(app => hooks[app](get(keyOf(app, who), {})));
  }
  const call = async (u, o) => { const r = await fetch(u, { cache: "no-store", ...o }); if (!r.ok) throw Object.assign(new Error("http"), { status: r.status }); return r.json(); };
  async function run() {
    const d = await call(url(), {}).catch(e => { if (e.status === 404) return {}; throw e; }), fs = d.fields || {}; merge(fs);
    const body = JSON.stringify(mine()), f = "k_" + S.dev, old = "d_" + S.dev;
    if ((fs[f] || {}).stringValue !== body || fs[old])
      await call(`${url()}?updateMask.fieldPaths=${f}${fs[old] ? `&updateMask.fieldPaths=${old}` : ""}&mask.fieldPaths=${f}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: { [f]: { stringValue: body } } }) });
  }
  function now() {
    if (!S) return Promise.resolve();
    if (busy) { again = true; return busy; }
    clearTimeout(timer); timer = 0;
    return busy = run().then(() => { state = "ok"; }, e => { state = e.status === 403 || e.status === 404 ? "ng" : "off"; }).then(() => { busy = null; if (again) { again = false; touch(); } paint(); });
  }
  function touch() { if (S && !timer) timer = setTimeout(() => { timer = 0; now(); }, 3000); }
  function link(t) {
    const p = parse(t); if (!p) return false;
    if (!S || S.code !== p.code || S.proj !== p.proj) {
      if (S) { const own = mine(); WHO.forEach(w => { const s = blank(w, get(keyOf("tsuri", w), {})); AGES.forEach(a => s[a].got = Object.fromEntries(Object.entries(own[w].tsuri[a].got).map(([id, g]) => [id, { n: g[0], max: g[1] }]))); put(keyOf("tsuri", w), s); }); }
      S = { ...p, dev: uid(), others: {} }; put(SK, S);
    }
    return true;
  }

  /* 実績の印。mark("g-…","s-…") で付け、has で調べる。消すことはない */
  const has = (k, w = who) => !!w && !!get(keyOf("ach", w), {})[k];
  function mark(...ks) { if (!who) return; const h = get(keyOf("ach", who), {}); if (ks.every(k => h[k])) return; ks.forEach(k => h[k] = 1); put(keyOf("ach", who), h); touch(); }
  const data = (app, w = who) => w ? get(keyOf(app, w), {}) : {};

  /* コイン。days は 日付 → [全部の端末で もらった数, その日の上限]。同じ番号の分が いくつ届いても 1回だけ数える */
  const today = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  const cfg = () => cleanSet(get("kids2-set")), cap = () => { const c = cfg().cap; return c ? c[0] : CAP; };
  function days(w = who) {
    const me = coinId(), by = { [me]: cleanDays(get(keyOf("coin", w), {}).d) }, r = {};
    Object.values(S ? S.others : {}).forEach(o => Object.entries((o[w] && o[w].coin) || {}).forEach(([c, d]) => { if (c === me) return; const t = by[c] = by[c] || {}; Object.entries(d).forEach(([k, v]) => t[k] = t[k] ? [Math.max(t[k][0], v[0]), Math.max(t[k][1], v[1])] : v); }));
    Object.values(by).forEach(d => Object.entries(d).forEach(([k, v]) => r[k] = r[k] ? [r[k][0] + v[0], Math.max(r[k][1], v[1])] : v));
    Object.values(r).forEach(v => v[0] = Math.min(v[0], v[1])); return r;
  }
  /* あそんで もらう。key を渡すと、同じものは1日1回。part を渡すと、その遊びだけの1日の上限（PART）も見る（端末ごとに数える）。もらえた数を返す */
  const PART = { tsuri: 6 };
  function earn(n, key, part) {
    if (!who) return 0;
    const d = today(), c = { d: {}, ...get(keyOf("coin", who), {}) }; if (!c.t || c.t.day !== d) c.t = { day: d, keys: {} };
    if (key && c.t.keys[key]) return 0;
    const p = c.t.part = c.t.part || {}, used = p[part] || 0, room = part ? PART[part] - used : n;
    const lim = cap(), had = (days(who)[d] || [0])[0], got = Math.max(0, Math.min(n, lim - had, room));
    if (part) p[part] = used + got;
    if (got) { const o = c.d[d] || [0, 0]; c.d[d] = [o[0] + got, Math.max(o[1], lim)]; if (key) c.t.keys[key] = 1; toast(`<img src="${BASE}item/heart.webp" alt="おねがいコイン">＋${got}`); }
    if (had + got >= lim && !c.t.full) { c.t.full = 1; setTimeout(() => toast("きょうの おねがいコインは ここまで。また あした！", 1), got ? 1900 : 0); }
    else if (part && p[part] >= PART[part] && !p[part + "-end"]) { p[part + "-end"] = 1; setTimeout(() => toast("つりの おねがいコインは ここまで。かずや もじでも もらえるよ！", 1), got ? 1900 : 0); }
    put(keyOf("coin", who), c); if (got) touch(); return got;
  }
  /* はこにわの「そざいの はこ」。かずの おはなし1つ＝5点、もじ1つ＝1点。5点で1箱、1日3箱（中身は kura.js） */
  function hako(n) {
    if (!who) return; const d = today(), me = coinId(), o = { v: 2, ...get(keyOf("niwa", who), {}) }, b = ((o.box = o.box || {})[me] = o.box[me] || {}), pt = Math.floor((b[d] || 0) / 5); b[d] = Math.min(99, (b[d] || 0) + n); put(keyOf("niwa", who), o); touch();
    if (Math.floor(b[d] / 5) > pt && pt < 3) setTimeout(() => toast(`<img src="${BASE}wish/present.webp" alt="">はこにわに はこが とどいたよ`, 1), 2000);
  }
  function putBuy(w, id, rec) { const b = get(keyOf("buy", w), {}); b[id] = rec; put(keyOf("buy", w), b); touch(); }
  /* ほかの端末にある、その子の記録（数を足すために使う） */
  const peers = (app, w = who) => w && S ? Object.values(S.others).map(o => o[w] && o[w][app]).filter(Boolean) : [];
  /* 相手の庭を見ている間だけ、5秒ごとに受けとる */
  let watchT = 0; function watch(on) { clearInterval(watchT); watchT = 0; if (on && S) { now(); watchT = setInterval(() => { if (!document.hidden) now(); }, 5000); } }
  function putAsk(w, id, rec) { const q = get(keyOf("ask", w), {}); q[id] = further(q[id], cleanAsk(rec)); put(keyOf("ask", w), q); touch(); }
  /* 大人が決めること。setCfg("w", [名前,絵,値段,だれ,休み], お願いの番号)・("cap", [数])・("pin", [番号]) */
  function setCfg(kind, v, id) { const c = cfg(), t = Date.now(); if (kind === "w") c.w[id] = [...v, t]; else c[kind] = [...v, t]; put("kids2-set", cleanSet(c)); touch(); }
  let tip = null, tipT = 0;
  function toast(html, long) {
    if (!tip) { tip = document.createElement("div"); tip.id = "fam-tip"; tip.setAttribute("role", "status"); document.body.append(tip); }
    tip.className = ""; tip.innerHTML = `<span>${html}</span>`; void tip.offsetWidth; tip.className = long ? "on long" : "on"; clearTimeout(tipT); tipT = setTimeout(() => tip.className = "", long ? 3200 : 1800);
  }

  /* ---- 画面 ---- */
  const MSG = { "": "たしかめています…", ok: "つながっています", off: "いまは つながりません。あそんだ記録は この端末に残り、あとで送ります", ng: "つなぎ先が見つかりません。リンクを確かめてください" };
  const CSS = `#fam{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:16px;background:linear-gradient(#cfeeff,#fff6f0);overflow:auto;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#3b3a36}
#fam.over{background:rgba(40,60,70,.6)}#fam>div{margin:auto;width:min(520px,100%);background:#fffdf8;border-radius:28px;padding:22px 18px;text-align:center;box-sizing:border-box}
#fam h2{font-size:clamp(22px,6.5vw,30px);margin:0 0 16px;word-break:keep-all;overflow-wrap:anywhere}#fam button{font:inherit;color:inherit;border:0;cursor:pointer}
#fam .kids{display:flex;gap:14px}#fam .kid{flex:1;min-width:0;background:#fff;border-radius:24px;padding:14px 4px;font-size:clamp(17px,5vw,24px);font-weight:700;box-shadow:0 5px 0 #e4dccb;border:4px solid #f1eadb}#fam .kid.on{border-color:#5b8def}#fam .kid:active{transform:translateY(3px);box-shadow:0 2px 0 #e4dccb}
#fam .kid img{display:block;height:min(130px,26vh);max-width:90%;object-fit:contain;margin:0 auto 8px}#fam .lk{display:inline-block;margin-top:18px;padding:8px;background:none;font-size:13px;color:#6d685e;text-decoration:underline}
#fam p{font-size:15px;line-height:1.7;margin:0 0 10px}#fam input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border-radius:14px;border:2px solid #cfdedd}#fam .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
#fam .b{background:#f6c453;border-radius:18px;padding:12px 20px;font-size:17px;font-weight:700;white-space:nowrap}#fam .b.s{background:#eef3f2}[data-who]{position:relative;width:76px;height:76px;padding:0;border:0;border-radius:50%;background:none;box-shadow:0 4px 0 rgba(0,0,0,.12);cursor:pointer;flex:none;-webkit-tap-highlight-color:transparent}[data-who] img{display:block;width:100%;height:100%;box-sizing:border-box;border-radius:50%;border:4px solid #fff}[data-who]:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.12)}[data-who] svg{position:absolute;right:-7px;bottom:-5px;width:30px;height:30px}[data-who] i{position:absolute;left:-5px;top:-5px;width:26px;height:26px;border-radius:50%;background:#e4573d;color:#fff;font:800 18px/26px sans-serif}.bar [data-who]{width:60px;height:60px}[data-who][hidden]{display:none}
#fam-tip{position:fixed;left:0;right:0;top:calc(10px + env(safe-area-inset-top));z-index:90;display:none;justify-content:center;pointer-events:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}#fam-tip.on{display:flex}
#fam-tip span{display:flex;align-items:center;gap:6px;background:#fff8dc;color:#7a5200;border:3px solid #f6c453;border-radius:99px;padding:4px 18px 4px 8px;font-size:26px;font-weight:800;animation:famtip 1.8s both}#fam-tip.long span{font-size:17px;padding:10px 20px;animation-duration:3.2s}#fam-tip img{width:38px;height:38px;object-fit:contain}
@keyframes famtip{0%{transform:translateY(-70px) scale(.6)}14%{transform:none}86%{transform:none;opacity:1}100%{opacity:0}}@media (prefers-reduced-motion:reduce){#fam-tip span{animation:none}}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  let box = null;
  function panel(html, over) {
    if (!box) { box = document.createElement("div"); box.id = "fam"; box.addEventListener("click", e => { if (e.target === box && (who || ADULT)) close(); }); }
    box.className = over ? "over" : ""; box.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; document.body.append(box); return s => box.querySelector(s);
  }
  const close = () => { if (box) box.remove(); };
  const kid = (w, on) => `<button class="kid${on ? " on" : ""}" data-k="${w}"><img src="${BASE}${KIDS[w].pic}" alt="">${KIDS[w].name}</button>`;
  function choose() {
    const q = panel(`<h2>だれが あそぶ？</h2><div class="kids">${WHO.map(w => kid(w, w === who)).join("")}</div><button class="lk">おとなの かたへ：きろくの きょうゆう${S ? state === "ng" ? "（かくにんが ひつよう）" : "（きょうゆう中）" : ""}</button><a class="lk" href="${BASE}otona.html">おとなの がめん</a>`, !!who);
    box.querySelectorAll(".kid").forEach(b => b.onclick = () => pickKid(b.dataset.k)); q(".lk").onclick = share;
  }
  function pickKid(w) { if (oldMoji()) return askMoji(w); setWho(w); }
  function setWho(w) { const same = w === who; who = w; try { sessionStorage.setItem("kids-who", w); } catch (e) {} close(); paint(); touch(); if (!same && location.href.split(/[?#]/)[0].replace(/index\.html$/, "") !== BASE) location.reload(); }
  /* もじなぞりの前の★は、だれの分か分からないので1回だけ聞く */
  function askMoji(w) {
    panel(`<h2>もじなぞりの いままでの ★は、だれの？</h2><p>おとなの かたへ。<br>1回だけ 聞きます。</p><div class="row">${WHO.map(x => `<button class="b s" data-g="${x}">${KIDS[x].name}</button>`).join("")}<button class="b s" data-g="oto,ane">ふたりとも</button><button class="b s" data-g="">つかわない</button></div>`);
    box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { giveMoji(b.dataset.g.split(",").filter(Boolean)); setWho(w); });
  }
  function share() {
    const q = panel(`<h2>きろくの きょうゆう</h2><p style="text-align:left">おとなの かたへ。共有リンクを貼ると、アプリの記録を ほかの端末と 共有します。</p>${S ? '<p id="fam-state" style="font-weight:700"></p>' : ""}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="共有リンク" aria-label="共有リンク"><p id="fam-msg" style="min-height:1.6em;margin:8px 0"></p><div class="row"><button class="b" id="fam-go">つなぐ</button>${S ? '<button class="b s" id="fam-copy">リンクを コピー</button>' : ""}<button class="b s" id="fam-x">もどる</button></div>`, !!who || ADULT);
    const inp = q("input"), msg = q("#fam-msg");
    q("#fam-go").onclick = () => { if (!link(inp.value.trim())) { msg.textContent = "共有リンクの形が ちがうようです"; return; } state = ""; share(); now(); };
    if (S) q("#fam-copy").onclick = async () => { const t = `${BASE}#k=${S.proj}.${S.code}`; try { await navigator.clipboard.writeText(t); msg.textContent = "コピーしました"; } catch (e) { inp.value = t; inp.select(); } };
    q("#fam-x").onclick = () => who || ADULT ? close() : choose(); paint();
  }
  const SWAP = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.5" fill="#f6c453" stroke="#fff" stroke-width="3"/><path d="M9 12h11l-3-3M21 18H10l3 3" fill="none" stroke="#3b3a36" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';      // 「入れかえ」の しるし
  function paint() {
    document.querySelectorAll("[data-who]").forEach(b => { b.hidden = !who; b.onclick = choose; if (!who) return;
      b.setAttribute("aria-label", `いまは ${KIDS[who].name}。おすと かえられるよ`); b.innerHTML = `<img src="${BASE}face/${who}.webp" alt="">${SWAP}${S && state === "ng" ? "<i>!</i>" : ""}`; });
    const s = box && box.querySelector("#fam-state"); if (s) s.textContent = MSG[state];
  }
  const linked = location.hash.startsWith("#k=") && link(location.hash);
  if (location.hash.startsWith("#k=")) history.replaceState(null, "", location.pathname + location.search);   // 合言葉をアドレス欄に残さない
  document.addEventListener("visibilitychange", () => now()); addEventListener("online", () => now());
  addEventListener("pageshow", e => { if (!e.persisted) return; let w = null; try { w = sessionStorage.getItem("kids-who"); } catch (x) {} if (w !== who) location.reload(); });   // 「もどる」で前の子の画面に戻ったとき
  const start = () => { if (!who && !ADULT) choose(); paint(); now(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  return { get who() { return who; }, get age() { return who ? KIDS[who].age : 3; }, get state() { return state; }, get name() { return who ? KIDS[who].name : ""; }, get shared() { return !!S; }, kids: KIDS, linked, has, mark, data, earn, days, today, cap, cfg, setCfg, putAsk, putBuy, hako, peers, watch, get me() { return coinId(); }, keyFor: keyOf, uid: () => `${coinId()}-${Date.now().toString(36)}`,
    key: app => who ? keyOf(app, who) : `kids2-${app}-none`, on: (app, fn) => app === "any" ? any = fn : hooks[app] = fn, touch, now, link, choose, share, pick: pickKid };
})();
