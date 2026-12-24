import {
  TASKS,
  allDoneToday,
  awardCard,
  doneToday,
  fillDay,
  growth,
  initialState,
  markDone,
  needsApproval,
  nextStoryId,
  setFlower,
  undo,
  FLOWERS,
  bloomCount,
  gardenFlowers,
  isUnlocked,
  newlyUnlocked,
  currentStreak,
  daysLeft,
  longestStreak,
  pickStoryId,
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
  expect(r.state.cards).toEqual([{ id: 's01', atTotal: TASKS.length, day: '2026-12-01', flower: 'sakura' }]);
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

/** 指定した日に さいた（お話カードがある）状態をつくる */
function bloomedOn(days: string[]): GameState {
  return {
    ...initialState('みみ', 'sakura'),
    cards: days.map((day, i) => ({ id: 'x' + i, atTotal: 0, day, flower: 'sakura' as const })),
  };
}
const range = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i));
const dec = (d: number) => '2026-12-' + (d < 10 ? '0' : '') + d;

describe('fillDay（おうちの人が 日を えらんで 記録をなおす）', () => {
  const ids = ['s21', 's22', 's01'];
  const now = new Date(2026, 11, 14, 10, 0);

  test('全部えらぶと その日が 全部できたになり、お話を1枚わたす。今日には さわらない', () => {
    const r = fillDay(initialState('みみ', 'sakura'), dec(10), TASKS, now, ids);
    expect(r.state.days[dec(10)]).toEqual(TASKS);
    expect(r.state.totalDone).toBe(TASKS.length);
    expect(r.cardId).toBe('s21');
    expect(r.state.cards).toEqual([{ id: 's21', atTotal: TASKS.length, day: dec(10), flower: 'sakura' }]);
    expect(doneToday(r.state, now)).toEqual([]);
  });

  test('1つだけ足せる。そろっていなければ お話は わたさない', () => {
    const r = fillDay(initialState('みみ', 'sakura'), dec(10), ['ofuro'], now, ids);
    expect(r.state.days[dec(10)]).toEqual(['ofuro']);
    expect(r.state.totalDone).toBe(1);
    expect(r.cardId).toBeNull();
  });

  test('すでに できた分は 二重に数えない。のこりを足して そろえば お話を わたす', () => {
    const s = { ...initialState('みみ', 'sakura'), totalDone: 2, days: { [dec(10)]: ['gohan', 'yasai'] as TaskId[] } };
    const r = fillDay(s, dec(10), TASKS, now, ids);
    expect(r.state.days[dec(10)].slice().sort()).toEqual(TASKS.slice().sort());
    expect(r.state.totalDone).toBe(TASKS.length);
    expect(r.cardId).toBe('s21');
  });

  test('2回ほぞんしても お話は増えず、何も変わらない', () => {
    const once = fillDay(initialState('みみ', 'sakura'), dec(10), TASKS, now, ids).state;
    const twice = fillDay(once, dec(10), TASKS, now, ids);
    expect(twice.cardId).toBeNull();
    expect(twice.state).toBe(once);
  });

  test('全部できたのに「あとで」のまま日をまたいだ日は、ほぞんすると お話が入る', () => {
    const s = doAll(initialState('みみ', 'sakura'), noon(13));
    const r = fillDay(s, dec(13), [], now, ids);
    expect(r.cardId).toBe('s21');
    expect(r.state.totalDone).toBe(TASKS.length);
  });

  test('今日と 先の日は なおせない（午前3時前は まだ前の日あつかい）', () => {
    const s = initialState('みみ', 'sakura');
    expect(fillDay(s, dec(14), TASKS, now, ids).state).toBe(s);
    expect(fillDay(s, dec(15), TASKS, now, ids).state).toBe(s);
    expect(fillDay(s, dec(14), TASKS, new Date(2026, 11, 15, 2, 0), ids).state).toBe(s);
    expect(fillDay(s, dec(14), TASKS, new Date(2026, 11, 15, 3, 0), ids).cardId).toBe('s21');
  });

  test('ぬけた日を うめると 連続が つながり、はなばたけ は 日付の順になる', () => {
    const s = bloomedOn([1, 2, 3, 5, 6, 7].map(dec));
    expect(longestStreak(s)).toBe(3);
    const r = fillDay({ ...s, flower: 'himawari' }, dec(4), TASKS, now, ids);
    expect(longestStreak(r.state)).toBe(7);
    expect(gardenFlowers(r.state).indexOf('himawari')).toBe(3);
  });
});

describe('連続で さいた日 と にじいろの はな', () => {
  test('今日まだ さいていなくても、きのうまでの連続を数える。1日あいたら0', () => {
    const s = bloomedOn([10, 11, 12].map(dec));
    expect(currentStreak(s, noon(12))).toBe(3);
    expect(currentStreak(s, noon(13))).toBe(3);
    expect(currentStreak(s, noon(14))).toBe(0);
  });

  test('あいだが あくと 1日目から数え直す', () => {
    const s = bloomedOn([1, 2, 3, 4, 5, 6, 8].map(dec));
    expect(currentStreak(s, noon(8))).toBe(1);
    expect(isUnlocked(s, 'niji')).toBe(false);
    expect(daysLeft(s, 'niji', noon(8))).toBe(6);
  });

  test('7日つづくと えらべる。連続が切れても えらべるまま', () => {
    expect(isUnlocked(bloomedOn(range(6, (i) => dec(i + 1))), 'niji')).toBe(false);
    const s = bloomedOn(range(7, (i) => dec(i + 1)));
    expect(isUnlocked(s, 'niji')).toBe(true);
    expect(currentStreak(s, noon(20))).toBe(0);
    expect(isUnlocked(s, 'niji')).toBe(true);
  });

  test('月と年を またいでも、記録の順が ばらばらでも、同じ日が2つあっても 正しく数える', () => {
    const days = ['2027-01-02', '2026-12-28', '2026-12-30', '2026-12-29', '2027-01-01', '2026-12-31', '2027-01-03', '2027-01-01'];
    expect(longestStreak(bloomedOn(days))).toBe(7);
  });

  test('日付の無い 古いカードは 連続に数えない', () => {
    const s: GameState = { ...initialState('みみ', 'sakura'), cards: range(9, (i) => 'x' + i).map((id) => ({ id, atTotal: 0 })) };
    expect(longestStreak(s)).toBe(0);
    expect(currentStreak(s, noon(1))).toBe(0);
  });
});

describe('10回ごとの とくべつな おはなし', () => {
  const ids = range(12, (i) => 'n' + i);
  const sp = ['p1', 'p2', 'p3'];
  const withCards = (cardIds: string[]): GameState => ({
    ...initialState('みみ', 'sakura'),
    cards: cardIds.map((id) => ({ id, atTotal: 0 })),
  });

  test('9回目までは ふつう、10回目に とくべつ、11回目は ふつうの つづき', () => {
    expect(pickStoryId(withCards(ids.slice(0, 8)), ids, sp)).toBe('n8');
    expect(pickStoryId(withCards(ids.slice(0, 9)), ids, sp)).toBe('p1');
    expect(pickStoryId(withCards(ids.slice(0, 9).concat('p1')), ids, sp)).toBe('n9');
  });

  test('もう10回を こえている子には 次の1回で とどく', () => {
    expect(pickStoryId(withCards(ids), ids, sp)).toBe('p1');
    expect(pickStoryId(withCards(ids.concat('p1')), ids, sp)).toBe('n0');
  });

  test('とくべつを 全部もらったら ふつうだけ。くり返しの順は ずれない', () => {
    const many = withCards(ids.concat(ids, ids, ids, sp));
    expect(pickStoryId(many, ids, sp)).toBe('n0');
    expect(pickStoryId({ ...many, cards: many.cards.concat({ id: 'n0', atTotal: 0 }) }, ids, sp)).toBe('n1');
  });

  test('awardCard と fillDay の どちらでも とくべつが とどく', () => {
    const nine = withCards(ids.slice(0, 9));
    expect(awardCard(doAll(nine, noon(14)), noon(14), ids, sp).cardId).toBe('p1');
    expect(fillDay(nine, dec(10), TASKS, noon(14), ids, sp).cardId).toBe('p1');
  });
});

describe('さいた日の数と えらべる花・はなばたけ', () => {
  const ids = ['s01', 's02', 's03'];

  test('もらったカードに その日の花が のこる', () => {
    const s = doAll(initialState('はな', 'himawari'), noon(1));
    const r = awardCard(s, noon(1), ids);
    expect(r.state.cards[0].flower).toBe('himawari');
    expect(bloomCount(r.state)).toBe(1);
  });

  const total = (n: number): GameState => ({
    ...initialState('はな', 'sakura'),
    cards: range(n, (i) => 'x' + i).map((id) => ({ id, atTotal: 0 })),
  });

  test('はじめは さくら と ひまわり だけ。5日で チューリップ、10日で あさがお、15日で はす', () => {
    expect(FLOWERS.filter((f) => isUnlocked(total(0), f))).toEqual(['sakura', 'himawari']);
    expect(isUnlocked(total(4), 'tulip')).toBe(false);
    expect(daysLeft(total(4), 'tulip', noon(1))).toBe(1);
    expect(isUnlocked(total(5), 'tulip')).toBe(true);
    expect(isUnlocked(total(10), 'asagao')).toBe(true);
    expect(isUnlocked(total(14), 'hasu')).toBe(false);
    expect(isUnlocked(total(15), 'hasu')).toBe(true);
  });

  test('さいた日が ふえて しきい を こえた花だけが あたらしく えらべる', () => {
    expect(newlyUnlocked(total(4), total(5))).toEqual(['tulip']);
    expect(newlyUnlocked(total(5), total(6))).toEqual([]);
    expect(newlyUnlocked(total(9), total(10))).toEqual(['asagao']);
    expect(newlyUnlocked(total(14), total(15))).toEqual(['hasu']);
    const six = bloomedOn(range(6, (i) => dec(i + 1)));
    const seven = bloomedOn(range(7, (i) => dec(i + 1)));
    expect(newlyUnlocked(six, seven)).toEqual(['niji']);
  });

  test('はなばたけ は さいた順。花の記録が無い古いカードは 今の花', () => {
    const s: GameState = {
      ...initialState('はな', 'himawari'),
      cards: [
        { id: 's01', atTotal: 9 },
        { id: 's02', atTotal: 18, day: '2026-12-02', flower: 'sakura' },
        { id: 's03', atTotal: 27, day: '2026-12-03', flower: 'zzz' as never },
      ],
    };
    expect(gardenFlowers(s)).toEqual(['himawari', 'sakura', 'himawari']);
  });
});
