/* はこにわの 持ち物・作る・とる・置く・そだてるの計算。画面には ふれない（test/niwa.test.js で確かめる）。
   ・持ち物の残りは 保存しない。はじめ＋もらった＋開けた箱＋開けたおくりもの＋買った物 − 使った − いま置いてある数。
   ・もらった数・使った数・その日にとった数・箱のもとは、端末ごとに別々に持つ（c・day・box に 自分の番号 me の分だけを書く）。
     ほかの端末の分は peers() でもらい、読むときに足す。置いた物・はたけは 新しいほう、印は どちらかにあれば○（family.js の合わせ方）。
   ・記録は 操作のたびに 読み直してから書く。ほかの画面や 共有が 先に書いていても 消さないため。
   ・置いた物 put：番号 → [品物, x, y, のっている つくえの番号, 更新した時刻, 場所]。しまうと 場所が ""（30日のこす）。 */
window.Kura = (store, key, { kid = "", today, me = "local000", peers = () => [], buys = () => ({}) } = {}) => {
  const M = window.Mono, I = M.ITEMS, has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), num = (v, d = 0) => Number.isFinite(v) ? v : d, obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), place = id => M.PLACES.find(p => p.id === id) || M.PLACES[0], ST = M.START.all, SK = M.START[kid] || {};
  const inX = (x, p) => Math.round(clamp(num(x), 0, place(p).w)), inY = (y, k, p) => I[k] && I[k].wall && place(p).wall ? Math.round(clamp(num(y), ...M.WALL)) : Math.round(clamp(num(y), ...M.GROUND));
  let d, seq = 0;
  function load() {
    let r = null; try { r = JSON.parse(store.getItem(key)); } catch (e) {} r = obj(r); if (r.v !== 2) r = {};
    d = { v: 2, c: { [me]: {} }, day: { [me]: {} }, box: { [me]: {} }, put: {}, chara: {}, rec: {}, tane: {}, gift: {}, open: {}, house: {}, miss: {}, goal: Math.max(0, Math.floor(num(r.goal))) };
    Object.entries(obj(obj(r.c)[me])).forEach(([k, v]) => { if (has(I, k) && Array.isArray(v)) d.c[me][k] = [Math.max(0, num(v[0])), Math.max(0, num(v[1]))]; });
    const t = today(); Object.entries(obj(obj(r.day)[me])).forEach(([k, v]) => { if (k >= t) d.day[me][k] = { ...obj(v) }; }); Object.entries(obj(obj(r.box)[me])).forEach(([k, v]) => { if (num(v) > 0) d.box[me][k] = v; });
    Object.entries(obj(r.put)).forEach(([id, v]) => { if (/^[a-z0-9]{1,24}$/.test(id) && Array.isArray(v) && has(I, v[0]) && !I[v[0]].mat) d.put[id] = [v[0], num(v[1]), num(v[2], M.H), typeof v[3] === "string" ? v[3] : null, num(v[4]), v[5] === "" ? "" : place(v[5]).id]; });
    Object.values(d.put).forEach(v => { if (!v[5]) return; const t = v[3] && has(d.put, v[3]) ? d.put[v[3]] : null; v[1] = inX(v[1], v[5]); if (t && t[5] === v[5] && I[t[0]].top && I[v[0]].on) v[2] = inY(t[2]) - I[t[0]].top; else { v[3] = null; v[2] = inY(v[2], v[0], v[5]); } });
    M.PLACES.forEach(p => Object.keys(M.CHARA).forEach(w => { const c = obj(r.chara)[`${p.id}-${w}`], a = Array.isArray(c) ? c : []; d.chara[`${p.id}-${w}`] = [Number.isFinite(a[0]) ? inX(a[0], p.id) : M.CHARA[w].at[0], Number.isFinite(a[1]) ? inY(a[1]) : M.CHARA[w].at[1], typeof a[2] === "string" ? a[2] : null, num(a[3])]; }));
    M.PLOTS.forEach((_, i) => { const v = obj(r.tane)[i]; if (Array.isArray(v)) d.tane[i] = [M.SEEDS.includes(v[0]) ? v[0] : "", typeof v[1] === "string" ? v[1] : "", num(v[2])]; });
    ["rec", "open", "house"].forEach(k => Object.keys(obj(r[k])).forEach(x => { if (/^[a-z0-9-]{1,20}$/.test(x)) d[k][x] = 1; }));
    Object.entries(obj(r.gift)).forEach(([id, v]) => { if (Array.isArray(v) && has(I, v[0])) d.gift[id] = v.slice(0, 4); }); Object.entries(obj(r.miss)).forEach(([k, v]) => { if (num(v) > 0) d.miss[k] = v; });
    return d;
  }
  const save = () => { const old = Date.now() - 30 * 864e5; Object.entries(d.put).forEach(([id, v]) => { if (!v[5] && v[4] < old) delete d.put[id]; }); try { store.setItem(key, JSON.stringify(d)); } catch (e) {} };
  const op = f => (...a) => { load(); return f(...a); };
  const now = v => Math.max(Date.now(), num(v) + 1);
  load();

  /* ほかの端末の分。同じ番号が2つ届いたら（共有を つなぎ直した端末）多いほうだけ */
  function others(part, k) { const by = {}; peers().forEach(p => Object.entries(obj(p && p[part])).forEach(([c, o]) => { if (c === me) return; const v = obj(o)[k]; if (v == null) return; const b = by[c]; by[c] = Array.isArray(v) ? (b ? [Math.max(b[0], v[0]), Math.max(b[1], v[1])] : v) : typeof v === "object" ? { ...b, ...v } : Math.max(b || 0, v); })); return Object.values(by); }
  const add = (k, g, u = 0) => { const v = d.c[me][k] = d.c[me][k] || [0, 0]; v[0] += g; v[1] += u; };

  /* 箱。かず・もじの点（端末ごと）を足して、BOXPT 点で1箱、1日 BOXES まで。中身は 日付と番号で決まる */
  function boxOf(id) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; const a = M.BOXMATS, x = h % a.length, y = (x + 1 + Math.floor(h / a.length) % (a.length - 1)) % a.length; return { maruta: 2, [a[x]]: 1, [a[y]]: 1 }; }
  function boxes() { const days = new Set(Object.keys(d.box[me])); peers().forEach(p => Object.values(obj(p && p.box)).forEach(o => Object.keys(obj(o)).forEach(x => days.add(x)))); const r = [];
    [...days].sort().forEach(t => { const n = Math.min(M.BOXES, Math.floor((num(d.box[me][t]) + others("box", t).reduce((s, v) => s + num(v), 0)) / M.BOXPT)); for (let i = 0; i < n; i++) if (!d.open[`${t}-${i}`]) r.push(`${t}-${i}`); }); return r; }
  const openBox = op(id => { if (!boxes().includes(id)) return null; d.open[id] = 1; save(); return boxOf(id); });

  const sumOpen = k => Object.keys(d.open).reduce((n, id) => n + (boxOf(id)[k] || 0), 0), gifted = k => Object.values(d.gift).filter(g => g[0] === k && g[3]).length, bought = k => Object.values(buys() || {}).filter(v => v && v[0] === k).length;
  const live = v => !!v[5], placed = k => Object.values(d.put).filter(v => live(v) && v[0] === k).length;
  const left = k => { const c = [...others("c", k), d.c[me][k] || [0, 0]].reduce((s, v) => s + num(v[0]) - num(v[1]), 0); return Math.max(0, (ST[k] || 0) + (SK[k] || 0) + c + sumOpen(k) + gifted(k) + bought(k) - placed(k)); };
  const bag = () => Object.keys(I).filter(k => !I[k].mat && left(k)).map(k => [k, left(k)]), mats = () => Object.keys(I).filter(k => (M.RECIPES.some(r => r.mats.includes(k)) || (I[k].mat && !I[k].seed)) && left(k));
  const sig = a => [...a].sort().join(), cnt = (a, k) => a.filter(x => x === k).length;

  /* 作る。できたら { out, say, fresh }、できないときは { out: null, why }（empty からっぽ・short 足りない・more あと何か・wrong 合わない） */
  const make = op((tool, ms) => {
    if (!ms.length) return { out: null, why: "empty" }; if (ms.some(k => cnt(ms, k) > left(k))) return { out: null, why: "short" };
    const r = M.RECIPES.find(r => r.tool === tool && sig(r.mats) === sig(ms));
    if (!r) return { out: null, why: M.RECIPES.some(r => r.tool === tool && r.mats.length > ms.length && ms.every(k => cnt(ms, k) <= cnt(r.mats, k))) ? "more" : "wrong" };
    ms.forEach(k => add(k, 0, 1)); add(r.out, 1); const fresh = !d.rec[r.out]; d.rec[r.out] = 1; save(); return { out: r.out, say: r.say, fresh };
  });
  /* いっしょに つくった分を 受けとる */
  const receive = op(out => { add(out, 1); d.rec[out] = 1; save(); });
  const known = out => !!d.rec[out], miss = op(out => { d.miss[out] = (d.miss[out] || 0) + 1; save(); }), hint = out => (d.miss[out] || 0) >= 4 ? 2 : (d.miss[out] || 0) >= 2 ? 1 : 0;

  /* とる。日付が きょうより先の記録も 数に入れる（時計を戻しても 増えない） */
  const took = s => { const t = today(); let n = 0; Object.entries(d.day[me]).forEach(([k, v]) => { if (k >= t) n += num(v[s]); }); const ds = new Set(); peers().forEach(p => Object.values(obj(p && p.day)).forEach(o => Object.keys(obj(o)).forEach(k => { if (k >= t) ds.add(k); }))); ds.forEach(k => others("day", k).forEach(v => n += num(v[s]))); return n; };
  const rest = s => M.SPOTS[s].max ? Math.max(0, M.SPOTS[s].max - took(s)) : Infinity;
  const take = op(s => { const p = has(M.SPOTS, s) && M.SPOTS[s]; if (!p || !rest(s)) return 0; if (p.max) { const o = d.day[me][today()] = d.day[me][today()] || {}; o[s] = (o[s] || 0) + 1; } add(p.get, p.n); save(); return p.n; });

  /* はたけ。plot → { s 種, st: empty から・dry 水がいる・wet あした育つ・ripe 育った } */
  const plot = i => { const v = d.tane[i]; if (!v) return M.RIPE[i] ? { s: M.RIPE[i], st: "ripe" } : { s: "", st: "empty" }; return !v[0] ? { s: "", st: "empty" } : { s: v[0], st: !v[1] ? "dry" : v[1] < today() ? "ripe" : "wet" }; };
  const setPlot = (i, s, w) => { d.tane[i] = [s, w, now(d.tane[i] && d.tane[i][2])]; save(); return true; };
  const sow = op((i, s) => { if (!M.PLOTS[i] || plot(i).st !== "empty" || !M.SEEDS.includes(s)) return false; if (I[s].seed) { if (!left(s)) return false; add(s, 0, 1); } return setPlot(i, s, ""); });
  const water = op(i => plot(i).st === "dry" && setPlot(i, d.tane[i][0], today()));
  const reap = op(i => { const p = plot(i); if (p.st !== "ripe") return null; const k = p.s === "nijitane" ? "nijihana" : p.s, n = p.s === "nijitane" ? 1 : M.CROP; add(k, n); setPlot(i, "", ""); return [k, n]; });

  /* 家 */
  const stage = () => { let n = 0; while (n < M.HOUSE.steps.length && d.house["h" + n]) n++; return n; };
  const canBuild = () => { const s = M.HOUSE.steps[stage()]; return !!s && Object.entries(s.need).every(([k, n]) => left(k) >= n); };
  const build = op(() => { const i = stage(); if (!canBuild()) return null; const s = M.HOUSE.steps[i]; Object.entries(s.need).forEach(([k, n]) => add(k, 0, n)); d.house["h" + i] = 1; save(); return s; });

  /* 置く */
  const at = p => Object.entries(d.put).filter(([, v]) => v[5] === p), riders = id => Object.values(d.put).filter(v => live(v) && v[3] === id), sitters = id => Object.values(d.chara).filter(c => c[2] === id);
  const get = id => { const v = d.put[id]; return v && live(v) ? v : null; };
  /* (x, y) ではなしたとき、k が のる つくえ */
  function topAt(p, x, y, k, self) { if (!I[k].on) return null; const c = at(p).filter(([id, v]) => id !== self && I[v[0]].top && Math.abs(x - v[1]) < I[v[0]].w / 2 && y > v[2] - I[v[0]].top - 190 && y < v[2] - 30); return c.length ? c.sort((a, b) => b[1][2] - a[1][2])[0][0] : null; }
  function seat(v, x, y, on) { const t = on && get(on); if (t && t[5] === v[5] && I[t[0]].top && I[v[0]].on) { const r = I[t[0]].w / 2 - 20; v[1] = Math.round(clamp(num(x), t[1] - r, t[1] + r)); v[2] = t[2] - I[t[0]].top; v[3] = on; } else { v[1] = inX(x, v[5]); v[2] = inY(y, v[0], v[5]); v[3] = null; } v[4] = now(v[4]); }
  const put = op((k, p, x, y, on) => {
    if (!has(I, k) || I[k].mat || !left(k) || at(p).length >= M.MAX) return null;
    const id = Date.now().toString(36) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 6), v = [k, 0, 0, null, 0, place(p).id]; seat(v, x, y, on); d.put[id] = v; save(); return id;
  });
  const move = op((id, x, y, on) => {
    const v = get(id); if (!v) return; const x0 = v[1]; seat(v, x, y, on);
    riders(id).forEach(r => { r[1] = inX(r[1] + v[1] - x0, r[5]); r[2] = v[2] - I[v[0]].top; r[4] = now(r[4]); }); sitters(id).forEach(c => { c[0] = v[1]; c[1] = v[2]; c[3] = now(c[3]); }); save();
  });
  function drop(id) { const v = d.put[id]; riders(id).forEach(r => { r[3] = null; r[2] = inY(v[2]); r[4] = now(r[4]); }); sitters(id).forEach(c => { c[2] = null; c[1] = inY(v[2]); c[3] = now(c[3]); }); v[3] = null; v[5] = ""; v[4] = now(v[4]); }
  const stow = op(id => { if (get(id)) { drop(id); save(); } });

  /* キャラクター。どの場所にも 1ぴきずつ いる */
  const chara = (p, w) => { const c = d.chara[`${p}-${w}`], v = c[2] && get(c[2]), ok = v && v[5] === p && I[v[0]].seat; return ok ? { x: v[1], y: v[2], on: c[2], pose: I[v[0]].use } : { x: c[0], y: inY(c[1]), on: null, pose: "stand" }; };
  const near = (x, y, v, r) => Math.abs(x - v[1]) < Math.max(r, I[v[0]].w / 2) && Math.abs(y - v[2]) < r + (I[v[0]].seat || 0);
  const seatAt = (p, x, y, w) => { const c = at(p).filter(([id, v]) => I[v[0]].seat && near(x, y, v, 90) && !Object.keys(M.CHARA).some(k => k !== w && chara(p, k).on === id)); return c.length ? c.sort((a, b) => Math.hypot(a[1][1] - x, a[1][2] - y) - Math.hypot(b[1][1] - x, b[1][2] - y))[0][0] : null; };
  const setChara = op((p, w, x, y) => { const k = `${p}-${w}`, s = seatAt(p, x, y, w), v = s && d.put[s]; d.chara[k] = v ? [v[1], v[2], s, now(d.chara[k][3])] : [inX(x, p), inY(y), null, now(d.chara[k][3])]; save(); return chara(p, w); });
  const foodAt = (p, x, y) => { const f = at(p).find(([, v]) => I[v[0]].use === "eat" && Math.abs(x - v[1]) < 130 && Math.abs(y - (v[3] && get(v[3]) ? d.put[v[3]][2] : v[2])) < 130); return f ? f[0] : null; };
  const eat = op(id => { const v = get(id); if (!v) return false; drop(id); add(v[0], 0, 1); save(); return true; });

  /* おくりもの。あげる側は give で1つ減らし、もらう側の記録に accept で入れる（どちらも あげる子の端末で、同時に） */
  const sentToday = (to, from) => Object.values(to.d.gift).filter(g => g[1] === from && g[2] === today()).length;
  function give(to, k) { load(); to.load(); if (!kid || !left(k) || sentToday(to, kid) >= M.GIFTS) return false; add(k, 0, 1); save(); to.accept(k, kid); return true; }
  const accept = op((k, from) => { d.gift[Date.now().toString(36) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 6)] = [k, from, today(), 0]; save(); });
  const gifts = () => Object.entries(d.gift).filter(([, g]) => !g[3]).map(([id, g]) => ({ id, k: g[0], from: g[1] }));
  const openGift = op(id => { const g = d.gift[id]; if (!g || g[3]) return null; g[3] = 1; save(); return g[0]; });
  const setGoal = op(n => { d.goal = Math.max(d.goal, n); save(); });

  return { get d() { return d; }, load, left, bag, mats, make, receive, known, miss, hint, take, rest, plot, sow, water, reap, stage, canBuild, build, at, get, topAt, put, move, stow, chara, setChara, seatAt, foodAt, eat, give, accept, gifts, openGift, sentToday, boxes, openBox, boxOf, setGoal, today };
};
