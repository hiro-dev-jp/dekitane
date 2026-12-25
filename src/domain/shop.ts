import { dayKey } from './day';
import { TASKS, type GameState } from './game';

export type FoodId = 'ichigo' | 'banana' | 'broccoli' | 'tamagoyaki' | 'wiener' | 'onigiri' | 'karaage' | 'hamburg';
export type ToyId = 'minicar' | 'bus' | 'patocar' | 'shoubousha' | 'densha' | 'hikouki' | 'shinkansen';
export type ItemId = FoodId | ToyId;

/** 品物（並び順＝おみせ の順） */
export const FOODS: FoodId[] = ['ichigo', 'banana', 'broccoli', 'tamagoyaki', 'wiener', 'onigiri', 'karaage', 'hamburg'];
export const TOYS: ToyId[] = ['minicar', 'bus', 'patocar', 'shoubousha', 'densha', 'hikouki', 'shinkansen'];

export const PRICE: Record<ItemId, number> = {
  ichigo: 3,
  banana: 3,
  broccoli: 3,
  tamagoyaki: 5,
  wiener: 5,
  onigiri: 5,
  karaage: 6,
  hamburg: 8,
  minicar: 20,
  bus: 25,
  patocar: 30,
  shoubousha: 30,
  densha: 40,
  hikouki: 50,
  shinkansen: 60,
};

/** はじめに もらえる ポイント */
export const GIFT = 30;
/** 全部できて おうちの人の確認が済んだ日の おまけ */
export const BONUS = 5;
/** この日から ポイントが付く。これより前の日は 記録なおしをしても 0（Hiroさん決定） */
export const POINT_START = '2026-12-25';
/** お弁当箱に入る数 */
export const BOX_SIZE = 6;
/** へや の置き場所の数 */
export const PLACES = 12;

export interface OwnedToy {
  id: ToyId;
  /** 置いた場所（0〜PLACES-1）。null は しまってある */
  place: number | null;
}

export interface ShopState {
  /** 使った ポイントの合計（買ったときの値段で足す） */
  spent: number;
  box: FoodId[];
  /** 「いただきます」をした お弁当の数 */
  bentos: number;
  toys: OwnedToy[];
}

const EMPTY: ShopState = { spent: 0, box: [], bentos: 0, toys: [] };

export function getShop(s: GameState): ShopState {
  return s.shop || EMPTY;
}

function hasCard(s: GameState, key: string): boolean {
  return s.cards.some((c) => c.day === key);
}

/**
 * その日1日分の ポイント。お話カードがある日は 10＋おまけ、無い日は「できた」の数。
 * 「移した」記録は持たず 毎回ここから計算するので、記録なおしをしても 二重にならない。
 */
export function dayPoints(s: GameState, key: string): number {
  if (key < POINT_START) return 0;
  if (hasCard(s, key)) return TASKS.length + BONUS;
  const done = s.days[key] || [];
  return TASKS.filter((t) => done.indexOf(t) !== -1).length;
}

/** 予定の ポイント（今日の分で、まだ おうちの人の確認が済んでいないもの） */
export function pending(s: GameState, now: Date): number {
  const today = dayKey(now);
  return hasCard(s, today) ? 0 : dayPoints(s, today);
}

/** 確定した ポイントの合計（はじめの分は入れない）。きのうまでの分と、確認が済んだ今日の分 */
export function earned(s: GameState, now: Date): number {
  const today = dayKey(now);
  const keys: Record<string, true> = {};
  Object.keys(s.days).forEach((k) => {
    keys[k] = true;
  });
  s.cards.forEach((c) => {
    if (c.day) keys[c.day] = true;
  });
  return Object.keys(keys)
    .filter((k) => k < today || (k === today && hasCard(s, k)))
    .reduce((sum, k) => sum + dayPoints(s, k), 0);
}

/** 買い物に つかえる ポイント */
export function usable(s: GameState, now: Date): number {
  return Math.max(0, GIFT + earned(s, now) - getShop(s).spent);
}

export function isFood(id: ItemId): id is FoodId {
  return FOODS.indexOf(id as FoodId) !== -1;
}

/** 買えない理由（買えるなら null）。owned＝もう持っている、full＝お弁当箱がいっぱい、short＝足りない */
export function buyBlock(s: GameState, id: ItemId, now: Date): 'owned' | 'full' | 'short' | null {
  const shop = getShop(s);
  if (isFood(id)) {
    if (shop.box.length >= BOX_SIZE) return 'full';
  } else if (shop.toys.some((t) => t.id === id)) {
    return 'owned';
  }
  return usable(s, now) < PRICE[id] ? 'short' : null;
}

/** 買う。食べものは お弁当箱へ、乗りものは へや の空いている場所へ。買えないときは そのまま返す */
export function buy(s: GameState, id: ItemId, now: Date): GameState {
  if (buyBlock(s, id, now) !== null) return s;
  const shop = getShop(s);
  const spent = shop.spent + PRICE[id];
  if (isFood(id)) return { ...s, shop: { ...shop, spent, box: shop.box.concat(id) } };
  let place = 0;
  while (shop.toys.some((t) => t.place === place)) place++;
  return { ...s, shop: { ...shop, spent, toys: shop.toys.concat({ id, place: place < PLACES ? place : null }) } };
}

/** いただきます：いっぱいになった お弁当箱を 空にして、できた お弁当の数を増やす */
export function eatBento(s: GameState): GameState {
  const shop = getShop(s);
  if (shop.box.length < BOX_SIZE) return s;
  return { ...s, shop: { ...shop, box: [], bentos: shop.bentos + 1 } };
}

/** 乗りものを置く（null は しまう）。もう何かあれば 入れかえる */
export function placeToy(s: GameState, id: ToyId, place: number | null): GameState {
  const shop = getShop(s);
  const toy = shop.toys.filter((t) => t.id === id)[0];
  if (!toy || (place !== null && (place < 0 || place >= PLACES))) return s;
  const toys = shop.toys.map((t) => {
    if (t.id === id) return { ...t, place };
    if (place !== null && t.place === place) return { ...t, place: toy.place };
    return t;
  });
  return { ...s, shop: { ...shop, toys } };
}

const isCount = (v: unknown): v is number => typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v;

/** 保存してあった おみせの記録を読む。形が違えば undefined（作り直す）、知らない品物は外す */
export function readShop(v: unknown): ShopState | undefined {
  if (typeof v !== 'object' || v === null) return undefined;
  const o = v as Record<string, unknown>;
  if (!isCount(o.spent) || !isCount(o.bentos) || !Array.isArray(o.box) || !Array.isArray(o.toys)) return undefined;
  const toys: OwnedToy[] = [];
  o.toys.forEach((raw: unknown) => {
    if (typeof raw !== 'object' || raw === null) return;
    const t = raw as { id: ToyId; place: unknown };
    if (TOYS.indexOf(t.id) === -1 || toys.some((x) => x.id === t.id)) return;
    const p = t.place;
    const ok = isCount(p) && p < PLACES && !toys.some((x) => x.place === p);
    toys.push({ id: t.id, place: ok ? (p as number) : null });
  });
  return {
    spent: o.spent,
    bentos: o.bentos,
    box: (o.box as FoodId[]).filter((id) => FOODS.indexOf(id) !== -1).slice(0, BOX_SIZE),
    toys,
  };
}
