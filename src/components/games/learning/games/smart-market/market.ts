import type { Difficulty } from '@/components/games/real/types';
import type { ArtId } from '@/components/games/learning/kit/art';
import { pick, randomInt } from '@/components/games/learning/kit/random';

export interface Product {
  id: string;
  name: string;
  art: ArtId;
  price: number;
}

export const PRODUCTS: readonly Product[] = [
  { id: 'apple', name: 'تفاحة', art: 'apple', price: 2 },
  { id: 'banana', name: 'موزة', art: 'banana', price: 1 },
  { id: 'milk', name: 'حليب', art: 'milk', price: 5 },
  { id: 'bread', name: 'خبز', art: 'bread', price: 3 },
  { id: 'orange', name: 'برتقالة', art: 'orange', price: 2 },
  { id: 'carrot', name: 'جزرة', art: 'carrot', price: 1 },
  { id: 'grapes', name: 'عنب', art: 'grapes', price: 4 },
  { id: 'cake', name: 'كعكة', art: 'cake', price: 6 },
  { id: 'corn', name: 'ذرة', art: 'corn', price: 3 },
  { id: 'lemon', name: 'ليمونة', art: 'lemon', price: 1 },
  { id: 'egg', name: 'بيضة', art: 'egg', price: 1 },
  { id: 'tomato', name: 'طماطم', art: 'tomato', price: 2 },
];

export const COINS: readonly number[] = [1, 2, 5, 10];

export interface ShoppingTask {
  /** Product id → quantity. */
  list: Record<string, number>;
  /** Hard: the note the child pays with (the change must be counted back). */
  note: number | null;
}

export function total(list: Readonly<Record<string, number>>): number {
  return Object.entries(list).reduce(
    (sum, [id, qty]) => sum + (PRODUCTS.find((p) => p.id === id)?.price ?? 0) * qty,
    0,
  );
}

export function sameCart(
  a: Readonly<Record<string, number>>,
  b: Readonly<Record<string, number>>,
): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => (a[key] ?? 0) === (b[key] ?? 0));
}

export function sum(values: readonly number[]): number {
  return values.reduce((s, v) => s + v, 0);
}

/** Age-appropriate shopping: totals within 10 (intermediate) or 20 with change (advanced). */
export function shoppingTasks(
  level: Difficulty,
  random: () => number = Math.random,
): ShoppingTask[] {
  const tasks: ShoppingTask[] = [];
  let guard = 0;
  while (tasks.length < 3 && guard < 200) {
    guard += 1;
    const items = pick(PRODUCTS, level === 'hard' ? 3 : 2, random);
    const list: Record<string, number> = {};
    items.forEach((item, i) => {
      list[item.id] = level === 'hard' && i === 0 ? randomInt(2, 3, random) : 1;
    });
    const cost = total(list);
    if (level !== 'hard' && cost <= 10) tasks.push({ list, note: null });
    if (level === 'hard' && cost < 20 && cost >= 8) tasks.push({ list, note: 20 });
  }
  return tasks;
}
