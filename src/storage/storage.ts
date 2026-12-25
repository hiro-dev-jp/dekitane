import { FLOWERS, TASKS, type FlowerId, type GameState } from '../domain/game';
import { readShop } from '../domain/shop';

export const STORAGE_KEY = 'dekitane:v1';

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isGameState(v: unknown): v is GameState {
  if (!isObject(v) || v.version !== 1) return false;
  if (typeof v.name !== 'string') return false;
  const t = v.totalDone;
  if (typeof t !== 'number' || !isFinite(t) || t < 0 || Math.floor(t) !== t) return false;
  if (!isObject(v.days)) return false;
  const days = v.days;
  for (const k of Object.keys(days)) {
    const list = days[k];
    if (!Array.isArray(list)) return false;
    for (const id of list) {
      if (typeof id !== 'string') return false;
    }
  }
  if (!Array.isArray(v.cards)) return false;
  for (const c of v.cards) {
    if (!isObject(c) || typeof c.id !== 'string' || typeof c.atTotal !== 'number') return false;
    if (c.day !== undefined && typeof c.day !== 'string') return false;
  }
  return true;
}

/** 無い・壊れている・読めない場合は null（投げない） */
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const data: unknown = JSON.parse(raw);
    if (!isGameState(data)) return null;
    // flower が無い（古いデータ）・知らない値のときは さくら にする
    const f = (data as unknown as Record<string, unknown>).flower;
    const flower: FlowerId = FLOWERS.indexOf(f as FlowerId) !== -1 ? (f as FlowerId) : 'sakura';
    // 今は無い やること（以前の「ねるじゅんび」など）は 記録から外す
    const days: GameState['days'] = {};
    for (const k of Object.keys(data.days)) {
      days[k] = data.days[k].filter((id) => TASKS.indexOf(id) !== -1);
    }
    const state: GameState = { ...data, flower, days };
    // おみせの記録だけが壊れていても、花とお話の記録は残す
    const shop = readShop(data.shop);
    if (shop) state.shop = shop;
    else delete state.shop;
    return state;
  } catch (e) {
    return null;
  }
}

/** 保存できなければ false（投げない） */
export function save(s: GameState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}
