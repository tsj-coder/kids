/* 実績（入口のページ・kiroku.html・コインの計算 coin.js で使う）。
   ・実績は アプリの記録（family.js の data）から毎回 数える。どこまで受けとったかだけを、印 g-<id>-<段> で残す。
   ・コインの数は「受けとった印」から数えるので、2台で同時に受けとっても 二重に ふえない。
   ・さかなつりは遊びの要素が強いので、2027-01-02 に半分ほどへ下げた。それより前に受けとった分は減らさない：
     前の数を3つめに残し、新しく受けとるときは もう1つの印（…b）も付ける。b が無い印は、前の数で数える。
   ・段（steps）は [目標, コイン, 前のコイン]。あとから足すときは 必ず後ろに足す（印が 段の番号だから）。 */
window.Ach = (() => {
  const BIG = 30;                     // ぜんぶ あつめるなど、大きな実績のコイン（これの 1〜3倍）
  const KAZU = { 3: 12, 6: 31 };      // かずブロックの おはなしの数（ふやしたら ここも直す）
  const KANJI = 80, FISH = window.FISH, PLACES = window.PLACES;
  function nums() {
    const k = Family.data("kazu"), m = Object.keys(Family.data("moji")), t = Family.data("tsuri"), t3 = t[3] || {}, t6 = t[6] || {}, kk = Object.keys(k).filter(x => k[x]);
    const g3 = t3.got || {}, g6 = t6.got || {}, ids = new Set([...Object.keys(g3), ...Object.keys(g6)]), of = id => m.filter(x => x.startsWith(id + ":")).length, ach = Family.data("ach"), w = Family.data("niwa");
    return { st: kk.length, st3: kk.filter(x => x[0] === "3").length, st6: kk.filter(x => x[0] === "6").length, star: kk.filter(x => k[x] >= 3).length,
      moji: m.length, hira: m.filter(x => !x.includes(":")).length, kata: of("kata"), num: of("num"), abc: of("abc"), kanji: of("kanji"),
      kinds: FISH.filter(f => f.at !== "rare" && ids.has(f.id)).length, fish: [...Object.values(g3), ...Object.values(g6)].reduce((s, g) => s + g.n, 0), rare: FISH.filter(f => f.at === "rare" && ids.has(f.id)).length,
      s: Object.keys(ach).filter(x => x.startsWith("s-")).length, niwa: Object.keys(w.rec || {}).length, ie: Object.keys(w.house || {}).length, oku: Object.values(w.put || {}).filter(v => v[5]).length, place: id => FISH.filter(f => f.at === id && ids.has(f.id)).length };
  }
  const many = goals => goals.map((g, i) => [g, 5 * Math.min(5, i + 1)]);
  const less = steps => steps.map(([g, c]) => [g, Math.ceil(c / 2), c]);      // さかなつりの分
  /* only: その年れい向け（記録が1つでもあれば、ほかの子にも出す） */
  const defs = () => [
    { id: "st", app: "kazu", t: "おはなしを クリア", u: "こ", v: n => n.st, steps: many([1, 3, 6, 12, 20, 30]) },
    { id: "star", app: "kazu", t: "★3つで クリア", u: "こ", v: n => n.star, steps: many([1, 5, 12, 20, 31]) },
    { id: "all3", app: "kazu", t: "3さいの おはなし ぜんぶ", u: "こ", only: 3, v: n => n.st3, steps: [[KAZU[3], BIG]] },
    { id: "all6", app: "kazu", t: "6さいの おはなし ぜんぶ", u: "こ", only: 6, v: n => n.st6, steps: [[KAZU[6], BIG * 2]] },
    { id: "mj", app: "moji", t: "もじを なぞる", u: "じ", v: n => n.moji, steps: many([1, 10, 30, 60, 100, 150, 200]) },
    ...[["hira", "ひらがな", 46], ["kata", "カタカナ", 46], ["num", "すうじ", 10], ["abc", "ABC", 52], ["kanji", "かんじ", KANJI, BIG * 2]].map(([id, t, c, coin = BIG]) => ({ id, app: "moji", t: t + " ぜんぶ", u: "じ", v: n => n[id], steps: [[c, coin]] })),
    { id: "kind", app: "tsuri", t: "ずかんを あつめる", u: "しゅるい", v: n => n.kinds, steps: less(many([1, 5, 12, 25, 40, 60, 80])) },
    { id: "fish", app: "tsuri", t: "たくさん つる", u: "ひき", v: n => n.fish, steps: less(many([5, 20, 50, 100, 200, 400])) },
    { id: "srank", app: "tsuri", t: "Sランクで つる", u: "しゅるい", only: 6, v: n => n.s, steps: less(many([1, 5, 15, 30, 60])) },
    { id: "rare", app: "tsuri", t: "まぼろしを つる", u: "しゅるい", only: 6, v: n => n.rare, steps: less([[1, BIG], [4, BIG], [8, BIG * 2], [12, BIG * 3]]) },
    { id: "nz", app: "niwa", t: "つくりかたを みつける", u: "こ", v: n => n.niwa, steps: [[1, 3], [5, 5], [10, 8], [20, 12], [29, 15]] },
    { id: "ie", app: "niwa", t: "いえを たてる", u: "だん", v: n => n.ie, steps: [[4, 15]] },
    { id: "ok", app: "niwa", t: "ものを おく", u: "こ", v: n => n.oku, steps: [[15, 3], [30, 5], [60, 8]] },
    ...PLACES.map(p => ({ id: "p-" + p.id, app: "tsuri", t: p.name + " ぜんぶ", u: "しゅるい", v: n => n.place(p.id), steps: less([[FISH.filter(f => f.at === p.id).length, BIG]]) })),
  ];
  const key = (a, i) => `g-${a.id}-${i}`;
  function list() {
    const n = nums();
    return defs().map(a => {
      const v = a.v(n), got = a.steps.filter((_, i) => Family.has(key(a, i))).length, i = a.steps.findIndex((_, i) => !Family.has(key(a, i))), s = a.steps[i];
      return { ...a, v, got, i, all: i < 0, goal: s ? s[0] : a.steps.at(-1)[0], num: s ? s[1] : 0, ready: !!s && v >= s[0] };
    }).filter(a => !a.only || a.only === Family.age || a.v > 0);
  }
  const coins = w => defs().reduce((r, a) => a.steps.reduce((q, s, i) => q + (Family.has(key(a, i), w) ? (s[2] && !Family.has(key(a, i) + "b", w) ? s[2] : s[1]) : 0), r), 0);
  return { BIG, KAZU, nums, list, coins, take: a => a.ready && Family.mark(key(a, a.i), ...(a.steps[a.i][2] ? [key(a, a.i) + "b"] : [])) };
})();
