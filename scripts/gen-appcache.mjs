// vite build の後に実行し、dist/ の全ファイルを列挙した AppCache（iOS 10 用）を出力する。
// - パスはページからの相対（先頭スラッシュ無し）にして、/hasunohana/ 配下でも解決できるようにする。
// - sw.js / workbox-*.js は載せない。iOS 10 では Service Worker が使えず無駄なうえ、
//   AppCache でキャッシュすると SW の更新が混乱するため。
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = join(process.cwd(), 'dist');
const NAME = 'hasunohana.appcache';

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(dist)
  .map((p) => relative(dist, p).split('\\').join('/'))
  .filter((f) => f !== NAME && f !== 'sw.js' && !/^workbox-.*\.js$/.test(f) && !/\.map$/.test(f))
  .sort();

const body = ['CACHE MANIFEST', `# build ${new Date().toISOString()}`, '', 'CACHE:', './', ...files, '', 'NETWORK:', '*', ''].join('\n');
writeFileSync(join(dist, NAME), body);
console.log(`gen-appcache: ${files.length} files -> dist/${NAME}`);
