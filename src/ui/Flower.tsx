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


/** め・は（step 2・3）。チューリップ・あさがお で つかう */
function SmallLeaves({ step }: { step: number }) {
  const r = step === 2 ? 9 : 13;
  return (
    <g>
      <ellipse cx="100" cy="141" rx="16" ry="6" fill="#b07a4f" />
      <rect x="98.5" y={142 - r * 1.6} width="3" height={r * 1.6} fill="#5fae4e" />
      <ellipse cx={100 - r * 0.8} cy={142 - r * 1.3} rx={r} ry={r / 2.2} fill="#6fbf5b" transform={'rotate(-30 ' + (100 - r * 0.8) + ' ' + (142 - r * 1.3) + ')'} />
      <ellipse cx={100 + r * 0.8} cy={142 - r * 1.3} rx={r} ry={r / 2.2} fill="#6fbf5b" transform={'rotate(30 ' + (100 + r * 0.8) + ' ' + (142 - r * 1.3) + ')'} />
    </g>
  );
}

function Tulip({ step }: { step: number }) {
  // くき の てっぺん（step 4〜10）
  const top = step >= 6 ? 60 : step === 5 ? 80 : 100;
  const stem = (
    <g>
      <rect x="97.5" y={top} width="5" height={142 - top} fill="#4f9a3f" />
      <path d="M98 142 C78 128 72 104 80 86 C88 104 94 122 100 140 Z" fill="#6fbf5b" />
      <path d="M102 142 C122 128 128 108 120 92 C112 108 106 124 100 140 Z" fill="#5fae4e" />
    </g>
  );
  const bud = (color: string, w: number, h: number) => (
    <path d={'M100 ' + (top - h) + ' C' + (100 + w) + ' ' + (top - h) + ' ' + (100 + w) + ' ' + top + ' 100 ' + (top + 2) + ' C' + (100 - w) + ' ' + top + ' ' + (100 - w) + ' ' + (top - h) + ' 100 ' + (top - h) + ' Z'} fill={color} />
  );
  return (
    <g>
      {GROUND}
      {step === 0 && <Seed />}
      {step === 1 && <TinySprout />}
      {(step === 2 || step === 3) && <SmallLeaves step={step} />}
      {step >= 4 && stem}
      {step === 6 && bud('#8fd07a', 7, 14)}
      {step === 7 && bud('#f6a3a3', 8, 18)}
      {step === 8 && bud('#ef6b6b', 10, 22)}
      {step === 9 && bud('#e84d5b', 12, 26)}
      {step === MAX_STEP && (
        <g>
          <circle cx="100" cy="38" r="34" fill="#ffe3e6" />
          <path d="M100 24 C80 22 74 44 82 60 C90 66 100 64 100 64 Z" fill="#e84d5b" />
          <path d="M100 24 C120 22 126 44 118 60 C110 66 100 64 100 64 Z" fill="#e84d5b" />
          <path d="M100 14 C88 28 90 54 100 64 C110 54 112 28 100 14 Z" fill="#f2737f" />
          <path d="M84 24 L88 34 L92 22 Z" fill="#e84d5b" />
          <path d="M116 24 L112 34 L108 22 Z" fill="#e84d5b" />
        </g>
      )}
    </g>
  );
}

/** あさがお の花（中心 x,y・大きさ s） */
function Morning({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <circle cx="0" cy="0" r="14" fill="#7b6cf0" />
      <circle cx="0" cy="0" r="10" fill="#a79cf7" />
      <path d="M0 -10 L0 10 M-9 -5 L9 5 M-9 5 L9 -5" stroke="#ffffff" strokeWidth="1.5" />
      <circle cx="0" cy="0" r="4" fill="#ffffff" />
    </g>
  );
}

/** あさがお の は（ハート形。中心 x,y・大きさ s・向き a） */
function HeartLeaf({ x, y, s, a }: { x: number; y: number; s: number; a: number }) {
  return (
    <path
      d="M0 8 C-12 0 -12 -10 -5 -10 C-2 -10 0 -7 0 -5 C0 -7 2 -10 5 -10 C12 -10 12 0 0 8 Z"
      fill="#6fbf5b"
      transform={'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')'}
    />
  );
}

function Asagao({ step }: { step: number }) {
  // 支柱 と つる。step が すすむほど つる が上まで のびる
  const vine = (h: number) => (
    <g>
      <rect x="98.5" y="20" width="3" height="122" rx="1.5" fill="#d8b98a" />
      <path
        d={'M100 142 C110 130 90 120 100 108' + (h >= 2 ? ' C110 96 90 86 100 74' : '') + (h >= 3 ? ' C110 62 90 50 100 38' : '')}
        stroke="#4f9a3f"
        strokeWidth="3"
        fill="none"
      />
      <HeartLeaf x={86} y={124} s={1.1} a={-30} />
      <HeartLeaf x={114} y={114} s={1.1} a={30} />
      {h >= 2 && <HeartLeaf x={86} y={88} s={1.2} a={-30} />}
      {h >= 2 && <HeartLeaf x={114} y={80} s={1.2} a={30} />}
      {h >= 3 && <HeartLeaf x={86} y={54} s={1.2} a={-30} />}
      {h >= 3 && <HeartLeaf x={114} y={46} s={1.2} a={30} />}
    </g>
  );
  const budAt = (x: number, y: number, color: string) => <ellipse cx={x} cy={y} rx="4" ry="9" fill={color} transform={'rotate(20 ' + x + ' ' + y + ')'} />;
  return (
    <g>
      {GROUND}
      {step === 0 && <Seed />}
      {step === 1 && <TinySprout />}
      {(step === 2 || step === 3) && <SmallLeaves step={step} />}
      {step === 4 && vine(1)}
      {step === 5 && vine(2)}
      {step >= 6 && vine(3)}
      {step === 6 && budAt(118, 60, '#8fd07a')}
      {step >= 7 && step <= 8 && budAt(118, 60, step === 7 ? '#b3aaf5' : '#7b6cf0')}
      {step === 8 && budAt(80, 72, '#b3aaf5')}
      {step === 9 && <Morning x={120} y={58} s={1} />}
      {step === 9 && budAt(80, 72, '#7b6cf0')}
      {step === MAX_STEP && (
        <g>
          <Morning x={122} y={56} s={1.3} />
          <Morning x={76} y={74} s={1.2} />
          <Morning x={118} y={100} s={1.1} />
          <Morning x={100} y={26} s={1.1} />
        </g>
      )}
    </g>
  );
}

/** はす の いけ（地面 の かわり） */
const POND = (
  <g>
    <ellipse cx="100" cy="146" rx="92" ry="12" fill="#9fd3ea" />
    <ellipse cx="100" cy="144" rx="70" ry="6" fill="#bfe3f2" />
  </g>
);

/** はす の は（水に うかぶ。中心 x,y・大きさ rx） */
function LilyPad({ x, y, rx }: { x: number; y: number; rx: number }) {
  return (
    <path
      d={'M' + x + ' ' + y + ' L' + (x + rx * 0.7) + ' ' + (y - rx * 0.3) + ' A' + rx + ' ' + rx * 0.42 + ' 0 1 1 ' + (x + rx * 0.9) + ' ' + (y + rx * 0.1) + ' Z'}
      fill="#5fae4e"
    />
  );
}

/** はす の 花びら（中心 x,y から 角度 a に のびる） */
function LotusPetal({ a, len, color }: { a: number; len: number; color: string }) {
  return <ellipse cx="100" cy={58 - len / 2} rx={len / 3.2} ry={len / 2} fill={color} transform={'rotate(' + a + ' 100 58)'} />;
}

function Hasu({ step }: { step: number }) {
  const top = step >= 6 ? 62 : step === 5 ? 90 : 110;
  const stem = <rect x="98" y={top} width="4" height={142 - top} fill="#4f9a3f" />;
  const bud = (color: string, w: number, h: number) => (
    <path d={'M100 ' + (top - h) + ' C' + (100 + w) + ' ' + (top - h / 2) + ' ' + (100 + w) + ' ' + top + ' 100 ' + (top + 2) + ' C' + (100 - w) + ' ' + top + ' ' + (100 - w) + ' ' + (top - h / 2) + ' 100 ' + (top - h) + ' Z'} fill={color} />
  );
  return (
    <g>
      {POND}
      {step === 0 && <ellipse cx="100" cy="140" rx="5" ry="3.5" fill="#7a4a24" />}
      {step === 1 && <LilyPad x={100} y={140} rx={10} />}
      {step >= 2 && <LilyPad x={70} y={142} rx={step === 2 ? 14 : 20} />}
      {step >= 3 && <LilyPad x={128} y={144} rx={step === 3 ? 12 : 18} />}
      {step >= 4 && stem}
      {step >= 5 && <LilyPad x={150} y={140} rx={14} />}
      {step === 6 && bud('#8fd07a', 7, 16)}
      {step === 7 && bud('#f6c3d6', 9, 22)}
      {step === 8 && bud('#f29bbd', 11, 26)}
      {step === 9 && (
        <g>
          {bud('#f29bbd', 13, 30)}
          <path d="M100 62 C88 56 84 44 88 36 C94 44 98 52 100 62 Z" fill="#f6c3d6" />
          <path d="M100 62 C112 56 116 44 112 36 C106 44 102 52 100 62 Z" fill="#f6c3d6" />
        </g>
      )}
      {step === MAX_STEP && (
        <g>
          <circle cx="100" cy="44" r="40" fill="#fde3ec" />
          <LotusPetal a={-70} len={36} color="#f6c3d6" />
          <LotusPetal a={70} len={36} color="#f6c3d6" />
          <LotusPetal a={-40} len={42} color="#f29bbd" />
          <LotusPetal a={40} len={42} color="#f29bbd" />
          <LotusPetal a={-15} len={46} color="#f6c3d6" />
          <LotusPetal a={15} len={46} color="#f6c3d6" />
          <LotusPetal a={0} len={44} color="#f29bbd" />
          <ellipse cx="100" cy="56" rx="10" ry="4" fill="#ffd23f" />
        </g>
      )}
    </g>
  );
}

const NIJI_COLORS = ['#f28b8b', '#f7b267', '#ffd95a', '#8fd07a', '#7ec8e3', '#b79cf0'];

/** にじいろの はな：花びら 1まいずつ 色がちがう。つぼみ のころから 色が ふえていく */
function Niji({ step }: { step: number }) {
  const top = step >= 6 ? 56 : step === 5 ? 78 : 100;
  const petals = (n: number, len: number) =>
    NIJI_COLORS.slice(0, n).map((c, i) => (
      <ellipse key={c} cx="100" cy={top - len} rx={len * 0.6} ry={len} fill={c} transform={'rotate(' + i * 60 + ' 100 ' + top + ')'} />
    ));
  return (
    <g>
      {GROUND}
      {step === 0 && <Seed />}
      {step === 1 && <TinySprout />}
      {(step === 2 || step === 3) && <SmallLeaves step={step} />}
      {step === MAX_STEP && <circle cx="100" cy={top} r="52" fill="#fff6d8" />}
      {step >= 4 && (
        <g>
          <rect x="97.5" y={top} width="5" height={142 - top} fill="#4f9a3f" />
          <ellipse cx="82" cy="122" rx="18" ry="8" fill="#6fbf5b" transform="rotate(25 82 122)" />
          <ellipse cx="118" cy="116" rx="18" ry="8" fill="#5fae4e" transform="rotate(-25 118 116)" />
        </g>
      )}
      {step === 6 && <ellipse cx="100" cy={top - 6} rx="8" ry="11" fill="#8fd07a" />}
      {step === 7 && petals(6, 7)}
      {step === 8 && petals(6, 10)}
      {step === 9 && petals(6, 14)}
      {step === MAX_STEP && petals(6, 23)}
      {step >= 7 && <circle cx="100" cy={top} r={step === MAX_STEP ? 13 : step - 2} fill="#fff3b0" />}
      {step === MAX_STEP && (
        <g fill="#ffd23f">
          <path d="M42 24 L45 32 L53 35 L45 38 L42 46 L39 38 L31 35 L39 32 Z" />
          <path d="M160 18 L163 26 L171 29 L163 32 L160 40 L157 32 L149 29 L157 26 Z" />
        </g>
      )}
    </g>
  );
}

const ART: Record<FlowerId, (p: { step: number }) => JSX.Element> = {
  sakura: Sakura,
  himawari: Himawari,
  tulip: Tulip,
  asagao: Asagao,
  hasu: Hasu,
  niji: Niji,
};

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
      {(ART[kind] || Sakura)({ step })}
    </svg>
  );
}
