/* 実績とアイテム（入口のページと kiroku.html で使う）。
   ・実績は 3つのアプリの記録（family.js の data）から毎回 数える。どこまで受けとったかだけを、印 g-<id>-<段> で残す。
   ・アイテムの数は「受けとった印」から数えるので、2台で同時に受けとっても 二重に ふえない。
     アイテムを使うゲームを作るときは、使った数を別に残して Ach.items() から引く。
   ・段（steps）は [目標, アイテム, 数]。あとから足すときは 必ず後ろに足す（印が 段の番号だから）。 */
window.Ach = (() => {
  const ITEMS = { block: "つみき", crayon: "クレヨン", pearl: "しんじゅ", box: "たからばこ" };
  const KAZU = { 3: 12, 6: 31 };      // かずブロックの おはなしの数（ふやしたら ここも直す）
  const KANJI = 80, FISH = window.FISH, PLACES = window.PLACES;
  function nums() {
    const k = Family.data("kazu"), m = Object.keys(Family.data("moji")), t = Family.data("tsuri"), t3 = t[3] || {}, t6 = t[6] || {}, kk = Object.keys(k).filter(x => k[x]);
    const g3 = t3.got || {}, g6 = t6.got || {}, ids = new Set([...Object.keys(g3), ...Object.keys(g6)]), of = id => m.filter(x => x.startsWith(id + ":")).length, ach = Family.data("ach");
    return { st: kk.length, st3: kk.filter(x => x[0] === "3").length, st6: kk.filter(x => x[0] === "6").length, star: kk.filter(x => k[x] >= 3).length,
      moji: m.length, hira: m.filter(x => !x.includes(":")).length, kata: of("kata"), num: of("num"), abc: of("abc"), kanji: of("kanji"),
      kinds: FISH.filter(f => f.at !== "rare" && ids.has(f.id)).length, fish: [...Object.values(g3), ...Object.values(g6)].reduce((s, g) => s + g.n, 0), rare: FISH.filter(f => f.at === "rare" && ids.has(f.id)).length,
      s: Object.keys(ach).filter(x => x.startsWith("s-")).length, place: id => FISH.filter(f => f.at === id && ids.has(f.id)).length };
  }
  const many = (item, goals) => goals.map((g, i) => [g, item, Math.min(5, i + 1)]);
  /* only: その年れい向け（記録が1つでもあれば、ほかの子にも出す） */
  const defs = () => [
    { id: "st", app: "kazu", t: "おはなしを クリア", u: "こ", v: n => n.st, steps: many("block", [1, 3, 6, 12, 20, 30]) },
    { id: "star", app: "kazu", t: "★3つで クリア", u: "こ", v: n => n.star, steps: many("block", [1, 5, 12, 20, 31]) },
    { id: "all3", app: "kazu", t: "3さいの おはなし ぜんぶ", u: "こ", only: 3, v: n => n.st3, steps: [[KAZU[3], "box", 1]] },
    { id: "all6", app: "kazu", t: "6さいの おはなし ぜんぶ", u: "こ", only: 6, v: n => n.st6, steps: [[KAZU[6], "box", 2]] },
    { id: "mj", app: "moji", t: "もじを なぞる", u: "じ", v: n => n.moji, steps: many("crayon", [1, 10, 30, 60, 100, 150, 200]) },
    ...[["hira", "ひらがな", 46], ["kata", "カタカナ", 46], ["num", "すうじ", 10], ["abc", "ABC", 52], ["kanji", "かんじ", KANJI]].map(([id, t, c]) => ({ id, app: "moji", t: t + " ぜんぶ", u: "じ", v: n => n[id], steps: [[c, "box", 1]] })),
    { id: "kind", app: "tsuri", t: "ずかんを あつめる", u: "しゅるい", v: n => n.kinds, steps: many("pearl", [1, 5, 12, 25, 40, 60, 80]) },
    { id: "fish", app: "tsuri", t: "たくさん つる", u: "ひき", v: n => n.fish, steps: many("pearl", [5, 20, 50, 100, 200, 400]) },
    { id: "srank", app: "tsuri", t: "Sランクで つる", u: "しゅるい", only: 6, v: n => n.s, steps: many("pearl", [1, 5, 15, 30, 60]) },
    { id: "rare", app: "tsuri", t: "まぼろしを つる", u: "しゅるい", only: 6, v: n => n.rare, steps: [[1, "box", 1], [4, "box", 1], [8, "box", 2], [12, "box", 3]] },
    ...PLACES.map(p => ({ id: "p-" + p.id, app: "tsuri", t: p.name + " ぜんぶ", u: "しゅるい", v: n => n.place(p.id), steps: [[FISH.filter(f => f.at === p.id).length, "box", 1]] })),
  ];
  const key = (a, i) => `g-${a.id}-${i}`;
  function list() {
    const n = nums();
    return defs().map(a => {
      const v = a.v(n), got = a.steps.filter((_, i) => Family.has(key(a, i))).length, i = a.steps.findIndex((_, i) => !Family.has(key(a, i))), s = a.steps[i];
      return { ...a, v, got, i, all: i < 0, goal: s ? s[0] : a.steps.at(-1)[0], item: s ? s[1] : null, num: s ? s[2] : 0, ready: !!s && v >= s[0] };
    }).filter(a => !a.only || a.only === Family.age || a.v > 0);
  }
  function items() { const r = Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0])); defs().forEach(a => a.steps.forEach((s, i) => { if (Family.has(key(a, i))) r[s[1]] += s[2]; })); return r; }
  return { ITEMS, KAZU, nums, list, items, take: a => a.ready && Family.mark(key(a, a.i)) };
})();
