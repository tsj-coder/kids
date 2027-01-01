/* 記録の共有（Firebase の Firestore）。つなぎ先と合言葉はこのファイルに書かない（公開ページなので）。
   家の端末で 1回だけ「…/tsuri/#k=プロジェクトID.合言葉」を開くか、「きろくの きょうゆう」に貼ると、その端末に残る。
   1つの文書 tsuri/<合言葉> に、端末ごとの欄 d_<端末> を1つずつ持つ。自分の欄だけを書くので、2台で同時に遊んでも消し合わない。
   図鑑に出る数 = 自分の分 + ほかの端末の分。まず端末に保存し、裏で送る。送れなければ次の機会に送り直す。
   読み書きできるのは合言葉を知っている端末だけ（firestore.rules。合言葉そのものでなく、そのハッシュと比べる）。 */
window.Sync = (() => {
  const SK = "kids-tsuri-sync-v1", AGES = [3, 6];
  let S = null, timer = 0, busy = null, state = "";
  try { const s = JSON.parse(localStorage.getItem(SK)); if (s && s.proj && s.code && s.dev) S = s; } catch (e) {}
  const keep = () => { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) {} };
  const parse = t => { const m = /(?:#k=|^)\s*([a-z][a-z0-9-]{4,29})\.([A-Za-z0-9]{24,64})\s*$/.exec(t || ""); return m && { proj: m[1], code: m[2] }; };
  const url = () => `https://firestore.googleapis.com/v1/projects/${S.proj}/databases/(default)/documents/tsuri/${S.code}`;
  const int = v => Math.min(99999, Math.max(0, Math.floor(+v) || 0));
  /* 受けとった記録は、知っている魚の数字だけを通す */
  const clean = o => { const r = {}; AGES.forEach(a => { const s = (o && o[a]) || {}, t = r[a] = { got: {}, seen: {} };
    FISH.forEach(({ id }) => { const g = s.got && s.got[id]; if (g && int(g[0])) t.got[id] = [int(g[0]), int(g[1])]; if (s.seen && s.seen[id]) t.seen[id] = 1; }); }); return r; };
  const others = (a, id) => Object.values(S.others).reduce((r, d) => { const g = d[a].got[id]; return g ? [r[0] + g[0], Math.max(r[1], g[1])] : r; }, [0, 0]);
  /* 自分の端末の分 = 図鑑の数 − ほかの端末の分 */
  const mine = () => { const r = {}; AGES.forEach(a => { r[a] = { got: {}, seen: {} }; Object.keys(DB[a].seen).forEach(id => r[a].seen[id] = 1);
    Object.entries(DB[a].got).forEach(([id, g]) => { const n = g.n - others(a, id)[0]; if (n > 0) r[a].got[id] = [n, g.max]; }); }); return r; };
  function merge(fields) {
    const own = mine(), next = {};
    Object.entries(fields || {}).forEach(([k, v]) => { const m = /^d_([a-z0-9]{8})$/.exec(k); if (!m || m[1] === S.dev) return; try { next[m[1]] = clean(JSON.parse(v.stringValue)); } catch (e) {} });
    S.others = next;
    AGES.forEach(a => FISH.forEach(({ id }) => {
      const me = own[a].got[id] || [0, 0], o = others(a, id), n = me[0] + o[0];
      if (n) DB[a].got[id] = { n, max: Math.max(me[1], o[1]) }; else delete DB[a].got[id];
      if (Object.values(next).some(d => d[a].seen[id])) DB[a].seen[id] = 1;
    }));
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} keep();
    if ($("#s-home").classList.contains("on")) renderHome();
  }
  const call = async (u, o) => { const r = await fetch(u, { cache: "no-store", ...o }); if (!r.ok) throw Object.assign(new Error("http"), { status: r.status }); return r.json(); };
  async function run() {
    const d = await call(url(), {}).catch(e => { if (e.status === 404) return {}; throw e; }); merge(d.fields);
    const body = JSON.stringify(mine()), f = "d_" + S.dev;
    if (((d.fields || {})[f] || {}).stringValue !== body)
      await call(`${url()}?updateMask.fieldPaths=${f}&mask.fieldPaths=${f}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: { [f]: { stringValue: body } } }) });
  }
  let again = false;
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
      if (S) AGES.forEach(a => { const own = mine()[a]; DB[a].got = Object.fromEntries(Object.entries(own.got).map(([id, g]) => [id, { n: g[0], max: g[1] }])); });
      S = { ...p, dev: [...crypto.getRandomValues(new Uint8Array(8))].map(b => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join(""), others: {} }; keep();
    }
    return true;
  }
  /* ---- おとな用の小さな画面 ---- */
  const btn = $("#to-sync"), MSG = { "": "たしかめています…", ok: "つながっています", off: "いまは つながりません。あそんだ記録は この端末に残り、あとで送ります", ng: "つなぎ先が見つかりません。リンクを確かめてください" };
  function paint() { btn.textContent = S ? (state === "ng" ? "きろくの きょうゆう：かくにんが ひつよう" : "きろくを きょうゆう中") : "きろくの きょうゆう"; const s = $("#sync-state"); if (s && S) s.textContent = MSG[state]; }
  function open() {
    $("#detail").classList.add("on");
    const box = $("#detail").firstElementChild;
    box.innerHTML = `<h2 style="font-size:24px">きろくの きょうゆう</h2><p style="font-size:15px;line-height:1.7;text-align:left">おとなの かたへ。共有リンクを貼ると、ほかの端末と 図鑑を 共有します。</p>${S ? '<p id="sync-state" style="font-weight:700"></p>' : ""}
      <input id="sync-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="共有リンク" aria-label="共有リンク" style="width:100%;box-sizing:border-box;font-size:16px;padding:12px;border-radius:14px;border:2px solid #cfdedd">
      <p id="sync-msg" style="min-height:1.4em;font-size:14px;margin:8px 0"></p><div class="two" style="display:flex;gap:10px;justify-content:center"><button class="big" id="sync-go" style="white-space:nowrap;padding:10px 20px">つなぐ</button>${S ? '<button class="big sub" id="sync-copy" style="white-space:nowrap;padding:10px 14px;font-size:17px">リンクを コピー</button>' : ""}</div>`;
    $("#sync-go").onclick = async () => { if (!link($("#sync-in").value.trim())) { $("#sync-msg").textContent = "共有リンクの形が ちがうようです"; return; } state = ""; open(); await now(); };
    if (S) $("#sync-copy").onclick = async () => { const t = `${location.origin}${location.pathname}#k=${S.proj}.${S.code}`; try { await navigator.clipboard.writeText(t); $("#sync-msg").textContent = "コピーしました"; } catch (e) { $("#sync-in").value = t; $("#sync-in").select(); } };
    paint();
  }
  btn.onclick = () => { Sound.play("tap"); open(); if (S) now(); };
  if (location.hash.startsWith("#k=")) { link(location.hash); history.replaceState(null, "", location.pathname + location.search); }   // 合言葉をアドレス欄に残さない
  document.addEventListener("visibilitychange", () => now());
  addEventListener("online", () => now());
  paint(); now();
  return { touch, now, link, get state() { return state; } };
})();
