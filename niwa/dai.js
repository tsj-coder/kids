"use strict";
/* さぎょうだい と、つくったものの ずかん */
const recipe = o => M.RECIPES.find(r => r.out === o), count = (a, m) => a.filter(x => x === m).length; let tool = null, on = [], aim = null, pair = false;
const enough = r => r.mats.every(m => ku.left(m) >= count(r.mats, m)), nextAim = () => { const u = M.RECIPES.filter(r => !ku.known(r.out)); return ((u.find(enough) || u[0]) || {}).out || null; };
const why = m => I[m].at ? `${I[m].n}が ないよ。${I[m].at}` : `${I[m].n}が たりないよ。さきに つくろう`;
function openBench() { if (RO) return; cancel(); Sound.play("start"); tool = null; on = []; aim = nextAim(); $("#bench").hidden = false; drawBench(true); say(aim ? `${I[aim].n}は、どうやって つくるのかな？` : "なにを つくる？"); }
function closeBench() { $("#bench").hidden = true; drawBag(); checkGoal(); }
$("#make").onclick = openBench; $("#bench-x").onclick = () => { Sound.play("tap"); closeBench(); };
const row = (r, big) => `<img src="${src(r.tool)}" alt="${M.TOOLS[r.tool].n}"> ＋ ${r.mats.map(m => `<img src="${picOf(m)}" alt="${I[m].n}">`).join(" ＋ ")} → <img src="${picOf(r.out)}" alt="${I[r.out].n}">`;
function pickAim(o) { aim = o; Sound.play("tap"); drawBench(true); say(ku.known(o) ? `${I[o].n}。${recipe(o).say}` : `${I[o].n}は、どうやって つくるのかな？`); }
const keep = (box, kids) => { const s = box.scrollLeft; box.replaceChildren(...kids); box.scrollLeft = s; };
function drawBench(jump) {
  const r = aim && recipe(aim), lv = r && !ku.known(aim) ? ku.hint(aim) : 0, lack = lv === 2 && r.mats.find(m => ku.left(m) < count(r.mats, m));
  keep($("#cards"), M.RECIPES.map(({ out }) => { const b = el("button", `card${ku.known(out) ? "" : " yet"}${out === aim ? " on" : ""}`, `<span class="p"><img src="${picOf(out)}" alt=""></span>${I[out].n}`); b._k = out; b.onclick = () => pickAim(out); return b; }));
  $("#how").innerHTML = !r ? "どうぐと そざいを えらぼう" : ku.known(aim) ? row(r) : lack ? why(lack) : lv ? "ひかっているものを つかってみよう" : `${I[aim].n}は、どうやって つくるのかな？`;
  const s = [el("button", "slot t" + (tool ? " f" : ""), tool ? `<img src="${src(tool)}" alt="${M.TOOLS[tool].n}">` : ""), el("span", "", "＋")]; s[0].setAttribute("aria-label", "どうぐを おく ところ"); s[0].onclick = () => { if (tool) { tool = null; Sound.play("tap"); drawBench(); } };
  for (let i = 0; i < 3; i++) { const b = el("button", "slot" + (on[i] ? " f" : ""), on[i] ? `<img src="${picOf(on[i])}" alt="${I[on[i]].n}">` : ""); b.setAttribute("aria-label", "そざいを おく ところ"); b.onclick = () => { if (on[i]) { on.splice(i, 1); Sound.play("tap"); drawBench(); } }; s.push(b); } $("#dai").replaceChildren(...s);
  keep($("#tools"), Object.entries(M.TOOLS).map(([id, t]) => { const b = el("button", "mat" + (tool === id ? " sel" : lv && r.tool === id ? " glow" : ""), `<span class="p"><img src="${src(id)}" alt=""></span>${t.n}`); b._k = id; b.onclick = () => { tool = id; Sound.play("tap"); say(t.n); drawBench(); }; return b; }));
  const list = ku.mats(); keep($("#mats"), list.length ? list.map(m => { const n = ku.left(m) - count(on, m), b = el("button", `mat${n > 0 ? "" : " no"}${lv === 2 && count(on, m) < count(r.mats, m) ? " glow" : ""}`, `<span class="p"><img src="${picOf(m)}" alt=""></span>${I[m].n}<i>${n}</i>`); b._k = m; b.onclick = () => {
    if (!M.RECIPES.some(r => r.mats.includes(m))) return msg(`${I[m].n}は、いえを たてるときに つかうよ`); if (n < 1) return msg(why(m)); if (on.length > 2) return msg("もう のらないよ"); on.push(m); Sound.play("tap"); say(I[m].n); drawBench(); }; return b; }) : [el("p", "", "そざいが ないよ。にわで きを トントンしよう")]);
  const p = $("#pair"); p.hidden = !FAM; p.classList.toggle("on", pair); p.innerHTML = `<img src="${face(WHO)}" alt=""><img src="${face(OTHER)}" alt=""><span>${pair ? "いっしょ！" : "いっしょに"}</span>`;
  if (jump) ["#cards .on", "#tools .glow"].forEach(q => { const e = $(q); if (e) e.parentNode.scrollLeft = e.offsetLeft - e.parentNode.offsetLeft - e.parentNode.clientWidth / 2 + e.offsetWidth / 2; });
}
$("#pair").onclick = () => { pair = !pair; Sound.play("start"); msg(pair ? "ふたりに 1こずつ できるよ" : "ひとりで つくるよ"); drawBench(); };
$("#do").onclick = () => {
  if (!tool) return msg("どうぐを えらんでね"); if (!on.length) return msg("そざいを のせてね");
  const mats = on.slice(), t = tool, r = ku.make(t, mats);
  if (r.out) { on = []; if (pair) kuO.receive(r.out); return work(t, mats, { ...r, pair }); }
  if (r.why === "short") { on = []; drawBench(); return msg(why(mats.find(m => count(mats, m) > ku.left(m)))); }
  Sound.play("ng"); if (aim && !ku.known(aim)) ku.miss(aim); const before = ku.hint(aim); msg(r.why === "more" ? "おしい！ なにか たりない みたい" : M.TOOLS[t].ng); drawBench(before > 0);
};

/* こする・まわす・たたく・まつ。作った物は もう記録ずみなので、とちゅうで閉じても なくならない */
let W = null;
function work(t, mats, r) {
  const T = M.TOOLS[t]; W = { T, r, n: 0, x: null, go: 0, deg: 0 }; $("#work p").textContent = T.do; say(T.do);
  $("#pad").innerHTML = [...new Set(mats)].slice(0, 3).map((m, i, a) => `<img class="m" src="${picOf(m)}" alt="" style="max-width:${a.length > 1 ? 30 : 60}%">`).join("") + `<img class="tl${T.act === "wait" ? " hot" : ""}" src="${src(t)}" alt="">`; $("#pg i").style.transform = "scaleX(0)"; $("#work").hidden = false;
  if (T.act === "wait") { const w = W, tick = () => { if (W !== w) return; if (Math.round(w.n * 12) % 4 === 0) Sound.play(T.se); step(1 / 12); if (W === w) setTimeout(tick, 250); }; setTimeout(tick, 400); }
}
function step(n) { if (!W) return; W.n = Math.min(1, W.n + n); $("#pg i").style.transform = `scaleX(${W.n})`; if (W.n >= .999) { const r = W.r; W = null; setTimeout(() => finish(r), 250); } }
$("#work").addEventListener("pointerdown", e => { e.preventDefault(); if (!W) return; W.x = e.clientX; W.y = e.clientY; const a = W.T.act; if (a === "hit") { const t = $("#pad .tl"); t.classList.remove("k"); void t.offsetWidth; t.classList.add("k"); Sound.play(W.T.se); Haptic.buzz("short"); step(.2); } else if (a !== "wait") step(.04); });
$("#work").addEventListener("pointermove", e => {
  if (!W || W.x === null || !["rub", "turn"].includes(W.T.act)) return; const dx = e.clientX - W.x, dy = e.clientY - W.y, d = Math.hypot(dx, dy); W.x = e.clientX; W.y = e.clientY; W.go += d;
  $("#pad .tl").style.transform = W.T.act === "turn" ? `rotate(${Math.sin((W.deg += d) / 70) * 14}deg)` : `translateX(${clamp(e.clientX - innerWidth / 2, -110, 110)}px)`; if (W.go > 110) { W.go = 0; Sound.play(W.T.se); } step(d / 1100); });
["pointerup", "pointercancel"].forEach(n => $("#work").addEventListener(n, () => { if (W) W.x = null; }));
function finish(r) {
  $("#work").hidden = true; const b = $("#done > div"), can = !r.house && !I[r.out].mat, pic = r.house || picOf(r.out), name = r.name || I[r.out].n;
  b.innerHTML = `<img src="${pic}" alt=""><div>${r.fresh ? '<span class="n">はじめて できた！</span>' : ""}<h3>${name}</h3></div><p>${r.say}${r.pair ? `<br><b>${NAME(OTHER)}にも 1こ とどいたよ。</b>` : ""}</p><div class="row"><button class="big" id="more">${r.house ? "やったー！" : can ? "もっと つくる" : "つづける"}</button>${can ? '<button class="big" id="go">にわに おく</button>' : ""}</div>`;
  $("#done").hidden = false; Sound.play(r.fresh ? "clear" : "ok"); Haptic.buzz("long"); say(`${name}。${r.say}`);
  if (!r.house && (r.fresh || r.out === aim)) aim = nextAim() || aim;
  $("#more").onclick = () => { $("#done").hidden = true; tool = null; Sound.play("tap"); if (r.house) { drawAll(); paintTabs(); checkGoal(); } else drawBench(true); };
  if (can) { $("#more").classList.add("sub"); $("#go").textContent = `${PL.n}に おく`; $("#go").onclick = () => { $("#done").hidden = true; Sound.play("tap"); closeBench(); const c = [...$$(".chip")].find(c => c._k === r.out); if (c) { $("#bag").scrollLeft = c.offsetLeft - $("#bag").offsetLeft - 20; c.classList.add("first"); } }; }
}

/* ---- ずかん ---- */
$("#zukan").onclick = () => { Sound.play("start"); const n = M.RECIPES.filter(r => ku.known(r.out)).length;
  panel(`ずかん ${n} / ${M.RECIPES.length}`, `<div class="zk">${M.RECIPES.map(r => ku.known(r.out) ? `<button data-o="${r.out}"><b>${I[r.out].n}</b><span>${row(r)}</span></button>` : `<button data-o="${r.out}" class="yet"><b>？</b><span><img src="${picOf(r.out)}" alt="まだ つくっていない もの"></span></button>`).join("")}</div>`, q => q.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { closePanel(); pickAim(b.dataset.o); })); };
