/* はこにわの 品物・道具・作り方の表（お試し版）。くわしくは docs/superpowers/specs/2027-01-02-kids-hakoniwa-design.md
   ・庭の大きさは よこ1500・たて1000。w は庭の中での はば（たては絵の形で決まる）、x・y は物の下のまんなか。
   ・mat：素材（庭には置けない）。on：机の上にも置ける。top：上に物を置ける高さ。
   ・use：キャラクターの使い方（sit すわる・sleep ねる・eat たべる）。seat：すわる・ねる所の高さ。 */
window.Mono = {
  W: 1500, H: 1000, GROUND: [450, 975], MAX: 80,
  ITEMS: {
    maruta: { n: "まるた", mat: 1 }, ita: { n: "いた", mat: 1 }, bou: { n: "ぼう", mat: 1 },
    isu: { n: "いす", w: 150, use: "sit", seat: 78 }, tsukue: { n: "つくえ", w: 300, top: 150 }, bed: { n: "ベッド", w: 380, use: "sleep", seat: 105 },
    saku: { n: "さく", w: 210 }, pan: { n: "パン", w: 84, on: 1, use: "eat" }, hachi: { n: "はちうえ", w: 105, on: 1 }, hachi2: { n: "あかい はちうえ", w: 95, on: 1 },
  },
  TOOLS: { noko: { n: "のこぎり", act: "saw" }, kana: { n: "かなづち", act: "hit" } },
  /* 同じ「道具＋素材」から 2つの物が できないようにする */
  RECIPES: [
    { out: "ita", tool: "noko", mats: ["maruta"], say: "まるたを のこぎりで きると、いたに なるよ。" },
    { out: "bou", tool: "noko", mats: ["ita"], say: "いたを ほそく きると、ぼうに なるよ。" },
    { out: "isu", tool: "kana", mats: ["ita", "bou"], say: "いたは すわる ところ、ぼうは あしに なるよ。" },
    { out: "tsukue", tool: "kana", mats: ["ita", "ita", "bou"], say: "いたを 2まい つかうと、ひろい つくえに なるよ。" },
  ],
  START: { all: { maruta: 4 }, oto: { isu: 2, tsukue: 1, bed: 1, saku: 2, hachi: 1, hachi2: 1, pan: 2 } },
  TREES: [[190, 520], [800, 485], [1330, 530]], LOGS: 2,      // 木の場所と、1本から とれる まるた
  CHARA: { risu: { n: "しまりす", at: [560, 800] }, usa: { n: "うさぎ", at: [860, 830] } },
};
