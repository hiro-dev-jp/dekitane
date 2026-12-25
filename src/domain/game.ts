import { addDays, dayKey } from './day';
import type { ShopState } from './shop';

export type TaskId =
  | 'gohan'
  | 'yasai'
  | 'hamigaki'
  | 'ofuro'
  | 'nurinuri'
  | 'pajama'
  | 'okatazuke'
  | 'shitaku'
  | 'nakayoku'
  | 'sunao';
/** 1日のやること（並び順＝画面の順）。全部できたら その日の花が咲く */
export const TASKS: TaskId[] = [
  'gohan',
  'yasai',
  'hamigaki',
  'ofuro',
  'nurinuri',
  'pajama',
  'okatazuke',
  'shitaku',
  'nakayoku',
  'sunao',
];

export type FlowerId = 'sakura' | 'himawari' | 'tulip' | 'asagao' | 'hasu' | 'niji';
/** えらべる花（並び順＝えらぶ画面の順） */
export const FLOWERS: FlowerId[] = ['sakura', 'himawari', 'tulip', 'asagao', 'hasu', 'niji'];

/** にじいろの はな が えらべるようになる、つづけて さいた日の数 */
export const STREAK_DAYS = 7;

/** とくべつな おはなし が とどく間隔（さいた日 10回ごと） */
export const SPECIAL_EVERY = 10;

/** その花が えらべるようになる条件。total＝さいた日の合計、streak＝つづけて さいた日 */
export const FLOWER_UNLOCK: Record<FlowerId, { by: 'total' | 'streak'; days: number }> = {
  sakura: { by: 'total', days: 0 },
  himawari: { by: 'total', days: 0 },
  tulip: { by: 'total', days: 5 },
  asagao: { by: 'total', days: 10 },
  hasu: { by: 'total', days: 15 },
  niji: { by: 'streak', days: STREAK_DAYS },
};

export interface Card {
  id: string;
  /** もらったときの totalDone（古いデータとの互換のため残す） */
  atTotal: number;
  /** もらった日（午前3時区切り）。古いデータには無い */
  day?: string;
  /** その日に さいた花（はなばたけ に ならべる）。古いデータには無い */
  flower?: FlowerId;
}

export interface GameState {
  version: 1;
  name: string;
  flower: FlowerId;
  /** これまでの「できた」の合計（記録用） */
  totalDone: number;
  days: Record<string, TaskId[]>;
  cards: Card[];
  /** おみせ の記録。古いデータや まだ買い物をしていないときは無い */
  shop?: ShopState;
}

export function initialState(name: string, flower: FlowerId): GameState {
  return { version: 1, name, flower, totalDone: 0, days: {}, cards: [] };
}

export function setFlower(s: GameState, flower: FlowerId): GameState {
  return { ...s, flower };
}

export function doneToday(s: GameState, now: Date): TaskId[] {
  return s.days[dayKey(now)] || [];
}

/** 今日のやることが全部できたか（＝今日の花が咲いている） */
export function allDoneToday(s: GameState, now: Date): boolean {
  const done = doneToday(s, now);
  return TASKS.every((t) => done.indexOf(t) !== -1);
}

/** 今日のお話カードを、もうもらったか */
export function hasCardToday(s: GameState, now: Date): boolean {
  const key = dayKey(now);
  return s.cards.some((c) => c.day === key);
}

/** 全部できたのに、まだおうちの人の承認（お話カード）が済んでいない */
export function needsApproval(s: GameState, now: Date): boolean {
  return allDoneToday(s, now) && !hasCardToday(s, now);
}

export function markDone(s: GameState, task: TaskId, now: Date): { state: GameState; bloomed: boolean } {
  const key = dayKey(now);
  const today = s.days[key] || [];
  if (today.indexOf(task) !== -1) {
    return { state: s, bloomed: false };
  }
  const state: GameState = {
    ...s,
    totalDone: s.totalDone + 1,
    days: { ...s.days, [key]: today.concat(task) },
  };
  // 今日はじめて全部そろった瞬間だけ「咲いた」。カードをもらった後に取り消して押し直しても咲き直さない
  const bloomed = allDoneToday(state, now) && !hasCardToday(state, now);
  return { state, bloomed };
}

/** 今日の「できた」を取り消す。もらったお話カードは取り消さない */
export function undo(s: GameState, task: TaskId, now: Date): GameState {
  const key = dayKey(now);
  const today = s.days[key] || [];
  if (today.indexOf(task) === -1) return s;
  return {
    ...s,
    totalDone: s.totalDone - 1,
    days: { ...s.days, [key]: today.filter((t) => t !== task) },
  };
}

/**
 * 次にもらえるお話。まだ持っていないお話を順番に。全部持っていたら、もらった回数に合わせて1話目から順にくり返す。
 */
export function nextStoryId(s: GameState, storyIds: string[]): string | null {
  if (storyIds.length === 0) return null;
  const owned = s.cards.map((c) => c.id);
  for (const id of storyIds) {
    if (owned.indexOf(id) === -1) return id;
  }
  return storyIds[s.cards.length % storyIds.length];
}

/**
 * 今回わたす お話。さいた日 10回ごとに とくべつな おはなし（まだの分があれば 1回に1話ずつ）、
 * それ以外は ふつうの お話。ふつうの順番に とくべつの分は 数えない。
 */
export function pickStoryId(s: GameState, storyIds: string[], specialIds: string[]): string | null {
  const isSpecial = (id: string) => specialIds.indexOf(id) !== -1;
  const due = Math.floor((s.cards.length + 1) / SPECIAL_EVERY);
  const left = specialIds.filter((id) => !s.cards.some((c) => c.id === id));
  if (left.length > 0 && specialIds.length - left.length < due) return left[0];
  return nextStoryId({ ...s, cards: s.cards.filter((c) => !isSpecial(c.id)) }, storyIds);
}

/** おうちの人が承認したら、今日のお話カードを1枚わたす */
export function awardCard(
  s: GameState,
  now: Date,
  storyIds: string[],
  specialIds: string[] = [],
): { state: GameState; cardId: string | null } {
  if (!needsApproval(s, now)) return { state: s, cardId: null };
  const id = pickStoryId(s, storyIds, specialIds);
  if (id === null) return { state: s, cardId: null };
  const cards = s.cards.concat({ id, atTotal: s.totalDone, day: dayKey(now), flower: s.flower });
  return { state: { ...s, cards }, cardId: id };
}

/** 今日の花の育ち具合（今日できた数） */
export function growth(s: GameState, now: Date): number {
  return doneToday(s, now).length;
}

/**
 * おうちの人が 前の日（key）の記録をなおす。つけ忘れた・記録が消えたとき用。
 * えらんだ やること を「できた」に足す（外すことはしない）。
 * 全部そろっていて、その日の お話カードが無ければ 1枚わたす。今日と 先の日は なおせない。
 */
export function fillDay(
  s: GameState,
  key: string,
  tasks: TaskId[],
  now: Date,
  storyIds: string[],
  specialIds: string[] = [],
): { state: GameState; cardId: string | null } {
  if (key >= dayKey(now)) return { state: s, cardId: null };
  const before = s.days[key] || [];
  const added = TASKS.filter((t) => tasks.indexOf(t) !== -1 && before.indexOf(t) === -1);
  const done = before.concat(added);
  let state = s;
  if (added.length > 0) {
    state = { ...s, totalDone: s.totalDone + added.length, days: { ...s.days, [key]: done } };
  }
  const complete = TASKS.every((t) => done.indexOf(t) !== -1);
  if (!complete || s.cards.some((c) => c.day === key)) return { state, cardId: null };
  const id = pickStoryId(state, storyIds, specialIds);
  if (id === null) return { state, cardId: null };
  const cards = state.cards.concat({ id, atTotal: state.totalDone, day: key, flower: state.flower });
  return { state: { ...state, cards }, cardId: id };
}

/** さいた日の数（お話カード1まい＝さいて おうちの人に みせた日 1日） */
export function bloomCount(s: GameState): number {
  return s.cards.length;
}

function bloomedDays(s: GameState): Record<string, true> {
  const days: Record<string, true> = {};
  s.cards.forEach((c) => {
    if (c.day) days[c.day] = true;
  });
  return days;
}

/** end の日から さかのぼって、つづけて さいた日の数 */
function streakEndingAt(days: Record<string, true>, end: string): number {
  let n = 0;
  for (let key = end; days[key]; key = addDays(key, -1)) n++;
  return n;
}

/** いま つづけて さいている日の数。今日まだ なら きのうまでを数える */
export function currentStreak(s: GameState, now: Date): number {
  const days = bloomedDays(s);
  const today = dayKey(now);
  return streakEndingAt(days, days[today] ? today : addDays(today, -1));
}

/** いままでで いちばん長く つづけて さいた日の数 */
export function longestStreak(s: GameState): number {
  const days = bloomedDays(s);
  return Object.keys(days).reduce((max, key) => Math.max(max, streakEndingAt(days, key)), 0);
}

/** その花を えらべるか。連続の花は 一度とどけば、連続が切れても えらべる */
export function isUnlocked(s: GameState, flower: FlowerId): boolean {
  const u = FLOWER_UNLOCK[flower];
  return (u.by === 'streak' ? longestStreak(s) : bloomCount(s)) >= u.days;
}

/** その花が えらべるまで あと何日か（えらべるなら 0） */
export function daysLeft(s: GameState, flower: FlowerId, now: Date): number {
  if (isUnlocked(s, flower)) return 0;
  const u = FLOWER_UNLOCK[flower];
  return u.days - (u.by === 'streak' ? currentStreak(s, now) : bloomCount(s));
}

/** before から after になって、あたらしく えらべるように なった花 */
export function newlyUnlocked(before: GameState, after: GameState): FlowerId[] {
  return FLOWERS.filter((f) => !isUnlocked(before, f) && isUnlocked(after, f));
}

/** はなばたけ に ならべる花（日付の順。日付の無い古いカードが先）。花の記録が無いカードは 今の花 にする */
export function gardenFlowers(s: GameState): FlowerId[] {
  return s.cards
    .map((c, i) => ({ day: c.day || '', i, flower: c.flower && FLOWERS.indexOf(c.flower) !== -1 ? c.flower : s.flower }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.i - b.i))
    .map((c) => c.flower);
}
