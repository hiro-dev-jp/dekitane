import type { ReactNode } from 'react';
import type { ItemId } from '../domain/shop';

/** 画面の名前（ひらがな・カタカナ）と 読み上げ用の名前 */
export const ITEM_NAME: Record<ItemId, { label: string; say: string }> = {
  ichigo: { label: 'いちご', say: 'いちご' },
  banana: { label: 'バナナ', say: 'バナナ' },
  broccoli: { label: 'ブロッコリー', say: 'ブロッコリー' },
  tamagoyaki: { label: 'たまごやき', say: '卵焼き' },
  wiener: { label: 'ウインナー', say: 'ウインナー' },
  onigiri: { label: 'おにぎり', say: 'おにぎり' },
  karaage: { label: 'からあげ', say: '唐揚げ' },
  hamburg: { label: 'ハンバーグ', say: 'ハンバーグ' },
  minicar: { label: 'ミニカー', say: 'ミニカー' },
  bus: { label: 'バス', say: 'バス' },
  patocar: { label: 'パトカー', say: 'パトカー' },
  shoubousha: { label: 'しょうぼうしゃ', say: '消防車' },
  densha: { label: 'でんしゃ', say: '電車' },
  hikouki: { label: 'ひこうき', say: '飛行機' },
  shinkansen: { label: 'しんかんせん', say: '新幹線' },
};

const GLASS = '#cdeefb';
const DARK = '#3d4a52';

function Wheel({ x, y = 64, r = 9 }: { x: number; y?: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={DARK} />
      <circle cx={x} cy={y} r={r * 0.45} fill="#dfe6ea" />
    </g>
  );
}

const ART: Record<ItemId, ReactNode> = {
  ichigo: (
    <g>
      <path d="M50 74 C28 62 20 42 28 30 C36 20 64 20 72 30 C80 42 72 62 50 74 Z" fill="#ee4b5e" />
      <path d="M50 28 L30 24 L42 18 L38 8 L50 15 L62 8 L58 18 L70 24 Z" fill="#5cae4a" />
      <g fill="#ffe08a">
        <ellipse cx="38" cy="38" rx="2" ry="3" />
        <ellipse cx="50" cy="42" rx="2" ry="3" />
        <ellipse cx="62" cy="38" rx="2" ry="3" />
        <ellipse cx="43" cy="53" rx="2" ry="3" />
        <ellipse cx="57" cy="53" rx="2" ry="3" />
        <ellipse cx="50" cy="63" rx="2" ry="3" />
      </g>
    </g>
  ),
  banana: (
    <g>
      <path d="M22 18 C24 52 48 68 82 58 C86 56 86 51 82 50 C58 50 42 40 34 16 C32 11 22 12 22 18 Z" fill="#ffd84a" stroke="#e5b321" strokeWidth="2" />
      <path d="M28 20 C34 46 52 58 78 55" fill="none" stroke="#e5b321" strokeWidth="2" />
      <path d="M22 18 L24 8 L31 8 L34 16 Z" fill="#8a6a2f" />
      <circle cx="83" cy="54" r="4" fill="#8a6a2f" />
    </g>
  ),
  broccoli: (
    <g>
      <path d="M42 44 L38 72 C44 77 56 77 62 72 L58 44 Z" fill="#a9d47c" />
      <g fill="#4e9f45">
        <circle cx="30" cy="38" r="14" />
        <circle cx="70" cy="38" r="14" />
        <circle cx="42" cy="23" r="15" />
        <circle cx="60" cy="24" r="15" />
        <circle cx="50" cy="40" r="15" />
      </g>
      <g fill="#6dbb5f">
        <circle cx="40" cy="20" r="5" />
        <circle cx="62" cy="22" r="5" />
        <circle cx="28" cy="36" r="4" />
        <circle cx="50" cy="37" r="5" />
      </g>
    </g>
  ),
  tamagoyaki: (
    <g>
      <path d="M34 20 L84 20 C90 20 92 24 92 30 L92 52 C92 58 88 60 84 60 L34 60 Z" fill="#ffd95a" />
      <rect x="12" y="20" width="44" height="42" rx="14" fill="#ffe583" stroke="#e9b93a" strokeWidth="2" />
      <path d="M46 42 C46 32 24 32 22 42 C22 54 42 54 40 43 C38 38 30 39 31 44" fill="none" stroke="#e0a52a" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  wiener: (
    <g>
      <path d="M26 34 C26 16 74 16 74 34 L74 46 L26 46 Z" fill="#e2583e" />
      <g fill="none" stroke="#e2583e" strokeWidth="9" strokeLinecap="round">
        <path d="M31 46 C31 58 24 62 18 64" />
        <path d="M43 46 C43 60 40 66 36 70" />
        <path d="M57 46 C57 60 60 66 64 70" />
        <path d="M69 46 C69 58 76 62 82 64" />
      </g>
      <circle cx="42" cy="36" r="3" fill={DARK} />
      <circle cx="58" cy="36" r="3" fill={DARK} />
      <path d="M45 42 Q50 47 55 42" fill="none" stroke={DARK} strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  onigiri: (
    <g>
      <path d="M50 10 C56 10 60 14 64 21 L84 56 C89 65 84 72 76 72 L24 72 C16 72 11 65 16 56 L36 21 C40 14 44 10 50 10 Z" fill="#ffffff" stroke="#c9d3d8" strokeWidth="2" />
      <path d="M35 46 L65 46 L65 72 L35 72 Z" fill="#2f4538" />
    </g>
  ),
  karaage: (
    <g>
      <path d="M18 72 L82 72 C92 62 82 52 74 56 L26 56 C16 52 8 64 18 72 Z" fill="#8fcf6d" />
      <path d="M22 50 C14 38 26 24 38 26 C44 14 64 16 68 26 C82 26 88 42 78 52 C74 66 58 66 50 62 C40 68 24 64 22 50 Z" fill="#c9822f" />
      <g fill="#e2a24c">
        <circle cx="40" cy="36" r="6" />
        <circle cx="60" cy="33" r="5" />
        <circle cx="68" cy="46" r="5" />
        <circle cx="50" cy="50" r="6" />
        <circle cx="33" cy="49" r="4" />
      </g>
    </g>
  ),
  hamburg: (
    <g>
      <ellipse cx="50" cy="60" rx="44" ry="13" fill="#ffffff" stroke="#c9d3d8" strokeWidth="2" />
      <ellipse cx="50" cy="46" rx="33" ry="19" fill="#8b5030" />
      <path d="M20 40 C26 26 74 26 80 40 C80 50 72 46 68 52 C64 57 58 46 50 50 C42 56 38 46 32 50 C26 52 20 48 20 40 Z" fill="#5d2f1a" />
      <ellipse cx="42" cy="35" rx="9" ry="3" fill="#8d5a3e" />
    </g>
  ),
  minicar: (
    <g>
      <path d="M28 38 C32 24 38 20 48 20 L58 20 C68 20 72 26 78 38 Z" fill="#e8475a" />
      <path d="M35 37 C38 28 41 26 49 26 L49 37 Z M54 26 L58 26 C64 26 67 30 71 37 L54 37 Z" fill={GLASS} />
      <path d="M10 48 C10 40 16 37 26 37 L80 37 C90 37 94 44 94 52 L94 58 C94 62 92 64 88 64 L14 64 C11 64 10 62 10 58 Z" fill="#e8475a" />
      <circle cx="89" cy="48" r="4" fill="#ffe583" />
      <Wheel x={28} />
      <Wheel x={74} />
    </g>
  ),
  bus: (
    <g>
      <rect x="6" y="14" width="88" height="50" rx="8" fill="#4aa86a" />
      <rect x="6" y="44" width="88" height="7" fill="#ffffff" />
      <g fill={GLASS}>
        <rect x="12" y="21" width="15" height="17" rx="2" />
        <rect x="31" y="21" width="15" height="17" rx="2" />
        <rect x="50" y="21" width="15" height="17" rx="2" />
        <rect x="70" y="21" width="18" height="36" rx="2" />
      </g>
      <path d="M79 21 L79 57" stroke="#4aa86a" strokeWidth="2" />
      <Wheel x={24} />
      <Wheel x={60} />
    </g>
  ),
  patocar: (
    <g>
      <rect x="44" y="10" width="16" height="8" rx="3" fill="#e8475a" />
      <path d="M26 38 C31 22 36 18 46 18 L60 18 C70 18 73 24 80 38 Z" fill="#ffffff" stroke="#b9c4ca" strokeWidth="2" />
      <path d="M34 37 C37 26 40 24 49 24 L49 37 Z M54 24 L59 24 C65 24 68 29 72 37 L54 37 Z" fill={GLASS} />
      <path d="M8 46 C8 40 14 37 24 37 L82 37 C91 37 95 42 95 50 L8 50 Z" fill="#ffffff" stroke="#b9c4ca" strokeWidth="2" />
      <path d="M8 50 L95 50 L95 58 C95 62 93 64 89 64 L13 64 C10 64 8 62 8 58 Z" fill={DARK} />
      <circle cx="90" cy="46" r="3" fill="#ffe583" />
      <Wheel x={27} />
      <Wheel x={75} />
    </g>
  ),
  shoubousha: (
    <g>
      <path d="M8 34 L64 34 L64 22 L82 22 C88 22 94 34 94 42 L94 64 L8 64 Z" fill="#e23c3c" />
      <path d="M70 27 L81 27 C84 27 88 34 89 40 L70 40 Z" fill={GLASS} />
      <rect x="70" y="15" width="9" height="7" rx="2" fill="#ffb03b" />
      <g stroke="#dfe6ea" strokeWidth="3">
        <path d="M8 18 L60 18 M8 28 L60 28 M14 18 L14 28 M25 18 L25 28 M36 18 L36 28 M47 18 L47 28 M57 18 L57 28" />
      </g>
      <rect x="14" y="40" width="42" height="10" rx="2" fill="#ffffff" />
      <circle cx="90" cy="52" r="3" fill="#ffe583" />
      <Wheel x={26} />
      <Wheel x={76} />
    </g>
  ),
  densha: (
    <g>
      <path d="M34 14 L42 6 L58 6 L66 14" fill="none" stroke={DARK} strokeWidth="3" />
      <rect x="4" y="14" width="92" height="46" rx="7" fill="#dfe6ea" />
      <rect x="4" y="42" width="92" height="8" fill="#3b8ed0" />
      <g fill={GLASS} stroke="#9fb2bc" strokeWidth="1">
        <rect x="10" y="21" width="14" height="15" rx="2" />
        <rect x="46" y="21" width="14" height="15" rx="2" />
        <rect x="80" y="21" width="12" height="15" rx="2" />
        <rect x="28" y="20" width="14" height="38" rx="1" />
        <rect x="64" y="20" width="13" height="38" rx="1" />
      </g>
      <Wheel x={18} y={64} r={6} />
      <Wheel x={34} y={64} r={6} />
      <Wheel x={66} y={64} r={6} />
      <Wheel x={82} y={64} r={6} />
      <path d="M0 73 L100 73" stroke="#8d9aa1" strokeWidth="3" />
    </g>
  ),
  hikouki: (
    <g>
      <path d="M10 14 L22 14 L34 36 L16 38 Z" fill="#3b8ed0" />
      <path d="M12 36 C30 30 66 28 82 33 C92 36 97 42 92 47 C84 54 40 54 24 48 C16 45 12 42 12 36 Z" fill="#ffffff" stroke="#b9c4ca" strokeWidth="2" />
      <path d="M44 44 L64 44 L42 72 L32 72 Z" fill="#3b8ed0" />
      <path d="M50 31 L62 30 L50 14 L43 14 Z" fill="#7db9e6" />
      <path d="M80 34 L88 37 L83 41 L78 40 Z" fill={DARK} />
      <g fill="#7db9e6">
        <circle cx="38" cy="39" r="2.5" />
        <circle cx="48" cy="38" r="2.5" />
        <circle cx="58" cy="38" r="2.5" />
        <circle cx="68" cy="38" r="2.5" />
      </g>
    </g>
  ),
  shinkansen: (
    <g>
      <path d="M2 22 L52 22 C70 22 88 40 97 52 C99 56 97 60 92 60 L2 60 Z" fill="#ffffff" stroke="#b9c4ca" strokeWidth="2" />
      <path d="M2 48 L94 48 L97 52 C98 54 98 55 97 56 L2 56 Z" fill="#2f6fc0" />
      <path d="M58 28 C66 30 73 35 78 40 L62 40 C58 40 56 36 58 28 Z" fill={DARK} />
      <g fill={GLASS} stroke="#9fb2bc" strokeWidth="1">
        <rect x="8" y="30" width="9" height="10" rx="2" />
        <rect x="21" y="30" width="9" height="10" rx="2" />
        <rect x="34" y="30" width="9" height="10" rx="2" />
      </g>
      <Wheel x={14} y={64} r={5} />
      <Wheel x={28} y={64} r={5} />
      <Wheel x={62} y={64} r={5} />
      <Wheel x={76} y={64} r={5} />
      <path d="M0 72 L100 72" stroke="#8d9aa1" strokeWidth="3" />
    </g>
  ),
};

/** 品物の絵。大きさは CSS（.item-art）で決める */
export function ItemArt({ id }: { id: ItemId }) {
  return (
    <svg className="item-art" viewBox="0 0 100 80" aria-hidden="true" focusable="false">
      {ART[id]}
    </svg>
  );
}
