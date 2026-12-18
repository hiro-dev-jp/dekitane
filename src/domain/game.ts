import { dayKey } from './day';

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

export type FlowerId = 'sakura' | 'himawari' | 'tulip' | 'asagao' | 'hasu';
/** えらべる花（並び順＝えらぶ画面の順） */
export const FLOWERS: FlowerId[] = ['sakura', 'himawari', 'tulip', 'asagao', 'hasu'];

/** その花が えらべるようになる「さいた日」の数。さくら・ひまわり は はじめから */
export const FLOWER_UNLOCK: Record<FlowerId, number> = {
  sakura: 0,
  himawari: 0,
  tulip: 5,
  asagao: 10,
  hasu: 15,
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

/** おうちの人が承認したら、今日のお話カードを1枚わたす */
export function awardCard(
  s: GameState,
  now: Date,
  storyIds: string[],
): { state: GameState; cardId: string | null } {
  if (!needsApproval(s, now)) return { state: s, cardId: null };
  const id = nextStoryId(s, storyIds);
  if (id === null) return { state: s, cardId: null };
  const cards = s.cards.concat({ id, atTotal: s.totalDone, day: dayKey(now), flower: s.flower });
  return { state: { ...s, cards }, cardId: id };
}

/** 今日の花の育ち具合（今日できた数） */
export function growth(s: GameState, now: Date): number {
  return doneToday(s, now).length;
}

/** きのう（午前3時区切り）の日付キー */
export function yesterdayKey(now: Date): string {
  return dayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
}

/**
 * おうちの人が「きのうを 全部できた にする」。記録が消えた・つけ忘れたときの直し用。
 * きのうの やること を全部できたにし、きのうの お話カードが無ければ 1枚わたす（もう有れば わたさない）。
 */
export function fillYesterday(
  s: GameState,
  now: Date,
  storyIds: string[],
): { state: GameState; cardId: string | null } {
  const key = yesterdayKey(now);
  const done = s.days[key] || [];
  const missing = TASKS.filter((t) => done.indexOf(t) === -1);
  let state: GameState = {
    ...s,
    totalDone: s.totalDone + missing.length,
    days: { ...s.days, [key]: done.concat(missing) },
  };
  if (state.cards.some((c) => c.day === key)) return { state, cardId: null };
  const id = nextStoryId(state, storyIds);
  if (id === null) return { state, cardId: null };
  state = { ...state, cards: state.cards.concat({ id, atTotal: state.totalDone, day: key, flower: state.flower }) };
  return { state, cardId: id };
}

/** さいた日の数（お話カード1まい＝さいて おうちの人に みせた日 1日） */
export function bloomCount(s: GameState): number {
  return s.cards.length;
}

/** さいた日の数が count のとき、その花を えらべるか */
export function isUnlocked(flower: FlowerId, count: number): boolean {
  return count >= FLOWER_UNLOCK[flower];
}

/** さいた日が before から after に ふえたとき、あたらしく えらべるように なった花 */
export function newlyUnlocked(before: number, after: number): FlowerId[] {
  return FLOWERS.filter((f) => !isUnlocked(f, before) && isUnlocked(f, after));
}

/** はなばたけ に ならべる花（さいた順）。花の記録が無い古いカードは 今の花 にする */
export function gardenFlowers(s: GameState): FlowerId[] {
  return s.cards.map((c) => (c.flower && FLOWERS.indexOf(c.flower) !== -1 ? c.flower : s.flower));
}
