import { create } from 'zustand';
import {
  ACHIEVEMENT_BY_ID,
  DEMAND_ROTATION,
  ITEM_ORDER,
  MACHINES,
  SAVE_VERSION,
  SINK_POSITIONS,
  START_INVENTORY,
  START_SLOTS,
  TECHS,
  defaultMachinePosition,
} from './sim/data';
import {
  advance,
  buildMachine,
  buildWarehouse,
  claimRewards as claimEngine,
  clearBuffer,
  copyMachines as copySelected,
  createInitialState,
  demolishMachines as demolishSelected,
  expandSlots,
  moveMachine,
  moveMachines as moveSelected,
  moveWarehouse,
  repayLoan,
  researchTech,
  sell,
  setByproductTarget,
  setInputSource,
  setOutputTarget,
  setRecipe,
  setSplitTarget,
  takeLoan,
  toggleMachine,
  upgradeMachine,
} from './sim/engine';
import type { GameState, ItemId, MachineType, Point, RecipeId, TechId } from './sim/types';
import { playSound, setSoundEnabled, startMusic } from './sound';

const SAVE_KEY = 'furniture-sim-save-v1';
const SOUND_KEY = 'furniture-sim-sound';

function loadSound(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

const initialSound = loadSound();
setSoundEnabled(initialSound);

export type Speed = 1 | 2 | 4 | 8 | 16 | 64;

export type PanelId = 'shop' | 'warehouse' | 'market' | 'bank' | 'tech' | 'achievements' | 'log';

interface LegacySave extends Partial<GameState> {
  inventory?: Partial<Record<ItemId, number>>;
}

function normalizeSave(parsed: Partial<GameState>): GameState | null {
  const version = parsed.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== SAVE_VERSION) return null;
  const valid =
    typeof parsed.money === 'number' &&
    typeof parsed.day === 'number' &&
    typeof parsed.dayTime === 'number' &&
    typeof parsed.status === 'string' &&
    parsed.prices !== undefined &&
    parsed.history !== undefined &&
    Array.isArray(parsed.machines) &&
    Array.isArray(parsed.log);
  if (!valid) return null;

  const raw = parsed as LegacySave;
  const state = parsed as GameState;
  state.version = SAVE_VERSION;
  state.debt = typeof state.debt === 'number' ? state.debt : 0;
  state.featuredItem = state.featuredItem ?? DEMAND_ROTATION[0];
  state.logSeq = typeof state.logSeq === 'number' ? state.logSeq : state.log.length;
  state.nextMachineId = typeof state.nextMachineId === 'number' ? state.nextMachineId : state.machines.length + 1;
  state.stats = state.stats ?? { revenue: 0, spent: 0 };
  state.prices = state.prices ?? ({} as GameState['prices']);
  state.history = state.history ?? ({} as GameState['history']);

  const hadWarehouses = Array.isArray(state.warehouses) && state.warehouses.length > 0;
  if (!hadWarehouses) {
    const stock: Partial<Record<ItemId, number>> = {};
    if (raw.inventory) {
      for (const id of ITEM_ORDER) {
        const value = raw.inventory[id];
        if (typeof value === 'number' && value > 0) stock[id] = value;
      }
    } else {
      Object.assign(stock, START_INVENTORY);
    }
    state.warehouses = [
      {
        id: 'w1',
        position: { ...SINK_POSITIONS.warehouse },
        stock,
      },
    ];
  }

  const warehouseIds = new Set<string>();
  state.warehouses.forEach((warehouse, index) => {
    warehouse.id = typeof warehouse.id === 'string' && warehouse.id ? warehouse.id : `w${index + 1}`;
    if (warehouseIds.has(warehouse.id)) warehouse.id = `w${index + 1}`;
    warehouseIds.add(warehouse.id);
    if (!warehouse.position || typeof warehouse.position.x !== 'number' || typeof warehouse.position.y !== 'number') {
      warehouse.position = { ...SINK_POSITIONS.warehouse, x: SINK_POSITIONS.warehouse.x + index * 220 };
    }
    const stock: Partial<Record<ItemId, number>> = {};
    for (const id of ITEM_ORDER) {
      const value = warehouse.stock?.[id];
      if (typeof value === 'number' && value > 0) stock[id] = value;
    }
    warehouse.stock = stock;
  });

  state.nextWarehouseId =
    typeof state.nextWarehouseId === 'number'
      ? state.nextWarehouseId
      : Math.max(1, ...state.warehouses.map((warehouse) => Number(warehouse.id.replace(/\D/g, '')) || 0)) + 1;

  state.slotLimit =
    typeof state.slotLimit === 'number'
      ? Math.max(state.slotLimit, state.machines.length)
      : Math.max(START_SLOTS, state.machines.length);
  state.slotPurchases = typeof state.slotPurchases === 'number' ? state.slotPurchases : 0;
  state.repaidLoans = typeof state.repaidLoans === 'number' ? state.repaidLoans : 0;
  state.researched = Array.isArray(state.researched)
    ? state.researched.filter((tech): tech is TechId => tech in TECHS)
    : [];
  state.achievements = Array.isArray(state.achievements)
    ? state.achievements.filter((id) => id in ACHIEVEMENT_BY_ID)
    : [];
  state.claimed = Array.isArray(state.claimed)
    ? state.claimed.filter((id) => id in ACHIEVEMENT_BY_ID)
    : [];
  if (version < 5) {
    for (const id of state.achievements) {
      if (ACHIEVEMENT_BY_ID[id].reward && !state.claimed.includes(id)) state.claimed.push(id);
    }
  }

  const defaults = createInitialState().metrics;
  state.metrics = {
    ...defaults,
    ...(state.metrics ?? {}),
    byItem: { ...(state.metrics?.byItem ?? {}) },
    builtTypes: Array.isArray(state.metrics?.builtTypes)
      ? state.metrics.builtTypes.filter((type): type is MachineType => type in MACHINES)
      : [...defaults.builtTypes],
  };
  for (const machine of state.machines) {
    if (!state.metrics.builtTypes.includes(machine.type)) state.metrics.builtTypes.push(machine.type);
  }
  state.metrics.maxMoney = Math.max(state.money, state.metrics.maxMoney ?? 0);

  for (const id of ITEM_ORDER) {
    state.prices[id] = state.prices[id] ?? { factor: 1 };
    state.history[id] = state.history[id] ?? [];
  }

  state.machines.forEach((machine, index) => {
    machine.level = typeof machine.level === 'number' ? machine.level : 1;
    machine.xp = typeof machine.xp === 'number' ? machine.xp : 0;
    machine.buffer = machine.buffer ?? {};
    if (
      !machine.position ||
      typeof machine.position.x !== 'number' ||
      typeof machine.position.y !== 'number'
    ) {
      machine.position = defaultMachinePosition(index);
    }
    if (!machine.inputSource || (machine.inputSource !== 'any' && !warehouseIds.has(machine.inputSource))) {
      machine.inputSource = 'any';
    }
    const validTarget =
      machine.outputTarget === 'market' ||
      warehouseIds.has(machine.outputTarget) ||
      state.machines.some((entry) => entry.id === machine.outputTarget && entry.id !== machine.id);
    if (!validTarget) {
      machine.outputTarget = state.warehouses[0]?.id ?? 'market';
    }
    const validByproduct =
      machine.byproductTarget === 'market' ||
      warehouseIds.has(machine.byproductTarget) ||
      state.machines.some((entry) => entry.id === machine.byproductTarget && entry.id !== machine.id);
    if (!validByproduct) {
      machine.byproductTarget = state.warehouses[0]?.id ?? 'market';
    }
    if (MACHINES[machine.type]?.splitter) {
      const fallback = state.warehouses[0]?.id ?? 'market';
      const raw = Array.isArray(machine.splitTargets) ? machine.splitTargets : [];
      const resolved = ([0, 1] as const).map((slot) => {
        const candidate = raw[slot];
        const valid =
          candidate === 'market' ||
          (typeof candidate === 'string' && warehouseIds.has(candidate)) ||
          state.machines.some(
            (entry) =>
              entry.id === candidate && entry.id !== machine.id && !MACHINES[entry.type]?.splitter,
          );
        return valid ? candidate : fallback;
      });
      machine.splitTargets = [resolved[0], resolved[1]];
      machine.splitCursor = machine.splitCursor === 1 ? 1 : 0;
    }
  });

  if (version < 5) {
    state.log.unshift({
      id: state.logSeq,
      day: state.day,
      text: 'Обновление: награды достижений теперь забираются вручную, проценты по кредиту списываются из кассы, добавлены новые технологии и изделия.',
      kind: 'info',
    });
    state.logSeq += 1;
  }

  if (version < 4) {
    state.log.unshift({
      id: state.logSeq,
      day: state.day,
      text: 'Обновление: склады стали отдельными зданиями, добавлены опыт, технологии, топливо и побочные продукты.',
      kind: 'info',
    });
    state.logSeq += 1;
  }

  delete (state as unknown as Record<string, unknown>).inventory;

  return state;
}

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const normalized = normalizeSave(JSON.parse(raw) as Partial<GameState>);
    return normalized ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}

interface GameStore {
  state: GameState;
  paused: boolean;
  speed: Speed;
  panel: PanelId | null;
  focusId: string | null;
  soundOn: boolean;
  tick: (dt: number) => void;
  togglePaused: () => void;
  setPaused: (paused: boolean) => void;
  setSpeed: (speed: Speed) => void;
  setPanel: (panel: PanelId | null) => void;
  togglePanel: (panel: PanelId) => void;
  toggleSound: () => void;
  requestFocus: (id: string) => void;
  clearFocus: () => void;
  sell: (id: ItemId, qty: number) => void;
  toggleMachine: (machineId: string) => void;
  setRecipe: (machineId: string, recipeId: RecipeId) => void;
  setInputSource: (machineId: string, source: string) => void;
  setOutputTarget: (machineId: string, target: string) => void;
  setByproductTarget: (machineId: string, target: string) => void;
  setSplitTarget: (machineId: string, slot: 0 | 1, target: string) => void;
  moveMachine: (machineId: string, position: Point) => void;
  moveMachines: (updates: { id: string; position: Point }[]) => void;
  moveWarehouse: (warehouseId: string, position: Point) => void;
  upgradeMachine: (machineId: string) => void;
  clearBuffer: (machineId: string) => void;
  buildMachine: (type: MachineType, position: Point) => void;
  copyMachines: (ids: string[]) => string[];
  demolishMachines: (ids: string[]) => { removed: number; refund: number };
  claimRewards: () => void;
  buildWarehouse: (position: Point) => void;
  expandSlots: () => void;
  takeLoan: (amount: number) => void;
  repayLoan: (amount: number) => void;
  researchTech: (tech: TechId) => void;
  reset: () => void;
}

export const useGame = create<GameStore>((set, get) => ({
  state: loadState(),
  paused: false,
  speed: 1,
  panel: null,
  focusId: null,
  soundOn: initialSound,
  tick: (dt) => {
    const { state, paused, speed } = get();
    if (paused) return;
    const next = advance(state, dt * speed);
    if (next !== state) set({ state: next });
  },
  togglePaused: () => set((store) => ({ paused: !store.paused })),
  setPaused: (paused) => set({ paused }),
  setSpeed: (speed) => set({ speed }),
  setPanel: (panel) => set({ panel }),
  togglePanel: (panel) => set((store) => ({ panel: store.panel === panel ? null : panel })),
  toggleSound: () =>
    set((store) => {
      const next = !store.soundOn;
      setSoundEnabled(next);
      if (next) startMusic();
      try {
        localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
      } catch {
        return { soundOn: next };
      }
      return { soundOn: next };
    }),
  requestFocus: (id) => set({ focusId: id }),
  clearFocus: () => set({ focusId: null }),
  sell: (id, qty) =>
    set((store) => {
      const next = sell(store.state, id, qty);
      if (next !== store.state) playSound('sell');
      return { state: next };
    }),
  toggleMachine: (machineId) => set((store) => ({ state: toggleMachine(store.state, machineId) })),
  setRecipe: (machineId, recipeId) => set((store) => ({ state: setRecipe(store.state, machineId, recipeId) })),
  setInputSource: (machineId, source) =>
    set((store) => ({ state: setInputSource(store.state, machineId, source) })),
  setOutputTarget: (machineId, target) =>
    set((store) => ({ state: setOutputTarget(store.state, machineId, target) })),
  setByproductTarget: (machineId, target) =>
    set((store) => ({ state: setByproductTarget(store.state, machineId, target) })),
  setSplitTarget: (machineId, slot, target) =>
    set((store) => ({ state: setSplitTarget(store.state, machineId, slot, target) })),
  moveMachine: (machineId, position) =>
    set((store) => ({ state: moveMachine(store.state, machineId, position) })),
  moveMachines: (updates) => set((store) => ({ state: moveSelected(store.state, updates) })),
  moveWarehouse: (warehouseId, position) =>
    set((store) => ({ state: moveWarehouse(store.state, warehouseId, position) })),
  upgradeMachine: (machineId) =>
    set((store) => {
      const next = upgradeMachine(store.state, machineId);
      if (next !== store.state) playSound('upgrade');
      return { state: next };
    }),
  clearBuffer: (machineId) => set((store) => ({ state: clearBuffer(store.state, machineId) })),
  buildMachine: (type, position) =>
    set((store) => {
      const next = buildMachine(store.state, type, position);
      if (next !== store.state) playSound('build');
      return { state: next };
    }),
  copyMachines: (ids) => {
    const result = copySelected(get().state, ids);
    if (!result) return [];
    set({ state: result.state });
    playSound('copy');
    return result.ids;
  },
  demolishMachines: (ids) => {
    const result = demolishSelected(get().state, ids);
    if (!result) return { removed: 0, refund: 0 };
    set({ state: result.state });
    playSound('sell');
    return { removed: result.removed, refund: result.refund };
  },
  claimRewards: () => {
    const next = claimEngine(get().state);
    if (next === get().state) return;
    set({ state: next });
    playSound('sell');
  },
  buildWarehouse: (position) =>
    set((store) => {
      const next = buildWarehouse(store.state, position);
      if (next !== store.state) playSound('build');
      return { state: next };
    }),
  expandSlots: () =>
    set((store) => {
      const next = expandSlots(store.state);
      if (next !== store.state) playSound('build');
      return { state: next };
    }),
  takeLoan: (amount) => set((store) => ({ state: takeLoan(store.state, amount) })),
  repayLoan: (amount) => set((store) => ({ state: repayLoan(store.state, amount) })),
  researchTech: (tech) =>
    set((store) => {
      const next = researchTech(store.state, tech);
      if (next !== store.state) playSound('research');
      return { state: next };
    }),
  reset: () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      set({ state: createInitialState(), paused: false, speed: 1, panel: null });
      return;
    }
    set({ state: createInitialState(), paused: false, speed: 1, panel: null });
  },
}));