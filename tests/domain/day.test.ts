import { dayKey } from '../../src/domain/day';

test('3時以降はその日', () => {
  expect(dayKey(new Date(2026, 11, 12, 3, 0))).toBe('2026-12-12');
  expect(dayKey(new Date(2026, 11, 12, 21, 30))).toBe('2026-12-12');
});
test('0時〜2時59分は前日扱い', () => {
  expect(dayKey(new Date(2026, 11, 13, 0, 30))).toBe('2026-12-12');
  expect(dayKey(new Date(2026, 11, 13, 2, 59))).toBe('2026-12-12');
});
test('月・年をまたぐ', () => {
  expect(dayKey(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31');
});
