import { TASKS, awardCard, fillDay, initialState, markDone, undo, type GameState } from '../../src/domain/game';
import { BOX_SIZE, FOODS, GIFT, PLACES, PRICE, TOYS, buy, buyBlock, dayPoints, earned, eatBento, getShop, pending, placeToy, usable } from '../../src/domain/shop';

const IDS = ['s01', 's02', 's03'];
const at = (d: number, h = 12, m = 0) => new Date(2026, 11, d, h, m);

function press(s: GameState, n: number, now: Date): GameState {
  return TASKS.slice(0, n).reduce((acc, t) => markDone(acc, t, now).state, s);
}
const fresh = () => initialState('はな', 'sakura');
const rich = (n: number): GameState => ({ ...fresh(), shop: { spent: GIFT - n, box: [], bentos: 0, toys: [] } });

test('はじめは 30ポイント つかえる。予定は 0', () => {
  expect(usable(fresh(), at(25))).toBe(30);
  expect(pending(fresh(), at(25))).toBe(0);
});

test('押すと 予定だけが増え、取り消すと戻る', () => {
  let s = press(fresh(), 7, at(26));
  expect([pending(s, at(26)), usable(s, at(26))]).toEqual([7, 30]);
  s = undo(s, TASKS[0], at(26));
  expect([pending(s, at(26)), usable(s, at(26))]).toEqual([6, 30]);
});

test('全部できなかった日は 午前3時に確定へ移る', () => {
  const s = press(fresh(), 7, at(26));
  expect([pending(s, at(27, 2, 59)), usable(s, at(27, 2, 59))]).toEqual([7, 30]);
  expect([pending(s, at(27, 3)), usable(s, at(27, 3))]).toEqual([0, 37]);
  // 何日 開かなくても 同じ
  expect(usable(s, at(31))).toBe(37);
});

test('全部できても 確認の前は予定のまま。確認が済むと 15 が確定する', () => {
  const s = press(fresh(), 10, at(26));
  expect([pending(s, at(26)), usable(s, at(26))]).toEqual([10, 30]);
  const a = awardCard(s, at(26), IDS).state;
  expect([pending(a, at(26)), usable(a, at(26))]).toEqual([0, 45]);
  expect(usable(a, at(27))).toBe(45); // 3時を過ぎても もう一度は 増えない
});

test('確認のあとに 取り消しても 押し直しても 変わらない', () => {
  const a = awardCard(press(fresh(), 10, at(26)), at(26), IDS).state;
  const u = undo(a, TASKS[0], at(26));
  expect([pending(u, at(26)), usable(u, at(26))]).toEqual([0, 45]);
  const r = markDone(u, TASKS[0], at(26)).state;
  expect([pending(r, at(26)), usable(r, at(26))]).toEqual([0, 45]);
  expect(usable(u, at(27))).toBe(45);
});

test('記録なおし：途中だった日を全部にすると 合計15。もう一度直しても増えない', () => {
  const s = press(fresh(), 7, at(26));
  expect(usable(s, at(27))).toBe(37);
  const f = fillDay(s, '2026-12-26', TASKS, at(27), IDS).state;
  expect(usable(f, at(27))).toBe(45);
  expect(usable(fillDay(f, '2026-12-26', TASKS, at(27), IDS).state, at(27))).toBe(45);
});

test('記録なおし：一部だけ足すと 足した分だけ増える', () => {
  const s = press(fresh(), 7, at(26));
  expect(usable(fillDay(s, '2026-12-26', [TASKS[0], TASKS[8]], at(27), IDS).state, at(27))).toBe(38);
});

test('10こそろって 確認しないまま3時を過ぎると 10。あとで直すと おまけ5だけ増える', () => {
  const s = press(fresh(), 10, at(26));
  expect(usable(s, at(27))).toBe(40);
  expect(usable(fillDay(s, '2026-12-26', [], at(27), IDS).state, at(27))).toBe(45);
});

test('12月24日以前は 記録なおしをしても 0ポイント（お話は とどく）。25日からは付く', () => {
  const r = fillDay(fresh(), '2026-12-24', TASKS, at(26), IDS);
  expect(r.cardId).toBe('s01');
  expect(dayPoints(r.state, '2026-12-24')).toBe(0);
  expect(earned(r.state, at(26))).toBe(0);
  expect(usable(fillDay(r.state, '2026-12-25', TASKS, at(26), IDS).state, at(26))).toBe(45);
});

test('同じ日の記録やカードが重なっていても 1日は15まで。先の日は数えない', () => {
  const s: GameState = {
    ...fresh(),
    days: { '2026-12-26': TASKS.concat(TASKS), '2026-12-30': TASKS },
    cards: [
      { id: 's01', atTotal: 1, day: '2026-12-26' },
      { id: 's02', atTotal: 1, day: '2026-12-26' },
      { id: 's03', atTotal: 1 },
    ],
  };
  expect(earned(s, at(27))).toBe(15);
});

test('買うと つかえる分だけが減る。予定では買えない', () => {
  const s = press(rich(2), 10, at(26));
  expect(buyBlock(s, 'ichigo', at(26))).toBe('short');
  expect(buy(s, 'ichigo', at(26))).toBe(s);
  const b = buy(rich(4), 'ichigo', at(26));
  expect(usable(b, at(26))).toBe(1);
  expect(getShop(b).box).toEqual(['ichigo']);
});

test('お弁当は6つで満杯。いただきます で空になり 数が増える', () => {
  let s = rich(100);
  for (let i = 0; i < BOX_SIZE; i++) s = buy(s, 'banana', at(26));
  expect(buyBlock(s, 'banana', at(26))).toBe('full');
  expect(buyBlock(s, 'minicar', at(26))).toBeNull();
  s = eatBento(s);
  expect(getShop(s)).toMatchObject({ box: [], bentos: 1 });
  expect(eatBento(s)).toBe(s); // 満杯でなければ 何もしない
});

test('乗りものは1つずつ。買うと 空いている場所に置かれる', () => {
  let s = buy(rich(200), 'minicar', at(26));
  expect(buyBlock(s, 'minicar', at(26))).toBe('owned');
  s = buy(s, 'bus', at(26));
  expect(getShop(s).toys).toEqual([{ id: 'minicar', place: 0 }, { id: 'bus', place: 1 }]);
});

test('乗りものを移す・入れかえる・しまう・出す', () => {
  let s = buy(buy(rich(200), 'minicar', at(26)), 'bus', at(26));
  s = placeToy(s, 'minicar', 5);
  expect(getShop(s).toys[0].place).toBe(5);
  s = placeToy(s, 'minicar', 1); // バスと 入れかえ
  expect(getShop(s).toys).toEqual([{ id: 'minicar', place: 1 }, { id: 'bus', place: 5 }]);
  s = placeToy(s, 'bus', null);
  expect(getShop(s).toys[1].place).toBeNull();
  s = placeToy(s, 'bus', 1); // しまってあるものを置くと、いたものが しまわれる
  expect(getShop(s).toys).toEqual([{ id: 'minicar', place: null }, { id: 'bus', place: 1 }]);
  expect(placeToy(s, 'bus', PLACES)).toBe(s);
  expect(placeToy(s, 'densha', 0)).toBe(s);
});

test('品ぞろえ：値段は設計書どおりで、乗りものは全部置ける', () => {
  expect(FOODS.map((f) => PRICE[f])).toEqual([3, 3, 3, 5, 5, 5, 6, 8]);
  expect(TOYS.reduce((n, t) => n + PRICE[t], 0)).toBe(255);
  expect(TOYS.length).toBeLessThanOrEqual(PLACES);
});
