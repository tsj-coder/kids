/* 3さい用のつり：おだいの魚を さがして、ゆびで あみまで ひっぱる。
   決まった数だけ つると、大物が出る。急に引っぱると 糸が切れる（魚は にげるだけで、なにも減らない）。
   index.html の道具（G・S・drawFish・say など）を使う */
"use strict";
const K = {
  NEED: r => r < 3 ? 3 : r < 6 ? 4 : 5,          // 大物が出るまでに つる数（あそんだ回数で ふえる）
  SPEED: 1.05, LIMIT: .55,                       // 魚がついてくる速さ、糸が切れる のび（どちらも つった所から あみまでの長さが1）
  BOSS_SPEED: .7, BOSS_LIMIT: .5,
  // 大物（boss）と、見た目が にている なかま（look）は、fish.js の場所（PLACES）に書いてある

  start() {
    show("s-fish"); fit(); $("#sheet").classList.remove("on"); $("#hud").classList.remove("on"); cue("");
    const r = me().rounds || 0;
    Object.assign(G, { phase: "kids", ripples: [], drops: [], pool: [] });
    Object.assign(this, { need: this.NEED(r), n: 0, boss: null, hook: null, finger: null, got: null, idle: 0, demo: 0, ct: 0, nx: W / 2 });
    // おだい：まだ つっていない魚から先に。はじめの3回は、にた魚を まぜない
    const all = inPlace(P.id).filter(f => f.rar < 4), fresh = all.filter(f => !me().got[f.id] && f.id !== me().last);
    const common = fresh.filter(f => f.rar < 3);      // よく見る生き物から先に
    this.odai = pick(common.length ? common : fresh.length ? fresh : all.filter(f => f.id !== me().last)); me().last = this.odai.id; save();
    const like = f => P.look.some(g => g.includes(f.id) && g.includes(this.odai.id));
    this.others = shuffle(all.filter(f => f !== this.odai && (r >= 3 || !like(f)))).slice(0, 4);
    const lanes = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    lanes.forEach((l, i) => this.add(i < 3 ? this.odai : this.others[(i - 3) % this.others.length], l, false, .12 + .76 * ((l * 3 + 1) % 8) / 7));
    $("#odai").hidden = false; this.card(); this.ask();
  },
  ask() { if (P.friend) return say(this.boss ? "おおきいのが きた！ ゆっくり ひっぱって！" : `${this.odai.kana}を よんでね。ゆびで さわって、わっかまで ひっぱるよ`); say(this.boss ? "おおものだ！ ゆっくり ひっぱって！" : `${this.odai.kana}を つってね。ゆびで さわって、あみまで ひっぱるよ`); },
  card() {
    const f = this.boss ? this.boss.f : this.odai;
    $("#odai").innerHTML = `<img src="img/${f.id}.webp" alt=""><span><b>${this.boss ? "おおもの！" : f.kana}</b><i>${this.boss ? f.kana : Array.from({ length: this.need }, (_, i) => `<s class="${i < this.n ? "f" : ""}">★</s>`).join("")}</i></span>`;
  },
  add(f, lane, edge, x) {
    const dir = pick([-1, 1]), len = S() * (f.unit === BLUE ? R(.25, .28) : f.unit === 200 ? R(.38, .42) : R(.31, .35)) * slim(f);
    G.pool.push({ f, lane, len, dir, x: edge ? (dir > 0 ? -len : W + len) : x * W, y: this.laneY(lane), v: S() * R(.05, .1), ph: R(0, 6), rot: 0, dash: 0, stay: 0 });
  },
  laneY: l => lerp(farY() + H * .01, H * .62, l / 7),
  U: () => H * .42, line: () => H * .73, boss_: p => p === K.boss,

  /* ---- ゆび ---- */
  down(id, x, y) {
    if (this.got || (this.finger && this.hook)) return;            // つっている間に べつの指がふれても、そのまま
    this.finger = { id, x, y }; this.idle = 0; Sound.play("drop"); ripple(x, y, 40); this.grab();
  },
  move(id, x, y) { const f = this.finger; if (f && f.id === id) { f.x = x; f.y = y; this.idle = 0; if (!this.hook) this.grab(); } },
  up(id) {
    if (!this.finger || this.finger.id !== id) return;
    this.finger = null; if (this.hook) { this.hook.stay = 2.5; this.hook = null; }     // はなしても、しばらく その場で待つ
  },
  mouth: p => [p.x + p.dir * p.len * .47 * Math.cos(p.rot), p.y + p.dir * p.len * .47 * Math.sin(p.rot)],
  grab() {
    const { x, y } = this.finger; let best = null, bd = 1;
    G.pool.forEach(p => { if (p.gone || p.dash > 0) return; const d = Math.hypot((p.x - x) / (p.len * .5 + 16), (p.y - y) / (p.len * Math.max(.2, asp(p.f) * .42) + 18)); if (d < bd) { bd = d; best = p; } });
    if (!best) return;
    const [mx, my] = this.mouth(best);
    const way = Math.max(this.U() * .7, Math.hypot(x - W / 2, y - H * .84));      // あみまでの長さ。画面の形がちがっても 同じ手ごたえにする
    Object.assign(best, { mx, my, way, slack: Math.min(way * .25, Math.hypot(mx - x, my - y)), ten: 0, warned: 0, stay: 0 }); this.hook = best; this.demo = -1;
    Sound.play("bite"); Haptic.buzz("short"); splash(mx, my, 8); cue(""); if (best !== this.boss) say(best.f.kana);
  },
  snap() {
    const p = this.hook; this.hook = null; this.finger = null; p.dash = 1.3; p.dir = p.x < W / 2 ? 1 : -1; p.stay = 0;
    Sound.play("snap"); Haptic.buzz("long"); splash(p.x, p.y, 14); P.friend ? this.msg("するり！ ゆっくり ひっぱろう", "ボールが はなれちゃった。ゆっくり、ひっぱってね") : this.msg("ぷつん！ ゆっくり ひっぱろう", "いとが きれちゃった。ゆっくり、ひっぱってね");
  },
  msg(t, sp, hot = true, sec = 2.4) { cue(t, hot); this.ct = sec; if (sp) say(sp); },

  /* ---- つれた ---- */
  land() {
    const p = this.hook, f = p.f, m = me(), old = m.got[f.id], boss = p === this.boss; this.hook = null; this.finger = null; this.got = { p, t: boss ? 1.6 : 1.1 };
    G.pool = G.pool.filter(q => q !== p);
    const n = boss ? f.n[1] : RI(f.n[0], f.n[1]);
    m.got[f.id] = { n: (old ? old.n : 0) + 1, max: Math.max(old ? old.max : 0, n) }; m.seen[f.id] = 1; if (boss) m.rounds = (m.rounds || 0) + 1; save(); if (FAM) FAM.earn(1, "", "tsuri");
    Sound.play("splash"); Haptic.buzz("long"); splash(p.mx, p.my, 22);
    if (boss) { this.isNew = !old; Sound.play("clear"); P.friend ? this.msg(`${f.kana}に あえた！`, `やったあ！ ${f.kana}に あえた！`) : this.msg("おおものが つれた！", "やったあ！ おおものが つれた！"); return; }
    if (f === this.odai) { this.n++; this.card(); Sound.play("ok"); this.msg(`${f.kana} ${this.n}${unitWord(f)}め！`, `やった！ ${(P.friend ? ["いっとう", "にとう", "さんとう", "よんとう", "ごとう"] : ["いっぴき", "にひき", "さんびき", "よんひき", "ごひき"])[this.n - 1]}！`); }
    else this.msg(`これは ${f.kana}`, `これは ${f.kana}。${this.odai.kana}を さがしてね`, false);
  },
  after() {
    const p = this.got.p; this.got = null;
    if (p === this.boss) return this.finish(p.f);
    if (this.n >= this.need) return this.callBoss();
    this.add(p.f, p.lane, true);
  },
  callBoss() {
    G.pool.forEach(p => { p.gone = 1; p.dir = p.x < W / 2 ? -1 : 1; p.v = S() * .9; });
    const c = P.boss.filter(id => id !== this.odai.id), fresh = c.filter(id => !me().got[id]), f = byId(fresh.length ? fresh[0] : pick(c)), len = Math.min(S() * .78, H * .8) * slim(f);
    this.boss = { f, lane: 3, len, dir: 1, x: -len * .7, y: H * .46, v: S() * .16, ph: 0, rot: 0, dash: 0, stay: 0 }; G.pool.push(this.boss);
    this.card(); this.idle = 0; Sound.play("warn"); Haptic.buzz("long"); this.msg("おおものが きた！", "おおものが きたぞ！ ゆっくり ひっぱって！", true, 3);
  },
  finish(f) {
    show("s-got"); $("#s-got").scrollTop = 0; $("#s-got").classList.remove("rare"); ++gotSeq;
    $("#got").innerHTML = `<h2>${P.friend ? f.kana + "に あえた！" : "おおもの！ " + f.kana}</h2><div class="measure"${narrow(f)}><img src="img/${f.id}.webp" alt=""></div>${this.isNew ? '<span class="new">ずかんに とうろく！</span>' : ""}<div class="fact"></div><div class="row"><button class="big" id="again">もういちど</button><button class="big sub" id="gp">ばしょを かえる</button><button class="big sub" id="gz">ずかん</button></div>`;
    $(".fact").textContent = f.fact; Sound.play("clear"); say(`${f.kana}！ ${f.fact}`); gotButtons(f); const q = gotSeq; if (this.isNew) praise(() => q === gotSeq && $("#s-got").classList.contains("on"));
  },

  /* ---- 時間を進める ---- */
  update(dt) {
    const U = this.U(); this.idle += dt; if (this.ct > 0 && (this.ct -= dt) <= 0) cue("");
    if (this.demo >= 0) this.demo += dt;
    if (this.idle > 8 && !this.got) { this.idle = 0; this.demo = 0; this.ask(); }
    if (this.got && (this.got.t -= dt) <= 0) { this.after(); if (G.phase !== "kids") return; }
    const h = this.hook, fg = this.finger;
    // 魚のいない所で ゆびを止めていると、近くの魚が よってくる
    let come = null; if (fg && !h && !this.got) { let bd = U * .55; G.pool.forEach(p => { const d = Math.hypot(p.x - fg.x, p.y - fg.y); if (!p.gone && !(p.dash > 0) && d < bd) { bd = d; come = p; } }); }
    G.pool.forEach(p => {
      if (p === h) return;
      p.rot += (0 - p.rot) * Math.min(1, dt * 5);
      if (p.stay > 0) { p.stay -= dt; return; }
      if (p === come) { const dx = fg.x - p.x, dy = fg.y - p.y, d = Math.hypot(dx, dy) || 1; p.dir = dx > 0 ? 1 : -1; p.x += dx / d * U * .4 * dt; p.y += dy / d * U * .4 * dt; return; }
      if (p.dash > 0) p.dash -= dt;
      p.x += p.dir * p.v * (p.dash > 0 ? 5 : 1) * dt; p.y += ((p === this.boss ? H * .46 : this.laneY(p.lane)) - p.y) * (p.dash > 0 ? 2.5 : .8) * dt + Math.sin(G.t * .7 + p.ph) * 5 * dt;
      if (!p.gone) { if (p.x < Math.min(W * .1, p.len * .4)) p.dir = 1; if (p.x > W - Math.min(W * .1, p.len * .4)) p.dir = -1; }
    });
    G.pool = G.pool.filter(p => !p.gone || (p.x > -p.len && p.x < W + p.len));
    if (fg && !h && !this.got) this.grab();
    if (h && fg) {
      const b = h === this.boss, dx = fg.x - h.mx, dy = fg.y - h.my, d = Math.hypot(dx, dy) || 1, v = Math.min(d * 9, h.way * (b ? this.BOSS_SPEED : this.SPEED));
      h.mx += dx / d * Math.min(d, v * dt); h.my += dy / d * Math.min(d, v * dt);
      if (b) h.mx += Math.sin(G.t * 5) * S() * .1 * dt;
      const gap = Math.hypot(fg.x - h.mx, fg.y - h.my); h.slack = Math.min(h.slack, gap); h.ten = clamp((gap - h.slack) / (h.way * (b ? this.BOSS_LIMIT : this.LIMIT)), 0, 1);
      if (Math.abs(dx) > h.len * .25) h.dir = dx > 0 ? 1 : -1;
      const want = v > U * .1 ? clamp(Math.atan2(dy, Math.abs(dx) + h.len * .12), -1, 1) * h.dir : h.rot; h.rot += (want - h.rot) * Math.min(1, dt * 8);
      h.x = h.mx - h.dir * h.len * .47 * Math.cos(h.rot); h.y = h.my - h.dir * h.len * .47 * Math.sin(h.rot);
      h.reel = (h.reel || 0) - dt; if (v > U * .15 && h.reel <= 0) { h.reel = .12; Sound.play("reel"); }
      if (h.ten > .65 && !h.warned) { h.warned = 1; Sound.play("warn"); } if (h.ten < .4) h.warned = 0;
      if (h.my >= this.line()) this.land(); else if (h.ten >= 1) this.snap();
    }
    // あみは、つっている魚の下へ動く
    const t = this.got ? this.nx : this.hook ? clamp(this.hook.mx, W * .15, W * .85) : W / 2; this.nx += (t - this.nx) * Math.min(1, dt * 6);
  },

  /* ---- 描く ---- */
  draw() {
    drawWater();
    const h = this.hook, fg = this.finger, nr = S() * .24, ny = H * .82, nx = this.nx, wild = p => p.dash > 0 || p === h;
    const one = p => { drawFish(g, SHADOW[p.f.id], p.x + 4, p.y + p.len * .07, p.len, p.dir, G.t * (wild(p) ? 14 : 5) + p.ph, .05, .25, p.rot); drawFish(g, IMG[p.f.id], p.x, p.y, p.len, p.dir, G.t * (wild(p) ? 14 : 5) + p.ph, .05, 1, p.rot); };
    G.pool.forEach(p => { if (p !== h && p.f !== this.odai) one(p); }); G.pool.forEach(p => { if (p !== h && p.f === this.odai) one(p); });      // おだいの魚は、ほかの魚に かくれないよう 上に描く
    // あみ
    g.lineCap = "round"; if (!P.friend) { g.strokeStyle = "#7a5634"; g.lineWidth = 12; g.beginPath(); g.moveTo(nx, ny + nr * .5); g.lineTo(nx, H + 20); g.stroke(); }
    if (this.got) { const p = this.got.p, l = Math.min(p.len, nr * 2.6 * slim(p.f)); drawFish(g, IMG[p.f.id], nx, ny - Math.abs(Math.sin(this.got.t * 7)) * H * .03, l, p.dir, G.t * 9, .05, 1, 0); }
    netMesh(nx, ny, nr); netRim(nx, ny, nr, h || this.got, 8);
    if (h) one(h);
    // さおと糸（引きすぎると 赤く 太くなる）
    const ten = h ? h.ten : 0, bx = W * .5 + S() * .42, by = H + 10, tx = fg ? lerp(W / 2 + S() * .3, fg.x, .35) : W / 2 + S() * .3, ty = H * .56 + ten * H * .06, cx = lerp(bx, tx, .3), cy = lerp(by, ty, .75);
    g.strokeStyle = "#5b3a22"; g.lineWidth = 9; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke();
    g.strokeStyle = "#c98a4f"; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke();
    const ex = fg ? fg.x : tx + Math.sin(G.t * 1.5) * 4, ey = fg ? fg.y : ty + 40;
    g.strokeStyle = ten > .65 ? "#ff5a3c" : ten > .35 ? "#ffd24a" : "#fff"; g.lineWidth = 3 + ten * 4; const j = ten > .65 ? Math.sin(G.t * 70) * 3 : 0;
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(ex + j, ey); if (h) g.lineTo(h.mx, h.my); g.stroke();
    if (!h) { g.fillStyle = "#fff"; g.strokeStyle = "#24434a"; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#e4573d"; g.beginPath(); g.arc(ex, ey, 9, Math.PI, 0); g.fill(); g.stroke(); }
    // お手本：ゆびの絵が、おだいの魚から あみまで ゆっくり動く
    if (this.demo >= 0 && !fg && !this.got) {
      const p = this.boss || G.pool.filter(q => q.f === this.odai).sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0];
      if (p) { const k = clamp((this.demo % 3 - .5) / 1.7, 0, 1), x = lerp(p.x, nx, k), y = lerp(p.y, ny, k); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 5; g.setLineDash([4, 12]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(nx, ny); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(x, y + 26, 34, 0, 7); g.fill(); g.font = "40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#24434a"; g.fillText("👆", x, y + 28); g.textBaseline = "alphabetic"; }
    }
    drawDrops();
  },
};
