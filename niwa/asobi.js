"use strict";
/* はたけ・家・見学・おてほん・おくりもの・箱・おみせ と、はじめの処理 */
/* ---- 小さな窓 ---- */
function panel(title, html, set) { $("#msg").classList.remove("on"); const p = $("#panel"); p.innerHTML = `<div role="dialog" aria-modal="true"><div class="top"><h3>${title}</h3><button class="ico" id="px" aria-label="とじる">✕</button></div>${html}</div>`; p.hidden = false; $("#px").onclick = () => { Sound.play("tap"); closePanel(); }; if (set) set(p); }
const closePanel = () => { $("#panel").hidden = true; }; $("#panel").addEventListener("click", e => { if (e.target === $("#panel")) closePanel(); });
const tile = (k, sub, attr = "") => `<button class="ti" data-k="${k}" ${attr}><span class="p"><img src="${picOf(k)}" alt=""></span>${I[k].n}${sub ? `<small>${sub}</small>` : ""}</button>`;

/* ---- はたけ ---- */
const RIPEPIC = { wata: "s-wata", komugi: "s-komugi", hana: "s-hana", ichigo: "s-ichigo", imo: "s-imo", kome: "s-kome", nijitane: "nijihana" };
fixed.hatake.push(() => M.PLOTS.forEach(([x, y], i) => {
  const p = vk.plot(i), e = SP["p" + i] = SP["p" + i] || Object.assign(mk("plot", src("une"), M.PLOTW), { _plot: i }), niji = p.st === "ripe" && p.s === "nijitane";
  setSrc(e, src(p.st === "empty" ? "une" : p.st !== "ripe" ? "me" : niji ? "s-nijitane" : RIPEPIC[p.s])); e.classList.toggle("wet", p.st === "wet"); size(e); at(e, x, y, y - 150);
  let b = e.querySelector("i"); const ic = RO ? "" : p.st === "dry" ? "jouro" : p.st === "ripe" ? (niji ? "nijihana" : p.s) : ""; if (b && (!ic || b._ic !== ic)) { b.remove(); b = null; } if (ic && !b) { b = el("i", "need", `<img src="${src(ic)}" alt="">`); b._ic = ic; e.append(b); }
}));
taps.plot = t => {
  const i = t._plot, p = vk.plot(i); if (RO) return say(p.s ? I[p.s].n : "はたけだよ"); Haptic.buzz("short");
  if (p.st === "empty") { Sound.play("tap"); say("なにを うえる？"); return panel("なにを うえる？", `<div class="gd">${M.SEEDS.filter(s => !I[s].seed || ku.left(s)).map(s => tile(s, I[s].seed ? `あと ${ku.left(s)}` : "")).join("")}</div>`, q => q.querySelectorAll(".ti").forEach(b => b.onclick = () => { closePanel(); if (ku.sow(i, b.dataset.k)) { Sound.play("dig"); toolAnim(t, "scoop"); drawFixed(); anim(t, "pop"); msg("たねを まいたよ。みずを あげよう"); checkGoal(); } })); }
  if (p.st === "dry") { ku.water(i); toolAnim(t, "jouro"); Sound.play("splash"); drawFixed(); return msg("みずを あげたよ。あした そだつよ"); }
  if (p.st === "wet") { anim(t, "shake"); Sound.play("tap"); return msg(`${I[p.s].n}は、あした そだつよ`); }
  const r = ku.reap(i); if (!r) return; anim(t, "pop"); Sound.play("ok"); drawFixed(); drawBag(); fly(t, ...r); msg(`${I[r[0]].n}が ${r[1]}こ とれたよ`); checkGoal();
};

/* ---- 家 ---- */
fixed.niwa.push(() => { const n = vk.stage(), e = SP.ie = SP.ie || Object.assign(mk("ie", src("akichi"), M.HOUSE.w), { _house: 1 }); setSrc(e, src(n ? "ie" + n : "akichi")); size(e); at(e, ...M.HOUSE.at, M.HOUSE.at[1] - 40); });
taps.house = t => {
  const n = vk.stage(); if (n >= 4) return goPlace("ouchi"); if (RO) return say("いえを たてている ところだよ");
  const s = M.HOUSE.steps[n], ok = ku.canBuild(); Sound.play("tap"); say(`${s.n}を つくろう。${Object.entries(s.need).map(([m, c]) => `${I[m].n} ${c}こ`).join("と、")} いるよ`);
  panel(`いえを たてよう：${s.n}`, `<div class="steps">${M.HOUSE.steps.map((x, i) => `<span class="${i < n ? "ok" : i === n ? "now" : ""}"><img src="${src("ie" + (i + 1))}" alt="">${x.n}</span>`).join("")}</div><div class="gd">${Object.entries(s.need).map(([m, c]) => tile(m, `${Math.min(ku.left(m), c)} / ${c}`, ku.left(m) >= c ? "" : 'style="opacity:.55"')).join("")}</div><button class="big" id="tate" ${ok ? "" : 'style="opacity:.5"'}>たてる！</button>`, q => {
    q.querySelectorAll(".ti").forEach(b => b.onclick = () => ku.left(b.dataset.k) >= s.need[b.dataset.k] ? say(`${I[b.dataset.k].n}は そろったよ`) : msg(I[b.dataset.k].at || "さぎょうだいで つくろう"));
    $("#tate").onclick = () => { const x = ku.build(); if (!x) { Sound.play("ng"); return msg("まだ たりないよ"); } closePanel(); drawBag(); work("kana", Object.keys(x.need), { house: src("ie" + (n + 1)), name: x.n, say: x.say, fresh: true }); }; });
};

/* ---- 右のボタン：相手の庭・はこ・おみせ・おてほんを やめる ---- */
const boxN = () => ku.boxes().length + ku.gifts().length;
window.paintSide = () => {
  const s = [], b = (cls, html, label, fn) => { const e = el("button", "sb " + cls, html); e.setAttribute("aria-label", label); e.onclick = fn; s.push(e); };
  if (!RO && FAM) { b("fc", `<img src="${face(OTHER)}" alt=""><span>みにいく</span>`, `${NAME(OTHER)}の にわを みにいく`, () => visit(true)); const n = boxN(); if (n) b("bx", `<img src="../wish/present.webp" alt=""><i>${n}</i>`, "とどいた はこを あける", openBoxes); b("", `<img src="../item/coin.webp" alt=""><span>おみせ</span>`, "おみせ", shop); if (model) b("", `<img src="${face(OTHER)}" alt="" style="opacity:.4"><span>おわる</span>`, "おてほんを やめる", () => setModel(false)); }
  $("#side").replaceChildren(...s);
};
/* けんがく。相手の庭は 見るだけ。見ている間だけ 5秒ごとに受けとる */
function visit(v) {
  cancel(); RO = v; vk = v ? kuO : ku; document.body.classList.toggle("ro", v); $("#guest").hidden = !v; Object.keys(camOf).forEach(x => delete camOf[x]); if (FAM) FAM.watch(v); ku.load(); kuO.load(); Sound.play("start");
  enter(M.PLACES[0]); drawGoal(); drawBag(); paintSide(); $("#visit").hidden = !v; $("#visit span").textContent = `${NAME(OTHER)}の にわ`; $("#mo").textContent = model ? "おてほんを やめる" : "おてほんに する"; say(v ? `${NAME(OTHER)}の にわだよ` : "じぶんの にわだよ");
}
$("#visit img").src = face(OTHER); $("#back").onclick = () => visit(false);
function setModel(v) { model = v; try { localStorage.setItem(OK, v ? "1" : "0"); } catch (e) {} $("#mo").textContent = v ? "おてほんを やめる" : "おてほんに する"; paintSide(); drawGhost(); Sound.play("start"); msg(v ? "じぶんの にわに、うすく みえるよ" : "おてほんを おわったよ"); }
$("#mo").onclick = () => { const v = !model; if (v) { model = v; visit(false); } setModel(v); };
/* おくりもの */
$("#gift").onclick = () => { Sound.play("tap"); giftPanel(); };
function giftPanel() {
  ku.load(); kuO.load(); const rest = M.GIFTS - kuO.sentToday(kuO, WHO), list = Object.keys(I).filter(x => ku.left(x)); if (rest < 1) return msg("おくりものは、また あした");
  panel("なにを あげる？", `<p>きょうは あと ${rest}こ あげられるよ</p>${list.length ? `<div class="gd">${list.map(x => tile(x, `${ku.left(x)}こ`)).join("")}</div>` : "<p>あげられる ものが ないよ</p>"}`, q => q.querySelectorAll(".ti").forEach(b => b.onclick = () => ask(picOf(b.dataset.k), `${I[b.dataset.k].n}を ${NAME(OTHER)}に あげる？`, "あげる", () => { if (ku.give(kuO, b.dataset.k)) { Sound.play("ok"); msg("おくりものを とどけたよ"); drawBag(); } })));
}
function ask(pic, t, yes, fn) { Sound.play("tap"); say(t); panel("", `<img class="hero" src="${pic}" alt=""><p class="q">${t}</p><div class="row"><button class="big sub" id="no">やめる</button><button class="big" id="yes">${yes}</button></div>`, () => { $("#no").onclick = () => { Sound.play("tap"); closePanel(); }; $("#yes").onclick = () => { closePanel(); fn(); }; }); }
/* とどいた箱（かず・もじの そざい と、おくりもの）を 1つずつ あける */
function openBoxes() {
  ku.load(); const g = ku.gifts()[0], b = ku.boxes()[0]; if (!g && !b) { paintSide(); return closePanel(); } let got, t;
  if (g) { const x = ku.openGift(g.id); got = { [x]: 1 }; t = `${NAME(g.from)}から おくりものだよ`; } else { got = ku.openBox(b); t = "かずや もじを がんばった ごほうびだよ"; }
  Sound.play("clear"); Haptic.buzz("long"); say(`${t}。${Object.entries(got).map(([x, n]) => `${I[x].n} ${n}こ`).join("、")}`); drawBag(); paintSide();
  const n = boxN(); panel(t, `<div class="gd">${Object.entries(got).map(([x, c]) => tile(x, `${c}こ`)).join("")}</div><button class="big" id="nx">${n ? `つぎの はこ（あと ${n}）` : "やったー！"}</button>`, () => { $("#nx").onclick = () => n ? openBoxes() : (Sound.play("tap"), closePanel()); });
}
/* おみせ。使うのは 実績のコイン（Coin.star）。おねがいコインは使わない */
function shop() {
  const c = Math.max(0, Coin.star()); Sound.play("tap"); say("おみせだよ。なにを かう？");
  panel("おみせ", `<p class="cn"><img src="../item/coin.webp" alt="コイン"> ${c}まい もっているよ</p><div class="gd">${M.SHOP.map(([x, p]) => tile(x, `<img src="../item/coin.webp" alt="コイン">${p}`, p > c ? 'style="opacity:.45"' : "")).join("")}</div>`, q => q.querySelectorAll(".ti").forEach((b, i) => b.onclick = () => {
    const [x, p] = M.SHOP[i], now = Coin.star(); if (now < p) { Sound.play("ng"); return msg(`コインが あと ${p - Math.max(0, now)}まい いるよ`); }
    ask(picOf(x), `${I[x].n}を かう？ コインが ${now - p}まいに なるよ`, `${p}まいで かう`, () => { if (Coin.star() < p) return; FAM.putBuy(WHO, FAM.uid(), [x, p]); Sound.play("clear"); Haptic.buzz("long"); drawBag(); msg(I[x].mat ? "はたけに うえてみよう" : `${I[x].n}を かったよ`); }); }));
}

/* ---- はじめ ---- */
enter(M.PLACES[0]); drawBag(); drawGoal(); paintSide(); addEventListener("resize", () => { cancel(); fit(); });
if (FAM) { FAM.on("any", refresh); }
document.addEventListener("visibilitychange", () => document.hidden ? cancel() : refresh()); addEventListener("pageshow", refresh); let DAY0 = today(); setInterval(() => { if (today() !== DAY0) { DAY0 = today(); refresh(); } }, 60000);
