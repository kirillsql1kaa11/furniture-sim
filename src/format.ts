import { DAY_LENGTH, ITEMS } from './sim/data';
import type { ItemId, RecipeDef } from './sim/types';

export function formatMoney(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

export function formatClock(dayTime: number): string {
  const minutesOfDay = Math.floor((dayTime / DAY_LENGTH) * 12 * 60);
  const hours = 8 + Math.floor(minutesOfDay / 60);
  const minutes = minutesOfDay % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function plural(count: number, one: string, few: string, many: string): string {
  const tens = Math.abs(count) % 100;
  const ones = tens % 10;
  if (tens > 10 && tens < 20) return many;
  if (ones === 1) return one;
  if (ones >= 2 && ones <= 4) return few;
  return many;
}

export function formatTrend(factor: number): string {
  const percent = Math.round((factor - 1) * 100);
  if (percent > 0) return `+${percent}%`;
  return `${percent}%`;
}

export function itemList(counts: Partial<Record<ItemId, number>>): string {
  return Object.entries(counts)
    .filter(([, count]) => (count ?? 0) > 0)
    .map(([id, count]) => `${ITEMS[id as ItemId].name} ×${count}`)
    .join(' + ');
}

export function recipeOutputs(recipe: RecipeDef): string {
  const primary = `${ITEMS[recipe.output].name} ×${recipe.outputAmount}`;
  const extras = itemList(recipe.extraOutputs ?? {});
  if (!extras) return primary;
  return `${primary} + ${extras}`;
}

export function recipeSummary(recipe: RecipeDef): string {
  return `${itemList(recipe.inputs)} → ${recipeOutputs(recipe)} · ${recipe.seconds} с`;
}
