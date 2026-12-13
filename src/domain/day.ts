const DAY_START_HOUR = 3;

const pad2 = (n: number): string => (n < 10 ? '0' + n : String(n));

/** 午前3時区切りの日付キー（端末のローカル時刻）。形式 YYYY-MM-DD */
export function dayKey(now: Date): string {
  const shifted = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours() - DAY_START_HOUR,
    now.getMinutes(),
  );
  return `${shifted.getFullYear()}-${pad2(shifted.getMonth() + 1)}-${pad2(shifted.getDate())}`;
}
