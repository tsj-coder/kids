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
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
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
    if (!ensure() || timer) return;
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
  function noise(t, dur, freq, vol) {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t);
  }
  Object.assign(SFX, {
    drop:   t => { noise(t, 0.35, 900, 0.7); note(sfxGain, 72, t, 0.15, "sine", 0.4); },
    splash: t => noise(t, 0.6, 1400, 0.9),
    nibble: t => note(sfxGain, 79, t, 0.08, "sine", 0.4),
    bite:   t => { note(sfxGain, 88, t, 0.12, "square", 0.25); note(sfxGain, 93, t + 0.1, 0.25, "square", 0.25); noise(t, 0.4, 700, 0.8); },
    reel:   t => note(sfxGain, 96, t, 0.03, "square", 0.08),
    warn:   t => note(sfxGain, 67, t, 0.1, "square", 0.15),
    snap:   t => { noise(t, 0.12, 3000, 1); note(sfxGain, 55, t + 0.08, 0.4, "sine", 0.6); },
  });
  function play(name) {
    if (!on || !ensure() || !SFX[name]) return;
    SFX[name](ctx.currentTime + 0.01);
  }

  // 読み上げのあいだBGMを小さくする
  function duck(ms) {
    if (!ctx) return;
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
    if (document.hidden) { stopBgm(); ctx.suspend().catch(() => {}); }
    else if (on) { ctx.resume().catch(() => {}); startBgm(); }
  });

  window.Sound = { play, duck, attach, get on() { return on; } };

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
