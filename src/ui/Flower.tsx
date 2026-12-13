// 育てる花の絵。今日できた数(growth) が total の 1/3 未満は め、2/3 未満は は、それ以上は つぼみ。blooming のときは はな。
import type { FlowerId } from '../domain/game';

interface FlowerProps {
  kind: FlowerId;
  growth: number;
  /** 咲くまでの数（1日のやることの数） */
  total: number;
  blooming: boolean;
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

function Sakura({ label }: { label: string }) {
  return (
    <g>
      <rect x="10" y="140" width="180" height="8" rx="4" fill="#a9d68f" />
      {label === 'め' && (
        <g>
          <rect x="98" y="116" width="4" height="26" fill="#8a5a3c" />
          <ellipse cx="90" cy="112" rx="10" ry="5" fill="#6fbf5b" transform="rotate(-30 90 112)" />
          <ellipse cx="110" cy="112" rx="10" ry="5" fill="#6fbf5b" transform="rotate(30 110 112)" />
        </g>
      )}
      {label !== 'め' && (
        <g>
          <path d="M92 142 L96 70 L104 70 L108 142 Z" fill="#8a5a3c" />
          <path d="M100 100 L72 76" stroke="#8a5a3c" strokeWidth="5" fill="none" />
          <path d="M100 90 L130 66" stroke="#8a5a3c" strokeWidth="5" fill="none" />
        </g>
      )}
      {label === 'は' && (
        <g fill="#6fbf5b">
          <circle cx="72" cy="72" r="16" />
          <circle cx="130" cy="62" r="16" />
          <circle cx="100" cy="52" r="20" />
        </g>
      )}
      {label === 'つぼみ' && (
        <g>
          <g fill="#6fbf5b">
            <circle cx="72" cy="78" r="9" />
            <circle cx="130" cy="68" r="9" />
          </g>
          <g fill="#f08fb2">
            <circle cx="64" cy="64" r="7" />
            <circle cx="80" cy="56" r="7" />
            <circle cx="100" cy="50" r="8" />
            <circle cx="122" cy="52" r="7" />
            <circle cx="138" cy="60" r="7" />
            <circle cx="104" cy="66" r="6" />
          </g>
        </g>
      )}
      {label === 'はな' && (
        <g>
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

function Himawari({ label }: { label: string }) {
  const rays = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <g>
      <rect x="10" y="140" width="180" height="8" rx="4" fill="#a9d68f" />
      {label === 'め' && (
        <path d="M100 142 C100 126 96 114 104 102 C110 114 108 130 100 142 Z" fill="#6fbf5b" />
      )}
      {label === 'は' && (
        <g>
          <rect x="97" y="76" width="6" height="66" fill="#4f9a3f" />
          <ellipse cx="72" cy="104" rx="24" ry="11" fill="#6fbf5b" transform="rotate(-25 72 104)" />
          <ellipse cx="128" cy="116" rx="24" ry="11" fill="#5fae4e" transform="rotate(25 128 116)" />
        </g>
      )}
      {label === 'つぼみ' && (
        <g>
          <rect x="97" y="40" width="6" height="102" fill="#4f9a3f" />
          <ellipse cx="70" cy="104" rx="26" ry="12" fill="#6fbf5b" transform="rotate(-25 70 104)" />
          <ellipse cx="130" cy="116" rx="26" ry="12" fill="#5fae4e" transform="rotate(25 130 116)" />
          <path d="M100 18 C84 28 86 46 100 52 C114 46 116 28 100 18 Z" fill="#7cc563" />
          <path d="M100 18 C96 10 98 6 100 4 C102 6 104 10 100 18 Z" fill="#ffd23f" />
        </g>
      )}
      {label === 'はな' && (
        <g>
          <rect x="97" y="62" width="6" height="80" fill="#4f9a3f" />
          <ellipse cx="68" cy="112" rx="26" ry="12" fill="#6fbf5b" transform="rotate(-25 68 112)" />
          <ellipse cx="132" cy="120" rx="26" ry="12" fill="#5fae4e" transform="rotate(25 132 120)" />
          {rays.map((a) => (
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
  return (
    <svg
      className="flower"
      data-kind={kind}
      viewBox="0 0 200 160"
      role="img"
      aria-label={label}
    >
      {kind === 'sakura' ? <Sakura label={label} /> : <Himawari label={label} />}
    </svg>
  );
}
