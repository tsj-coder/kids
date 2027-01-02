/* はこにわの 持ち物・作る・置くの計算。画面には ふれない（test/niwa.test.js で確かめる）。
   ・持ち物の残りは 保存しない。もらった − 使った − いま置いてある数 で、いつも数え直す。
   ・置いた物 put：番号 → [品物, x, y, のっている つくえの番号, 更新した時刻, 場所]。場所は いまは "niwa" だけ。 */
window.Kura = (store, key, { kid = "", today } = {}) => {
  const M = window.Mono, I = M.ITEMS, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = (v, d = 0) => Number.isFinite(v) ? v : d, obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inX = x => Math.round(clamp(num(x), 0, M.W)), inY = y => Math.round(clamp(num(y), ...M.GROUND));
  const counts = o => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => has(I, k) && v > 0).map(([k, v]) => [k, Math.min(9999, Math.floor(v))]));
  const stand = w => ({ x: M.CHARA[w].at[0], y: M.CHARA[w].at[1], on: null, pose: "stand" });
  function load() {
    let r = null; try { r = JSON.parse(store.getItem(key)); } catch (e) {}
    if (!r || typeof r !== "object" || !r.v) { const got = { ...M.START.all }; Object.entries(M.START[kid] || {}).forEach(([k, n]) => got[k] = (got[k] || 0) + n); r = { v: 1, got }; }
    const d = { v: 1, got: counts(r.got), used: counts(r.used), put: {}, chara: {}, trees: {}, rec: {}, miss: {}, goal: Math.floor(num(r.goal)) };
    Object.entries(obj(r.put)).forEach(([id, v]) => { if (/^[a-z0-9]{1,20}$/.test(id) && Array.isArray(v) && has(I, v[0]) && !I[v[0]].mat) d.put[id] = [v[0], inX(v[1]), num(v[2], M.H), typeof v[3] === "string" ? v[3] : null, num(v[4]), "niwa"]; });
    Object.values(d.put).forEach(v => { const t = v[3] && has(d.put, v[3]) ? d.put[v[3]] : null; if (t && I[t[0]].top && I[v[0]].on && !t[3]) v[2] = inY(t[2]) - I[t[0]].top; else { v[3] = null; v[2] = inY(v[2]); } });
    Object.keys(M.CHARA).forEach(w => { const c = obj(obj(r.chara)[w]), s = stand(w), p = c.on && has(d.put, c.on) ? d.put[c.on] : null; d.chara[w] = p && I[p[0]].seat ? { x: p[1], y: p[2], on: c.on, pose: I[p[0]].use } : { x: inX(num(c.x, s.x)), y: inY(num(c.y, s.y)), on: null, pose: "stand" }; });
    M.TREES.forEach((_, i) => { const t = obj(r.trees)[i]; if (typeof t === "string") d.trees[i] = t; });
    M.RECIPES.forEach(({ out }) => { if (obj(r.rec)[out]) d.rec[out] = 1; const m = num(obj(r.miss)[out]); if (m > 0) d.miss[out] = m; });
    return d;
  }
  const d = load(), save = () => { try { store.setItem(key, JSON.stringify(d)); } catch (e) {} };
  let seq = 0; const add = (o, k, n) => o[k] = (o[k] || 0) + n, placed = k => Object.values(d.put).filter(v => v[0] === k).length, touch = v => v[4] = Date.now();
  const left = k => Math.max(0, (d.got[k] || 0) - (d.used[k] || 0) - placed(k));
  const bag = () => Object.keys(I).filter(k => !I[k].mat && left(k)).map(k => [k, left(k)]);
  const sig = a => [...a].sort().join();

  /* 作る。できたら { out, say, fresh }、できないときは { out: null, why }（empty からっぽ・short 足りない・more あと何か・wrong 合わない） */
  function make(tool, mats) {
    if (!mats.length) return { out: null, why: "empty" };
    if (mats.some(k => mats.filter(x => x === k).length > left(k))) return { out: null, why: "short" };
    const r = M.RECIPES.find(r => r.tool === tool && sig(r.mats) === sig(mats));
    if (!r) { const part = M.RECIPES.some(r => r.tool === tool && r.mats.length > mats.length && mats.every(k => mats.filter(x => x === k).length <= r.mats.filter(x => x === k).length)); return { out: null, why: part ? "more" : "wrong" }; }
    mats.forEach(k => add(d.used, k, 1)); add(d.got, r.out, 1); const fresh = !d.rec[r.out]; d.rec[r.out] = 1; save(); return { out: r.out, say: r.say, fresh };
  }
  const known = out => !!d.rec[out], miss = out => { add(d.miss, out, 1); save(); }, hint = out => (d.miss[out] || 0) >= 4 ? 2 : (d.miss[out] || 0) >= 2 ? 1 : 0;

  /* 木。切った日より後の日になったら また生える */
  const grown = i => !!M.TREES[i] && !(d.trees[i] >= today());
  function chop(i) { if (!grown(i)) return 0; d.trees[i] = today(); add(d.got, "maruta", M.LOGS); save(); return M.LOGS; }

  /* 置く */
  const riders = id => Object.values(d.put).filter(v => v[3] === id), sitters = id => Object.values(d.chara).filter(c => c.on === id);
  /* (x, y) ではなしたとき、k が のる つくえ */
  function topAt(x, y, k, self) {
    if (!I[k].on) return null;
    const c = Object.entries(d.put).filter(([id, v]) => id !== self && I[v[0]].top && Math.abs(x - v[1]) < I[v[0]].w / 2 && y > v[2] - I[v[0]].top - 190 && y < v[2] - 30); return c.length ? c.sort((a, b) => b[1][2] - a[1][2])[0][0] : null;
  }
  function seat(v, x, y, on) { const t = on && d.put[on]; if (t && I[t[0]].top && I[v[0]].on) { const r = I[t[0]].w / 2 - 20; v[1] = Math.round(clamp(num(x), t[1] - r, t[1] + r)); v[2] = t[2] - I[t[0]].top; v[3] = on; } else { v[1] = inX(x); v[2] = inY(y); v[3] = null; } touch(v); }
  function put(k, x, y, on) {
    if (!has(I, k) || I[k].mat || !left(k) || Object.keys(d.put).length >= M.MAX) return null;
    const id = Date.now().toString(36) + (seq++).toString(36), v = [k, 0, 0, null, 0, "niwa"]; seat(v, x, y, on); d.put[id] = v; save(); return id;
  }
  function move(id, x, y, on) {
    const v = d.put[id]; if (!v) return; const x0 = v[1]; seat(v, x, y, on);
    riders(id).forEach(r => { r[1] += v[1] - x0; r[2] = v[2] - I[v[0]].top; touch(r); }); sitters(id).forEach(c => { c.x = v[1]; c.y = v[2]; }); save();
  }
  function drop(id) { const v = d.put[id]; riders(id).forEach(r => { r[3] = null; r[2] = inY(v[2]); touch(r); }); sitters(id).forEach(c => { c.on = null; c.pose = "stand"; c.y = inY(v[2]); }); delete d.put[id]; }
  function stow(id) { if (!d.put[id]) return; drop(id); save(); }

  /* キャラクター */
  const near = (x, y, v, r) => Math.abs(x - v[1]) < Math.max(r, I[v[0]].w / 2) && Math.abs(y - v[2]) < r + (I[v[0]].seat || 0);
  const seatAt = (x, y, w) => { const c = Object.entries(d.put).filter(([id, v]) => I[v[0]].seat && near(x, y, v, 90) && !Object.entries(d.chara).some(([k, c]) => k !== w && c.on === id)); return c.length ? c.sort((a, b) => Math.hypot(a[1][1] - x, a[1][2] - y) - Math.hypot(b[1][1] - x, b[1][2] - y))[0][0] : null; };
  function chara(w, x, y) { const s = seatAt(x, y, w), v = s && d.put[s]; d.chara[w] = v ? { x: v[1], y: v[2], on: s, pose: I[v[0]].use } : { x: inX(x), y: inY(y), on: null, pose: "stand" }; save(); return d.chara[w]; }
  const foodAt = (x, y) => { const f = Object.entries(d.put).find(([, v]) => I[v[0]].use === "eat" && Math.abs(x - v[1]) < 130 && Math.abs(y - (v[3] ? d.put[v[3]][2] : v[2])) < 130); return f ? f[0] : null; };
  const eat = id => { const v = d.put[id]; if (!v) return false; drop(id); add(d.used, v[0], 1); save(); return true; };
  return { d, left, bag, make, known, miss, hint, grown, chop, topAt, put, move, stow, chara, seatAt, foodAt, eat, save };
};
