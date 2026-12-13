/// <reference types="vite/client" />
import { STORIES } from '../../src/content/stories';
import { validateStories } from '../../src/domain/stories';

test('STORIES は10話で、validateStories のエラーが0件', () => {
  expect(STORIES).toHaveLength(10);
  expect(validateStories(STORIES)).toEqual([]);
});

test('id は s01〜s10 の順で重複していない', () => {
  expect(STORIES.map((s) => s.id)).toEqual(['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10']);
});

test('theme が「しょうじき」の話が最初の3話の中に1話以上ある', () => {
  expect(STORIES.some((s) => s.theme === 'しょうじき')).toBe(true);
  expect(STORIES.slice(0, 3).some((s) => s.theme === 'しょうじき')).toBe(true);
});

test('jataka・hokkukyo・talmud がそれぞれ2話以上', () => {
  for (const src of ['jataka', 'hokkukyo', 'talmud']) {
    expect(STORIES.filter((s) => s.source === src).length).toBeGreaterThanOrEqual(2);
  }
});

test('image は先頭スラッシュなしの stories/<id>.svg で、audio はまだ無い', () => {
  for (const s of STORIES) {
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
  for (const s of STORIES) {
    const svg = files[`../../public/${s.image}`];
    expect(svg).toBeDefined();
    expect(svg).toMatch(/viewBox="0 0 (\d+) \1"/);
    expect(svg).not.toMatch(/<text|href=|url\(|<image/);
  }
});
