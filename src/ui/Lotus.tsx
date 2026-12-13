// 蓮の絵。段階は 0–2 芽、3–5 葉、6–8 つぼみ。blooming のときは花。
interface LotusProps {
  growth: number;
  blooming: boolean;
}

function stageLabel(growth: number, blooming: boolean): string {
  if (blooming) return 'はな';
  if (growth >= 6) return 'つぼみ';
  if (growth >= 3) return 'は';
  return 'め';
}

export function Lotus({ growth, blooming }: LotusProps) {
  const label = stageLabel(growth, blooming);
  return (
    <svg
      className="lotus"
      viewBox="0 0 200 160"
      role="img"
      aria-label={label}
    >
      <ellipse cx="100" cy="140" rx="90" ry="14" fill="#7ec8e3" />
      {label === 'め' && (
        <path d="M100 138 C100 120 96 108 104 96 C110 108 108 124 100 138 Z" fill="#6fbf5b" />
      )}
      {label !== 'め' && (
        <g>
          <ellipse cx="55" cy="128" rx="40" ry="10" fill="#5fae4e" />
          <ellipse cx="148" cy="130" rx="36" ry="9" fill="#6fbf5b" />
        </g>
      )}
      {(label === 'つぼみ' || label === 'はな') && (
        <rect x="97" y="80" width="6" height="52" fill="#4f9a3f" />
      )}
      {label === 'つぼみ' && (
        <path d="M100 48 C86 62 88 80 100 84 C112 80 114 62 100 48 Z" fill="#f5a3c0" />
      )}
      {label === 'はな' && (
        <g>
          <ellipse cx="72" cy="70" rx="14" ry="26" fill="#f7b6cd" transform="rotate(-50 72 70)" />
          <ellipse cx="128" cy="70" rx="14" ry="26" fill="#f7b6cd" transform="rotate(50 128 70)" />
          <ellipse cx="84" cy="58" rx="14" ry="28" fill="#f5a3c0" transform="rotate(-20 84 58)" />
          <ellipse cx="116" cy="58" rx="14" ry="28" fill="#f5a3c0" transform="rotate(20 116 58)" />
          <ellipse cx="100" cy="52" rx="14" ry="30" fill="#ee86ab" />
          <circle cx="100" cy="76" r="8" fill="#ffd95a" />
        </g>
      )}
    </svg>
  );
}
