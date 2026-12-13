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
    days: { '2026-12-12': ['gohan' as const, 'neru' as const] },
    cards: [{ id: 's1', atTotal: 9 }],
  };
  expect(save(s)).toBe(true);
  expect(load()).toEqual(s);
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

test('知らないやることIDが days にあれば null', () => {
  put({ ...initialState('はな', 'sakura'), days: { '2026-12-12': ['gohan', 'bogus'] } });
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

test('知らない flower（hasu など）は さくら になる', () => {
  put({ ...initialState('はな', 'sakura'), flower: 'hasu' });
  expect(load()!.flower).toBe('sakura');
  put({ ...initialState('はな', 'sakura'), flower: 5 });
  expect(load()!.flower).toBe('sakura');
});

test('ひまわり は保存して読める', () => {
  save(initialState('はな', 'himawari'));
  expect(load()!.flower).toBe('himawari');
});
