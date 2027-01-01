/* だれが あそぶか（おとうと・おねえちゃん）と、記録の共有。3つのアプリと入口のページで使う共通の部品。
   ・だれが：開くたびに1回えらぶ（sessionStorage）。記録は子どもごとに別の場所（kids2-<アプリ>-<だれ>）へ残す。
   ・共有：Firebase の Firestore。つなぎ先と合言葉はこのファイルに書かない（公開ページなので）。端末で1回だけ
     「…/kids/#k=プロジェクトID.合言葉」を開くか、「きろくの きょうゆう」に貼ると、その端末に残る。
   ・1つの文書 tsuri/<合言葉> に、端末ごとの欄 k_<端末> を持つ。自分の欄だけを書くので、同時に遊んでも消し合わない。
     かずの★は多いほう、もじの★と 実績の印（ach。もらった実績 g-…、Sランクの魚 s-…）はどちらかにあれば○、魚の数は足し算。まず端末に保存し、裏で送る。
   ・読み書きできるのは合言葉を知っている端末だけ（さかなつり/firestore.rules）。 */
window.Family = (() => {
  const BASE = new URL(".", document.currentScript.src).href;
  const KIDS = { oto: { name: "おとうと", age: 3, pic: "kazu/img/chara-wave.webp" }, ane: { name: "おねえちゃん", age: 6, pic: "moji/img/chara-wave.webp" } };
  const WHO = Object.keys(KIDS), APPS = ["kazu", "moji", "tsuri", "ach"], AGES = [3, 6], SK = "kids2-sync", MK = "kids2-moved";
  const get = (k, d = null) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const keyOf = (app, w) => `kids2-${app}-${w}`;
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

  /* ---- 共有 ---- */
  /* 受けとった記録は、決まった形のものだけを通す */
  const clean = o => Object.fromEntries(WHO.map(w => { const s = (o && o[w]) || {}, r = { kazu: {}, moji: {}, ach: {}, tsuri: { 3: { got: {}, seen: {} }, 6: { got: {}, seen: {} } } };
    Object.entries(s.kazu || {}).forEach(([k, v]) => { if (/^[36]-\d{1,3}$/.test(k) && int(v)) r.kazu[k] = Math.min(3, int(v)); });
    Object.keys(s.moji || {}).forEach(k => { if (k.length <= 8) r.moji[k] = 1; });
    Object.keys(s.ach || {}).forEach(k => { if (/^[gs]-[a-z0-9_-]{1,30}$/.test(k)) r.ach[k] = 1; });
    AGES.forEach(a => { const t = (s.tsuri && s.tsuri[a]) || {}, ok = id => /^[a-z0-9_]{1,24}$/.test(id) && id !== "__proto__";
      Object.entries(t.got || {}).forEach(([id, g]) => { if (ok(id) && g && int(g[0])) r.tsuri[a].got[id] = [int(g[0]), int(g[1])]; });
      Object.keys(t.seen || {}).forEach(id => { if (ok(id)) r.tsuri[a].seen[id] = 1; }); });
    return [w, r]; }));
  /* さかなつりだけ共有していたころの形（3さい・6さい）を読みかえる */
  const fromOld = o => clean({ oto: { tsuri: { 3: o && o[3] } }, ane: { tsuri: { 6: o && o[6] } } });
  let S = get(SK), timer = 0, busy = null, again = false, state = "";
  if (!S) { const o = get("kids-tsuri-sync-v1"); if (o && o.proj && o.code && o.dev) { S = { proj: o.proj, code: o.code, dev: o.dev, others: Object.fromEntries(Object.entries(o.others || {}).map(([d, v]) => [d, fromOld(v)])) }; put(SK, S); } }
  if (S && !(S.proj && S.code && S.dev && S.others)) S = null;
  const parse = t => { const m = /(?:#k=|^)\s*([a-z][a-z0-9-]{4,29})\.([A-Za-z0-9]{24,64})\s*$/.exec(t || ""); return m && { proj: m[1], code: m[2] }; };
  const url = () => `https://firestore.googleapis.com/v1/projects/${S.proj}/databases/(default)/documents/tsuri/${S.code}`;
  const fishOf = (others, w, a, id) => Object.values(others).reduce((r, d) => { const g = d[w].tsuri[a].got[id]; return g ? [r[0] + g[0], Math.max(r[1], g[1])] : r; }, [0, 0]);
  /* この端末の分。魚の数は「図鑑の数 − ほかの端末の分」 */
  const mine = () => Object.fromEntries(WHO.map(w => { const t = blank(w, get(keyOf("tsuri", w), {})), r = { kazu: get(keyOf("kazu", w), {}), moji: get(keyOf("moji", w), {}), ach: get(keyOf("ach", w), {}), tsuri: {} };
    AGES.forEach(a => { const g = {}; Object.entries(t[a].got).forEach(([id, x]) => { const n = x.n - fishOf(S.others, w, a, id)[0]; if (n > 0) g[id] = [n, x.max]; }); r.tsuri[a] = { got: g, seen: t[a].seen }; });
    return [w, r]; }));
  const hooks = {};
  function merge(fields = {}) {
    const own = mine(), next = {};
    Object.entries(fields).forEach(([k, v]) => { const m = /^([dk])_([a-z0-9]{8})$/.exec(k); if (!m || m[2] === S.dev || (m[1] === "d" && fields["k_" + m[2]])) return; try { const o = JSON.parse(v.stringValue); next[m[2]] = m[1] === "k" ? clean(o) : fromOld(o); } catch (e) {} });
    const all = Object.values(next); S.others = next;
    WHO.forEach(w => {
      const k = own[w].kazu, j = own[w].moji, h = own[w].ach, t = blank(w, get(keyOf("tsuri", w), {}));
      all.forEach(d => { Object.entries(d[w].kazu).forEach(([id, v]) => k[id] = Math.max(k[id] || 0, v)); Object.assign(j, d[w].moji); Object.assign(h, d[w].ach); });
      AGES.forEach(a => { const ids = new Set([...Object.keys(own[w].tsuri[a].got), ...Object.keys(t[a].got), ...all.flatMap(d => Object.keys(d[w].tsuri[a].got))]);
        ids.forEach(id => { const me = own[w].tsuri[a].got[id] || [0, 0], o = fishOf(next, w, a, id), n = me[0] + o[0]; if (n) t[a].got[id] = { n, max: Math.max(me[1], o[1]) }; else delete t[a].got[id]; });
        all.forEach(d => Object.assign(t[a].seen, d[w].tsuri[a].seen)); });
      put(keyOf("kazu", w), k); put(keyOf("moji", w), j); put(keyOf("ach", w), h); put(keyOf("tsuri", w), t);
    });
    put(SK, S); if (who) Object.keys(hooks).forEach(app => hooks[app](get(keyOf(app, who), {})));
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
      S = { ...p, dev: [...crypto.getRandomValues(new Uint8Array(8))].map(b => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join(""), others: {} }; put(SK, S);
    }
    return true;
  }

  /* 実績の印。mark("g-…","s-…") で付け、has で調べる。消すことはない */
  const has = k => !!who && !!get(keyOf("ach", who), {})[k];
  function mark(...ks) { if (!who) return; const h = get(keyOf("ach", who), {}); if (ks.every(k => h[k])) return; ks.forEach(k => h[k] = 1); put(keyOf("ach", who), h); touch(); }
  const data = app => who ? get(keyOf(app, who), {}) : {};

  /* ---- 画面 ---- */
  const MSG = { "": "たしかめています…", ok: "つながっています", off: "いまは つながりません。あそんだ記録は この端末に残り、あとで送ります", ng: "つなぎ先が見つかりません。リンクを確かめてください" };
  const CSS = `#fam{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:16px;background:linear-gradient(#cfeeff,#fff6f0);overflow:auto;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#3b3a36}
#fam.over{background:rgba(40,60,70,.6)}#fam>div{margin:auto;width:min(520px,100%);background:#fffdf8;border-radius:28px;padding:22px 18px;text-align:center;box-sizing:border-box}
#fam h2{font-size:clamp(22px,6.5vw,30px);margin:0 0 16px;word-break:keep-all;overflow-wrap:anywhere}#fam button{font:inherit;color:inherit;border:0;cursor:pointer}
#fam .kids{display:flex;gap:14px}#fam .kid{flex:1;min-width:0;background:#fff;border-radius:24px;padding:14px 4px;font-size:clamp(17px,5vw,24px);font-weight:700;box-shadow:0 5px 0 #e4dccb;border:4px solid #f1eadb}#fam .kid.on{border-color:#5b8def}#fam .kid:active{transform:translateY(3px);box-shadow:0 2px 0 #e4dccb}
#fam .kid img{display:block;height:min(130px,26vh);max-width:90%;object-fit:contain;margin:0 auto 8px}#fam .lk{margin-top:18px;padding:8px;background:none;font-size:13px;color:#6d685e;text-decoration:underline}
#fam p{font-size:15px;line-height:1.7;margin:0 0 10px}#fam input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border-radius:14px;border:2px solid #cfdedd}#fam .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
#fam .b{background:#f6c453;border-radius:18px;padding:12px 20px;font-size:17px;font-weight:700;white-space:nowrap}#fam .b.s{background:#eef3f2}[data-who]{font:700 15px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#3b3a36;background:#fff;border:0;border-radius:99px;padding:8px 16px;box-shadow:0 3px 0 rgba(0,0,0,.1);cursor:pointer}[data-who][hidden]{display:none}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  let box = null;
  function panel(html, over) {
    if (!box) { box = document.createElement("div"); box.id = "fam"; box.addEventListener("click", e => { if (e.target === box && who) close(); }); }
    box.className = over ? "over" : ""; box.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; document.body.append(box); return s => box.querySelector(s);
  }
  const close = () => { if (box) box.remove(); };
  const kid = (w, on) => `<button class="kid${on ? " on" : ""}" data-k="${w}"><img src="${BASE}${KIDS[w].pic}" alt="">${KIDS[w].name}</button>`;
  function choose() {
    const q = panel(`<h2>だれが あそぶ？</h2><div class="kids">${WHO.map(w => kid(w, w === who)).join("")}</div><button class="lk">おとなの かたへ：きろくの きょうゆう</button>`, !!who);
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
    const q = panel(`<h2>きろくの きょうゆう</h2><p style="text-align:left">おとなの かたへ。共有リンクを貼ると、3つのアプリの記録を ほかの端末と 共有します。</p>${S ? '<p id="fam-state" style="font-weight:700"></p>' : ""}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="共有リンク" aria-label="共有リンク"><p id="fam-msg" style="min-height:1.6em;margin:8px 0"></p><div class="row"><button class="b" id="fam-go">つなぐ</button>${S ? '<button class="b s" id="fam-copy">リンクを コピー</button>' : ""}<button class="b s" id="fam-x">もどる</button></div>`, !!who);
    const inp = q("input"), msg = q("#fam-msg");
    q("#fam-go").onclick = () => { if (!link(inp.value.trim())) { msg.textContent = "共有リンクの形が ちがうようです"; return; } state = ""; share(); now(); };
    if (S) q("#fam-copy").onclick = async () => { const t = `${BASE}#k=${S.proj}.${S.code}`; try { await navigator.clipboard.writeText(t); msg.textContent = "コピーしました"; } catch (e) { inp.value = t; inp.select(); } };
    q("#fam-x").onclick = () => who ? close() : choose(); paint();
  }
  function paint() {
    document.querySelectorAll("[data-who]").forEach(b => { b.hidden = !who; b.onclick = choose; if (who) b.innerHTML = `${KIDS[who].name}の きろく　<u>かえる</u>${S ? `<small style="display:block;font-weight:400;font-size:12px">${state === "ng" ? "きょうゆう：かくにんが ひつよう" : "きょうゆう中"}</small>` : ""}`; });
    const s = box && box.querySelector("#fam-state"); if (s) s.textContent = MSG[state];
  }
  const linked = location.hash.startsWith("#k=") && link(location.hash);
  if (location.hash.startsWith("#k=")) history.replaceState(null, "", location.pathname + location.search);   // 合言葉をアドレス欄に残さない
  document.addEventListener("visibilitychange", () => now()); addEventListener("online", () => now());
  addEventListener("pageshow", e => { if (!e.persisted) return; let w = null; try { w = sessionStorage.getItem("kids-who"); } catch (x) {} if (w !== who) location.reload(); });   // 「もどる」で前の子の画面に戻ったとき
  const start = () => { if (!who) choose(); paint(); now(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  return { get who() { return who; }, get age() { return who ? KIDS[who].age : 3; }, get state() { return state; }, get name() { return who ? KIDS[who].name : ""; }, linked, has, mark, data,
    key: app => who ? keyOf(app, who) : `kids2-${app}-none`, on: (app, fn) => hooks[app] = fn, touch, now, link, choose, share, pick: pickKid };
})();
