/* 6さい用のつり：①なげる（パワーゲージ） → ②Hit!で ひきあげる → ③リズムバトル。
   それぞれに点がつき、あわせて 合格の点（NEED）に とどけば つれる。満点は なげる20・Hit20・バトル60。
   index.html の道具（G・S・drawFish・say など）を使う */
"use strict";
const B = {
  /* ---- 難しさ（ここを変えれば手ごたえが変わる） ---- */
  CAST: 1.35,                                              // パワーが 0から満タンになるまでの秒数
  CASTPT: [[.05, 20, "ぴったり！"], [.11, 15, "いいね！"], [.2, 9, "まあまあ"], [9, 4, ""]],      // ねらいとの ずれ（ゲージの長さが1）と 点
  HITPT: [[.6, 20, "はやい！"], [1, 14, "いいね！"], [1.6, 8, "ぎりぎり！"]],                  // Hit! から さわるまでの秒数と 点。1.6秒を すぎると にげる
  PERFECT: .1, GOOD: .19, LATE: .26,                       // 矢じるしの ずれ（秒）。ぴったり＝1、いいね＝.7、おしい＝.35
  NEED: [0, 56, 60, 64, 68, 68],                           // 合格の点（出やすさ rar ごと。4ぬし・5まぼろし）。はじめの3回は -14、にげられるたびに -6（つれたら もどる）
  BPM: [78, 88, 96, 106, 114], BARS: [3, 3, 4, 4, 5],      // 曲の はやさと 長さ（1小節＝4拍）
  PAT: [                                                   // 1小節の中で 矢じるしが来る拍
    [[0, 2], [0, 2], [0, 1, 2]],
    [[0, 2], [0, 1, 2], [0, 2, 3], [0, 1, 2]],
    [[0, 1, 2], [0, 1, 2, 3], [0, 2, 3], [0, 1, 2, 3]],
    [[0, 1, 2, 3], [0, 1, 1.5, 2], [0, .5, 1, 2], [0, 1, 2, 3]],
    [[0, .5, 1, 2, 3], [0, 1, 1.5, 2, 3], [0, 1, 2, 2.5, 3], [0, .5, 1, 2, 2.5, 3]] ],
  /* つった回数で だんだん難しく。めずらしい魚ほど はやい */
  level(f) { const n = me().rh || 0, cap = n < 3 ? 0 : n < 8 ? 1 : n < 20 ? 2 : n < 40 ? 3 : 4; return Math.min(cap, f.rar >= 4 ? 4 : f.rar); },
  need(f) { return this.NEED[f.rar] - ((me().rh || 0) < 3 ? 14 : 0) - Math.min(18, 6 * (me().bad || 0)); },

  /* ---- ①なげる ---- */
  aim() {
    this.stop(); Object.assign(this, { pw: 0, ct: 0, charging: false, fly: 0, castWord: "" }); G.sc = { cast: 0, hit: 0, beat: 0 };
    const r = G.pool.find(p => p.f.rar === 5); this.sel = r || G.pool.slice().sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0];
    $("#cast").hidden = false; $("#cast b").textContent = P.friend ? "おして ボールを なげる" : "ながく おして なげる"; this.fitUi();
  },
  spot: p => clamp(lerp(.3, .9, (nearY() - p.y) / (nearY() - farY())), .2, .93),      // 魚の所まで とどく パワー
  yOf: pw => lerp(nearY(), farY(), (pw - .3) / .6),
  tap(x, y) {                                              // かげを さわって えらぶ
    if (this.charging) return; let best = null, bd = 90; G.pool.forEach(p => { const d = Math.hypot((p.x - x) * .8, p.y - y); if (d < bd) { bd = d; best = p; } });
    if (best && best !== this.sel) { this.sel = best; Sound.play("tap"); }
  },
  hold() { if (G.phase !== "aim" || this.charging) return; this.charging = true; this.ct = 0; this.tick = 0; cue(""); $("#cast").classList.add("on"); },
  release() {
    if (!this.charging) return; this.charging = false; $("#cast").classList.remove("on"); if (G.phase !== "aim") return;
    if (this.pw < .08) { this.pw = 0; cue("ながく おして きいろで はなそう"); return; }
    const p = this.sel, e = Math.abs(this.pw - this.spot(p)), [, pt, w] = this.CASTPT.find(c => e <= c[0]);
    G.sc.cast = pt; this.castWord = w || (this.pw > this.spot(p) ? "とおすぎた！" : "ちかすぎた！"); $("#cast").hidden = true; cue("");
    G.hook = { x: p.x, y: clamp(this.yOf(this.pw), farY() - 20, nearY() + 20), dip: 0 }; G.cur = p; G.phase = "fly"; this.fly = 0; Sound.play("start");
  },
  aimStep(dt) {
    if (!this.charging) return; this.ct += dt; const c = (this.ct / this.CAST) % 2; this.pw = c < 1 ? c : 2 - c;
    if ((this.tick -= dt) <= 0) { this.tick = .12; Sound.play("gauge"); }
  },
  flyStep(dt) {
    if ((this.fly += dt / .6) < 1) return;
    const h = G.hook; G.phase = "wait"; G.bite = "come"; G.bt = 0; G.feints = RI(0, 2); Sound.play("drop"); ripple(h.x, h.y, 60); splash(h.x, h.y, 6);
    this.pop(this.castWord, G.sc.cast, h.x, h.y - 50); cue("Hit! が でたら すぐ さわろう"); if (this.novice()) say("ヒットが でたら、すぐに さわって ひきあげよう");
  },
  novice: () => (me().rh || 0) < 3,

  /* ---- ②Hit! ---- */
  hooked() {
    const p = G.cur, h = this.HITPT.find(c => G.bt <= c[0]) || this.HITPT[2]; G.sc.hit = h[1]; this.pop(h[2], h[1], G.hook.x, G.hook.y - 70);
    G.pool = G.pool.filter(q => q !== p); G.F = { p, x: G.hook.x, y: G.hook.y, d: .95, ten: .25, run: null, warn: 0, dir: p.dir, tx: W / 2, dive: 0 };
    me().seen[p.f.id] = 1; save(); Sound.play("bite"); Haptic.buzz("long"); splash(G.hook.x, G.hook.y, 16); this.start();
  },

  /* ---- ③リズムバトル ---- */
  chart(f) {
    const lv = this.level(f), bars = this.BARS[lv], notes = [], dirs = lv ? [0, 1, 2, 3] : [0, 3]; let d = pick(dirs);
    for (let b = 0; b < bars; b++) { const last = b === bars - 1, pt = last ? [0, 2] : b % 2 && Math.random() < .5 ? this.prev : this.prev = pick(this.PAT[lv]);
      pt.forEach(q => { const n = notes.at(-1), at = b * 4 + q; if (!(n && at - n.b < .9 && lv < 4) && Math.random() < .7) d = pick(dirs.filter(x => x !== d)); notes.push({ b: at, d, r: null }); }); }      // はやい2つは 同じ向きにして おしやすく
    return { lv, notes, bpm: Math.round(this.BPM[lv] + (f.sp - 1) * 12), beats: bars * 4 };
  },
  start(again) {
    const f = G.F.p.f; this.stop(); G.phase = "battle"; G.hold = false;
    Object.assign(this, this.chart(f)); Object.assign(this, { spb: 60 / this.bpm, sum: 0, hits: 0, combo: 0, best: 0, next: 0, glow: -1, over: false, say_: null, intro: this.novice() && !again ? 5.2 : 1.1, clock: null }); G.sc.beat = 0;
    this.notes.forEach(n => n.t = (n.b + 4) * this.spb);
    $("#pads").hidden = false; $("#hud").classList.add("on"); $("#hud .goal").style.left = this.need(f) + "%"; this.meter(); this.fitUi(); cue("");
    if (this.novice() && !again) { cue("かさなったら おなじボタン！"); say("やじるしが ながれてくるよ。まるに かさなったら、おなじ ボタンを おそう"); } else cue(again ? "さいしょから もういちど！" : P.friend ? "リズムで なかよく なろう！" : "リズムバトル！", true);
  },
  go() { cue(""); hush(); this.clock = Sound.battle({ bpm: this.bpm, lead: 4, beats: this.beats, notes: this.notes.map(n => ({ b: n.b, d: n.d })) }); },
  total() { const s = G.sc; return Math.min(100, Math.round(s.cast + s.hit + s.beat)); },
  meter() { const n = this.total(), ok = n >= this.need(G.F.p.f), i = $("#hud .tens i"); i.style.transform = `scaleX(${n / 100})`; i.style.background = ok ? "#ffc53d" : "#62c46a"; $("#hud .pt").textContent = `${n}てん`; $("#hud .ok").textContent = ok ? "つれるよ！" : `★ ${this.need(G.F.p.f)}てんで つれる`; },
  press(d) {
    const pad = $$("#pads .pad")[d]; pad.classList.add("on"); setTimeout(() => pad.classList.remove("on"), 110);
    if (G.phase !== "battle") return; if (!this.clock) { if (this.intro < 4.2) this.intro = Math.min(this.intro, .05); return; }
    const t = this.clock.time(), c = this.notes.filter(n => n.r === null && Math.abs(n.t - t) <= this.LATE).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t));
    if (!c.length) return Sound.play("tap");
    const n = c.find(n => n.d === d);
    if (!n) { if (Math.abs(c[0].t - t) <= this.GOOD) this.judge(c[0], 0, "ちがう ボタン"); return; }
    const e = Math.abs(n.t - t); e <= this.PERFECT ? this.judge(n, 1, "ぴったり！") : e <= this.GOOD ? this.judge(n, .7, "いいね！") : this.judge(n, .35, n.t > t ? "ちょっと はやい" : "ちょっと おそい");
  },
  judge(n, r, w) {
    n.r = r; n.at = G.t; const F = G.F; this.sum += r; G.sc.beat = 60 * this.sum / this.notes.length;
    if (r >= .7) { this.hits++; this.combo++; this.best = Math.max(this.best, this.combo); } else this.combo = 0;
    this.say_ = { w, r, t: 0 }; Sound.play(r === 1 ? "hit" : r ? "good" : "miss");
    if (r) { F.ten = .35 + .35 * r; F.dive = n.d === 1 ? 1 : n.d === 2 ? -1 : 0; if (n.d === 0 || n.d === 3) { F.dir = n.d ? 1 : -1; F.tx = W / 2 + F.dir * W * .16; } splash(F.x, F.y, r === 1 ? 5 : 3); }
    else { F.ten = .95; F.tx = W / 2 + pick([-1, 1]) * W * .24; F.dir = F.tx > F.x ? 1 : -1; splash(F.x, F.y, 7); }
    this.meter();
  },
  step(dt) {
    const F = G.F, f = F.p.f; F.ten += (.3 - F.ten) * Math.min(1, dt * 3);
    // 点が たまるほど、魚が 手前に よってくる
    const base = this.total() - G.sc.beat, want = this.total() >= this.need(f) ? .04 : lerp(.95, .25, clamp(G.sc.beat / Math.max(1, this.need(f) - base), 0, 1));
    F.d += (want - F.d) * Math.min(1, dt * 1.5); F.x += (F.tx - F.x) * Math.min(1, dt * 4); F.dive += (0 - F.dive) * Math.min(1, dt * 3);
    F.y = lerp(this.lo, farY(), F.d) + F.dive * H * .05 + Math.sin(G.t * 3) * 3; F.run = F.ten > .6 ? F.dir : null;
    if (this.say_ && (this.say_.t += dt) > .7) this.say_ = null;
    if (!this.clock) { if ((this.intro -= dt) <= 0) this.go(); return; }
    const t = this.clock.time(); this.now = t;
    while (this.next < this.notes.length && (this.notes[this.next].r !== null || this.notes[this.next].t < t - this.LATE)) { const n = this.notes[this.next++]; if (n.r === null) this.judge(n, 0, "のがした！"); }
    // なれるまでは、つぎに おすボタンを 光らせる
    const nx = this.notes[this.next], gl = this.novice() && nx && nx.t - t < .55 ? nx.d : -1; if (gl !== this.glow) { this.glow = gl; $$("#pads .pad").forEach((b, i) => b.classList.toggle("nx", i === gl)); }
    if (this.next >= this.notes.length && t > this.notes.at(-1).t + .9) this.end();
  },
  end() {
    const F = G.F, f = F.p.f, pt = this.total(), ok = pt >= this.need(f); this.stop(); F.run = null; G.sc.total = pt; G.sc.need = this.need(f); me().rh = (me().rh || 0) + 1; me().bad = ok ? 0 : (me().bad || 0) + 1; G.sc.combo = this.best;
    if (ok) { G.phase = "caught"; G.pt = 1.3; keep(F.p); Sound.play("splash"); Sound.play("clear"); Haptic.buzz("long"); splash(F.x, F.y, 24); cue(P.friend ? "なかよく なれた！" : "つれた！", true); return; }
    save(); G.phase = "lost"; G.pt = 1.5; Sound.play("snap"); Haptic.buzz("long"); splash(F.x, F.y, 14); cue(P.friend ? "およいで いっちゃった！" : "にげられた！", true);
  },
  /* 点が たりなかったとき。同じ魚に もう1回だけ ちょうせんできる */
  lost() {
    const p = G.F.p, left = G.sc.need - G.sc.total, twice = p.tried; p.tried = 1; G.phase = "card"; cue("");
    const s = $("#sheet"); s.innerHTML = `<p class="q">${twice ? "また あおう！" : `おしい！ あと ${left}てん`}</p>${this.card(G.sc)}<div class="row"><button class="big" id="re">${twice ? "つぎの つりへ" : "もういちど ちょうせん"}</button></div>`; s.classList.add("on"); s.scrollTop = 0;
    say(twice ? "にげちゃった。ずかんに かげが のこったよ" : `おしい！ あと ${left}てん。もういちど ちょうせんしよう`);
    $("#re").onclick = () => { Sound.play("start"); hush(); s.classList.remove("on"); if (twice) return startTrip(); Object.assign(p, { x: R(.25, .75) * W, y: lerp(farY(), nearY(), R(.15, .7)), in: 0, calm: 0 }); G.pool.push(p); G.F = null; toAim(p); };
  },
  rank: n => n >= 90 ? "S" : n >= 75 ? "A" : "B",
  card(sc) { const c = [["なげる", sc.cast, 20], ["Hit!", sc.hit, 20], ["リズム", Math.round(sc.beat), 60]]; return `<div class="sc">${c.map(([n, v, m]) => `<span><small>${n}</small><b>${v}</b><i>/ ${m}</i></span>`).join("")}<span class="sum"><small>ごうけい</small><b>${sc.total}</b><i>てん</i></span></div>`; },
  stop() { Sound.battleEnd(); this.clock = null; this.charging = false; this.glow = -1; $("#pads").hidden = true; $("#cast").hidden = true; $("#cast").classList.remove("on"); $("#hud").classList.remove("on"); $$("#pads .pad").forEach(b => b.classList.remove("nx", "on")); $("#cue").style.top = ""; },

  /* ---- 描く ---- */
  COL: ["#4f8fe0", "#3fa564", "#ef9a25", "#e4573d"], ROT: [Math.PI, Math.PI / 2, -Math.PI / 2, 0],      // ← ↓ ↑ →
  fitUi() { const c = $("#cast"), h = $("#hud"); this.gy = c.hidden ? this.gy : c.getBoundingClientRect().top - 40; this.r = clamp(S() * .075, 24, 46); const on = h.classList.contains("on"); if (on) this.ly = h.getBoundingClientRect().bottom + this.r + 12; $("#cue").style.top = on ? this.ly + this.r + 22 + "px" : ""; this.sp = null;
    const d = $("#pads"), b = d.hidden ? null : d.getBoundingClientRect(); this.lo = b && b.left < W / 2 ? clamp(b.top - S() * .1, farY() + 40, nearY()) : nearY(); },      // ボタンが まんなかにある画面では、魚を その上までに
  sprites() {
    if (this.sp) return this.sp; const r = this.r, w = Math.ceil(r * 2 + 8);
    return this.sp = [0, 1, 2, 3].map(d => { const c = document.createElement("canvas"); c.width = c.height = w * Q; const x = c.getContext("2d"); x.scale(Q, Q); x.translate(w / 2, w / 2); x.fillStyle = this.COL[d]; x.strokeStyle = "#fff"; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.stroke(); x.rotate(this.ROT[d]); x.fillStyle = "#fff"; x.beginPath(); [[.62, 0], [.02, -.56], [.02, -.22], [-.56, -.22], [-.56, .22], [.02, .22], [.02, .56]].forEach(([a, b]) => x.lineTo(a * r, b * r)); x.fill(); return Object.assign(c, { w }); });
  },
  text(t, x, y, size, col, a = 1) { g.save(); g.globalAlpha = a; g.font = `900 ${size}px "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = size * .24; g.strokeStyle = "#0b4450"; g.fillStyle = col; g.strokeText(t, x, y); g.fillText(t, x, y); g.restore(); },
  pops: [], pop(w, pt, x, y) { this.pops.push({ w: `${w} +${pt}`, x: clamp(x, 110, W - 110), y, t: 0 }); },
  drawAim() {
    const p = this.sel, k = this.spot(p), len = lenPx(p.f, p.cm);
    g.strokeStyle = "#ffe27a"; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(p.x, p.y, len * .5 + 14, Math.max(24, len * Math.min(.5, asp(p.f)) * .5 + 12), 0, 0, 7); g.stroke(); g.setLineDash([]);
    if (this.charging) { const y = this.yOf(this.pw), x = lerp(W / 2, p.x, clamp(this.pw / k, 0, 1)); g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 30, 13, 0, 0, 7); g.stroke(); }      // いま はなすと おちる所
  },
  drawGauge() {
    const k = this.spot(this.sel);
    // パワーゲージ。黄色が ねらう所
    const w = Math.min(W - 48, 560), x = (W - w) / 2, h = 30, y = this.gy - h / 2, box = (a, b, c) => { g.fillStyle = c; g.fillRect(x + w * clamp(a, 0, 1), y, w * (clamp(b, 0, 1) - clamp(a, 0, 1)), h); };
    g.fillStyle = "#fff"; g.fillRect(x - 5, y - 5, w + 10, h + 10); box(0, 1, "#0b4450"); box(0, this.pw, "#5bc0de"); box(k - .11, k + .11, "rgba(255,226,122,.55)"); box(k - .05, k + .05, "#ffc53d");
    const mx = x + w * this.pw; g.fillStyle = "#e4573d"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(mx, y + h + 3); g.lineTo(mx - 13, y - 17); g.lineTo(mx + 13, y - 17); g.closePath(); g.fill(); g.stroke();
  },
  drawLane() {
    const r = this.r, y = this.ly, rx = Math.max(r + 16, W * .2), v = (W - rx + r) / 2.1, sp = this.sprites(), t = this.clock ? this.now || 0 : -9, beat = this.clock ? Math.max(0, 1 - ((t / this.spb) % 1 + 1) % 1 * 2.2) : 0;
    g.fillStyle = "rgba(11,68,80,.72)"; g.fillRect(0, y - r - 9, W, r * 2 + 18);
    if (this.clock) { g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; g.beginPath(); for (let b = Math.ceil(t / this.spb); ; b++) { const x = rx + (b * this.spb - t) * v; if (x > W) break; g.moveTo(x, y - r); g.lineTo(x, y + r); } g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.16)"; g.strokeStyle = "#ffe27a"; g.lineWidth = 5 + beat * 4; g.beginPath(); g.arc(rx, y, r + 5 + beat * 4, 0, 7); g.fill(); g.stroke();
    if (this.clock) for (let i = this.notes.length - 1; i >= 0; i--) { const n = this.notes[i], x = rx + (n.t - t) * v, c = sp[n.d];
      if (n.r) { const k = (G.t - n.at) / .25; if (k < 1) { g.save(); g.globalAlpha = 1 - k; const s = c.w * (1 + k * .9); g.drawImage(c, rx - s / 2, y - s / 2, s, s); g.restore(); } continue; }
      if (x > W + r || x < -r) continue; if (n.r === 0) g.globalAlpha = .3; g.drawImage(c, x - c.w / 2, y - c.w / 2, c.w, c.w); g.globalAlpha = 1; }
    const ty = y + r + 42, sz = clamp(S() * .07, 22, 40);
    if (this.clock && t < 4 * this.spb) { const n = Math.floor(t / this.spb); if (n >= 0) this.text(["3", "2", "1", "スタート！"][n], W / 2, ty + 10, sz * 1.5, "#ffe27a"); }
    if (this.say_) { const s = this.say_; this.text(s.w, Math.max(rx, sz * 3.6), ty - Math.min(6, s.t * 60), sz, s.r === 1 ? "#ffe27a" : s.r ? "#fff" : "#ffb3a3", clamp((.7 - s.t) * 4, 0, 1)); }
    if (this.combo >= 3) this.text(`${this.combo}れんぞく！`, W - sz * 3.2, ty, sz * .85, "#bff3ff");
  },
  drawPops() { this.pops.forEach(p => this.text(p.w, p.x, Math.max(p.y, G.phase === "battle" ? this.ly + this.r + 120 : 0) - p.t * 26, clamp(S() * .065, 22, 38), "#ffe27a", clamp((1.3 - p.t) * 3, 0, 1))); },
};
