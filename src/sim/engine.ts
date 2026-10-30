import {
  ACHIEVEMENTS,
  ACHIEVEMENT_BY_ID,
  BUFFER_LIMIT,
  CREDIT_DISCOUNT,
  CREDIT_DISCOUNT_MAX,
  DAY_LENGTH,
  DEMAND_ROTATION,
  EXTRACT_SECONDS,
  FEATURED_BONUS,
  ITEMS,
  ITEM_ORDER,
  LOAN_LIMIT,
  LOAN_MIN_RATE,
  LOAN_RATE_TIERS,
  MACHINES,
  MAX_LEVEL,
  NODE_H,
  NODE_W,
  RECIPES,
  RENT,
  SAVE_VERSION,
  SINK_POSITIONS,
  SLOT_COST,
  SLOT_COST_GROWTH,
  SLOT_STEP,
  SPLIT_SECONDS,
  START_INVENTORY,
  START_MONEY,
  START_SLOTS,
  TECHS,
  UPGRADE_COST,
  WAREHOUSE_COST,
  WAREHOUSE_COST_STEP,
  WAREHOUSE_LIMIT,
  XP_THRESHOLDS,
} from './data';
import type {
  GameState,
  ItemId,
  LogKind,
  MachineState,
  MachineType,
  MissingInput,
  Point,
  PriceState,
  RecipeDef,
  RecipeId,
  TechId,
  WarehouseState,
} from './types';

const MIN_FACTOR = 0.45;
const MAX_FACTOR = 1.6;
const SELL_IMPACT = 0.6;
const DAILY_REVERT = 0.25;
const MAX_HISTORY = 30;
const MAX_LOG = 80;
const WORLD_LIMIT = 10000;

function clampFactor(factor: number): number {
  return Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, factor));
}

function clone(state: GameState): GameState {
  return structuredClone(state);
}

function addLog(state: GameState, text: string, kind: LogKind, day = state.day): void {
  state.log.unshift({ id: state.logSeq, day, text, kind });
  state.logSeq += 1;
  if (state.log.length > MAX_LOG) {
    state.log.length = MAX_LOG;
  }
}

export function bufferTotal(buffer: Partial<Record<ItemId, number>>): number {
  let total = 0;
  for (const value of Object.values(buffer)) {
    total += value ?? 0;
  }
  return total;
}

export function warehouseStockTotal(warehouse: WarehouseState): number {
  return bufferTotal(warehouse.stock);
}

export function totalStock(state: GameState): Partial<Record<ItemId, number>> {
  const totals: Partial<Record<ItemId, number>> = {};
  for (const warehouse of state.warehouses) {
    for (const [key, value] of Object.entries(warehouse.stock)) {
      const id = key as ItemId;
      totals[id] = (totals[id] ?? 0) + (value ?? 0);
    }
  }
  return totals;
}

export function stockOf(state: GameState, id: ItemId): number {
  let total = 0;
  for (const warehouse of state.warehouses) {
    total += warehouse.stock[id] ?? 0;
  }
  return total;
}

function takeFromWarehouse(warehouse: WarehouseState, id: ItemId, amount: number): number {
  const have = warehouse.stock[id] ?? 0;
  const taken = Math.min(have, amount);
  if (taken <= 0) return 0;
  const left = have - taken;
  if (left > 0) {
    warehouse.stock[id] = left;
  } else {
    delete warehouse.stock[id];
  }
  return taken;
}

function addToWarehouse(warehouse: WarehouseState, id: ItemId, amount: number): void {
  warehouse.stock[id] = (warehouse.stock[id] ?? 0) + amount;
}

function sourceWarehouses(state: GameState, source: string): WarehouseState[] {
  if (source === 'any') return state.warehouses;
  const warehouse = state.warehouses.find((entry) => entry.id === source);
  return warehouse ? [warehouse] : [];
}

function fallbackWarehouse(state: GameState): WarehouseState | undefined {
  return state.warehouses[0];
}

function availableFromWarehouses(state: GameState, source: string, id: ItemId): number {
  let total = 0;
  for (const warehouse of sourceWarehouses(state, source)) {
    total += warehouse.stock[id] ?? 0;
  }
  return total;
}

export function machineSpeed(level: number): number {
  const safe = Math.min(MAX_LEVEL, Math.max(1, level));
  return 1 + (safe - 1) * 0.25;
}

export function extractorYield(level: number): number {
  const safe = Math.min(MAX_LEVEL, Math.max(1, level));
  return 2 ** (safe - 1);
}

export function upgradeCost(level: number): number {
  return UPGRADE_COST * Math.max(1, level);
}

export function xpNeeded(level: number): number | null {
  if (level >= MAX_LEVEL) return null;
  return XP_THRESHOLDS[Math.max(1, level)] ?? null;
}

export function slotExpandCost(state: GameState): number {
  return Math.round(SLOT_COST * SLOT_COST_GROWTH ** state.slotPurchases);
}

export function warehouseCost(state: GameState): number {
  return WAREHOUSE_COST + WAREHOUSE_COST_STEP * Math.max(0, state.warehouses.length - 1);
}

export function baseLoanRate(debt: number): number {
  if (debt <= 0) return LOAN_MIN_RATE;
  for (const tier of LOAN_RATE_TIERS) {
    if (debt <= tier.upTo) return tier.rate;
  }
  return LOAN_RATE_TIERS[LOAN_RATE_TIERS.length - 1].rate;
}

export function loanRate(debt: number, repaidLoans: number): number {
  if (debt <= 0) return LOAN_MIN_RATE;
  const discount = Math.min(CREDIT_DISCOUNT_MAX, Math.max(0, repaidLoans) * CREDIT_DISCOUNT);
  return Math.max(LOAN_MIN_RATE, baseLoanRate(debt) - discount);
}

export function isTechResearched(state: GameState, tech: TechId): boolean {
  return state.researched.includes(tech);
}

export function isMachineUnlocked(state: GameState, type: MachineType): boolean {
  const tech = MACHINES[type].tech;
  return !tech || isTechResearched(state, tech);
}

export function isSplitter(machine: MachineState): boolean {
  return Boolean(MACHINES[machine.type].splitter);
}

export function isRecipeUnlocked(state: GameState, id: RecipeId): boolean {
  const tech = RECIPES[id].tech;
  return !tech || isTechResearched(state, tech);
}

function techEffects(state: GameState, key: 'price' | 'copyDiscount' | 'splitSpeed'): number {
  let total = 0;
  for (const id of state.researched) {
    total += TECHS[id].effects?.[key] ?? 0;
  }
  return total;
}

export function copyDiscount(state: GameState): number {
  return techEffects(state, 'copyDiscount');
}

export function splitterRate(state: GameState): number {
  return 1 + techEffects(state, 'splitSpeed');
}

export function priceBonus(state: GameState): number {
  let bonus = state.researched.includes('marketing') ? 0.1 : 0;
  bonus += techEffects(state, 'price');
  for (const def of ACHIEVEMENTS) {
    if (def.effect?.price && state.achievements.includes(def.id)) bonus += def.effect.price;
  }
  return bonus;
}

export function speedBonus(state: GameState): number {
  let bonus = state.researched.includes('lean') ? 0.1 : 0;
  for (const def of ACHIEVEMENTS) {
    if (def.effect?.speed && state.achievements.includes(def.id)) bonus += def.effect.speed;
  }
  return bonus;
}

export function researchDiscount(state: GameState): number {
  let discount = 0;
  for (const def of ACHIEVEMENTS) {
    if (def.effect?.research && state.achievements.includes(def.id)) discount += def.effect.research;
  }
  return Math.min(0.5, discount);
}

export function techCost(state: GameState, tech: TechId): number {
  return Math.max(1, Math.round(TECHS[tech].cost * (1 - researchDiscount(state))));
}

export function createInitialState(): GameState {
  const prices = {} as Record<ItemId, PriceState>;
  const history = {} as Record<ItemId, number[]>;
  for (const id of ITEM_ORDER) {
    prices[id] = { factor: 1 };
    history[id] = [];
  }

  const state: GameState = {
    version: SAVE_VERSION,
    status: 'running',
    money: START_MONEY,
    day: 1,
    dayTime: 0,
    debt: 0,
    featuredItem: DEMAND_ROTATION[0],
    warehouses: [
      {
        id: 'w1',
        position: { ...SINK_POSITIONS.warehouse },
        stock: { ...START_INVENTORY },
      },
    ],
    machines: [
      {
        id: 'm1',
        type: 'logger',
        recipeId: null,
        enabled: true,
        progress: 0,
        level: 1,
        xp: 0,
        position: { x: 24, y: 24 },
        outputTarget: 'm2',
        byproductTarget: 'w1',
        inputSource: 'any',
        buffer: {},
      },
      {
        id: 'm2',
        type: 'sawmill',
        recipeId: 'planks',
        enabled: true,
        progress: 0,
        level: 1,
        xp: 0,
        position: { x: 254, y: 24 },
        outputTarget: 'm3',
        byproductTarget: 'w1',
        inputSource: 'any',
        buffer: {},
      },
      {
        id: 'm3',
        type: 'planer',
        recipeId: 'blanks',
        enabled: true,
        progress: 0,
        level: 1,
        xp: 0,
        position: { x: 24, y: 168 },
        outputTarget: 'm4',
        byproductTarget: 'w1',
        inputSource: 'any',
        buffer: {},
      },
      {
        id: 'm4',
        type: 'workbench',
        recipeId: 'stool',
        enabled: true,
        progress: 0,
        level: 1,
        xp: 0,
        position: { x: 254, y: 168 },
        outputTarget: 'market',
        byproductTarget: 'w1',
        inputSource: 'any',
        buffer: {},
      },
    ],
    prices,
    history,
    log: [],
    logSeq: 0,
    nextMachineId: 5,
    nextWarehouseId: 2,
    slotLimit: START_SLOTS,
    slotPurchases: 0,
    researched: [],
    achievements: [],
    claimed: [],
    repaidLoans: 0,
    metrics: {
      produced: 0,
      revenue: 0,
      sold: 0,
      built: 0,
      researched: 0,
      copied: 0,
      demolished: 0,
      builtTypes: ['logger', 'sawmill', 'planer', 'workbench'],
      maxMoney: START_MONEY,
      byItem: {},
    },
    stats: { revenue: 0, spent: 0 },
  };
  addLog(state, 'Смена открыта. Добыча уже подключена к цепочке.', 'info');
  return state;
}

export function sellPrice(state: GameState, id: ItemId): number {
  const demand = id === state.featuredItem ? FEATURED_BONUS : 1;
  return Math.max(1, Math.round(ITEMS[id].basePrice * state.prices[id].factor * demand * (1 + priceBonus(state))));
}

export function missingInputs(state: GameState, machine: MachineState, recipe: RecipeDef): MissingInput[] {
  const missing: MissingInput[] = [];
  for (const [key, need] of Object.entries(recipe.inputs)) {
    const id = key as ItemId;
    const required = need ?? 0;
    const have = (machine.buffer[id] ?? 0) + availableFromWarehouses(state, machine.inputSource, id);
    if (have < required) {
      missing.push({ id, need: required, have });
    }
  }
  return missing;
}

function consumeInputs(state: GameState, machine: MachineState, recipe: RecipeDef): void {
  for (const [key, need] of Object.entries(recipe.inputs)) {
    const id = key as ItemId;
    let required = need ?? 0;

    const buffered = machine.buffer[id] ?? 0;
    if (buffered > 0) {
      const fromBuffer = Math.min(buffered, required);
      const left = buffered - fromBuffer;
      if (left > 0) {
        machine.buffer[id] = left;
      } else {
        delete machine.buffer[id];
      }
      required -= fromBuffer;
    }

    if (required > 0) {
      for (const warehouse of sourceWarehouses(state, machine.inputSource)) {
        if (required <= 0) break;
        required -= takeFromWarehouse(warehouse, id, required);
      }
    }
  }
}

export function checkAchievements(state: GameState): void {
  state.metrics.maxMoney = Math.max(state.metrics.maxMoney, state.money);
  for (const def of ACHIEVEMENTS) {
    if (state.achievements.includes(def.id)) continue;
    if (def.progress(state) < def.target) continue;
    state.achievements.push(def.id);
    addLog(state, `Достижение «${def.name}»: ${def.bonus}`, 'money');
  }
  state.metrics.maxMoney = Math.max(state.metrics.maxMoney, state.money);
}

export function pendingRewards(state: GameState): number {
  let total = 0;
  for (const id of state.achievements) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (def.reward && !state.claimed.includes(id)) total += def.reward;
  }
  return total;
}

export function claimRewards(state: GameState): GameState {
  if (state.status !== 'running') return state;
  const total = pendingRewards(state);
  if (total <= 0) return state;
  const next = clone(state);
  for (const id of next.achievements) {
    if (!next.claimed.includes(id)) next.claimed.push(id);
  }
  next.money += total;
  next.stats.revenue += total;
  addLog(next, `Получены награды достижений: ${total} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function sell(state: GameState, id: ItemId, qty: number): GameState {
  const def = ITEMS[id];
  const amount = Math.floor(qty);
  if (state.status !== 'running' || amount <= 0) return state;
  if (stockOf(state, id) < amount) return state;

  let remaining = amount;
  const next = clone(state);
  for (const warehouse of next.warehouses) {
    if (remaining <= 0) break;
    remaining -= takeFromWarehouse(warehouse, id, remaining);
  }

  const revenue = sellPrice(state, id) * amount;
  next.money += revenue;
  next.prices[id].factor = clampFactor(next.prices[id].factor - (amount / def.marketSize) * SELL_IMPACT);
  next.stats.revenue += revenue;
  next.metrics.revenue += revenue;
  next.metrics.sold += amount;
  addLog(next, `Продано: ${def.name} ×${amount} за ${revenue} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function toggleMachine(state: GameState, machineId: string): GameState {
  if (state.status !== 'running') return state;
  if (!state.machines.some((machine) => machine.id === machineId)) return state;
  const next = clone(state);
  const machine = next.machines.find((item) => item.id === machineId);
  if (!machine) return state;
  machine.enabled = !machine.enabled;
  return next;
}

export function setRecipe(state: GameState, machineId: string, recipeId: RecipeId): GameState {
  if (state.status !== 'running') return state;
  const recipe = RECIPES[recipeId];
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || !recipe || machine.type !== recipe.machine || machine.progress > 0) return state;
  if (!isRecipeUnlocked(state, recipeId)) return state;
  const next = clone(state);
  const target = next.machines.find((item) => item.id === machineId);
  if (!target) return state;
  target.recipeId = recipeId;
  return next;
}

export function setInputSource(state: GameState, machineId: string, source: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || machine.inputSource === source) return state;
  const valid = source === 'any' || state.warehouses.some((warehouse) => warehouse.id === source);
  if (!valid) return state;
  const next = clone(state);
  const target = next.machines.find((item) => item.id === machineId);
  if (!target) return state;
  target.inputSource = source;
  return next;
}

export function setOutputTarget(state: GameState, machineId: string, target: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || machine.outputTarget === target) return state;
  const valid =
    target === 'market' ||
    state.warehouses.some((warehouse) => warehouse.id === target) ||
    state.machines.some((item) => item.id === target && item.id !== machineId);
  if (!valid) return state;

  const next = clone(state);
  const source = next.machines.find((item) => item.id === machineId);
  if (!source) return state;
  source.outputTarget = target;
  return next;
}

export function setByproductTarget(state: GameState, machineId: string, target: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || machine.byproductTarget === target) return state;
  const valid =
    target === 'market' ||
    state.warehouses.some((warehouse) => warehouse.id === target) ||
    state.machines.some((item) => item.id === target && item.id !== machineId);
  if (!valid) return state;

  const next = clone(state);
  const source = next.machines.find((item) => item.id === machineId);
  if (!source) return state;
  source.byproductTarget = target;
  return next;
}

export function setSplitTarget(state: GameState, machineId: string, slot: 0 | 1, target: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || !isSplitter(machine)) return state;
  if (machine.splitTargets?.[slot] === target) return state;
  const valid =
    target === 'market' ||
    state.warehouses.some((warehouse) => warehouse.id === target) ||
    state.machines.some(
      (item) => item.id === target && item.id !== machineId && !isSplitter(item),
    );
  if (!valid) return state;

  const next = clone(state);
  const source = next.machines.find((item) => item.id === machineId);
  if (!source) return state;
  const fallback = next.warehouses[0]?.id ?? 'market';
  const targets: [string, string] = source.splitTargets
    ? [source.splitTargets[0], source.splitTargets[1]]
    : [fallback, fallback];
  targets[slot] = target;
  source.splitTargets = targets;
  source.splitCursor = source.splitCursor ?? 0;
  return next;
}

export function moveMachine(state: GameState, machineId: string, position: Point): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine) return state;
  const x = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.x)));
  const y = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.y)));
  if (machine.position.x === x && machine.position.y === y) return state;
  const next = clone(state);
  const target = next.machines.find((item) => item.id === machineId);
  if (!target) return state;
  target.position = { x, y };
  return next;
}

export function moveMachines(
  state: GameState,
  updates: { id: string; position: Point }[],
): GameState {
  if (state.status !== 'running' || updates.length === 0) return state;
  const next = clone(state);
  let changed = false;
  for (const update of updates) {
    const target = next.machines.find((item) => item.id === update.id);
    if (!target) continue;
    const x = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, update.position.x)));
    const y = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, update.position.y)));
    if (target.position.x === x && target.position.y === y) continue;
    target.position = { x, y };
    changed = true;
  }
  return changed ? next : state;
}

export function moveWarehouse(state: GameState, warehouseId: string, position: Point): GameState {
  if (state.status !== 'running') return state;
  const warehouse = state.warehouses.find((item) => item.id === warehouseId);
  if (!warehouse) return state;
  const x = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.x)));
  const y = Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.y)));
  if (warehouse.position.x === x && warehouse.position.y === y) return state;
  const next = clone(state);
  const target = next.warehouses.find((item) => item.id === warehouseId);
  if (!target) return state;
  target.position = { x, y };
  return next;
}

export function findFreePosition(state: GameState): Point {
  const occupied = [
    ...state.machines.map((machine) => machine.position),
    ...state.warehouses.map((warehouse) => warehouse.position),
    SINK_POSITIONS.market,
  ];
  const free = (candidate: Point) =>
    occupied.every(
      (point) =>
        Math.abs(point.x - candidate.x) >= NODE_W + 24 || Math.abs(point.y - candidate.y) >= NODE_H + 24,
    );
  for (let index = 0; index < 600; index += 1) {
    const candidate = {
      x: 24 + (index % 8) * (NODE_W + 30),
      y: 24 + Math.floor(index / 8) * (NODE_H + 52),
    };
    if (free(candidate)) return candidate;
  }
  return { x: 24, y: 24 + 8 * (NODE_H + 52) };
}

export function buildMachine(state: GameState, type: MachineType, position: Point): GameState {
  if (state.status !== 'running') return state;
  if (state.machines.length >= state.slotLimit) return state;
  const def = MACHINES[type];
  if (!isMachineUnlocked(state, type)) return state;
  if (state.money < def.cost) return state;
  const next = clone(state);
  next.money -= def.cost;
  next.stats.spent += def.cost;
  next.metrics.built += 1;
  if (!next.metrics.builtTypes.includes(type)) next.metrics.builtTypes.push(type);
  const recipeId = def.recipes.find((id) => isRecipeUnlocked(next, id)) ?? def.recipes[0] ?? null;
  const defaultTarget = next.warehouses[0]?.id ?? 'market';
  next.machines.push({
    id: `m${next.nextMachineId}`,
    type,
    recipeId,
    enabled: true,
    progress: 0,
    level: 1,
    xp: 0,
    position: {
      x: Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.x))),
      y: Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.y))),
    },
    outputTarget: defaultTarget,
    byproductTarget: defaultTarget,
    inputSource: 'any',
    splitTargets: def.splitter ? [defaultTarget, defaultTarget] : undefined,
    splitCursor: def.splitter ? 0 : undefined,
    buffer: {},
  });
  next.nextMachineId += 1;
  addLog(next, `Построено: ${def.name} за ${def.cost} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function buildWarehouse(state: GameState, position: Point): GameState {
  if (state.status !== 'running') return state;
  if (state.warehouses.length >= WAREHOUSE_LIMIT) return state;
  const cost = warehouseCost(state);
  if (state.money < cost) return state;
  const next = clone(state);
  next.money -= cost;
  next.stats.spent += cost;
  next.warehouses.push({
    id: `w${next.nextWarehouseId}`,
    position: {
      x: Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.x))),
      y: Math.round(Math.min(WORLD_LIMIT, Math.max(-WORLD_LIMIT, position.y))),
    },
    stock: {},
  });
  next.nextWarehouseId += 1;
  addLog(next, `Построен склад за ${cost} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function expandSlots(state: GameState): GameState {
  if (state.status !== 'running') return state;
  const cost = slotExpandCost(state);
  if (state.money < cost) return state;
  const next = clone(state);
  next.money -= cost;
  next.stats.spent += cost;
  next.slotLimit += SLOT_STEP;
  next.slotPurchases += 1;
  addLog(next, `Лимит зданий увеличен до ${next.slotLimit} за ${cost} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function copyCost(state: GameState, ids: string[]): number {
  let total = 0;
  for (const id of new Set(ids)) {
    const machine = state.machines.find((item) => item.id === id);
    if (machine) total += MACHINES[machine.type].cost;
  }
  return Math.max(1, Math.round(total * (1 - copyDiscount(state))));
}

export interface CopyResult {
  state: GameState;
  ids: string[];
  cost: number;
}

function groupOffset(state: GameState, sources: MachineState[]): Point | null {
  const minX = Math.min(...sources.map((machine) => machine.position.x));
  const maxX = Math.max(...sources.map((machine) => machine.position.x));
  const minY = Math.min(...sources.map((machine) => machine.position.y));
  const maxY = Math.max(...sources.map((machine) => machine.position.y));
  const width = maxX - minX + NODE_W;
  const height = maxY - minY + NODE_H;
  const occupied = [
    ...state.machines.map((machine) => machine.position),
    ...state.warehouses.map((warehouse) => warehouse.position),
    SINK_POSITIONS.market,
  ];
  const fits = (dx: number, dy: number): boolean =>
    sources.every((machine) => {
      const point = { x: machine.position.x + dx, y: machine.position.y + dy };
      return occupied.every(
        (entry) =>
          Math.abs(entry.x - point.x) >= NODE_W + 24 || Math.abs(entry.y - point.y) >= NODE_H + 24,
      );
    });

  for (let row = 1; row <= 8; row += 1) {
    const dy = Math.round(row * (height + 50));
    if (fits(0, dy)) return { x: 0, y: dy };
  }
  for (let col = 1; col <= 10; col += 1) {
    const dx = Math.round(col * (width + 60));
    if (fits(dx, 0)) return { x: dx, y: 0 };
  }
  return null;
}

export function copyMachines(state: GameState, ids: string[]): CopyResult | null {
  if (state.status !== 'running') return null;
  const unique = [...new Set(ids)];
  const sources = unique
    .map((id) => state.machines.find((machine) => machine.id === id))
    .filter((machine): machine is MachineState => Boolean(machine));
  if (sources.length === 0 || sources.length !== unique.length) return null;
  if (state.machines.length + sources.length > state.slotLimit) return null;
  const cost = copyCost(state, unique);
  if (state.money < cost) return null;
  const offset = groupOffset(state, sources);
  if (!offset) return null;

  const next = clone(state);
  const map = new Map<string, string>();
  const created: string[] = [];
  let counter = next.nextMachineId;
  for (const source of sources) {
    const id = `m${counter}`;
    counter += 1;
    map.set(source.id, id);
    created.push(id);
  }
  const remap = (target: string): string => map.get(target) ?? target;

  for (const source of sources) {
    const id = map.get(source.id);
    if (!id) continue;
    next.machines.push({
      id,
      type: source.type,
      recipeId: source.recipeId,
      enabled: source.enabled,
      progress: 0,
      level: 1,
      xp: 0,
      position: { x: source.position.x + offset.x, y: source.position.y + offset.y },
      outputTarget: remap(source.outputTarget),
      byproductTarget: remap(source.byproductTarget),
      inputSource: source.inputSource,
      splitTargets: source.splitTargets
        ? [remap(source.splitTargets[0]), remap(source.splitTargets[1])]
        : undefined,
      splitCursor: 0,
      buffer: {},
    });
  }

  next.nextMachineId = counter;
  next.money -= cost;
  next.stats.spent += cost;
  next.metrics.built += sources.length;
  next.metrics.copied += sources.length;
  for (const source of sources) {
    if (!next.metrics.builtTypes.includes(source.type)) next.metrics.builtTypes.push(source.type);
  }
  addLog(next, `Скопировано: ${sources.length} зданий за ${cost} ₽`, 'money');
  checkAchievements(next);
  return { state: next, ids: created, cost };
}

export interface DemolishResult {
  state: GameState;
  removed: number;
  refund: number;
}

export function demolishValue(state: GameState, ids: string[]): number {
  let total = 0;
  for (const id of new Set(ids)) {
    const machine = state.machines.find((item) => item.id === id);
    if (machine) total += Math.floor(MACHINES[machine.type].cost / 2);
  }
  return total;
}

export function demolishMachines(state: GameState, ids: string[]): DemolishResult | null {
  if (state.status !== 'running') return null;
  const unique = [...new Set(ids)];
  const sources = unique
    .map((id) => state.machines.find((machine) => machine.id === id))
    .filter((machine): machine is MachineState => Boolean(machine));
  if (sources.length === 0 || sources.length !== unique.length) return null;

  const removedIds = new Set(sources.map((machine) => machine.id));
  const refund = demolishValue(state, unique);
  const next = clone(state);
  const fallback = next.warehouses[0]?.id ?? 'market';
  next.machines = next.machines.filter((machine) => !removedIds.has(machine.id));
  for (const machine of next.machines) {
    if (removedIds.has(machine.outputTarget)) machine.outputTarget = fallback;
    if (removedIds.has(machine.byproductTarget)) machine.byproductTarget = fallback;
    if (machine.splitTargets) {
      machine.splitTargets = machine.splitTargets.map((target) =>
        removedIds.has(target) ? fallback : target,
      ) as [string, string];
    }
  }
  next.money += refund;
  next.stats.revenue += refund;
  next.metrics.demolished += sources.length;
  addLog(next, `Разобрано: ${sources.length} зданий, возврат ${refund} ₽`, 'money');
  checkAchievements(next);
  return { state: next, removed: sources.length, refund };
}

export function upgradeMachine(state: GameState, machineId: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || machine.level >= MAX_LEVEL) return state;
  const need = xpNeeded(machine.level);
  const cost = upgradeCost(machine.level);
  if (need !== null && machine.xp < need) return state;
  if (state.money < cost) return state;
  const next = clone(state);
  const target = next.machines.find((item) => item.id === machineId);
  if (!target) return state;
  next.money -= cost;
  next.stats.spent += cost;
  target.level += 1;
  addLog(
    next,
    `${MACHINES[target.type].name} улучшен до ур. ${target.level} за ${cost} ₽ (опыт ${target.xp})`,
    'money',
  );
  checkAchievements(next);
  return next;
}

export function clearBuffer(state: GameState, machineId: string): GameState {
  if (state.status !== 'running') return state;
  const machine = state.machines.find((item) => item.id === machineId);
  if (!machine || bufferTotal(machine.buffer) === 0) return state;
  const next = clone(state);
  const target = next.machines.find((item) => item.id === machineId);
  if (!target) return state;
  const destination = isSplitter(target)
    ? next.warehouses.find(
        (warehouse) =>
          warehouse.id === target.splitTargets?.[0] || warehouse.id === target.splitTargets?.[1],
      ) ?? fallbackWarehouse(next)
    : next.warehouses.find((warehouse) => warehouse.id === target.outputTarget) ??
      next.warehouses.find((warehouse) => warehouse.id === target.inputSource) ??
      fallbackWarehouse(next);
  if (!destination) return state;
  for (const [key, count] of Object.entries(target.buffer)) {
    addToWarehouse(destination, key as ItemId, count ?? 0);
  }
  target.buffer = {};
  addLog(next, `Буфер ${MACHINES[target.type].name} отправлен на склад`, 'info');
  return next;
}

export function takeLoan(state: GameState, amount: number): GameState {
  if (state.status !== 'running') return state;
  const value = Math.floor(amount);
  if (value <= 0) return state;
  if (state.debt + value > LOAN_LIMIT) return state;
  const next = clone(state);
  next.money += value;
  next.debt += value;
  addLog(next, `Кредит: +${value} ₽. Долг ${next.debt} ₽`, 'money');
  checkAchievements(next);
  return next;
}

export function repayLoan(state: GameState, amount: number): GameState {
  if (state.status !== 'running' || state.debt <= 0 || state.money <= 0) return state;
  const value = Math.min(Math.floor(amount), state.debt, Math.floor(state.money));
  if (value <= 0) return state;
  const next = clone(state);
  next.money -= value;
  next.debt -= value;
  next.stats.spent += value;
  if (next.debt === 0) {
    next.repaidLoans += 1;
    addLog(next, `Кредит закрыт. История улучшена: ставка −${Math.min(10, next.repaidLoans)}%`, 'money');
  } else {
    addLog(next, `Погашено по кредиту: ${value} ₽. Осталось ${next.debt} ₽`, 'money');
  }
  checkAchievements(next);
  return next;
}

export function researchTech(state: GameState, tech: TechId): GameState {
  if (state.status !== 'running') return state;
  if (state.researched.includes(tech)) return state;
  const def = TECHS[tech];
  if (!def.requires.every((required) => state.researched.includes(required))) return state;
  const cost = techCost(state, tech);
  if (state.money < cost) return state;
  const next = clone(state);
  next.money -= cost;
  next.stats.spent += cost;
  next.researched.push(tech);
  next.metrics.researched += 1;
  addLog(next, `Исследовано: ${def.name} за ${cost} ₽`, 'money');
  checkAchievements(next);
  return next;
}

function routeInto(
  state: GameState,
  sourceId: string,
  item: ItemId,
  amount: number,
  target: string,
): boolean {
  if (amount <= 0) return false;

  if (target === 'market') {
    const revenue = sellPrice(state, item) * amount;
    state.money += revenue;
    state.stats.revenue += revenue;
    state.metrics.revenue += revenue;
    state.metrics.sold += amount;
    state.prices[item].factor = clampFactor(state.prices[item].factor - (amount / ITEMS[item].marketSize) * SELL_IMPACT);
    return true;
  }

  const warehouse = state.warehouses.find((entry) => entry.id === target);
  if (warehouse) {
    addToWarehouse(warehouse, item, amount);
    return true;
  }

  const destination = state.machines.find((entry) => entry.id === target && entry.id !== sourceId);
  if (destination && bufferTotal(destination.buffer) + amount <= BUFFER_LIMIT) {
    destination.buffer[item] = (destination.buffer[item] ?? 0) + amount;
    return true;
  }

  return false;
}

function deliverOutput(
  state: GameState,
  machine: MachineState,
  item: ItemId,
  amount: number,
  target: string,
): void {
  if (amount <= 0) return;
  state.metrics.produced += amount;
  state.metrics.byItem[item] = (state.metrics.byItem[item] ?? 0) + amount;

  if (routeInto(state, machine.id, item, amount, target)) return;

  if (target !== 'market') {
    const warehouse = fallbackWarehouse(state);
    if (warehouse) addToWarehouse(warehouse, item, amount);
  }
}

function closeDay(state: GameState): void {
  const closingDay = state.day;
  const revenue = state.stats.revenue;
  const spent = state.stats.spent;

  for (const id of ITEM_ORDER) {
    const history = state.history[id];
    history.push(sellPrice(state, id));
    if (history.length > MAX_HISTORY) history.shift();
  }

  state.day += 1;
  state.money -= RENT;

  if (state.debt > 0) {
    const rate = loanRate(state.debt, state.repaidLoans);
    const interest = Math.ceil(state.debt * rate);
    if (state.money >= interest) {
      state.money -= interest;
      state.stats.spent += interest;
      addLog(
        state,
        `Проценты по кредиту ${interest} ₽ списаны из кассы (ставка ${Math.round(rate * 100)}%)`,
        'money',
        closingDay,
      );
    } else {
      state.debt += interest;
      addLog(
        state,
        `Проценты по кредиту: +${interest} ₽ (ставка ${Math.round(rate * 100)}%), долг ${state.debt} ₽`,
        'warn',
        closingDay,
      );
    }
  }

  for (const id of ITEM_ORDER) {
    const factor = state.prices[id].factor;
    state.prices[id].factor = clampFactor(factor + (1 - factor) * DAILY_REVERT);
  }

  state.featuredItem = DEMAND_ROTATION[(state.day - 1) % DEMAND_ROTATION.length];
  state.stats.revenue = 0;
  state.stats.spent = 0;

  addLog(state, `Спрос дня: ${ITEMS[state.featuredItem].name} +35%`, 'info');
  addLog(
    state,
    `День ${closingDay} закрыт: выручка ${revenue} ₽, расходы ${spent} ₽, аренда ${RENT} ₽`,
    'day',
    closingDay,
  );

  if (state.money < 0) {
    state.status = 'bankrupt';
    addLog(state, 'Деньги ушли в минус. Производство остановлено.', 'warn');
  }
  checkAchievements(state);
}

export function advance(state: GameState, dt: number): GameState {
  if (state.status !== 'running' || dt <= 0) return state;
  const next = clone(state);
  next.dayTime += dt;
  const globalSpeed = 1 + speedBonus(next);

  for (const machine of next.machines) {
    if (!machine.enabled) continue;
    const def = MACHINES[machine.type];

    if (def.category === 'extract' && def.extract) {
      machine.progress += dt * globalSpeed;
      if (machine.progress >= EXTRACT_SECONDS) {
        const cycles = Math.floor(machine.progress / EXTRACT_SECONDS);
        machine.progress -= cycles * EXTRACT_SECONDS;
        machine.xp += cycles;
        deliverOutput(next, machine, def.extract, extractorYield(machine.level) * cycles, machine.outputTarget);
      }
      continue;
    }

    if (def.splitter) {
      const fallback = next.warehouses[0]?.id ?? 'market';
      const targets = machine.splitTargets ?? [fallback, fallback];
      const interval = SPLIT_SECONDS / splitterRate(next);
      machine.splitTargets = targets;
      machine.splitCursor = machine.splitCursor ?? 0;
      machine.progress += dt * globalSpeed;
      while (machine.progress >= interval) {
        const entry = Object.entries(machine.buffer).find(([, count]) => (count ?? 0) > 0);
        if (!entry) {
          machine.progress = interval;
          break;
        }
        const [key, count] = entry;
        const item = key as ItemId;
        const cursor: 0 | 1 = (machine.splitCursor ?? 0) % 2 === 0 ? 0 : 1;
        const order: [0 | 1, 0 | 1] = cursor === 0 ? [0, 1] : [1, 0];
        let forwarded = false;
        for (const slot of order) {
          if (routeInto(next, machine.id, item, 1, targets[slot])) {
            const left = (count ?? 0) - 1;
            if (left > 0) machine.buffer[item] = left;
            else delete machine.buffer[item];
            machine.splitCursor = cursor === 0 ? 1 : 0;
            forwarded = true;
            break;
          }
        }
        if (!forwarded) {
          machine.progress = interval;
          break;
        }
        machine.progress -= interval;
      }
      continue;
    }

    if (!machine.recipeId) continue;
    const recipe = RECIPES[machine.recipeId];
    if (!recipe) continue;

    let remaining = dt * machineSpeed(machine.level) * globalSpeed;
    while (remaining > 0) {
      if (machine.progress === 0) {
        if (missingInputs(next, machine, recipe).length > 0) break;
        consumeInputs(next, machine, recipe);
      }
      const left = recipe.seconds - machine.progress;
      if (remaining < left) {
        machine.progress += remaining;
        remaining = 0;
        continue;
      }
      remaining -= left;
      machine.progress = 0;
      machine.xp += 1;
      deliverOutput(next, machine, recipe.output, recipe.outputAmount, machine.outputTarget);
      for (const [key, count] of Object.entries(recipe.extraOutputs ?? {})) {
        deliverOutput(next, machine, key as ItemId, count ?? 0, machine.byproductTarget);
      }
    }
  }

  next.metrics.maxMoney = Math.max(next.metrics.maxMoney, next.money);
  checkAchievements(next);

  while (next.dayTime >= DAY_LENGTH) {
    next.dayTime -= DAY_LENGTH;
    closeDay(next);
  }

  return next;
}
