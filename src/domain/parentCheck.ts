/**
 * おうちの人の確認に使う かけ算（2けた × 1けた）。
 * 子どもが解きにくく、大人はすぐ解ける問題にする。答えは毎回作り直すので、どこにも保存しない。
 */
export interface Problem {
  a: number;
  b: number;
}

/** rand は 0以上1未満を返す関数（テストで差し替えられるように） */
export function makeProblem(rand: () => number = Math.random): Problem {
  let a = 12;
  // 12〜49 のうち、10の倍数と 11・22・33・44（ぞろ目）を除く
  for (let i = 0; i < 20; i++) {
    a = 12 + Math.floor(rand() * 38);
    if (a % 10 !== 0 && a % 11 !== 0) break;
  }
  if (a % 10 === 0 || a % 11 === 0) a = 17;
  const b = 3 + Math.floor(rand() * 7); // 3〜9
  return { a, b };
}

export function isCorrect(p: Problem, answer: string): boolean {
  if (!/^\d{1,4}$/.test(answer)) return false;
  return Number(answer) === p.a * p.b;
}
