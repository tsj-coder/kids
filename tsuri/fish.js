/* 川・池のさかな。
   unit: 1ブロックの長さ（cm）。小さい魚は2cm（あお）、大きい魚は10cm（あか）。n: 長さ（ブロック何個ぶん）の範囲
   rar: 出やすさ（1よくいる 2ときどき 3めったに出ない 4ぬし）  pow: 引く強さ  sp: すばやさ  stam: 体力（あばれる回数）  dive: 下にもぐる割合 */
window.PLACES = [{ id: "kawa", name: "かわと いけ" }];
window.FISH = [
  { id: "funa",      name: "フナ",       kana: "ふな",       unit: 2,  n: [6, 12], rar: 1, pow: 0.8,  sp: 0.8, stam: 3, dive: .2, kuse: "ゆっくり およぐ", fact: "コイに にているけれど、フナには ひげが ないよ。" },
  { id: "oikawa",    name: "オイカワ",   kana: "おいかわ",   unit: 2,  n: [4, 7],  rar: 1, pow: 0.7,  sp: 1.3, stam: 3, dive: 0,  kuse: "すばしっこい", fact: "なつに なると、オスの からだが あおや ピンクに かがやくよ。" },
  { id: "tanago",    name: "タナゴ",     kana: "たなご",     unit: 2,  n: [3, 5],  rar: 1, pow: 0.6,  sp: 1.0, stam: 2, dive: 0,  kuse: "ちいさくて ひっぱりやすい", fact: "いきている にまいがいの なかに、たまごを うむよ。" },
  { id: "dojou",     name: "ドジョウ",   kana: "どじょう",   unit: 2,  n: [4, 7],  rar: 1, pow: 0.7,  sp: 0.9, stam: 3, dive: .8, kuse: "すぐ したに もぐる", fact: "くちの まわりに ひげが 10ぽん。どろの なかに もぐるよ。" },
  { id: "ayu",       name: "アユ",       kana: "あゆ",       unit: 2,  n: [7, 12], rar: 2, pow: 0.9,  sp: 1.4, stam: 4, dive: 0,  kuse: "みぎ ひだりに はやい", fact: "いしに ついた コケを たべるよ。じぶんの ばしょに きた さかなを おいはらうよ。" },
  { id: "yamame",    name: "ヤマメ",     kana: "やまめ",     unit: 2,  n: [8, 12], rar: 2, pow: 1.0,  sp: 1.4, stam: 4, dive: .2, kuse: "きゅうに はしる", fact: "つめたくて きれいな かわに すむよ。よこに ならんだ まるい もようが めじるし。" },
  { id: "nijimasu",  name: "ニジマス",   kana: "にじます",   unit: 10, n: [3, 6],  rar: 2, pow: 1.15, sp: 1.2, stam: 5, dive: .2, kuse: "ちからづよく はしる", fact: "からだの よこに、にじのような あかい おびが あるよ。" },
  { id: "namazu",    name: "ナマズ",     kana: "なまず",     unit: 10, n: [3, 6],  rar: 2, pow: 1.25, sp: 0.8, stam: 5, dive: .6, kuse: "おもくて したに もぐる", fact: "よるに なると うごきだして、ながい ひげで えさを さがすよ。" },
  { id: "koi",       name: "コイ",       kana: "こい",       unit: 10, n: [4, 8],  rar: 2, pow: 1.35, sp: 0.9, stam: 6, dive: .4, kuse: "とても ちからもち", fact: "ひげは 4ほん。のどの おくの はで、かたい かいも くだいて たべるよ。" },
  { id: "unagi",     name: "ウナギ",     kana: "うなぎ",     unit: 10, n: [4, 8],  rar: 3, pow: 1.2,  sp: 1.1, stam: 6, dive: .7, kuse: "にょろにょろ もぐる", fact: "とおい うみで うまれて、かわで おおきく なるよ。たまごを うむときは、また うみへ かえるよ。" },
  { id: "nishikigoi",name: "ニシキゴイ", kana: "にしきごい", unit: 10, n: [5, 8],  rar: 3, pow: 1.4,  sp: 1.0, stam: 6, dive: .3, kuse: "ちからもちで めずらしい", fact: "きれいな もようを たのしむために、ひとが そだててきた コイだよ。" },
  { id: "itou",      name: "イトウ",     kana: "いとう",     unit: 10, n: [8, 12], rar: 4, pow: 1.6,  sp: 1.3, stam: 8, dive: .3, kuse: "この かわの ぬし", fact: "ほっかいどうに すむ、とても おおきな さかな。1メートルを こえる ことも あるよ。" },
];
