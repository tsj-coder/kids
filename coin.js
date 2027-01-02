/* 2つのコインの残りと、お願い（index・onegai・otona・はこにわの おみせ で使う。先に family.js・fish.js・ach.js を読む）。残りそのものは保存しない。
   ・おねがいコイン（ハート）left = 日ごとにもらった分 − お願い（まち・いいよ・かなった）。毎日こつこつ がんばった分だけで お願いする。
   ・コイン（ほし）star = 実績の分 − 買い物 − 分ける前のお願い。はこにわの おみせ で使う。
   ・2027-01-02 に1つの財布から分けた。分けたあとのお願いは 番号の終わりに「-h」を付ける。付いていないお願いは 前の財布から払ったものなので、コイン（ほし）から引く。 */
window.Coin = (() => {
  const WAIT = 0, CANCEL = 1, NO = 2, OK = 3, DONE = 4, BACK = 5;      // 数が大きいほうが正（端末どうしで食い違ったとき）
  /* 見本のお願い [番号, 名前, 絵, 値段]。大人が変えた分は Family.cfg().w にあり、そちらが優先 */
  const BASE = [["oyatsu", "すきな おやつを えらぶ", "oyatsu", 60], ["game", "ボードゲームで あそぶ", "game", 60], ["hon", "としょかんに いく", "hon", 80], ["gohan", "ゆうごはんを きめる", "gohan", 100], ["kouen", "こうえんに いく", "kouen", 100],
    ["eiga", "えいがを みる", "eiga", 100], ["cookie", "いっしょに クッキーを つくる", "cookie", 120], ["gacha", "ガチャガチャ 1かい", "gacha", 150], ["picnic", "ピクニックに いく", "picnic", 200], ["odekake", "おでかけさきを きめる", "kuruma", 300]];
  const PICS = ["oyatsu", "gohan", "pizza", "sushi", "cookie", "kouen", "pool", "soccer", "jitensha", "mushi", "ekaki", "game", "hon", "eiga", "gacha", "present", "nuigurumi", "picnic", "hanabi", "kuruma", "densha", "zou", "ofuro", "yoru"];
  const NOTES = ["", "また こんど", "おやすみの日にね", "べつのに しよう"];
  const live = s => s === WAIT || s === OK || s === DONE;
  const sum = (o, f) => Object.values(o).reduce((n, v) => n + f(v), 0);
  const isHeart = id => id.endsWith("-h"), paid = (w, heart) => Object.entries(Family.data("ask", w)).reduce((n, [id, v]) => n + (isHeart(id) === heart && live(v[5]) ? v[3] : 0), 0);
  const left = (w = Family.who) => sum(Family.days(w), v => v[0]) - paid(w, true);
  const star = (w = Family.who) => Ach.coins(w) - paid(w, false) - sum(Family.data("buy", w), v => v[1]);
  function all() {
    const c = Family.cfg().w, base = BASE.map(([id, name, pic, price]) => ({ id, name, pic, price, who: "", off: 0 }));
    const own = Object.entries(c).map(([id, v]) => ({ id, name: v[0], pic: v[1], price: v[2], who: v[3], off: v[4] }));
    return [...base.map(b => own.find(o => o.id === b.id) || b), ...own.filter(o => !BASE.some(b => b[0] === o.id)).sort((a, b) => a.id < b.id ? -1 : 1)];
  }
  const wishes = (w = Family.who) => all().filter(x => !x.off && (!x.who || x.who === w)).sort((a, b) => a.price - b.price);
  const asks = (w = Family.who) => Object.entries(Family.data("ask", w)).map(([id, v]) => ({ id, w, coin: isHeart(id) ? "おねがいコイン" : "コイン", wish: v[0], name: v[1], pic: v[2], price: v[3], day: v[4], state: v[5], note: NOTES[v[6]] || "" })).sort((a, b) => a.day !== b.day ? (a.day < b.day ? 1 : -1) : a.id.slice(9) < b.id.slice(9) ? 1 : -1);
  const pending = (wish, w = Family.who) => asks(w).some(a => a.wish === wish && a.state === WAIT);
  function ask(wish, w = Family.who) {
    const x = wishes(w).find(x => x.id === wish); if (!x || pending(wish, w) || left(w) < x.price) return null;
    const id = Family.uid() + "-h"; Family.putAsk(w, id, [x.id, x.name, x.pic, x.price, Family.today(), WAIT, 0]); return id;
  }
  function answer(w, id, state, note = 0) { const v = Family.data("ask", w)[id]; if (!v || state <= v[5]) return false; Family.putAsk(w, id, [...v.slice(0, 5), state, note]); return true; }
  const waiting = () => Object.keys(Family.kids).flatMap(w => asks(w)).filter(a => a.state === WAIT);
  /* まだ見ていない返事（いいよ・ことわり・とりけし）。見たかどうかは、この端末だけで覚える */
  const sk = w => `kids2-seen-${w}`, seenOf = w => { try { return JSON.parse(localStorage.getItem(sk(w))) || {}; } catch (e) { return {}; } };
  const news = (w = Family.who) => { const s = seenOf(w); return asks(w).filter(a => [NO, OK, BACK].includes(a.state) && s[a.id] !== a.state); };
  const seen = (w = Family.who) => asks(w).forEach(seenOne);
  function seenOne(a) { try { localStorage.setItem(sk(a.w), JSON.stringify({ ...seenOf(a.w), [a.id]: a.state })); } catch (e) {} }
  return { WAIT, CANCEL, NO, OK, DONE, BACK, PICS, NOTES, left, star, all, wishes, asks, pending, ask, answer, waiting, news, seen, seenOne };
})();
