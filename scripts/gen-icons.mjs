// アイコン PNG を生成する単発スクリプト（依存無し・zlib のみ）。 node scripts/gen-icons.mjs
// やわらかい緑の背景に、ピンクの蓮と葉を描く。出力は public/icons/ にコミット済み。
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const png = (size, rgba) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

// 単位座標 (0..1) で形を定義。ss x ss の超サンプリングで縁をなめらかにする。
const hex = (h) => [h >> 16, (h >> 8) & 255, h & 255];
const ellipse = (cx, cy, rx, ry, rot) => (x, y) => {
  const dx = x - cx, dy = y - cy;
  const c = Math.cos(rot), s = Math.sin(rot);
  const u = dx * c + dy * s, v = -dx * s + dy * c;
  return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
};
const shapes = [
  [ellipse(0.5, 0.74, 0.34, 0.1, 0), hex(0x6fbf5b)], // 葉
  [ellipse(0.36, 0.5, 0.1, 0.24, -0.75), hex(0xf7b6cd)], // 左の花びら
  [ellipse(0.64, 0.5, 0.1, 0.24, 0.75), hex(0xf7b6cd)], // 右の花びら
  [ellipse(0.5, 0.46, 0.115, 0.27, 0), hex(0xee86ab)], // 中央の花びら
  [ellipse(0.5, 0.5, 0.045, 0.045, 0), hex(0xfff7d6)], // 花の芯
];
const bg = hex(0xeaf7f1);

const render = (size) => {
  const ss = 3, out = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++) {
          const x = (px + (sx + 0.5) / ss) / size, y = (py + (sy + 0.5) / ss) / size;
          let col = bg;
          for (const [inside, c] of shapes) if (inside(x, y)) col = c;
          r += col[0]; g += col[1]; b += col[2];
        }
      const n = ss * ss, i = (py * size + px) * 4;
      out[i] = r / n; out[i + 1] = g / n; out[i + 2] = b / n; out[i + 3] = 255;
    }
  return out;
};

mkdirSync('public/icons', { recursive: true });
for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]])
  writeFileSync(`public/icons/${name}`, png(size, render(size)));
