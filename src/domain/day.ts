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

/** 日付キーを n 日ずらす（月・年をまたいでもよい） */
export function addDays(key: string, n: number): string {
  const p = key.split('-').map(Number);
  // 正午で計算し、時刻のずれで日付が変わらないようにする
  return dayKey(new Date(p[0], p[1] - 1, p[2] + n, 12));
}

/** YYYY-MM-DD → 12月13日 */
export function jpDate(key: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(key);
  return m ? Number(m[1]) + '月' + Number(m[2]) + '日' : key;
}
