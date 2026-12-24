/// <reference types="vite/client" />
import { ALL_STORIES, SPECIAL_STORIES, STORIES } from '../../src/content/stories';
import { validateStories } from '../../src/domain/stories';

test('STORIES は30話で、validateStories のエラーが0件', () => {
  expect(STORIES).toHaveLength(30);
  expect(validateStories(STORIES)).toEqual([]);
});

test('とくべつな おはなし は s31〜s33 の3話で、ふつうの お話と合わせても エラーが0件', () => {
  expect(SPECIAL_STORIES.map((s) => s.id)).toEqual(['s31', 's32', 's33']);
  expect(validateStories(ALL_STORIES)).toEqual([]);
});

test('並びは s21・s22 が先頭、そのあと s01〜s20、さいごに s23〜s30。id は重複しない', () => {
  const rest = Array.from({ length: 20 }, (_, i) => 's' + (i < 9 ? '0' : '') + (i + 1));
  const added = Array.from({ length: 8 }, (_, i) => 's' + (23 + i));
  expect(STORIES.map((s) => s.id)).toEqual(['s21', 's22'].concat(rest, added));
});

test('theme が「しょうじき」の話が最初の4話の中に1話以上ある', () => {
  expect(STORIES.some((s) => s.theme === 'しょうじき')).toBe(true);
  expect(STORIES.slice(0, 4).some((s) => s.theme === 'しょうじき')).toBe(true);
});

test('お話はすべて新しく書いた日常の話（source は other）', () => {
  for (const s of ALL_STORIES) {
    expect(s.source).toBe('other');
  }
});

test('image は先頭スラッシュなしの stories/<id>.svg で、audio はまだ無い', () => {
  for (const s of ALL_STORIES) {
    expect(s.image).toBe(`stories/${s.id}.svg`);
    expect(s.audio).toBeUndefined();
  }
});

test('絵は public/ にあり、正方形の viewBox で、文字や外部参照が無い', () => {
  const files = import.meta.glob('../../public/stories/*.svg', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  for (const s of ALL_STORIES) {
    const svg = files[`../../public/${s.image}`];
    expect(svg).toBeDefined();
    expect(svg).toMatch(/viewBox="0 0 (\d+) \1"/);
    expect(svg).not.toMatch(/<text|href=|url\(|<image/);
  }
});
