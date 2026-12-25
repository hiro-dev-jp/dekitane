/** 字が読めない子のための、ボタンの絵（読み上げ・名前には含めない） */
export const ICON = {
  yes: '\u2B55',
  no: '\u274C',
  listen: '\uD83D\uDD0A',
  close: '\u2716\uFE0F',
  back: '\u2B05\uFE0F',
  zukan: '\uD83D\uDCDA',
  read: '\uD83D\uDCD6',
  shop: '\uD83D\uDED2',
  room: '\uD83C\uDFE0',
  parent: '\uD83D\uDC6A',
} as const;

export function BtnIcon({ symbol }: { symbol: string }) {
  return (
    <span className="btn-icon" aria-hidden="true">
      {symbol}
    </span>
  );
}
