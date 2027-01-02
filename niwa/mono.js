/* はこにわの 品物・道具・作り方・とれる所・値段の表。くわしくは docs/superpowers/specs/2027-01-02-kids-hakoniwa-design.md
   ・場所の大きさは よこ PLACES[].w・たて1000。品物の w は その中での はば（たては絵の形で決まる）、x・y は物の下のまんなか。
   ・mat：素材だけに使う（置けない）。on：机の上にも置ける。top：上に物を置ける高さ。wall：おうちの かべに かける。walk：歩く。
   ・use：キャラクターの使い方（sit すわる・sleep ねる・eat たべる）。seat：すわる・ねる所の高さ。at：素材が どこで とれるか（手がかりの言葉）。
   ・絵は img/<番号>.webp。別の絵を使うときだけ pic。 */
window.Mono = {
  H: 1000, GROUND: [450, 975], WALL: [170, 400], MAX: 80, GIFTS: 3, BOXES: 3, BOXPT: 5,
  /* 場所。ここに1行足すと、画面の上の切りかえも増える（ぼうけん を足すときも ここ） */
  PLACES: [
    { id: "niwa", n: "にわ", w: 2600, bg: "bg" },
    { id: "hatake", n: "はたけ", w: 1500, bg: "bg-hatake" },
    { id: "ouchi", n: "おうち", w: 1500, bg: "bg-ouchi", wall: 1, house: 1 },
  ],
  ITEMS: {
    /* 素材：とれる物 */
    maruta: { n: "まるた", mat: 1, at: "にわの きを きろう" }, ishi: { n: "いし", mat: 1, at: "にわの いわで とれるよ" }, suna: { n: "すな", mat: 1, at: "にわの すなばで とれるよ" }, nendo: { n: "ねんど", mat: 1, at: "にわの ねんどやまで とれるよ" },
    mizu: { n: "みず", mat: 1, at: "にわの いどで くめるよ" }, ringo: { n: "りんご", mat: 1, at: "にわの りんごの きで とれるよ" },
    wata: { n: "わた", mat: 1, at: "はたけで そだてよう" }, komugi: { n: "こむぎ", mat: 1, at: "はたけで そだてよう" }, hana: { n: "はな", mat: 1, at: "はたけで そだてよう" }, ichigo: { n: "いちご", mat: 1, at: "はたけで そだてよう" }, imo: { n: "さつまいも", mat: 1, at: "はたけで そだてよう" }, kome: { n: "こめ", mat: 1, at: "はたけで そだてよう" },
    /* 素材：とちゅうの物 */
    ita: { n: "いた", mat: 1 }, bou: { n: "ぼう", mat: 1 }, ito: { n: "いと", mat: 1 }, nuno: { n: "ぬの", mat: 1 }, garasu: { n: "ガラス", mat: 1 }, sharin: { n: "しゃりん", mat: 1 }, namahachi: { n: "なまの はち", mat: 1 },
    komugiko: { n: "こむぎこ", mat: 1 }, kiji: { n: "パンの きじ", mat: 1 }, jam: { n: "ジャム", mat: 1 }, gohan: { n: "ごはん", mat: 1 },
    /* 置ける物 */
    isu: { n: "いす", w: 150, use: "sit", seat: 78 }, tsukue: { n: "つくえ", w: 300, top: 150 }, bed: { n: "ベッド", w: 380, use: "sleep", seat: 105 }, saku: { n: "さく", w: 210 },
    futon: { n: "ふとん", w: 210, use: "sit", seat: 70 }, curtain: { n: "カーテン", w: 280, wall: 2 }, mado: { n: "まど", w: 200, wall: 1 }, renga: { n: "れんが", w: 140 }, uekibachi: { n: "うえきばち", w: 95, on: 1 },
    hachi: { n: "はちうえ", w: 105, on: 1 }, hachi2: { n: "あかい はちうえ", w: 95, on: 1 }, kazari: { n: "はなかざり", w: 130, on: 1 }, kuruma: { n: "くるま", w: 260, use: "sit", seat: 72 }, tsumiki: { n: "つみき", w: 130, on: 1 },
    pan: { n: "パン", w: 84, on: 1, use: "eat" }, jampan: { n: "ジャムパン", w: 84, on: 1, use: "eat" }, yakiimo: { n: "やきいも", w: 95, on: 1, use: "eat" }, onigiri: { n: "おにぎり", w: 78, on: 1, use: "eat" }, juice: { n: "ジュース", w: 62, on: 1, use: "eat" },
    /* コインで買う物（作るためには 要らない） */
    neko: { n: "ねこ", w: 150, walk: 1 }, inu: { n: "いぬ", w: 155, walk: 1 }, niwatori: { n: "にわとり", w: 115, walk: 1 },
    isu_aka: { n: "あかい いす", w: 150, use: "sit", seat: 78 }, isu_ao: { n: "あおい いす", w: 150, use: "sit", seat: 78 }, tsukue_shiro: { n: "しろい つくえ", w: 300, top: 150 }, bed_momo: { n: "ももいろの ベッド", w: 380, use: "sleep", seat: 105 },
    buranko: { n: "ぶらんこ", w: 290, use: "sit", seat: 80 }, suberidai: { n: "すべりだい", w: 360 }, funsui: { n: "ふんすい", w: 290 },
    nijitane: { n: "にじの たね", mat: 1, seed: 1 }, nijihana: { n: "にじいろの はな", w: 130, on: 1 },
  },
  /* act：rub こする・turn まわす・hit たたく・wait まつ。do：そのときの言葉。ng：合わない組み合わせのときの言葉 */
  TOOLS: {
    noko: { n: "のこぎり", act: "rub", do: "ゴシゴシ こすって きろう", ng: "これは きれない みたい", se: "saw" },
    kana: { n: "かなづち", act: "hit", do: "トントン たたいて くっつけよう", ng: "くっつかない みたい", se: "knock" },
    yasuri: { n: "やすり", act: "rub", do: "ゴシゴシ けずって まるく しよう", ng: "これは けずれない みたい", se: "saw" },
    itoguruma: { n: "いとぐるま", act: "turn", do: "くるくる まわして いとを つむごう", ng: "これは いとに ならない みたい", se: "turn" },
    hataori: { n: "はたおりき", act: "rub", do: "ぎったん ばったん おろう", ng: "これは おれない みたい", se: "knock" },
    hari: { n: "はり", act: "hit", do: "チクチク ぬおう", ng: "これは ぬえない みたい", se: "nui" },
    kamado: { n: "かまど", act: "wait", do: "やけるまで まとう", ng: "これは やけない みたい", se: "fire" },
    rokuro: { n: "ろくろ", act: "turn", do: "くるくる まわして かたちを つくろう", ng: "これは かたちに ならない みたい", se: "turn" },
    scoop: { n: "スコップ", act: "hit", do: "ザクザク つちを いれよう", ng: "これは うえられない みたい", se: "dig" },
    ishiusu: { n: "いしうす", act: "turn", do: "ゴロゴロ まわして こなに しよう", ng: "これは こなに ならない みたい", se: "turn" },
    bowl: { n: "ボウル", act: "turn", do: "ぐるぐる まぜよう", ng: "これは まざらない みたい", se: "turn" },
    nabe: { n: "なべ", act: "wait", do: "コトコト にえるまで まとう", ng: "これは にえない みたい", se: "fire" },
    knife: { n: "ナイフ", act: "rub", do: "すーっと きって はさもう", ng: "これは はさめない みたい", se: "nui" },
    te: { n: "て", act: "hit", do: "ギュッギュッと にぎろう", ng: "これは にぎれない みたい", se: "nui" },
    shiboriki: { n: "しぼりき", act: "turn", do: "ぎゅーっと まわして しぼろう", ng: "これは しぼれない みたい", se: "turn" },
  },
  /* 同じ「道具＋素材」から 2つの物が できないようにする（テストで全部しらべる）。ならびは やさしい順 */
  RECIPES: [
    { out: "ita", tool: "noko", mats: ["maruta"], say: "まるたを のこぎりで きると、いたに なるよ。" },
    { out: "bou", tool: "noko", mats: ["ita"], say: "いたを ほそく きると、ぼうに なるよ。" },
    { out: "isu", tool: "kana", mats: ["ita", "bou"], say: "いたは すわる ところ、ぼうは あしに なるよ。" },
    { out: "tsukue", tool: "kana", mats: ["ita", "ita", "bou"], say: "いたを 2まい つかうと、ひろい つくえに なるよ。" },
    { out: "saku", tool: "kana", mats: ["bou", "bou"], say: "ぼうを ならべて とめると、さくに なるよ。" },
    { out: "tsumiki", tool: "yasuri", mats: ["bou"], say: "ぼうの かどを けずると、つるつるの つみきに なるよ。" },
    { out: "sharin", tool: "yasuri", mats: ["ita"], say: "いたを まるく けずると、しゃりんに なるよ。" },
    { out: "kuruma", tool: "kana", mats: ["ita", "bou", "sharin"], say: "しゃりんを つけると、ころころ すすむ くるまに なるよ。" },
    { out: "ito", tool: "itoguruma", mats: ["wata"], say: "わたを ねじって のばすと、いとに なるよ。" },
    { out: "nuno", tool: "hataori", mats: ["ito"], say: "いとを たてと よこに くむと、ぬのに なるよ。" },
    { out: "curtain", tool: "hari", mats: ["nuno", "ito"], say: "ぬのを いとで ぬうと、カーテンに なるよ。" },
    { out: "futon", tool: "hari", mats: ["nuno", "ito", "wata"], say: "ぬのの なかに わたを いれると、ふかふかの ふとんに なるよ。" },
    { out: "bed", tool: "kana", mats: ["ita", "bou", "futon"], say: "きの だいに ふとんを のせると、ベッドに なるよ。" },
    { out: "komugiko", tool: "ishiusu", mats: ["komugi"], say: "こむぎの つぶを ひくと、しろい こなに なるよ。" },
    { out: "kiji", tool: "bowl", mats: ["komugiko", "mizu"], say: "こむぎこに みずを まぜて こねると、パンの きじに なるよ。" },
    { out: "pan", tool: "kamado", mats: ["kiji"], say: "きじを やくと、ふくらんで パンに なるよ。" },
    { out: "renga", tool: "kamado", mats: ["nendo"], say: "ねんどは やくと かたくなって、れんがに なるよ。" },
    { out: "namahachi", tool: "rokuro", mats: ["nendo"], say: "ねんどを まわしながら、はちの かたちに するよ。まだ やわらかいよ。" },
    { out: "uekibachi", tool: "kamado", mats: ["namahachi"], say: "やわらかい はちを やくと、かたい うえきばちに なるよ。" },
    { out: "hachi", tool: "scoop", mats: ["uekibachi", "hana"], say: "はちに つちと はなを いれると、はちうえに なるよ。" },
    { out: "garasu", tool: "kamado", mats: ["suna"], say: "すなを とても あつく すると、とけて ガラスに なるよ。ほんものは、ほかの ざいりょうも まぜるよ。" },
    { out: "mado", tool: "kana", mats: ["garasu", "bou"], say: "ガラスを きの わくに はめると、まどに なるよ。" },
    { out: "kazari", tool: "hari", mats: ["hana", "ito"], say: "はなを いとで つなぐと、はなかざりに なるよ。" },
    { out: "jam", tool: "nabe", mats: ["ichigo"], say: "いちごを ことこと にると、ジャムに なるよ。ほんものは、さとうも いれるよ。" },
    { out: "jampan", tool: "knife", mats: ["pan", "jam"], say: "パンに きれめを いれて ジャムを はさむと、ジャムパンだよ。" },
    { out: "yakiimo", tool: "kamado", mats: ["imo"], say: "さつまいもを じっくり やくと、あまい やきいもに なるよ。" },
    { out: "gohan", tool: "nabe", mats: ["kome", "mizu"], say: "こめは みずと いっしょに たくと、ふっくら ごはんに なるよ。" },
    { out: "onigiri", tool: "te", mats: ["gohan"], say: "ごはんを てで にぎると、おにぎりに なるよ。" },
    { out: "juice", tool: "shiboriki", mats: ["ringo"], say: "りんごを ぎゅっと しぼると、ジュースに なるよ。" },
  ],
  /* はじめの持ち物（「もらった数」には書かない。2台で二重に増えないように） */
  START: { all: { maruta: 4 }, oto: { isu: 2, tsukue: 1, bed: 1, saku: 2, hachi: 1, hachi2: 1, pan: 2 } },
  /* とれる所。max：1日に とれる回数（無いものは なんどでも）、n：1回で とれる数、tap：トントンする回数、off：とりきったときの絵 */
  SPOTS: {
    ki0: { at: [190, 520], w: 300, pic: "ki", off: "kabu", offw: 130, get: "maruta", n: 2, max: 1, tap: 3, tool: "ono", se: "chop" },
    ki1: { at: [800, 485], w: 300, pic: "ki", off: "kabu", offw: 130, get: "maruta", n: 2, max: 1, tap: 3, tool: "ono", se: "chop" },
    ki2: { at: [1330, 530], w: 300, pic: "ki", off: "kabu", offw: 130, get: "maruta", n: 2, max: 1, tap: 3, tool: "ono", se: "chop" },
    iwa: { at: [495, 520], w: 190, pic: "iwa", get: "ishi", n: 1, max: 3, tap: 2, tool: "scoop", se: "knock" },
    suna: { at: [1065, 535], w: 200, pic: "sunayama", get: "suna", n: 1, max: 2, tap: 2, tool: "scoop", se: "dig" },
    nendo: { at: [1565, 535], w: 200, pic: "nendoyama", get: "nendo", n: 1, max: 3, tap: 2, tool: "scoop", se: "dig" },
    ringo: { at: [1812, 505], w: 290, pic: "ringonoki", off: "ki", offw: 290, get: "ringo", n: 1, max: 2, tap: 1, tool: "kago", se: "ok" },
    ido: { at: [2038, 540], w: 170, pic: "ido", get: "mizu", n: 1, tap: 1, tool: "bucket", se: "drop" },
  },
  /* はたけ */
  PLOTS: [[300, 610], [750, 610], [1200, 610], [300, 860], [750, 860], [1200, 860]], PLOTW: 330, CROP: 2,
  SEEDS: ["wata", "komugi", "hana", "ichigo", "imo", "kome", "nijitane"],
  RIPE: { 0: "wata", 1: "komugi" },      // はじめから育っている所
  /* 家。need を そろえると 1だん進む */
  HOUSE: { at: [2362, 560], w: 450, steps: [
    { n: "どだい", need: { ishi: 4 }, say: "はじめに いしで じめんを かためて、どだいを つくるよ。" },
    { n: "はしら", need: { maruta: 4 }, say: "まるたの はしらを たてるよ。やねを ささえる ほねだよ。" },
    { n: "かべ", need: { ita: 6, renga: 2 }, say: "いたと れんがで かべを つくるよ。かぜが はいらなく なったね。" },
    { n: "やね", need: { ita: 4 }, say: "やねを のせて、かんせい！ あめが ふっても だいじょうぶ。おうちに はいれるよ。" },
  ] },
  /* かず・もじで届く箱：まるた2こと、この中から2こ（日付と番号で決まる） */
  BOXMATS: ["ishi", "suna", "nendo", "ringo", "wata", "komugi", "hana", "ichigo", "imo", "kome"],
  /* おみせ [品物, コイン]。作るために要る物は 売らない */
  SHOP: [["isu_aka", 5], ["isu_ao", 5], ["tsukue_shiro", 5], ["bed_momo", 5], ["nijitane", 8], ["buranko", 15], ["suberidai", 15], ["funsui", 15], ["neko", 20], ["inu", 20], ["niwatori", 20]],
  CHARA: { risu: { n: "しまりす", at: [560, 800] }, usa: { n: "うさぎ", at: [860, 830] } },
};
