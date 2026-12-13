import { isCorrect, makeProblem } from '../../src/domain/parentCheck';

test('問題は 2けた(12〜49、10の倍数・ぞろ目なし) × 1けた(3〜9)', () => {
  for (let i = 0; i < 500; i++) {
    const p = makeProblem();
    expect(p.a).toBeGreaterThanOrEqual(12);
    expect(p.a).toBeLessThanOrEqual(49);
    expect(p.a % 10).not.toBe(0);
    expect(p.a % 11).not.toBe(0);
    expect(p.b).toBeGreaterThanOrEqual(3);
    expect(p.b).toBeLessThanOrEqual(9);
  }
});

test('乱数が端の値でも範囲に収まる', () => {
  expect(makeProblem(() => 0)).toEqual({ a: 12, b: 3 });
  const hi = makeProblem(() => 0.9999);
  expect(hi.a).toBe(49);
  expect(hi.b).toBe(9);
  // ずっと 10の倍数 になる乱数でも 抜けられる
  const p = makeProblem(() => 8 / 38);
  expect(p.a % 10).not.toBe(0);
});

test('答え合わせ', () => {
  const p = { a: 14, b: 6 };
  expect(isCorrect(p, '84')).toBe(true);
  expect(isCorrect(p, '85')).toBe(false);
  expect(isCorrect(p, '')).toBe(false);
  expect(isCorrect(p, '084')).toBe(true);
  expect(isCorrect(p, '8a')).toBe(false);
});
