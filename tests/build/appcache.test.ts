// ビルド後の dist/ を読むテスト。`npm run test:build` で実行する（npm test には含めない）。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = join(process.cwd(), 'dist');
const cacheFile = join(dist, 'hasunohana.appcache');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const rel = (p: string) => relative(dist, p).split('\\').join('/');

test('appcache が存在し CACHE MANIFEST で始まる', () => {
  expect(existsSync(cacheFile)).toBe(true);
  expect(readFileSync(cacheFile, 'utf8').startsWith('CACHE MANIFEST')).toBe(true);
});

test('dist の全 js/css/svg が appcache に列挙されている', () => {
  const lines = readFileSync(cacheFile, 'utf8').split('\n');
  const files = walk(dist).map(rel).filter((f) => /\.(js|css|svg)$/.test(f) && f !== 'sw.js' && !/^workbox-/.test(f));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) expect(lines).toContain(f);
});

test('legacy バンドル（-legacy- を含むファイル名）が出力されている', () => {
  expect(walk(dist).some((p) => p.includes('-legacy-'))).toBe(true);
});

test('index.html に manifest 属性がある', () => {
  expect(readFileSync(join(dist, 'index.html'), 'utf8')).toMatch(/<html[^>]*manifest="hasunohana\.appcache"/);
});
