/* こども向けアプリ共通：BGM・効果音・振動（かずブロック・もじなぞりと同じもの＋つりの音）
   音はすべてブラウザの中で合成する（外部の音源ファイルは使わない）。
   使い方:
     Sound.attach(buttonElement)   … 音のオン/オフボタンにする
     Sound.play("tap"|"ok"|"ng"|"clear"|"stroke"|"start")
     Sound.duck()                  … 読み上げ中だけBGMを小さくする
     Haptic.buzz("short"|"long")   … 振動（できる端末だけ）
*/
(function () {
  const KEY = "kids-sound-on";
  let on = true;
  try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}

  let ctx = null, master = null, bgmGain = null, sfxGain = null, timer = 0, nextT = 0, step = 0;
  const BGM_VOL = 0.05, SFX_VOL = 0.35;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
      bgmGain = ctx.createGain(); bgmGain.gain.value = BGM_VOL; bgmGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = SFX_VOL; sfxGain.connect(master);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return true;
  }

  const hz = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI番号 → 周波数

  // やわらかい音を1つ鳴らす（オルゴール風：すぐ立ち上がって、ゆっくり消える）
  function note(dest, midi, t, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "triangle";
    o.frequency.value = hz(midi);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 1, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---- BGM：ゆったりした短いメロディをくり返す（オリジナル） ----
     1マス＝8分音符。null は休み。 */
  const MEL = [76, null, 79, 81, 79, null, 76, 74,  72, null, 74, 76, 74, null, null, null,
               76, null, 79, 81, 84, null, 81, 79,  76, null, 74, 72, 74, null, null, null,
               77, null, 81, 84, 81, null, 77, 76,  74, null, 76, 77, 76, null, 74, 72,
               71, null, 72, 74, 79, null, 77, 74,  72, null, null, null, 72, null, null, null];
  const BASS = [48, 55, 57, 53, 48, 55, 53, 55];   // 1小節ごとの低い音
  const EIGHTH = 0.3;                              // 8分音符の長さ（秒）

  function schedule() {
    while (nextT < ctx.currentTime + 0.4) {
      const m = MEL[step % MEL.length];
      if (m) note(bgmGain, m, nextT, 0.9, "triangle", 0.9);
      if (step % 8 === 0) {
        const b = BASS[(step / 8) % BASS.length];
        note(bgmGain, b, nextT, 2.2, "sine", 0.8);
        note(bgmGain, b + 7, nextT + EIGHTH * 4, 1.4, "sine", 0.4);
      }
      nextT += EIGHTH; step++;
    }
  }
  function startBgm() {
    if (!ensure() || timer || bat) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 120);
  }
  function stopBgm() { clearInterval(timer); timer = 0; }

  /* ---- 効果音 ---- */
  const SFX = {
    tap:    t => note(sfxGain, 84, t, 0.12, "sine", 0.6),
    start:  t => { note(sfxGain, 79, t, 0.12, "sine", 0.5); note(sfxGain, 84, t + 0.06, 0.15, "sine", 0.5); },
    stroke: t => { note(sfxGain, 88, t, 0.35, "triangle", 0.7); note(sfxGain, 95, t + 0.07, 0.4, "sine", 0.4); },
    ok:     t => [72, 76, 79, 84].forEach((n, i) => note(sfxGain, n, t + i * 0.08, 0.45, "triangle", 0.8)),
    ng:     t => { note(sfxGain, 62, t, 0.18, "sine", 0.6); note(sfxGain, 58, t + 0.16, 0.3, "sine", 0.6); },
    clear:  t => {
      [72, 76, 79, 84, 88].forEach((n, i) => note(sfxGain, n, t + i * 0.09, 0.5, "triangle", 0.8));
      [72, 76, 79].forEach(n => note(sfxGain, n + 12, t + 0.55, 1.2, "sine", 0.45));
    },
  };
  // つり用：水しぶきの音（雑音をしぼって作る）
  const NOISE = {};
  function noise(t, dur, freq, vol, dest) {
    const buf = NOISE[dur] = NOISE[dur] || (() => { const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); return b; })();      // 同じ長さの雑音は 1回だけ作る
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(dest || sfxGain); s.start(t);
  }
  Object.assign(SFX, {
    drop:   t => { noise(t, 0.35, 900, 0.7); note(sfxGain, 72, t, 0.15, "sine", 0.4); },
    splash: t => noise(t, 0.6, 1400, 0.9),
    nibble: t => note(sfxGain, 79, t, 0.08, "sine", 0.4),
    bite:   t => { note(sfxGain, 88, t, 0.12, "square", 0.25); note(sfxGain, 93, t + 0.1, 0.25, "square", 0.25); noise(t, 0.4, 700, 0.8); },
    reel:   t => note(sfxGain, 96, t, 0.03, "square", 0.08),
    warn:   t => note(sfxGain, 67, t, 0.1, "square", 0.15),
    hit:    t => { note(sfxGain, 91, t, 0.16, "triangle", 0.8); note(sfxGain, 96, t, 0.22, "sine", 0.5); },
    // はこにわ用：のこぎり・木に物が当たる音・おの
    saw:    t => { noise(t, 0.14, 2600, 0.5); noise(t + 0.02, 0.12, 1300, 0.35); },
    knock:  t => { noise(t, 0.06, 1100, 0.9); note(sfxGain, 55, t, 0.09, "triangle", 0.7); },
    dig:    t => { noise(t, 0.16, 600, 0.9); noise(t + 0.05, 0.1, 1800, 0.3); },
    turn:   t => { noise(t, 0.2, 420, 0.6); note(sfxGain, 50, t, 0.12, "triangle", 0.35); },
    nui:    t => { note(sfxGain, 86, t, 0.07, "sine", 0.5); noise(t, 0.05, 3000, 0.25); },
    fire:   t => { noise(t, 0.3, 500, 0.5); noise(t + 0.12, 0.08, 2200, 0.3); },
    chop:   t => { noise(t, 0.1, 800, 1); note(sfxGain, 48, t, 0.14, "triangle", 0.8); },
    good:   t => note(sfxGain, 84, t, 0.14, "triangle", 0.6),
    miss:   t => note(sfxGain, 50, t, 0.16, "sine", 0.6),
    gauge:  t => note(sfxGain, 74, t, 0.05, "square", 0.1),
    snap:   t => { noise(t, 0.12, 3000, 1); note(sfxGain, 55, t + 0.08, 0.4, "sine", 0.6); },
  });
  function play(name) {
    if (!on || !ensure() || !SFX[name]) return;
    SFX[name](ctx.currentTime + 0.01);
  }

  /* ---- バトルの曲（拍に合わせて作る）と、拍の時計 ----
     battle({ bpm, lead, beats, notes:[{b,d}] }) … lead 拍の「とん・とん」のあと、beats 拍ぶん鳴らす。notes の所でメロディが鳴る。
     返り値の time() は、いま曲の何秒めか（lead の先頭が 0）。音の遅れを引いた、耳に聞こえている時刻。音が出せない端末では ふつうの時計で進む */
  let bat = null, batGain = null;
  const CH = [[48, 4], [45, 3], [41, 4], [43, 4]];      // ド・ラ・ファ・ソ（2つめは 明るい／暗いの ちがい）
  function battle(o) {
    const ok = ensure(); clearInterval(timer); timer = 0; if (bat) battleEnd();
    const spb = 60 / o.bpm, p0 = performance.now(), a0 = ok ? ctx.currentTime + 0.2 : 0, total = o.lead + o.beats; let off = 0, ct = -1, i = 0;
    if (ok) {
      bgmGain.gain.cancelScheduledValues(ctx.currentTime); bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      batGain = ctx.createGain(); batGain.gain.value = 0.16; batGain.connect(master);
    }
    const out = batGain, notes = o.notes.slice(), put = () => {
      while (ok && i < total * 2 && a0 + i * spb / 2 < ctx.currentTime + 0.5) {
        const t = a0 + i * spb / 2, b = i / 2 - o.lead, half = i % 2; i++;
        if (b < 0) { if (!half) note(out, b === -1 ? 88 : 81, t, 0.12, "square", 0.3); continue; }
        const [root] = CH[Math.floor(b / 4) % 4], q = b % 4;
        if (!half) { note(out, 36, t, 0.16, "sine", 1); note(out, root, t, spb * 0.9, "triangle", 0.7); if (q % 2) noise(t, 0.14, 1900, 0.5, out); }
        else { noise(t, 0.05, 7000, 0.35, out); note(out, root + 12, t, spb * 0.3, "triangle", 0.3); }
      }
      while (ok && notes.length && a0 + (notes[0].b + o.lead) * spb < ctx.currentTime + 0.5) {
        const n = notes.shift(), [root, third] = CH[Math.floor(n.b / 4) % 4]; note(out, root + 24 + [0, third, 7, 12][n.d], a0 + (n.b + o.lead) * spb, 0.5, "triangle", 0.55);
      }
    };
    put(); const id = setInterval(put, 60);
    return bat = { id, time() {
      const now = (performance.now() - p0) / 1000;
      if (ok && ctx.state === "running") {
        if (ctx.currentTime !== ct) { ct = ctx.currentTime; const d = ct - a0 - Math.min(0.35, ctx.outputLatency || ctx.baseLatency || 0) - (now - 0.2 + off); off += Math.abs(d) > 0.08 ? d : d * 0.05; }
        
      }
      return now - 0.2 + off;
    } };
  }
  function battleEnd() {
    if (!bat) return; clearInterval(bat.id); bat = null;
    if (ctx) { const g = batGain, t = ctx.currentTime; if (g) { g.gain.setTargetAtTime(0, t, 0.08); setTimeout(() => g.disconnect(), 900); } batGain = null; bgmGain.gain.cancelScheduledValues(t); bgmGain.gain.setTargetAtTime(BGM_VOL, t + 0.5, 0.3); }
    if (on) startBgm();
  }

  // 読み上げのあいだBGMを小さくする
  function duck(ms) {
    if (!ctx || bat) return;
    const t = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(t);
    bgmGain.gain.setTargetAtTime(BGM_VOL * 0.3, t, 0.05);
    bgmGain.gain.setTargetAtTime(BGM_VOL, t + (ms || 2500) / 1000, 0.3);
  }

  function setOn(v) {
    on = v;
    if (!v) { try { speechSynthesis.cancel(); } catch (e) {} }   // 消したら、読み上げも止める
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {}
    if (ensure()) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05);
    if (v) startBgm(); else stopBgm();
    btns.forEach(paint);
  }
  const btns = [];
  function paint(b) { b.textContent = on ? "🎵" : "🔇"; b.setAttribute("aria-label", on ? "おとを けす" : "おとを だす"); }
  function attach(b) { btns.push(b); paint(b); b.addEventListener("click", e => { e.stopPropagation(); setOn(!on); }); }

  // ブラウザの決まりで、音は最初にさわったときから出せる
  const kick = () => { if (on) startBgm(); else ensure(); };
  document.addEventListener("pointerdown", kick, { capture: true });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) { battleEnd(); stopBgm(); ctx.suspend().catch(() => {}); }
    else if (on) { ctx.resume().catch(() => {}); startBgm(); }
  });

  window.Sound = { play, duck, attach, battle, battleEnd, get on() { return on; } };

  /* ---- 振動 ----
     Android など navigator.vibrate がある端末はそれを使う。
     iPhone（iOS 18 以降の Safari）は、スイッチ型のチェックボックスを押したときの
     ブルッという手ごたえを使う。iPad には振動の部品がないので何も起きない。 */
  let sw = null;
  function iosSwitch() {
    if (sw) return sw;
    const label = document.createElement("label");
    label.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
    label.setAttribute("aria-hidden", "true");
    const input = document.createElement("input");
    input.type = "checkbox"; input.setAttribute("switch", ""); input.tabIndex = -1;
    label.appendChild(input);
    document.body.appendChild(label);
    return (sw = label);
  }
  function buzz(kind) {
    try {
      if (navigator.vibrate) { navigator.vibrate(kind === "long" ? [40, 60, 40] : 25); return; }
      const l = iosSwitch();
      l.click();
      if (kind === "long") setTimeout(() => l.click(), 110);
    } catch (e) {}
  }
  window.Haptic = { buzz };
})();

/* ---- 読み上げの声えらび ----
   端末に入っている声のうち、高めの声（女性の声）を選ぶ。低い声（男性の声）は、ほかに無いときだけ使う。
   iPhone・iPad：Kyoko・O-ren（日本語）、Samantha・Karen など（英語）。Android：Google の声のうち女性の型。 */
(() => {
  const HIGH = {
    ja: /Kyoko|O-?ren|Haruka|Nanami|Ayumi|Sayaka|Mizuki|Google 日本語|ja-jp-x-(htm|jab)|female|女性/i,
    en: /Samantha|Karen|Moira|Tessa|Serena|Ava|Allison|Susan|Victoria|Zira|Aria|Jenny|Google US English|Google UK English Female|en-us-x-(sfg|tpc|iob)|female/i,
  };
  const LOW = /Otoya|Hattori|Ichiro|Keita|Daichi|Daniel|Alex|Fred|Aaron|Arthur|Rishi|Gordon|Tom|Oliver|Ralph|David|Mark|Guy|Male|男性|ja-jp-x-(jac|jad)|en-us-x-(iol|iom|tpd)/i;
  let cache = {};
  function pick(lang) {
    if (!("speechSynthesis" in window)) return null;
    if (cache[lang]) return cache[lang];
    const all = speechSynthesis.getVoices().filter(v => v.lang.replace("_", "-").toLowerCase().startsWith(lang));
    if (!all.length) return null;
    const v = all.find(v => HIGH[lang] && HIGH[lang].test(v.name + " " + v.voiceURI))
      || all.find(v => !LOW.test(v.name + " " + v.voiceURI))
      || all[0];
    return (cache[lang] = v);
  }
  function isLow(v) { return !!v && LOW.test(v.name + " " + v.voiceURI); }
  if ("speechSynthesis" in window) {
    speechSynthesis.getVoices();
    speechSynthesis.addEventListener?.("voiceschanged", () => { cache = {}; });
  }
  window.Voice = { pick, isLow };
})();
