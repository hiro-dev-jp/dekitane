import { STORAGE_KEY, load, save } from '../../src/storage/storage';
import { initialState } from '../../src/domain/game';

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

function put(v: unknown) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
}

test('save したものを load で取り出せる', () => {
  const s = {
    ...initialState('はな', 'sakura'),
    totalDone: 2,
    days: { '2026-12-12': ['gohan' as const, 'hamigaki' as const] },
    cards: [{ id: 's1', atTotal: 9 }, { id: 's2', atTotal: 16, day: '2026-12-12' }],
  };
  expect(save(s)).toBe(true);
  expect(load()).toEqual(s);
});

test('前の版のデータ（ねるじゅんび あり）も読めて、ねるじゅんび は外れる', () => {
  put({
    version: 1,
    name: 'はな',
    flower: 'sakura',
    totalDone: 3,
    days: { '2026-12-12': ['gohan', 'ofuro', 'neru'] },
    cards: [{ id: 's01', atTotal: 9 }],
  });
  const s = load();
  expect(s).not.toBeNull();
  expect(s!.days['2026-12-12']).toEqual(['gohan', 'ofuro']);
  expect(s!.cards).toEqual([{ id: 's01', atTotal: 9 }]);
});

test('カードの day が文字でなければ null', () => {
  put({ ...initialState('はな', 'sakura'), cards: [{ id: 's1', atTotal: 1, day: 3 }] });
  expect(load()).toBeNull();
});

test('何も無ければ null', () => {
  expect(load()).toBeNull();
});

test('壊れたJSONなら null で、例外を投げない', () => {
  localStorage.setItem(STORAGE_KEY, '{not json');
  expect(() => load()).not.toThrow();
  expect(load()).toBeNull();
});

test('version が違えば null', () => {
  put({ ...initialState('はな', 'sakura'), version: 2 });
  expect(load()).toBeNull();
});

test('localStorage.setItem が例外を投げても save は false', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  expect(() => save(initialState('はな', 'sakura'))).not.toThrow();
  expect(save(initialState('はな', 'sakura'))).toBe(false);
});

test('localStorage.getItem が例外を投げても load は null', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('SecurityError');
  });
  expect(load()).toBeNull();
});

test('totalDone が負なら null', () => {
  put({ ...initialState('はな', 'sakura'), totalDone: -1 });
  expect(load()).toBeNull();
});

test('totalDone が整数でなければ null', () => {
  put({ ...initialState('はな', 'sakura'), totalDone: 1.5 });
  expect(load()).toBeNull();
});

test('知らないやることIDは 外して読む（データは消さない）', () => {
  put({ ...initialState('はな', 'sakura'), days: { '2026-12-12': ['gohan', 'bogus'] } });
  expect(load()!.days).toEqual({ '2026-12-12': ['gohan'] });
});

test('やることIDが文字でなければ null', () => {
  put({ ...initialState('はな', 'sakura'), days: { '2026-12-12': ['gohan', 3] } });
  expect(load()).toBeNull();
});

test('days が配列なら null', () => {
  put({ ...initialState('はな', 'sakura'), days: [] });
  expect(load()).toBeNull();
});

test('cards の形が違えば null', () => {
  put({ ...initialState('はな', 'sakura'), cards: [{ id: 's1' }] });
  expect(load()).toBeNull();
});

test('name が文字列でなければ null', () => {
  put({ ...initialState('はな', 'sakura'), name: 5 });
  expect(load()).toBeNull();
});

test('JSON が null や配列でも null', () => {
  localStorage.setItem(STORAGE_KEY, 'null');
  expect(load()).toBeNull();
  localStorage.setItem(STORAGE_KEY, '[]');
  expect(load()).toBeNull();
});

test('flower が無い古いデータは さくら として読む', () => {
  const { flower, ...old } = initialState('はな', 'himawari');
  void flower;
  put(old);
  expect(load()!.flower).toBe('sakura');
});

test('知らない flower（bara など）は さくら になる', () => {
  put({ ...initialState('はな', 'sakura'), flower: 'bara' });
  expect(load()!.flower).toBe('sakura');
  put({ ...initialState('はな', 'sakura'), flower: 5 });
  expect(load()!.flower).toBe('sakura');
});

test('ひまわり は保存して読める', () => {
  save(initialState('はな', 'himawari'));
  expect(load()!.flower).toBe('himawari');
});

test('あとから えらべる花（はす）と、カードの花の記録も 保存して読める', () => {
  save({ ...initialState('はな', 'hasu'), cards: [{ id: 's01', atTotal: 10, day: '2026-12-01', flower: 'tulip' }] });
  const s = load()!;
  expect(s.flower).toBe('hasu');
  expect(s.cards[0].flower).toBe('tulip');
});

test('おみせの記録も save して load できる', () => {
  const s = { ...initialState('はな', 'sakura'), shop: { spent: 23, box: ['ichigo' as const], bentos: 2, toys: [{ id: 'minicar' as const, place: 3 }] } };
  save(s);
  expect(load()).toEqual(s);
});

test('おみせの記録だけが壊れていても、花とお話の記録は残る', () => {
  const base = { ...initialState('はな', 'sakura'), totalDone: 5, cards: [{ id: 's1', atTotal: 1 }] };
  for (const shop of ['x', null, [], { spent: -1 }, { spent: 'a', box: [], bentos: 0, toys: [] }]) {
    put({ ...base, shop });
    expect(load()).toEqual(base);
  }
});

test('おみせの記録に 知らない品物・重なった場所があれば直す', () => {
  put({
    ...initialState('はな', 'sakura'),
    shop: {
      spent: 40,
      box: ['ichigo', 'zzz'],
      bentos: 1,
      toys: [{ id: 'bus', place: 2 }, { id: 'bus', place: 3 }, { id: 'minicar', place: 2 }, { id: 'zzz', place: 1 }, { id: 'densha', place: 99 }],
    },
  });
  expect(load()!.shop).toEqual({
    spent: 40,
    box: ['ichigo'],
    bentos: 1,
    toys: [{ id: 'bus', place: 2 }, { id: 'minicar', place: null }, { id: 'densha', place: null }],
  });
});
