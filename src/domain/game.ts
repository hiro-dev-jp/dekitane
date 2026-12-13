import { dayKey } from './day';

export type TaskId = 'gohan' | 'ofuro' | 'neru';
export const TASKS: TaskId[] = ['gohan', 'ofuro', 'neru'];

/** 「できた」この回数で1輪咲く */
export const PER_BLOOM = 9;

export type FlowerId = 'sakura' | 'himawari';
export const FLOWERS: FlowerId[] = ['sakura', 'himawari'];

export interface GameState {
  version: 1;
  name: string;
  flower: FlowerId;
  totalDone: number;
  days: Record<string, TaskId[]>;
  cards: { id: string; atTotal: number }[];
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

export function markDone(
  s: GameState,
  task: TaskId,
  now: Date,
  storyIds: string[],
): { state: GameState; bloomed: boolean; newCardId: string | null } {
  const key = dayKey(now);
  const today = s.days[key] || [];
  if (today.indexOf(task) !== -1) {
    return { state: s, bloomed: false, newCardId: null };
  }
  const totalDone = s.totalDone + 1;
  const days = { ...s.days, [key]: today.concat(task) };
  const bloomed = totalDone % PER_BLOOM === 0;
  let cards = s.cards;
  let newCardId: string | null = null;
  if (bloomed) {
    const owned = s.cards.map((c) => c.id);
    for (const id of storyIds) {
      if (owned.indexOf(id) === -1) {
        newCardId = id;
        break;
      }
    }
    if (newCardId !== null) {
      cards = s.cards.concat({ id: newCardId, atTotal: totalDone });
    }
  }
  return { state: { ...s, totalDone, days, cards }, bloomed, newCardId };
}

export function undo(s: GameState, task: TaskId, now: Date): GameState {
  const key = dayKey(now);
  const today = s.days[key] || [];
  if (today.indexOf(task) === -1) return s;
  return {
    ...s,
    totalDone: s.totalDone - 1,
    days: { ...s.days, [key]: today.filter((t) => t !== task) },
    cards: s.cards.filter((c) => c.atTotal !== s.totalDone),
  };
}

export function growth(s: GameState): number {
  return s.totalDone % PER_BLOOM;
}
