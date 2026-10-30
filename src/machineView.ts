import { BUFFER_LIMIT, EXTRACT_SECONDS, ITEMS, MACHINES, RECIPES } from './sim/data';
import { bufferTotal, extractorYield, missingInputs } from './sim/engine';
import { recipeOutputs } from './format';
import type { GameState, MachineState, MachineType, RecipeDef } from './sim/types';

export const TONE_CLASS: Record<MachineType, string> = {
  logger: 'amber',
  mine: 'blue',
  quarry: 'violet',
  oilWell: 'rose',
  plantation: 'green',
  sandpit: 'amber',
  sawmill: 'amber',
  metalworks: 'blue',
  smelter: 'blue',
  planer: 'green',
  workbench: 'blue',
  loom: 'green',
  sewing: 'rose',
  paintMill: 'violet',
  furnace: 'rose',
  glassworks: 'blue',
  chemical: 'violet',
  paintShop: 'violet',
  upholsterer: 'rose',
  assembly: 'amber',
  splitter: 'violet',
};

export function recipeFor(machine: MachineState): RecipeDef | null {
  return machine.recipeId ? RECIPES[machine.recipeId] : null;
}

export function nodeStatus(machine: MachineState, state: GameState): string {
  if (!machine.enabled) return 'Пауза';
  const def = MACHINES[machine.type];
  if (def.splitter) return bufferTotal(machine.buffer) > 0 ? 'Распределяет' : 'Ждёт поставку';
  if (def.category === 'extract') return 'Добывает';
  const recipe = recipeFor(machine);
  if (!recipe) return 'Нет рецепта';
  if (machine.progress === 0 && missingInputs(state, machine, recipe).length > 0) return 'Ждёт материалы';
  return 'Работает';
}

export function nodeTone(machine: MachineState, state: GameState): string {
  if (!machine.enabled) return 'wait';
  const status = nodeStatus(machine, state);
  return status === 'Работает' || status === 'Добывает' || status === 'Распределяет' ? 'ok' : 'warn';
}

export function nodeLine(machine: MachineState): string {
  const def = MACHINES[machine.type];
  if (def.splitter) return 'Вход → 2 выхода · чередование';
  if (def.category === 'extract' && def.extract) {
    return `${ITEMS[def.extract].name} ×${extractorYield(machine.level)} · ${EXTRACT_SECONDS} с`;
  }
  const recipe = recipeFor(machine);
  return recipe ? recipeOutputs(recipe) : 'Нет рецепта';
}

export function nodeProgress(machine: MachineState): number {
  const def = MACHINES[machine.type];
  if (def.splitter) {
    return Math.min(100, (bufferTotal(machine.buffer) / BUFFER_LIMIT) * 100);
  }
  if (def.category === 'extract') {
    return Math.min(100, (machine.progress / EXTRACT_SECONDS) * 100);
  }
  const recipe = recipeFor(machine);
  return recipe ? Math.min(100, (machine.progress / recipe.seconds) * 100) : 0;
}
