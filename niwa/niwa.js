"use strict";
/* はこにわの庭の画面：置く・動かす・とる・場所の切りかえ。さぎょうだいは dai.js、はたけ・家・見学・おくりもの・おみせは asobi.js。
   3つのファイルは 同じ名前を共有する（読みこむ順：mono → kura → niwa → dai → asobi）。 */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), M = window.Mono, I = M.ITEMS, src = k => `img/${k}.webp?v=2`, picOf = k => src((I[k] && I[k].pic) || k);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const FAM = window.Family, WHO = FAM && FAM.who ? FAM.who : "ane", OTHER = WHO === "oto" ? "ane" : "oto", NAME = w => FAM ? FAM.kids[w].name : "", face = w => `../face/${w}.webp`;
const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const store = { getItem: k => localStorage.getItem(k), setItem: (k, v) => { localStorage.setItem(k, v); if (FAM) FAM.touch(); } };
const kuraOf = w => window.Kura(store, FAM ? FAM.keyFor("niwa", w) : "kids-niwa-" + w, { kid: w, today, me: FAM ? FAM.me : undefined, peers: () => FAM ? FAM.peers("niwa", w) : [], buys: () => FAM ? FAM.data("buy", w) : {} });
const ku = kuraOf(WHO), kuO = kuraOf(OTHER);
let vk = ku, RO = false;                       // いま見ている庭。RO のときは 相手の庭（見るだけ）
Sound.attach($("#snd")); Sound.attach($("#snd2"));
function say(t) { if (!("speechSynthesis" in window) || !Sound.on) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = Voice.pick("ja"); u.lang = "ja-JP"; u.rate = .95; if (v) u.voice = v; u.pitch = Voice.isLow(v) ? 1.6 : 1.15; Sound.duck(Math.max(1500, t.length * 180)); speechSynthesis.speak(u); }
let msgT = 0; function msg(t, sp) { const m = $("#msg"); m.textContent = t; m.classList.add("on"); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove("on"), 2400); if (sp !== "") say(sp || t); }

/* ==== 庭の絵 ====
   場所の中の位置は よこ PL.w × たて1000 の目もり。k は画面1pxとの比、cam は左へ、camY は上へ どれだけ ずらして見ているか（上下は 横向きのスマホだけ） */
const world = $("#world"); let els = {}, CH = {}, SP = {}, GH = {}; let PL = M.PLACES[0], k = 1, cam = 0, camY = 0, SW = 0, SH = 0; const camOf = {};
const POSE = { stand: { h: 200 }, sit: { h: 185, dy: 16 }, sleep: { w: 250, dy: 0 }, eat: { h: 185 } };
function fit() {
  const r = $("#stage").getBoundingClientRect(), mid = k ? (cam + SW / 2) / k : 0, first = !SW; SW = r.width; SH = r.height; k = Math.max(SH / M.H, SW / PL.w);
  $("#bgw").style.cssText = `height:${M.H * k}px;width:${Math.max(1500, PL.w) * k}px`; $$("#bgw img").forEach(b => { b.style.width = 1500 * k + "px"; b.style.height = M.H * k + "px"; });
  pan(first ? 750 * k - SW / 2 : mid * k - SW / 2); drawAll();
}
const baseY = () => SH - M.H * k + camY;                  // 庭の上のはし
function pan(x, y = camY) {
  const max = Math.max(0, PL.w * k - SW); cam = clamp(x, 0, max); camY = clamp(y, 0, Math.max(0, M.H * k - SH)); world.style.transform = `translate3d(${-cam}px,${baseY()}px,0)`; $("#bgw").style.transform = `translate3d(${-cam}px,${camY}px,0)`;
  $("#go-l").hidden = cam < 8; $("#go-r").hidden = cam > max - 8;
}
let slideT = 0; function glideTo(x) { cancelAnimationFrame(slideT); const a = cam, t0 = performance.now(), f = t => { const u = Math.min(1, (t - t0) / 420); pan(a + (x - a) * (1 - (1 - u) ** 3)); if (u < 1) slideT = requestAnimationFrame(f); }; slideT = requestAnimationFrame(f); }
$("#go-l").onclick = () => { Sound.play("tap"); glideTo(cam - SW * .7); }; $("#go-r").onclick = () => { Sound.play("tap"); glideTo(cam + SW * .7); };
const toW = e => [(e.clientX + cam) / k, (e.clientY - baseY()) / k];
function at(e, x, y, z) { e._x = x; e._y = y; e.style.transform = `translate3d(${x * k}px,${y * k}px,0) translate(-50%,-100%)`; if (z != null) e.style.zIndex = Math.round(z); }
function mk(cls, img, w) { const e = el("div", "o " + cls, `<img src="${img}" alt="">`); e._w = w; world.append(e); return e; }
const size = e => { if (e._w) e.style.width = e._w * k + "px"; }, setSrc = (e, s) => { const im = e.firstChild; if (im.getAttribute("src") !== s) im.src = s; };
const anim = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), 420); };
const zOf = v => I[v[0]].wall && PL.wall ? I[v[0]].wall : v[3] && vk.get(v[3]) ? vk.get(v[3])[2] + 1 : v[2];

function drawItem(id) {
  const v = vk.get(id); let e = els[id]; if (!v || v[5] !== PL.id) { if (e) e.remove(); delete els[id]; return; }
  if (!e) { e = els[id] = mk("item" + (I[v[0]].walk ? " walk" : ""), picOf(v[0]), I[v[0]].w); e._id = id; e._k = v[0]; }
  size(e); at(e, v[1], v[2], zOf(v));
}
function drawChara(w, eating) {
  const c = vk.chara(PL.id, w), pose = eating ? "eat" : c.pose, p = POSE[pose]; let e = CH[w]; if (!e) { e = CH[w] = mk("chara", src(w + "-stand"), 0); e._chara = w; }
  setSrc(e, src(`${w}-${pose === "eat" ? "sit" : pose}`)); const im = e.firstChild;
  im.style.width = p.w ? "100%" : "auto"; im.style.height = p.h ? p.h * k + "px" : "auto"; e.style.width = p.w ? p.w * k + "px" : "";
  e.classList.toggle("sleep", pose === "sleep"); e.classList.toggle("eat", pose === "eat");
  const on = c.on && vk.get(c.on), seat = on ? I[on[0]].seat : 0; at(e, c.x, c.y - seat + (on ? p.dy || 0 : 0), on ? on[2] + 2 : c.y);
}
/* とれる所（にわ）・はたけ・家。fixed の中身は asobi.js が足す */
const fixed = { niwa: [() => Object.entries(M.SPOTS).forEach(([s, p]) => { const e = SP[s] = SP[s] || Object.assign(mk("spot", src(p.pic), p.w), { _spot: s, _hit: 0 }), g = vk.rest(s) > 0; e._w = g ? p.w : p.offw || p.w; setSrc(e, src(g ? p.pic : p.off || p.pic)); e.classList.toggle("none", !g && !p.off); size(e); at(e, ...p.at, p.at[1] - 20); })], hatake: [], ouchi: [] };
function drawFixed() { (fixed[PL.id] || []).forEach(f => f()); }
function drawAll() { const ids = new Set([...Object.keys(els), ...vk.at(PL.id).map(([id]) => id)]); ids.forEach(drawItem); Object.keys(M.CHARA).forEach(w => drawChara(w)); drawFixed(); drawGhost(); }
/* おてほん：相手の庭を うすく重ねる */
const OK = "kids2-otehon-" + WHO; let model = false; try { model = localStorage.getItem(OK) === "1"; } catch (e) {}
const ghosts = () => model && !RO ? kuO.at(PL.id) : [], same = (v, u) => v[0] === u[0] && Math.abs(v[1] - u[1]) < 14 && Math.abs(v[2] - u[2]) < 14;
function drawGhost() { Object.values(GH).forEach(e => e.remove()); GH = {}; const mine = ghosts().length ? ku.at(PL.id) : []; ghosts().forEach(([id, v]) => { if (mine.some(([, u]) => same(v, u))) return; const e = GH[id] = mk("ghost", picOf(v[0]), I[v[0]].w); size(e); at(e, v[1], v[2], 0); }); }
const snap = (key, x, y) => { y = clamp(y, ...(I[key].wall && PL.wall ? M.WALL : M.GROUND)); const g = ghosts().filter(([, v]) => v[0] === key && !ku.at(PL.id).some(([, u]) => same(v, u))).map(([, v]) => [Math.hypot(v[1] - x, v[2] - y), v]).filter(a => a[0] < 130).sort((a, b) => a[0] - b[0])[0]; return g ? g[1] : null; };

/* ---- 場所の切りかえ ---- */
function paintTabs() { $("#tabs").replaceChildren(...M.PLACES.map(p => { const b = el("button", "tab" + (p === PL ? " on" : ""), `<img src="${src({ niwa: "ki", hatake: "komugi", ouchi: "ie4" }[p.id] || p.id)}" alt=""><span>${p.n}</span>`); b.setAttribute("aria-label", p.n); b.onclick = () => goPlace(p.id); if (p.house && vk.stage() < 4) b.classList.add("lock"); return b; })); }
function goPlace(id, x) {
  const p = M.PLACES.find(p => p.id === id); if (!p) return; cancel();
  if (p.house && vk.stage() < 4) { Sound.play("ng"); if (RO) return msg("まだ おうちが ないよ"); if (PL.id !== "niwa") goPlace("niwa"); glideTo(M.HOUSE.at[0] * k - SW / 2); return msg("いえを たてると、はいれるよ"); }
  if (p !== PL || x != null) { camOf[PL.id] = (cam + SW / 2) / k; Sound.play("tap"); say(p.n); enter(p, x); }
}
function enter(p, x) { cancelAnimationFrame(slideT); PL = p; world.replaceChildren(); els = {}; CH = {}; SP = {}; GH = {}; $("#bgw").innerHTML = `<img src="${src(p.bg)}" alt="">` + (p.w > 1500 ? `<img src="${src(p.bg)}" alt="" style="transform:scaleX(-1)">` : ""); SW = 0; fit(); const c = x ?? camOf[p.id]; pan(c != null ? c * k - SW / 2 : cam, p.w > 1500 ? 0 : (M.H * k - SH) * .7); paintTabs(); $("#goal").classList.toggle("mini", !!p.house); }

/* ---- もちもの ---- */
function drawBag() {
  const b = $("#bag"), list = ku.bag(), sc = b.scrollLeft; b.innerHTML = list.length ? "" : `<p>${ku.mats().length ? "「つくる」で なにか つくろう" : "きを トントンすると、まるたが とれるよ"}</p>`;
  list.forEach(([id, n], i) => { const c = el("button", "chip" + (i === 0 && !ku.at("niwa").length ? " first" : ""), `<img src="${picOf(id)}" alt="${I[id].n}">${n > 1 ? `<i>${n}</i>` : ""}`); c._k = id; b.append(c); }); b.scrollLeft = sc;
}

/* ---- めあて（あとから足すときは 必ず後ろに） ---- */
const GOALS = [
  { img: "risu-sit", t: () => WHO === "oto" ? "しまりすを いすに すわらせよう" : "いすを つくって、しまりすを すわらせよう", ok: () => M.PLACES.some(p => ku.chara(p.id, "risu").pose === "sit") },
  { img: "tsukue", t: () => "つくえを つくろう", ok: () => ku.known("tsukue") },
  { img: "komugi", t: () => "はたけで なにか とろう", ok: () => !!ku.d.tane[0] || !!ku.d.tane[1] || Object.values(ku.d.tane).some(v => v[0]) },
  { img: "pan", t: () => "パンを つくろう", ok: () => ku.known("pan") },
  { img: "ie4", t: () => "いえを たてよう", ok: () => ku.stage() >= 4 },
  { img: "bed", t: () => "ベッドを つくろう", ok: () => ku.known("bed") },
  { img: "jampan", t: () => "ジャムパンを つくろう", ok: () => ku.known("jampan") },
  { img: "kuruma", t: () => "ずかんを ぜんぶ あつめよう", ok: () => M.RECIPES.every(r => ku.known(r.out)) },
];
function drawGoal() { const g = RO ? null : GOALS[ku.d.goal], b = $("#goal"); b.hidden = !g; if (!g) return; b.querySelector("img").src = src(g.img); b.querySelector("span").textContent = g.t(); }
function checkGoal() { const g = GOALS[ku.d.goal]; if (!g || !g.ok()) return; ku.setGoal(ku.d.goal + 1); setTimeout(() => { Sound.play("clear"); Haptic.buzz("long"); msg("やったね！ めあて たっせい！"); setTimeout(drawGoal, 2400); }, 500); }
$("#goal").onclick = () => { const g = GOALS[ku.d.goal]; if (g) say(g.t()); };

/* ---- さわる：引っぱる・庭をずらす・とる ----
   いちどに 1本の指だけ。とちゅうで切れたら（pointercancel など）、記録のとおりに描きなおす */
let H = null;
function grab(e, o) { if (H) return; cancelAnimationFrame(slideT); H = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, ...o }; }
$("#stage").addEventListener("pointerdown", e => {
  if (H || e.button > 0) return; e.preventDefault(); const t = e.target.closest(".o"), [x, y] = toW(e);
  if (t && t._id && !RO) grab(e, { kind: "item", e: t, ox: t._x - x, oy: t._y - y }); else if (t && t._chara && !RO) grab(e, { kind: "chara", e: t, ox: t._x - x, oy: t._y - y });
  else grab(e, { kind: "pan", on: t, cam, camY });
});
$("#bag").addEventListener("pointerdown", e => { const c = e.target.closest(".chip"); if (c && !(e.button > 0)) grab(e, { kind: "new", chip: c, k: c._k, bag: $("#bag").scrollLeft }); });
/* 横へ すべらせたら「もちもの」を送る。上へ出たら 引っぱりだす（ななめに引いても 取りこぼさない） */
const slide = () => { const b = $("#bag"), dx = H.lx - H.sx; if (H.kind !== "new" || b.scrollWidth <= b.clientWidth + 2 || !overTray() || (!H.slide && Math.abs(dx) < Math.abs(H.ly - H.sy) * 1.5)) return false; H.slide = true; b.scrollLeft = H.bag - dx; return true; };
function lift() {
  H.moved = true; if (H.kind === "pan") return;
  if (H.kind === "new") { H.e = mk("item", picOf(H.k), I[H.k].w); H.e._k = H.k; size(H.e); H.ox = 0; H.oy = 40 / k; H.chip.style.opacity = .35; say(I[H.k].n); }
  H.e.classList.remove("fall", "stroll"); H.e.classList.add("held"); H.e.style.zIndex = 5000; document.body.classList.add("drag"); Sound.play("tap");
  /* つくえの上の物・すわっている子も いっしょに動く */
  H.with = H.kind === "item" ? [...vk.at(PL.id).filter(([, v]) => v[3] === H.e._id).map(([id]) => els[id]), ...Object.keys(CH).filter(w => vk.chara(PL.id, w).on === H.e._id).map(w => CH[w])].filter(Boolean).map(x => { x.style.zIndex = 5001; x.classList.remove("fall"); return [x, x._x - H.e._x, x._y - H.e._y]; }) : [];
  if (H.kind === "chara") { H.e.classList.remove("sleep", "eat"); const im = H.e.firstChild; setSrc(H.e, src(`${H.e._chara}-stand`)); im.style.width = "auto"; im.style.height = POSE.stand.h * k + "px"; H.e.style.width = ""; H.ox = 0; H.oy = Math.max(H.oy, 60); }
}
const overTray = () => H.ly > innerHeight - $("#tray").offsetHeight;
function follow() {
  const x = (H.lx + cam) / k + H.ox, y = (H.ly - baseY()) / k + H.oy; at(H.e, x, y); (H.with || []).forEach(([e, dx, dy]) => at(e, x + dx, y + dy));
  document.body.classList.toggle("stow", H.kind === "item" && overTray());
  const n = H.kind === "chara" ? ku.seatAt(PL.id, x, y, H.e._chara) || ku.foodAt(PL.id, x, y) : ku.topAt(PL.id, x, y, H.e._k, H.e._id);
  if (n !== H.near) { if (els[H.near]) els[H.near].classList.remove("near"); if (els[n]) els[n].classList.add("near"); H.near = n; }
}
addEventListener("pointermove", e => {
  if (!H || e.pointerId !== H.id) return; H.lx = e.clientX; H.ly = e.clientY;
  if (!H.moved) { if (Math.hypot(H.lx - H.sx, H.ly - H.sy) < 9 && !H.slide) return; if (slide()) return; lift(); }
  if (H.kind === "pan") pan(H.cam - (H.lx - H.sx), H.camY + H.ly - H.sy); else follow();
}, { passive: true });
/* 画面のはしへ引っぱったら、庭をずらす */
(function edge() { if (H && H.moved && H.kind !== "pan") { const d = H.lx < 44 ? -1 : H.lx > innerWidth - 44 ? 1 : 0; const u = H.ly < 30 ? 1 : H.ly > innerHeight - $("#tray").offsetHeight - 26 ? -1 : 0; if ((d || (u && M.H * k > SH + 1)) && !overTray()) { pan(cam + d * 7, camY + u * 5); follow(); } } requestAnimationFrame(edge); })();
function letGo() { const h = H; H = null; if (els[h.near]) els[h.near].classList.remove("near"); document.body.classList.remove("drag", "stow"); if (h.chip) h.chip.style.opacity = ""; if (h.e) h.e.classList.remove("held"); if (late) setTimeout(refresh, 300); return h; }
function settle(e, snd = "knock") { anim(e, "pop"); Sound.play(snd); Haptic.buzz("short"); }
function glide(list, draw) { list.forEach(e => e.classList.add("fall")); draw(); setTimeout(() => list.forEach(e => e.classList.remove("fall")), 260); }
addEventListener("pointerup", e => {
  if (!H || e.pointerId !== H.id) return; const tray = overTray(), h = letGo();
  if (!h.moved) return h.slide ? 0 : tapped(h); if (h.kind === "pan") return;
  let x = h.e._x, y = h.e._y; const p = PL.id;
  if (h.kind === "chara") {
    const w = h.e._chara, food = ku.foodAt(p, x, y); if (food && !ku.seatAt(p, x, y, w)) { ku.setChara(p, w, x, y); return feed(w, food); }
    glide([h.e], () => { ku.setChara(p, w, x, y); drawChara(w); }); setTimeout(() => { settle(h.e); const c = ku.chara(p, w); if (c.pose === "sit") say(ku.get(c.on)[0] === "kuruma" ? "くるまに のったよ" : "すわったよ"); if (c.pose === "sleep") say("おやすみなさい"); checkGoal(); }, 250); return;
  }
  const key = h.e._k;
  if (tray) { if (h.kind === "new") h.e.remove(); else { const s = (h.with || []).map(w => w[0]); ku.stow(h.e._id); drawItem(h.e._id); glide(s, drawAll); Sound.play("start"); msg("しまったよ", ""); drawBag(); } return; }
  /* 食べ物を キャラクターの からだの上で はなすと 食べる */
  const mouth = I[key].use === "eat" && Object.keys(CH).find(w => { const c = CH[w]; return ku.chara(p, w).pose !== "sleep" && Math.abs(c._x - x) < 75 && y < c._y + 20 && y > c._y - 190; });
  const g = mouth ? null : snap(key, x, y); if (g) { x = g[1]; y = g[2]; }
  const on = mouth ? null : ku.topAt(p, x, y, key, h.e._id);
  if (h.kind === "new") { const id = ku.put(key, p, x, y, on); if (!id) { h.e.remove(); drawBag(); return msg("ここは いっぱいだよ。なにか しまってね"); } h.e._id = id; if (I[key].walk) h.e.classList.add("walk"); els[id] = h.e; drawBag(); } else ku.move(h.e._id, x, y, on);
  if (mouth) return feed(mouth, h.e._id);
  glide([h.e, ...(h.with || []).map(w => w[0])], drawAll); setTimeout(() => { settle(h.e, g ? "ok" : "knock"); if (g) msg("おてほんと いっしょ！"); }, 240);
});
const cancel = () => { if (!H) return; const h = letGo(); if (h.kind === "new" && h.e) h.e.remove(); drawAll(); };
addEventListener("pointercancel", e => { if (H && e.pointerId === H.id) cancel(); }); addEventListener("blur", cancel); addEventListener("contextmenu", e => e.preventDefault());

const eatT = {};
function feed(w, id) { if (!ku.eat(id)) return drawAll(); drawAll(); drawBag(); if (!ku.chara(PL.id, w).on) drawChara(w, true); else CH[w].classList.add("eat"); anim(CH[w], "hop"); Sound.play("ok"); say("もぐもぐ。おいしいね"); clearTimeout(eatT[w]); eatT[w] = setTimeout(() => { if (CH[w] && (!H || H.e !== CH[w])) drawChara(w); }, 2200); }
/* asobi.js が、はたけ（_plot）と 家（_house）を さわったときの動きを足す */
const taps = {};
function tapped(h) {
  if (h.kind === "new") { say(`${I[h.k].n}。うえに ひっぱってね`); return anim(h.chip, "hop"); }
  const t = h.e || h.on; if (!t) return;
  if (t._id) { const v = vk.get(t._id); if (!v) return; anim(t, "hop"); Sound.play("tap"); return RO && M.RECIPES.some(r => r.out === v[0]) ? msg(`${I[v[0]].n}。つくりかたを きいてみよう`) : say(I[v[0]].n); }
  if (t._chara) { anim(t, "hop"); Sound.play("tap"); return say(M.CHARA[t._chara].n); }
  if (t._spot) return RO ? say("ここは みるだけだよ") : dig(t); if (t._plot != null) return taps.plot(t); if (t._house) return taps.house(t);
}
function toolAnim(t, tool) { const a = el("div", "tl", `<img src="${src(tool)}" alt="">`); world.append(a); a.style.width = 130 * k + "px"; a.style.transform = `translate3d(${(t._x + 20) * k}px,${(t._y - 150) * k}px,0)`; setTimeout(() => a.remove(), 300); }
/* とれた物が「つくる」へ とんでいく */
function fly(t, key, n) { const r = t.getBoundingClientRect(), to = (I[key].mat ? $("#make") : $("#bag")).getBoundingClientRect(); for (let j = 0; j < n; j++) { const f = el("img", "fly"); f.src = picOf(key); f.alt = ""; f.style.transform = `translate(${r.left + r.width / 2 - 32 + j * 40}px,${r.bottom - 60}px)`; document.body.append(f); void f.offsetWidth; f.style.transitionDelay = j * .12 + "s"; f.style.transform = `translate(${to.left + 20}px,${to.top}px) scale(.5)`; setTimeout(() => f.remove(), 950); } }
function dig(t) {
  const s = t._spot, p = M.SPOTS[s]; if (!ku.rest(s)) { anim(t, "shake"); Sound.play("tap"); return msg(p.get === "maruta" ? "また あした はえるよ" : "また あした とれるよ"); }
  toolAnim(t, p.tool); anim(t, "shake"); Sound.play(p.se); Haptic.buzz("short"); if (++t._hit < p.tap) return; t._hit = 0;
  const n = ku.take(s); drawFixed(); drawBag(); if (p.tap > 1) Sound.play("ok"); msg(`${I[p.get].n}が ${n}こ とれたよ`, `${I[p.get].n}が ${n}こ、とれたよ`); fly(t, p.get, n);
}

/* どうぶつは 置いた所の まわりを ゆっくり歩く（記録の位置は 変えない） */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
setInterval(() => { if (document.hidden || calm) return; let n = 3; Object.values(els).sort(() => Math.random() - .5).forEach(e => { if (!n || !e.classList.contains("walk") || (H && H.e === e) || Math.random() < .45) return; const v = vk.get(e._id); if (!v) return; const x = clamp(v[1] + (Math.random() - .5) * 320, 60, PL.w - 60), d = Math.abs(x - e._x); if (d < 20) return; n--; e.classList.add("stroll"); e.style.transitionDuration = d / 90 + "s"; e.firstChild.style.scale = x > e._x ? "-1 1" : "1 1"; at(e, x, v[2]); }); }, 2600);

/* ほかの端末の記録が とどいたとき・日がかわったとき。引っぱっている間は 待つ */
let late = false; function refresh() { if (H) { late = true; return; } late = false; ku.load(); kuO.load(); drawAll(); if (!RO) drawBag(); drawGoal(); paintTabs(); if (window.paintSide) paintSide(); }
