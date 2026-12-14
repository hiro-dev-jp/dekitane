import {
  TASKS,
  allDoneToday,
  awardCard,
  doneToday,
  growth,
  initialState,
  markDone,
  needsApproval,
  nextStoryId,
  setFlower,
  undo,
} from '../../src/domain/game';
import type { GameState, TaskId } from '../../src/domain/game';

const ids = ['s01', 's02', 's03'];
const noon = (d: number) => new Date(2026, 11, d, 12, 0);

/** その日のやることを全部押す */
function doAll(s: GameState, now: Date, except: TaskId[] = []): GameState {
  let cur = s;
  for (const t of TASKS) {
    if (except.indexOf(t) === -1) cur = markDone(cur, t, now).state;
  }
  return cur;
}

test('やることは10こ（ねるじゅんび は無い）', () => {
  expect(TASKS).toEqual([
    'gohan',
    'yasai',
    'hamigaki',
    'ofuro',
    'nurinuri',
    'pajama',
    'okatazuke',
    'shitaku',
    'nakayoku',
    'sunao',
  ]);
});

test('1回押すと 今日の完了に入り、育ちが1つ進む', () => {
  const r = markDone(initialState('はな', 'sakura'), 'gohan', noon(1));
  expect(r.state.totalDone).toBe(1);
  expect(doneToday(r.state, noon(1))).toEqual(['gohan']);
  expect(growth(r.state, noon(1))).toBe(1);
  expect(r.bloomed).toBe(false);
});

test('同じ日に同じことを2回押しても増えない', () => {
  const a = markDone(initialState('はな', 'sakura'), 'gohan', noon(1)).state;
  const b = markDone(a, 'gohan', noon(1));
  expect(b.state).toBe(a);
  expect(b.bloomed).toBe(false);
});

test('最後の1つを押した瞬間に咲く。カードはまだもらえない（おうちの人の承認待ち）', () => {
  const six = doAll(initialState('はな', 'sakura'), noon(1), ['nakayoku']);
  expect(allDoneToday(six, noon(1))).toBe(false);
  const r = markDone(six, 'nakayoku', noon(1));
  expect(r.bloomed).toBe(true);
  expect(r.state.cards).toEqual([]);
  expect(needsApproval(r.state, noon(1))).toBe(true);
});

test('承認するとその日のカードを1枚もらえ、承認待ちでなくなる', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1));
  const r = awardCard(s, noon(1), ids);
  expect(r.cardId).toBe('s01');
  expect(r.state.cards).toEqual([{ id: 's01', atTotal: TASKS.length, day: '2026-12-01' }]);
  expect(needsApproval(r.state, noon(1))).toBe(false);
  // 同じ日にもう一度承認しても増えない
  const again = awardCard(r.state, noon(1), ids);
  expect(again.cardId).toBeNull();
  expect(again.state).toBe(r.state);
});

test('全部できていない日は 承認してもカードはもらえない', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1), ['gohan']);
  expect(awardCard(s, noon(1), ids).cardId).toBeNull();
});

test('毎日 全部やって承認すれば 毎日1枚ずつ順番にもらえる', () => {
  let s = initialState('はな', 'sakura');
  const got: (string | null)[] = [];
  for (let d = 1; d <= 3; d++) {
    s = doAll(s, noon(d));
    const r = awardCard(s, noon(d), ids);
    got.push(r.cardId);
    s = r.state;
  }
  expect(got).toEqual(['s01', 's02', 's03']);
});

test('全部集めたら 1話目から順にくり返す', () => {
  const owned: GameState = {
    ...initialState('はな', 'sakura'),
    cards: ids.map((id) => ({ id, atTotal: 0 })),
  };
  expect(nextStoryId(owned, ids)).toBe('s01');
  const more = { ...owned, cards: owned.cards.concat({ id: 's01', atTotal: 0 }) };
  expect(nextStoryId(more, ids)).toBe('s02');
  expect(nextStoryId(owned, [])).toBeNull();
});

test('持っていないお話を先に（途中が抜けていてもそこから）', () => {
  const s: GameState = { ...initialState('はな', 'sakura'), cards: [{ id: 's01', atTotal: 0 }, { id: 's03', atTotal: 0 }] };
  expect(nextStoryId(s, ids)).toBe('s02');
});

test('取り消すと咲いていた花は戻るが、もらったカードは消えない。押し直しても咲き直さない', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1));
  const withCard = awardCard(s, noon(1), ids).state;
  const u = undo(withCard, 'gohan', noon(1));
  expect(u.totalDone).toBe(TASKS.length - 1);
  expect(allDoneToday(u, noon(1))).toBe(false);
  expect(u.cards).toHaveLength(1);
  const again = markDone(u, 'gohan', noon(1));
  expect(again.bloomed).toBe(false);
  expect(needsApproval(again.state, noon(1))).toBe(false);
});

test('承認前に取り消すと 承認待ちでなくなり、押し直すとまた咲く', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1));
  const u = undo(s, 'ofuro', noon(1));
  expect(needsApproval(u, noon(1))).toBe(false);
  expect(markDone(u, 'ofuro', noon(1)).bloomed).toBe(true);
});

test('次の日は つぼみ から（育ちは0）', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1));
  expect(growth(s, noon(2))).toBe(0);
  expect(allDoneToday(s, noon(2))).toBe(false);
});

test('承認しないまま日をまたぐと、前の日の分は もらえない', () => {
  const s = doAll(initialState('はな', 'sakura'), noon(1));
  expect(awardCard(s, noon(2), ids).cardId).toBeNull();
});

test('今日にない完了は取り消せない（何も変わらない）', () => {
  const s = initialState('はな', 'sakura');
  expect(undo(s, 'gohan', noon(1))).toBe(s);
});

test('引数の state を変更しない', () => {
  const s = markDone(initialState('はな', 'sakura'), 'gohan', noon(1)).state;
  const snap = JSON.parse(JSON.stringify(s));
  markDone(s, 'ofuro', noon(1));
  undo(s, 'gohan', noon(1));
  awardCard(doAll(s, noon(1)), noon(1), ids);
  expect(s).toEqual(snap);
});

test('initialState は選んだ はな を持つ', () => {
  expect(initialState('はな', 'himawari').flower).toBe('himawari');
});

test('setFlower は新しい状態を返し、元を変えない', () => {
  const a = initialState('はな', 'sakura');
  const b = setFlower(a, 'himawari');
  expect(b).not.toBe(a);
  expect(b.flower).toBe('himawari');
  expect(a.flower).toBe('sakura');
});
