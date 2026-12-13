import { PER_BLOOM, setFlower, TASKS, growth, initialState, markDone, undo, doneToday } from '../../src/domain/game';
import type { GameState, TaskId } from '../../src/domain/game';

const ids = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10'];
const noon = (d: number) => new Date(2026, 11, d, 12, 0);

/** 毎日3つ押して totalDone を n まで進める（咲いた結果は無視） */
function advance(s: GameState, n: number, storyIds: string[] = ids): GameState {
  let day = 1;
  let cur = s;
  while (cur.totalDone < n) {
    for (const t of TASKS) {
      if (cur.totalDone >= n) break;
      cur = markDone(cur, t, noon(day), storyIds).state;
    }
    day++;
  }
  return cur;
}

test('1回押すと totalDone が1増え、今日の完了に入る', () => {
  const r = markDone(initialState('はな', 'sakura'), 'gohan', noon(1), ids);
  expect(r.state.totalDone).toBe(1);
  expect(doneToday(r.state, noon(1))).toEqual(['gohan']);
  expect(r.bloomed).toBe(false);
  expect(r.newCardId).toBeNull();
});

test('同じ日に同じタスクを2回押しても1回分', () => {
  const a = markDone(initialState('はな', 'sakura'), 'gohan', noon(1), ids).state;
  const r = markDone(a, 'gohan', noon(1), ids);
  expect(r.state.totalDone).toBe(1);
  expect(doneToday(r.state, noon(1))).toEqual(['gohan']);
  expect(r.bloomed).toBe(false);
});

test('午前2時に押すと前日分として記録される', () => {
  const r = markDone(initialState('はな', 'sakura'), 'ofuro', new Date(2026, 11, 2, 2, 0), ids);
  expect(r.state.days['2026-12-01']).toEqual(['ofuro']);
  expect(r.state.days['2026-12-02']).toBeUndefined();
});

test('9回目で咲いて s01 がもらえる、8回目では咲かない', () => {
  const s8 = advance(initialState('はな', 'sakura'), 8);
  expect(s8.cards).toEqual([]);
  const r = markDone(s8, 'gohan', noon(20), ids);
  expect(r.bloomed).toBe(true);
  expect(r.newCardId).toBe('s01');
  expect(r.state.cards).toEqual([{ id: 's01', atTotal: 9 }]);
});

test('18回目で s02、既に持っているIDは飛ばす', () => {
  const s17 = advance(initialState('はな', 'sakura'), 17);
  const r = markDone(s17, 'gohan', noon(25), ids);
  expect(r.newCardId).toBe('s02');

  const owned: GameState = { ...initialState('はな', 'sakura'), cards: [{ id: 's01', atTotal: 3 }] };
  const t8 = advance(owned, 8);
  const r2 = markDone(t8, 'gohan', noon(20), ids);
  expect(r2.newCardId).toBe('s02');
});

test('10話すべて持っていると bloomed:true, newCardId:null', () => {
  const all: GameState = {
    ...initialState('はな', 'sakura'),
    totalDone: 8,
    cards: ids.map((id, i) => ({ id, atTotal: (i + 1) * 9 })),
  };
  const r = markDone(all, 'gohan', noon(1), ids);
  expect(r.bloomed).toBe(true);
  expect(r.newCardId).toBeNull();
  expect(r.state.cards).toHaveLength(10);
});

test('今日の完了を取り消すと totalDone が戻る', () => {
  const a = markDone(initialState('はな', 'sakura'), 'gohan', noon(1), ids).state;
  const u = undo(a, 'gohan', noon(1));
  expect(u.totalDone).toBe(0);
  expect(doneToday(u, noon(1))).toEqual([]);
});

test('咲いた直後に取り消すとそのカードも外れる', () => {
  const s8 = advance(initialState('はな', 'sakura'), 8);
  const bloomed = markDone(s8, 'neru', noon(20), ids).state;
  expect(bloomed.cards).toHaveLength(1);
  const u = undo(bloomed, 'neru', noon(20));
  expect(u.totalDone).toBe(8);
  expect(u.cards).toEqual([]);
  const again = markDone(u, 'neru', noon(20), ids);
  expect(again.newCardId).toBe('s01');
});

test('今日完了していないタスクの取り消しは何も変えない', () => {
  const a = markDone(initialState('はな', 'sakura'), 'gohan', noon(1), ids).state;
  expect(undo(a, 'ofuro', noon(1))).toEqual(a);
  expect(undo(a, 'gohan', noon(2))).toEqual(a);
});

test('時計が過去に戻っても例外にならず、その日として記録', () => {
  const a = markDone(initialState('はな', 'sakura'), 'gohan', noon(10), ids).state;
  const r = markDone(a, 'gohan', noon(5), ids);
  expect(r.state.totalDone).toBe(2);
  expect(r.state.days['2026-12-05']).toEqual(['gohan']);
  expect(r.state.days['2026-12-10']).toEqual(['gohan']);
});

test('growth は totalDone % 9', () => {
  expect(PER_BLOOM).toBe(9);
  expect(growth({ ...initialState('はな', 'sakura'), totalDone: 0 })).toBe(0);
  expect(growth({ ...initialState('はな', 'sakura'), totalDone: 8 })).toBe(8);
  expect(growth({ ...initialState('はな', 'sakura'), totalDone: 9 })).toBe(0);
  expect(growth({ ...initialState('はな', 'sakura'), totalDone: 20 })).toBe(2);
});

test('引数の state を変更しない', () => {
  const s = markDone(initialState('はな', 'sakura'), 'gohan', noon(1), ids).state;
  const snap = JSON.parse(JSON.stringify(s));
  markDone(s, 'ofuro', noon(1), ids);
  undo(s, 'gohan', noon(1));
  expect(s).toEqual(snap);
  const t: TaskId[] = doneToday(s, noon(1));
  expect(t).toEqual(['gohan']);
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
