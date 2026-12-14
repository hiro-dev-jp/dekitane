// 育てる花の絵。今日できた数(growth) に合わせて 1こごとに絵が変わる（0〜10 の 11段階、10 が はな）。
// 読み上げ用の名前は め／は／つぼみ／はな の4つ。
import type { FlowerId } from '../domain/game';

interface FlowerProps {
  kind: FlowerId;
  growth: number;
  /** 咲くまでの数（1日のやることの数） */
  total: number;
  blooming: boolean;
}

/** 絵の段階の数（0 たね 〜 10 はな） */
export const MAX_STEP = 10;

/** 今日の進み具合を 絵の段階（0〜10）にする。咲く前は 9 まで */
export function flowerStep(growth: number, total: number, blooming: boolean): number {
  if (blooming) return MAX_STEP;
  if (total <= 0) return 0;
  const step = Math.floor((growth * MAX_STEP) / total);
  return Math.max(0, Math.min(MAX_STEP - 1, step));
}

export function stageLabel(growth: number, total: number, blooming: boolean): string {
  if (blooming) return 'はな';
  if (growth * 3 >= total * 2) return 'つぼみ';
  if (growth * 3 >= total) return 'は';
  return 'め';
}

const PETAL_ANGLES = [0, 72, 144, 216, 288];

/** さくらの 5まいの花びら（中心 x,y・大きさ s） */
function Blossom({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      {PETAL_ANGLES.map((a) => (
        <ellipse key={a} cx="0" cy="-7" rx="5" ry="8" fill="#f9b9d0" transform={'rotate(' + a + ')'} />
      ))}
      <circle cx="0" cy="0" r="3" fill="#ee6f9d" />
    </g>
  );
}

const GROUND = <rect x="10" y="140" width="180" height="8" rx="4" fill="#a9d68f" />;

/** たね（つち の やま と たね） */
function Seed() {
  return (
    <g>
      <ellipse cx="100" cy="141" rx="20" ry="8" fill="#b07a4f" />
      <ellipse cx="100" cy="135" rx="5" ry="3.5" fill="#7a4a24" />
    </g>
  );
}

/** ちいさな め（step 1） */
function TinySprout() {
  return (
    <g>
      <ellipse cx="100" cy="141" rx="16" ry="6" fill="#b07a4f" />
      <rect x="99" y="126" width="2.5" height="14" fill="#6fbf5b" />
      <ellipse cx="95" cy="126" rx="6" ry="3" fill="#6fbf5b" transform="rotate(-30 95 126)" />
      <ellipse cx="106" cy="126" rx="6" ry="3" fill="#6fbf5b" transform="rotate(30 106 126)" />
    </g>
  );
}

const SAKURA_BUDS: [number, number, number][] = [
  [100, 50, 8],
  [80, 56, 7],
  [122, 52, 7],
  [64, 64, 7],
  [138, 60, 7],
  [104, 66, 6],
];

function Sakura({ step }: { step: number }) {
  const trunk = (
    <g>
      <path d="M92 142 L96 70 L104 70 L108 142 Z" fill="#8a5a3c" />
      <path d="M100 100 L72 76" stroke="#8a5a3c" strokeWidth="5" fill="none" />
      <path d="M100 90 L130 66" stroke="#8a5a3c" strokeWidth="5" fill="none" />
    </g>
  );
  const leaves = (r: number) => (
    <g fill="#6fbf5b">
      <circle cx="72" cy="72" r={r} />
      <circle cx="130" cy="62" r={r} />
      <circle cx="100" cy="52" r={r + 4} />
    </g>
  );
  return (
    <g>
      {GROUND}
      {step === 0 && <Seed />}
      {step === 1 && <TinySprout />}
      {step === 2 && (
        <g>
          <rect x="98" y="116" width="4" height="26" fill="#8a5a3c" />
          <ellipse cx="90" cy="112" rx="10" ry="5" fill="#6fbf5b" transform="rotate(-30 90 112)" />
          <ellipse cx="110" cy="112" rx="10" ry="5" fill="#6fbf5b" transform="rotate(30 110 112)" />
        </g>
      )}
      {step === 3 && (
        <g>
          <path d="M96 142 L98 100 L102 100 L104 142 Z" fill="#8a5a3c" />
          <circle cx="100" cy="92" r="16" fill="#6fbf5b" />
        </g>
      )}
      {step >= 4 && step < MAX_STEP && trunk}
      {step === 4 && leaves(11)}
      {step >= 5 && step < MAX_STEP && leaves(16)}
      {step >= 6 && step < MAX_STEP && (
        <g fill={step >= 8 ? '#f08fb2' : '#f6b3cb'}>
          {SAKURA_BUDS.slice(0, step === 6 ? 2 : step === 7 ? 4 : 6).map(([x, y, r]) => (
            <circle key={x + '-' + y} cx={x} cy={y} r={r} />
          ))}
        </g>
      )}
      {step === 9 && (
        <g>
          <Blossom x={80} y={56} s={0.9} />
          <Blossom x={122} y={52} s={0.9} />
        </g>
      )}
      {step === MAX_STEP && (
        <g>
          {trunk}
          <circle cx="100" cy="52" r="42" fill="#fde3ec" />
          <Blossom x={66} y={60} s={1.3} />
          <Blossom x={100} y={34} s={1.5} />
          <Blossom x={134} y={58} s={1.3} />
          <Blossom x={84} y={78} s={1.2} />
          <Blossom x={118} y={80} s={1.2} />
          <Blossom x={100} y={58} s={1.2} />
        </g>
      )}
    </g>
  );
}

const RAYS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

function Himawari({ step }: { step: number }) {
  /** くき と は（くき の てっぺん y・は の 大きさ） */
  const stem = (top: number, leaf: number) => (
    <g>
      <rect x="97" y={top} width="6" height={142 - top} fill="#4f9a3f" />
      <ellipse cx="70" cy="108" rx={leaf} ry={leaf / 2.1} fill="#6fbf5b" transform="rotate(-25 70 108)" />
      <ellipse cx="130" cy="118" rx={leaf} ry={leaf / 2.1} fill="#5fae4e" transform="rotate(25 130 118)" />
    </g>
  );
  return (
    <g>
      {GROUND}
      {step === 0 && <Seed />}
      {step === 1 && <TinySprout />}
      {step === 2 && <path d="M100 142 C100 126 96 114 104 102 C110 114 108 130 100 142 Z" fill="#6fbf5b" />}
      {step === 3 && (
        <g>
          <rect x="97" y="108" width="6" height="34" fill="#4f9a3f" />
          <ellipse cx="84" cy="122" rx="15" ry="7" fill="#6fbf5b" transform="rotate(-25 84 122)" />
          <ellipse cx="116" cy="128" rx="15" ry="7" fill="#5fae4e" transform="rotate(25 116 128)" />
        </g>
      )}
      {step === 4 && stem(76, 22)}
      {step === 5 && stem(58, 25)}
      {step === 6 && (
        <g>
          {stem(42, 26)}
          <circle cx="100" cy="38" r="9" fill="#7cc563" />
        </g>
      )}
      {step === 7 && (
        <g>
          {stem(40, 26)}
          <path d="M100 18 C84 28 86 46 100 52 C114 46 116 28 100 18 Z" fill="#7cc563" />
          <path d="M100 18 C96 10 98 6 100 4 C102 6 104 10 100 18 Z" fill="#ffd23f" />
        </g>
      )}
      {step === 8 && (
        <g>
          {stem(44, 26)}
          {[-40, -20, 0, 20, 40].map((a) => (
            <ellipse key={a} cx="100" cy="16" rx="5" ry="10" fill="#ffd23f" transform={'rotate(' + a + ' 100 40)'} />
          ))}
          <ellipse cx="100" cy="36" rx="17" ry="19" fill="#7cc563" />
        </g>
      )}
      {step === 9 && (
        <g>
          {stem(62, 26)}
          {RAYS.map((a) => (
            <ellipse key={a} cx="100" cy="32" rx="7" ry="12" fill="#ffd23f" transform={'rotate(' + a + ' 100 52)'} />
          ))}
          <circle cx="100" cy="52" r="19" fill="#9a6a34" />
          <circle cx="100" cy="52" r="11" fill="#7cc563" />
        </g>
      )}
      {step === MAX_STEP && (
        <g>
          {stem(62, 26)}
          {RAYS.map((a) => (
            <ellipse key={a} cx="100" cy="22" rx="9" ry="19" fill="#ffd23f" transform={'rotate(' + a + ' 100 52)'} />
          ))}
          <circle cx="100" cy="52" r="20" fill="#7a4a24" />
          <circle cx="94" cy="46" r="3" fill="#5a3418" />
          <circle cx="106" cy="58" r="3" fill="#5a3418" />
          <circle cx="107" cy="45" r="3" fill="#5a3418" />
        </g>
      )}
    </g>
  );
}

export function Flower({ kind, growth, total, blooming }: FlowerProps) {
  const label = stageLabel(growth, total, blooming);
  const step = flowerStep(growth, total, blooming);
  return (
    <svg
      className="flower"
      data-kind={kind}
      data-step={step}
      viewBox="0 0 200 160"
      role="img"
      aria-label={label}
    >
      {kind === 'sakura' ? <Sakura step={step} /> : <Himawari step={step} />}
    </svg>
  );
}
