import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  BUFFER_LIMIT,
  DAY_LENGTH,
  DEMAND_ROTATION,
  ITEMS,
  ITEM_ORDER,
  MACHINES,
  RECIPES,
  RENT,
  SAVE_VERSION,
  SLOT_COST,
  SLOT_COST_GROWTH,
  SLOT_STEP,
  START_MONEY,
  START_SLOTS,
  TECHS,
  TECH_ORDER,
  WAREHOUSE_COST,
  XP_THRESHOLDS,
} from './data';
import {
  advance,
  baseLoanRate,
  buildMachine,
  buildWarehouse,
  checkAchievements,
  claimRewards,
  clearBuffer,
  copyCost,
  copyMachines,
  createInitialState,
  demolishMachines,
  demolishValue,
  expandSlots,
  extractorYield,
  findFreePosition,
  isMachineUnlocked,
  loanRate,
  moveMachine,
  moveMachines,
  moveWarehouse,
  priceBonus,
  repayLoan,
  researchTech,
  sell,
  sellPrice,
  setByproductTarget,
  setInputSource,
  setOutputTarget,
  setRecipe,
  setSplitTarget,
  slotExpandCost,
  speedBonus,
  splitterRate,
  stockOf,
  takeLoan,
  techCost,
  toggleMachine,
  totalStock,
  upgradeMachine,
  xpNeeded,
  warehouseCost,
} from './engine';
import type { GameState, ItemId, MachineState, MachineType, RecipeId } from './types';

function run(state: GameState, seconds: number, step = 0.5): GameState {
  let current = state;
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += step) {
    current = advance(current, step);
  }
  return current;
}

function idleMachines(state: GameState): GameState {
  state.machines.forEach((machine) => {
    machine.enabled = false;
  });
  return state;
}

function give(state: GameState, id: ItemId, qty: number, warehouse = 0): void {
  const target = state.warehouses[warehouse];
  target.stock[id] = (target.stock[id] ?? 0) + qty;
}

function addMachine(state: GameState, type: MachineType, recipeId: RecipeId | null): MachineState {
  const splitter = Boolean(MACHINES[type].splitter);
  const defaultTarget = state.warehouses[0].id;
  const machine: MachineState = {
    id: `m${state.nextMachineId}`,
    type,
    recipeId,
    enabled: true,
    progress: 0,
    level: 1,
    xp: 0,
    position: { x: 600, y: 40 },
    outputTarget: defaultTarget,
    byproductTarget: defaultTarget,
    inputSource: 'any',
    splitTargets: splitter ? [defaultTarget, defaultTarget] : undefined,
    splitCursor: splitter ? 0 : undefined,
    buffer: {},
  };
  state.nextMachineId += 1;
  state.machines.push(machine);
  return machine;
}

function addWarehouse(state: GameState, id = `w${state.nextWarehouseId}`): void {
  state.warehouses.push({ id, position: { x: 600, y: 300 }, stock: {} });
  state.nextWarehouseId += 1;
}

describe('стартовое состояние', () => {
  it('создаёт цех, склад и начальные связи', () => {
    const state = createInitialState();
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.money).toBe(START_MONEY);
    expect(state.day).toBe(1);
    expect(state.debt).toBe(0);
    expect(state.featuredItem).toBe('stool');
    expect(state.machines).toHaveLength(4);
    expect(state.machines.map((machine) => machine.type)).toEqual(['logger', 'sawmill', 'planer', 'workbench']);
    expect(state.machines[0].outputTarget).toBe('m2');
    expect(state.machines[1].outputTarget).toBe('m3');
    expect(state.machines[2].outputTarget).toBe('m4');
    expect(state.machines[3].outputTarget).toBe('market');
    expect(state.machines.every((machine) => machine.xp === 0 && machine.inputSource === 'any')).toBe(true);
    expect(state.warehouses).toHaveLength(1);
    expect(state.warehouses[0].id).toBe('w1');
    expect(state.warehouses[0].stock.fittings).toBe(10);
    expect(state.slotLimit).toBe(START_SLOTS);
    expect(state.researched).toEqual([]);
    expect(state.achievements).toEqual([]);
    expect(Object.keys(state.prices)).toHaveLength(ITEM_ORDER.length);
  });

  it('все товары и данные согласованы', () => {
    expect(ITEM_ORDER).toHaveLength(Object.keys(ITEMS).length);
    expect(ITEM_ORDER.length).toBe(32);
    for (const id of ITEM_ORDER) {
      expect(ITEMS[id]).toBeDefined();
    }
    for (const recipe of Object.values(RECIPES)) {
      expect(ITEMS[recipe.output]).toBeDefined();
      for (const input of Object.keys(recipe.inputs)) {
        expect(ITEMS[input as ItemId]).toBeDefined();
      }
      for (const extra of Object.keys(recipe.extraOutputs ?? {})) {
        expect(ITEMS[extra as ItemId]).toBeDefined();
      }
      expect(MACHINES[recipe.machine].recipes).toContain(recipe.id);
      if (recipe.tech) expect(TECHS[recipe.tech]).toBeDefined();
    }
    for (const machine of Object.values(MACHINES)) {
      if (machine.tech) expect(TECHS[machine.tech]).toBeDefined();
      if (machine.extract) expect(ITEMS[machine.extract]).toBeDefined();
    }
    for (const tech of Object.values(TECHS)) {
      for (const required of tech.requires) expect(TECHS[required]).toBeDefined();
    }
    expect(TECH_ORDER).toHaveLength(Object.keys(TECHS).length);
    expect(ACHIEVEMENTS.length).toBe(30);
    expect(XP_THRESHOLDS).toHaveLength(4);
  });
});

describe('экономика и продажи', () => {
  it('продажа начисляет деньги и снижает цену', () => {
    const state = createInitialState();
    give(state, 'planks', 10);
    const next = sell(state, 'planks', 5);
    expect(next.money).toBe(START_MONEY + 120);
    expect(stockOf(next, 'planks')).toBe(5);
    expect(next.prices.planks.factor).toBeCloseTo(0.9, 5);
  });

  it('нельзя продать больше, чем на всех складах', () => {
    const state = createInitialState();
    expect(sell(state, 'planks', 1)).toBe(state);
  });

  it('продажа берёт товар из нескольких складов', () => {
    const state = createInitialState();
    addWarehouse(state, 'w2');
    give(state, 'planks', 2, 0);
    give(state, 'planks', 3, 1);
    const next = sell(state, 'planks', 4);
    expect(stockOf(next, 'planks')).toBe(1);
    expect(next.money).toBe(START_MONEY + 96);
  });

  it('спрос дня поднимает цену товара', () => {
    const state = createInitialState();
    expect(sellPrice(state, 'stool')).toBe(149);
    expect(sellPrice(state, 'table')).toBe(220);
    give(state, 'stool', 1);
    const next = sell(state, 'stool', 1);
    expect(next.money).toBe(START_MONEY + 149);
  });
});

describe('добыча и маршрутизация', () => {
  it('делянка добывает бревно и получает опыт', () => {
    const state = idleMachines(createInitialState());
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = 'w1';
    const next = run(state, 12);
    expect(stockOf(next, 'logs')).toBe(1);
    expect(next.machines[0].xp).toBe(1);
  });

  it('уровни добычи удваивают выход', () => {
    const state = idleMachines(createInitialState());
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = 'w1';
    state.machines[0].level = 2;
    expect(run(state, 12).warehouses[0].stock.logs).toBe(2);
    state.machines[0].level = 4;
    expect(run(state, 12).warehouses[0].stock.logs).toBe(8);
  });

  it('добыча уходит в буфер следующего здания', () => {
    const state = idleMachines(createInitialState());
    state.machines[0].enabled = true;
    const next = run(state, 12);
    expect(stockOf(next, 'logs')).toBe(0);
    expect(next.machines[1].buffer.logs).toBe(1);
  });

  it('выход на продажу сразу приносит деньги', () => {
    const state = idleMachines(createInitialState());
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = 'market';
    const next = run(state, 12);
    expect(next.money).toBe(START_MONEY + 8);
    expect(next.prices.logs.factor).toBeCloseTo(0.985, 5);
  });

  it('переполненный буфер отправляет товар на склад', () => {
    const state = idleMachines(createInitialState());
    state.machines[1].enabled = true;
    state.machines[2].buffer.planks = BUFFER_LIMIT - 1;
    give(state, 'logs', 1);
    const next = run(state, 20);
    expect(next.machines[2].buffer.planks).toBe(BUFFER_LIMIT - 1);
    expect(stockOf(next, 'planks')).toBe(2);
    expect(stockOf(next, 'sawdust')).toBe(1);
    expect(next.machines[2].buffer.sawdust).toBeUndefined();
  });

  it('побочный выход можно направить отдельно, например в печь', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'furnace', 'fuel');
    state.machines[1].enabled = true;
    state.machines[1].byproductTarget = 'm5';
    state.machines[1].outputTarget = 'w1';
    give(state, 'logs', 1);
    const next = run(state, 20);
    expect(next.warehouses[0].stock.planks).toBe(2);
    expect(next.warehouses[0].stock.sawdust).toBeUndefined();
    expect(next.machines[4].buffer.sawdust).toBe(1);
    const redirected = setByproductTarget(next, 'm2', 'w1');
    expect(redirected.machines[1].byproductTarget).toBe('w1');
    expect(setByproductTarget(next, 'm2', 'm2')).toBe(next);
  });

  it('связь нельзя замкнуть на себя или несуществующий склад', () => {
    const state = createInitialState();
    expect(setOutputTarget(state, 'm1', 'm1')).toBe(state);
    expect(setOutputTarget(state, 'm1', 'w99')).toBe(state);
    expect(setOutputTarget(state, 'm1', 'warehouse')).toBe(state);
  });

  it('связь переключается на другой склад или продажу', () => {
    const state = createInitialState();
    const toMarket = setOutputTarget(state, 'm1', 'market');
    expect(toMarket.machines[0].outputTarget).toBe('market');
    const toWarehouse = setOutputTarget(toMarket, 'm1', 'w1');
    expect(toWarehouse.machines[0].outputTarget).toBe('w1');
  });

  it('буфер выгружается в склад получателя', () => {
    const state = createInitialState();
    addWarehouse(state, 'w2');
    state.machines[1].outputTarget = 'w2';
    state.machines[1].buffer = { planks: 4, sawdust: 2 };
    const next = clearBuffer(state, 'm2');
    expect(next.warehouses[1].stock.planks).toBe(4);
    expect(next.warehouses[1].stock.sawdust).toBe(2);
  });
});

describe('разветвитель', () => {
  it('делит поток между двумя приёмниками по очереди', () => {
    const state = idleMachines(createInitialState());
    const left = addMachine(state, 'metalworks', 'fittings');
    const right = addMachine(state, 'metalworks', 'fittings');
    left.enabled = false;
    right.enabled = false;
    const splitter = addMachine(state, 'splitter', null);
    splitter.buffer = { ore: 4 };
    splitter.splitTargets = [left.id, right.id];
    const next = run(state, 2);
    expect(next.machines[4].buffer.ore).toBe(2);
    expect(next.machines[5].buffer.ore).toBe(2);
    expect(next.machines[6].buffer.ore).toBeUndefined();
  });

  it('при заполненном первом выходе уходит во второй', () => {
    const state = idleMachines(createInitialState());
    const full = addMachine(state, 'metalworks', 'fittings');
    const free = addMachine(state, 'metalworks', 'fittings');
    full.enabled = false;
    free.enabled = false;
    full.buffer = { ore: BUFFER_LIMIT };
    const splitter = addMachine(state, 'splitter', null);
    splitter.buffer = { ore: 2 };
    splitter.splitTargets = [full.id, free.id];
    const next = run(state, 1);
    expect(next.machines[4].buffer.ore).toBe(BUFFER_LIMIT);
    expect(next.machines[5].buffer.ore).toBe(2);
  });

  it('продажа через разветвитель не считается производством', () => {
    const state = idleMachines(createInitialState());
    const splitter = addMachine(state, 'splitter', null);
    splitter.buffer = { planks: 2 };
    splitter.splitTargets = ['market', 'market'];
    const price = sellPrice(state, 'planks');
    const next = run(state, 1);
    expect(next.metrics.produced).toBe(0);
    expect(next.metrics.sold).toBe(2);
    expect(next.money).toBe(START_MONEY + price * 2);
  });

  it('принимает поток от здания и передаёт дальше', () => {
    const state = idleMachines(createInitialState());
    const splitter = addMachine(state, 'splitter', null);
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = splitter.id;
    const next = run(state, 13);
    expect(stockOf(next, 'logs')).toBe(1);
    expect(next.machines.find((machine) => machine.type === 'splitter')?.buffer.logs).toBeUndefined();
  });

  it('строится с двумя выходами и не замыкается сам на себя', () => {
    const state = idleMachines(createInitialState());
    const built = buildMachine(state, 'splitter', { x: 600, y: 400 });
    const created = built.machines.find((machine) => machine.type === 'splitter');
    expect(created?.splitTargets).toEqual(['w1', 'w1']);
    expect(setOutputTarget(built, 'm1', created?.id ?? '')).not.toBe(built);
    const changed = setSplitTarget(built, created?.id ?? '', 0, 'm3');
    expect(changed.machines.find((machine) => machine.type === 'splitter')?.splitTargets?.[0]).toBe('m3');
    expect(setSplitTarget(changed, created?.id ?? '', 1, created?.id ?? '')).toBe(changed);
    expect(setSplitTarget(changed, 'm1', 0, 'w1')).toBe(changed);
  });
});

describe('копирование выделения', () => {
  it('копирует линию, перенаправляет внутренние связи и списывает деньги', () => {
    const state = createInitialState();
    state.money = 5000;
    expect(copyCost(state, ['m1', 'm2', 'm1'])).toBe(680);
    const result = copyMachines(state, ['m1', 'm2']);
    expect(result).not.toBeNull();
    if (!result) return;
    const next = result.state;
    expect(next.machines).toHaveLength(6);
    expect(result.cost).toBe(680);
    expect(next.money).toBe(5000 - 680);
    const logger = next.machines.find((machine) => machine.id === result.ids[0]);
    const sawmill = next.machines.find((machine) => machine.id === result.ids[1]);
    expect(logger?.type).toBe('logger');
    expect(sawmill?.type).toBe('sawmill');
    expect(logger?.outputTarget).toBe(sawmill?.id);
    expect(sawmill?.outputTarget).toBe('m3');
    expect(next.machines.length).toBeLessThanOrEqual(next.slotLimit);
  });

  it('копии начинают с первого уровня без опыта и буфера', () => {
    const state = createInitialState();
    state.money = 5000;
    state.machines[0].level = 3;
    state.machines[0].xp = 50;
    state.machines[0].buffer = { logs: 2 };
    const result = copyMachines(state, ['m1']);
    expect(result).not.toBeNull();
    if (!result) return;
    const copy = result.state.machines.find((machine) => machine.id === result.ids[0]);
    expect(copy?.level).toBe(1);
    expect(copy?.xp).toBe(0);
    expect(copy?.buffer).toEqual({});
  });

  it('не копирует без денег или свободных слотов', () => {
    const poor = createInitialState();
    poor.money = 100;
    expect(copyMachines(poor, ['m1'])).toBeNull();
    const crowded = createInitialState();
    crowded.money = 5000;
    crowded.slotLimit = 5;
    expect(copyMachines(crowded, ['m1', 'm2'])).toBeNull();
    expect(copyMachines(crowded, ['m1', 'm2', 'm3', 'm4'])).toBeNull();
  });

  it('копия разветвителя сохраняет два выхода', () => {
    const state = idleMachines(createInitialState());
    state.money = 5000;
    const splitter = addMachine(state, 'splitter', null);
    splitter.splitTargets = ['m3', 'm4'];
    const result = copyMachines(state, [splitter.id]);
    expect(result).not.toBeNull();
    if (!result) return;
    const copy = result.state.machines.find((machine) => machine.id === result.ids[0]);
    expect(copy?.splitTargets).toEqual(['m3', 'm4']);
    expect(copy?.type).toBe('splitter');
  });
});

describe('производство и побочные продукты', () => {
  it('пилорама делает доски и опилки', () => {
    const state = idleMachines(createInitialState());
    state.machines[1].enabled = true;
    state.machines[1].outputTarget = 'w1';
    give(state, 'logs', 1);
    const next = run(state, 20);
    expect(stockOf(next, 'planks')).toBe(2);
    expect(stockOf(next, 'sawdust')).toBe(1);
    expect(stockOf(next, 'logs')).toBe(0);
    expect(next.machines[1].xp).toBe(1);
  });

  it('строгальный цех делает заготовки и опилки', () => {
    const state = idleMachines(createInitialState());
    state.machines[2].enabled = true;
    state.machines[2].outputTarget = 'w1';
    give(state, 'planks', 2);
    const next = run(state, 18);
    expect(next.warehouses[0].stock.blanks).toBe(1);
    expect(next.warehouses[0].stock.sawdust).toBe(1);
  });

  it('верстак собирает табурет и стружку', () => {
    const state = idleMachines(createInitialState());
    state.machines[3].enabled = true;
    state.machines[3].outputTarget = 'w1';
    give(state, 'blanks', 1);
    give(state, 'fittings', 1);
    const next = run(state, 15);
    expect(next.warehouses[0].stock.stool).toBe(1);
    expect(next.warehouses[0].stock.sawdust).toBe(1);
    expect(next.warehouses[0].stock.blanks).toBeUndefined();
  });

  it('печь превращает опилки в топливо', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'furnace', 'fuel');
    give(state, 'sawdust', 2);
    const next = run(state, 14);
    expect(next.warehouses[0].stock.fuel).toBe(1);
    expect(next.warehouses[0].stock.sawdust).toBeUndefined();
  });

  it('металлоцех делает фурнитуру', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'metalworks', 'fittings');
    give(state, 'ore', 1);
    const next = run(state, 20);
    expect(next.warehouses[0].stock.fittings).toBe(11);
    expect(next.warehouses[0].stock.ore).toBeUndefined();
  });

  it('ткацкий и швейный цеха делают ткань и обивку', () => {
    let state = idleMachines(createInitialState());
    addMachine(state, 'loom', 'fabric');
    give(state, 'fiber', 2);
    state = run(state, 25);
    expect(state.warehouses[0].stock.fabric).toBe(1);
    addMachine(state, 'sewing', 'upholstery');
    give(state, 'fabric', 2);
    state = run(state, 22);
    expect(state.warehouses[0].stock.upholstery).toBe(1);
  });

  it('красочный цех и покрасочная работают по цепочке', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'paintMill', 'paint');
    give(state, 'pigment', 1);
    give(state, 'oil', 1);
    const painted = run(state, 16);
    expect(painted.warehouses[0].stock.paint).toBe(1);
    addMachine(painted, 'paintShop', 'paintedStool');
    give(painted, 'stool', 1);
    const next = run(painted, 12);
    expect(next.warehouses[0].stock.paintedStool).toBe(1);
  });

  it('обивочный цех собирает кровать', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'upholsterer', 'bed');
    give(state, 'blanks', 3);
    give(state, 'upholstery', 2);
    give(state, 'fittings', 1);
    const next = run(state, 45);
    expect(next.warehouses[0].stock.bed).toBe(1);
  });

  it('сборочный цех собирает набор', () => {
    const state = idleMachines(createInitialState());
    addMachine(state, 'assembly', 'set');
    give(state, 'stool', 1);
    give(state, 'table', 1);
    const next = run(state, 25);
    expect(next.warehouses[0].stock.set).toBe(1);
  });

  it('новые материалы открываются технологиями', () => {
    let state = createInitialState();
    state.money = 10000;
    expect(isMachineUnlocked(state, 'sandpit')).toBe(false);
    expect(buildMachine(state, 'sandpit', { x: 0, y: 0 })).toBe(state);
    state = researchTech(state, 'lean');
    expect(researchTech(state, 'glassTech')).not.toBe(state);
    state = researchTech(state, 'glassTech');
    expect(isMachineUnlocked(state, 'sandpit')).toBe(true);
    const built = buildMachine(state, 'sandpit', { x: 0, y: 0 });
    expect(built.machines.some((machine) => machine.type === 'sandpit')).toBe(true);
  });

  it('стекло требует песок и топливо', () => {
    const state = idleMachines(createInitialState());
    state.researched.push('glassTech');
    addMachine(state, 'glassworks', 'glass');
    give(state, 'sand', 2);
    give(state, 'fuel', 1);
    const next = run(state, 22);
    expect(next.warehouses[0].stock.glass).toBe(1);
    expect(next.warehouses[0].stock.sand).toBeUndefined();
    expect(next.warehouses[0].stock.fuel).toBeUndefined();
  });

  it('пластик и слитки требуют своих технологий', () => {
    const state = idleMachines(createInitialState());
    state.researched.push('plasticTech', 'metallurgy');
    addMachine(state, 'chemical', 'plastic');
    give(state, 'oil', 2);
    let next = run(state, 24);
    expect(next.warehouses[0].stock.plastic).toBe(1);
    addMachine(next, 'smelter', 'ingots');
    give(next, 'ore', 2);
    give(next, 'fuel', 1);
    next = run(next, 26);
    expect(next.warehouses[0].stock.ingots).toBe(1);
  });

  it('премиальный садовый набор требует все новые материалы', () => {
    const state = idleMachines(createInitialState());
    state.researched.push('luxury');
    addMachine(state, 'assembly', 'gardenSet');
    give(state, 'plasticChair', 2);
    give(state, 'glassTable', 1);
    give(state, 'ingots', 2);
    const next = run(state, 55);
    expect(next.warehouses[0].stock.gardenSet).toBe(1);
  });

  it('закрытый рецепт нельзя выбрать до исследования', () => {
    const state = createInitialState();
    expect(setRecipe(state, 'm4', 'glassTable')).toBe(state);
    state.researched.push('glassTech');
    expect(setRecipe(state, 'm4', 'glassTable')).not.toBe(state);
  });

  it('станок не запускается без материалов и с паузой не движется', () => {
    let state = idleMachines(createInitialState());
    state.machines[3].enabled = true;
    state = run(state, 15);
    expect(state.machines[3].progress).toBe(0);
    give(state, 'blanks', 1);
    give(state, 'fittings', 1);
    state = run(state, 5);
    const progress = state.machines[3].progress;
    state = toggleMachine(state, 'm4');
    state = run(state, 10);
    expect(state.machines[3].progress).toBeCloseTo(progress, 5);
  });
});

describe('несколько складов', () => {
  it('склад строится за деньги и имеет свою цену', () => {
    let state = createInitialState();
    state.money = 10000;
    const first = buildWarehouse(state, { x: 500, y: 200 });
    expect(first.warehouses).toHaveLength(2);
    expect(first.money).toBe(10000 - WAREHOUSE_COST);
    expect(warehouseCost(first)).toBe(WAREHOUSE_COST + 250);
    const second = buildWarehouse(first, { x: 700, y: 200 });
    expect(second.warehouses).toHaveLength(3);
    expect(second.achievements).toContain('threeWarehouses');
    expect(second.money).toBe(first.money - (WAREHOUSE_COST + 250));
    const claimed = claimRewards(second);
    expect(claimed.money).toBe(second.money + 500);
    expect(claimed.claimed).toContain('threeWarehouses');
    expect(claimRewards(claimed)).toBe(claimed);
  });

  it('выход здания идёт на выбранный склад', () => {
    const state = idleMachines(createInitialState());
    addWarehouse(state, 'w2');
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = 'w2';
    const next = run(state, 12);
    expect(next.warehouses[1].stock.logs).toBe(1);
    expect(next.warehouses[0].stock.logs).toBeUndefined();
  });

  it('здание берёт сырьё из выбранного склада', () => {
    let state = idleMachines(createInitialState());
    state.warehouses[0].stock = {};
    addWarehouse(state, 'w2');
    give(state, 'blanks', 1, 1);
    give(state, 'fittings', 1, 1);
    state.machines[3].enabled = true;
    state.machines[3].outputTarget = 'w1';
    state = setInputSource(state, 'm4', 'w1');
    let next = run(state, 15);
    expect(next.machines[3].progress).toBe(0);
    next = setInputSource(next, 'm4', 'w2');
    next = run(next, 15);
    expect(next.warehouses[0].stock.stool).toBe(1);
    expect(next.warehouses[1].stock.blanks).toBeUndefined();
  });

  it('склад можно перемещать и лимит соблюдается', () => {
    const state = createInitialState();
    const moved = moveWarehouse(state, 'w1', { x: 500, y: -250 });
    expect(moved.warehouses[0].position).toEqual({ x: 500, y: -250 });
    const clamped = moveWarehouse(moved, 'w1', { x: 99999, y: -99999 });
    expect(clamped.warehouses[0].position).toEqual({ x: 10000, y: -10000 });

    let many = createInitialState();
    many.money = 100000;
    for (let index = 1; index < 6; index += 1) {
      many = buildWarehouse(many, { x: 600 + index * 220, y: 300 });
    }
    expect(many.warehouses).toHaveLength(6);
    expect(buildWarehouse(many, { x: 0, y: 0 })).toBe(many);
  });

  it('сумма по складам считается отдельно', () => {
    const state = createInitialState();
    addWarehouse(state, 'w2');
    give(state, 'sawdust', 5, 1);
    const totals = totalStock(state);
    expect(totals.sawdust).toBe(5);
    expect(stockOf(state, 'sawdust')).toBe(5);
    expect(state.warehouses[0].stock.sawdust).toBeUndefined();
  });
});

describe('опыт и улучшения', () => {
  it('без опыта улучшение недоступно', () => {
    const state = createInitialState();
    state.money = 100000;
    expect(upgradeMachine(state, 'm1')).toBe(state);
  });

  it('опыт открывает уровни, деньги списываются', () => {
    const state = createInitialState();
    state.money = 100000;
    state.machines[0].xp = xpNeeded(1) ?? 0;
    const first = upgradeMachine(state, 'm1');
    expect(first.machines[0].level).toBe(2);
    expect(first.money).toBe(100000 - 200);
    first.machines[0].xp = xpNeeded(2) ?? 0;
    const second = upgradeMachine(first, 'm1');
    expect(second.machines[0].level).toBe(3);
    second.machines[0].xp = xpNeeded(3) ?? 0;
    const third = upgradeMachine(second, 'm1');
    expect(third.machines[0].level).toBe(4);
    expect(upgradeMachine(third, 'm1')).toBe(third);
  });

  it('добыча на втором уровне даёт два ресурса, производство ускоряется', () => {
    let state = idleMachines(createInitialState());
    state.money = 1000;
    state.machines[0].enabled = true;
    state.machines[0].outputTarget = 'w1';
    state.machines[0].xp = 12;
    const extractor = upgradeMachine(state, 'm1');
    expect(extractorYield(extractor.machines[0].level)).toBe(2);
    expect(run(extractor, 12).warehouses[0].stock.logs).toBe(2);

    state = idleMachines(createInitialState());
    state.money = 1000;
    state.machines[1].enabled = true;
    state.machines[1].outputTarget = 'w1';
    state.machines[1].xp = 12;
    give(state, 'logs', 1);
    const upgraded = upgradeMachine(state, 'm2');
    expect(run(upgraded, 16).warehouses[0].stock.planks).toBe(2);
  });
});

describe('лимит зданий', () => {
  it('базовый лимит соблюдается и расширяется за деньги', () => {
    let state: GameState = idleMachines(createInitialState());
    state.money = 100000;
    while (state.machines.length < START_SLOTS) {
      state = buildMachine(state, 'sawmill', { x: 0, y: 0 });
    }
    expect(state.machines).toHaveLength(START_SLOTS);
    expect(buildMachine(state, 'sawmill', { x: 0, y: 0 })).toBe(state);
    expect(slotExpandCost(state)).toBe(SLOT_COST);
    const expanded = expandSlots(state);
    expect(expanded.slotLimit).toBe(START_SLOTS + SLOT_STEP);
    expect(expanded.money).toBe(state.money - SLOT_COST);
    expect(slotExpandCost(expanded)).toBe(Math.round(SLOT_COST * SLOT_COST_GROWTH));
    const twice = expandSlots(expanded);
    expect(twice.slotLimit).toBe(START_SLOTS + SLOT_STEP * 2);
    expect(slotExpandCost(twice)).toBe(Math.round(SLOT_COST * SLOT_COST_GROWTH ** 2));
    expect(buildMachine(expanded, 'sawmill', { x: 0, y: 0 }).machines).toHaveLength(START_SLOTS + 1);
  });

  it('без денег лимит не расширяется, а потолка зданий нет', () => {
    const state = createInitialState();
    state.money = 0;
    expect(expandSlots(state)).toBe(state);
    const large = createInitialState();
    large.money = 100000;
    large.slotLimit = 100;
    const expanded = expandSlots(large);
    expect(expanded.slotLimit).toBe(104);
  });
});

describe('кредит и ставки', () => {
  it('кредит добавляет деньги и долг', () => {
    const next = takeLoan(createInitialState(), 1000);
    expect(next.money).toBe(START_MONEY + 1000);
    expect(next.debt).toBe(1000);
  });

  it('лимит 30 000 соблюдается', () => {
    let state = createInitialState();
    state = takeLoan(state, 30000);
    expect(state.debt).toBe(30000);
    expect(takeLoan(state, 1)).toBe(state);
  });

  it('ставка зависит от суммы долга', () => {
    expect(baseLoanRate(1000)).toBe(0.05);
    expect(baseLoanRate(5000)).toBe(0.05);
    expect(baseLoanRate(5001)).toBe(0.1);
    expect(baseLoanRate(10000)).toBe(0.1);
    expect(baseLoanRate(15000)).toBe(0.15);
    expect(baseLoanRate(20000)).toBe(0.2);
    expect(baseLoanRate(25000)).toBe(0.25);
    expect(baseLoanRate(30000)).toBe(0.3);
  });

  it('кредитная история снижает ставку, но не ниже 5%', () => {
    expect(loanRate(10000, 0)).toBe(0.1);
    expect(loanRate(10000, 5)).toBeCloseTo(0.05, 5);
    expect(loanRate(30000, 20)).toBeCloseTo(0.2, 5);
    expect(loanRate(5000, 10)).toBe(0.05);
  });

  it('долг погашается, история растёт, достижение даёт бонус', () => {
    let state = takeLoan(createInitialState(), 1000);
    state.money = 5000;
    state = repayLoan(state, 1000);
    expect(state.debt).toBe(0);
    expect(state.repaidLoans).toBe(1);
    expect(state.achievements).toContain('firstRepay');
    expect(state.money).toBe(5000 - 1000);
    const claimed = claimRewards(state);
    expect(claimed.money).toBe(4000 + 300);
    expect(repayLoan(claimed, 1000)).toBe(claimed);
  });

  it('проценты списываются из кассы в конце дня', () => {
    let state = idleMachines(takeLoan(createInitialState(), 1000));
    state = advance(state, DAY_LENGTH);
    expect(state.debt).toBe(1000);
    expect(state.money).toBe(START_MONEY + 1000 - RENT - 50);
  });

  it('история снижает проценты', () => {
    const state = idleMachines(createInitialState());
    state.debt = 10000;
    state.repaidLoans = 5;
    const next = advance(state, DAY_LENGTH);
    expect(next.debt).toBe(10500);
  });
});

describe('технологии', () => {
  it('исследование стоит денег и требует предпосылки', () => {
    let state = createInitialState();
    state.money = 10000;
    expect(researchTech(state, 'glassTech')).toBe(state);
    state = researchTech(state, 'lean');
    expect(state.researched).toContain('lean');
    expect(state.money).toBe(9000);
    const glass = researchTech(state, 'glassTech');
    expect(glass.researched).toContain('glassTech');
    expect(glass.money).toBe(9000 - 1600);
  });

  it('без денег исследование не проходит', () => {
    const state = createInitialState();
    state.money = 500;
    expect(researchTech(state, 'lean')).toBe(state);
  });

  it('достижение удешевляет исследования', () => {
    const state = createInitialState();
    state.achievements.push('tenBuildings');
    expect(techCost(state, 'lean')).toBe(900);
    expect(techCost(state, 'luxury')).toBe(2340);
  });

  it('бонус маркетинга повышает цену', () => {
    const state = createInitialState();
    state.researched.push('marketing');
    expect(priceBonus(state)).toBeCloseTo(0.1, 5);
    expect(sellPrice(state, 'planks')).toBe(26);
  });

  it('бережливое производство ускоряет цикл', () => {
    let state = idleMachines(createInitialState());
    state.researched.push('lean');
    state.machines[1].enabled = true;
    state.machines[1].outputTarget = 'w1';
    give(state, 'logs', 1);
    state = run(state, 19);
    expect(state.warehouses[0].stock.planks).toBe(2);
  });
});

describe('достижения', () => {
  it('первая тысяча даёт бонус к цене', () => {
    const state = createInitialState();
    state.metrics.revenue = 1000;
    checkAchievements(state);
    expect(state.achievements).toContain('firstThousand');
    expect(priceBonus(state)).toBeCloseTo(0.05, 5);
    expect(sellPrice(state, 'planks')).toBe(25);
  });

  it('поток и печник ускоряют производство', () => {
    const state = createInitialState();
    state.metrics.produced = 100;
    state.metrics.byItem.fuel = 20;
    checkAchievements(state);
    expect(state.achievements).toEqual(expect.arrayContaining(['hundredGoods', 'fuelMaster']));
    expect(speedBonus(state)).toBeCloseTo(0.1, 5);
  });

  it('десять зданий дают скидку на исследования', () => {
    let state = idleMachines(createInitialState());
    state.money = 100000;
    state.slotLimit = 20;
    while (state.machines.length < 10) {
      state = buildMachine(state, 'sawmill', { x: 0, y: 0 });
    }
    expect(state.achievements).toContain('tenBuildings');
    expect(techCost(state, 'lean')).toBe(900);
  });

  it('три склада дают разовую награду', () => {
    let state = createInitialState();
    state.money = 10000;
    const before = state.money;
    state = buildWarehouse(state, { x: 500, y: 0 });
    state = buildWarehouse(state, { x: 700, y: 0 });
    expect(state.achievements).toContain('threeWarehouses');
    expect(state.money).toBe(before - WAREHOUSE_COST - (WAREHOUSE_COST + 250));
    const claimed = claimRewards(state);
    expect(claimed.money).toBe(state.money + 500);
  });

  it('магнат срабатывает по максимальной кассе', () => {
    const state = createInitialState();
    state.money = 25000;
    checkAchievements(state);
    expect(state.achievements).toContain('magnate');
    expect(priceBonus(state)).toBeCloseTo(0.1, 5);
  });

  it('награды достижений забираются вручную', () => {
    const state = createInitialState();
    state.achievements.push('tirage', 'firstThousand');
    const claimed = claimRewards(state);
    expect(claimed.money).toBe(state.money + 250);
    expect(claimed.claimed).toEqual(expect.arrayContaining(['tirage', 'firstThousand']));
    expect(claimRewards(claimed)).toBe(claimed);
  });

  it('копирование и разветвители открывают новые достижения', () => {
    const state = idleMachines(createInitialState());
    state.metrics.copied = 25;
    for (let index = 0; index < 10; index += 1) addMachine(state, 'splitter', null);
    checkAchievements(state);
    expect(state.achievements).toEqual(
      expect.arrayContaining(['tirage', 'copier', 'logistics', 'sortingHub']),
    );
  });

  it('полный набор технологий и неделя дают достижения', () => {
    const state = createInitialState();
    state.researched = [...TECH_ORDER];
    state.day = 7;
    checkAchievements(state);
    expect(state.achievements).toEqual(expect.arrayContaining(['academy', 'week']));
  });

  it('полный каталог зданий и все изделия верстака открывают достижения', () => {
    const state = createInitialState();
    state.metrics.builtTypes = Object.keys(MACHINES) as MachineType[];
    for (const id of MACHINES.workbench.recipes) {
      state.metrics.byItem[RECIPES[id].output] = 1;
    }
    checkAchievements(state);
    expect(state.achievements).toEqual(expect.arrayContaining(['catalog', 'benchMaster']));
  });
});

describe('снос, группа и скорость', () => {
  it('здание разбирается с возвратом половины цены и перенаправлением связей', () => {
    const state = idleMachines(createInitialState());
    state.money = 1000;
    expect(demolishValue(state, ['m2'])).toBe(190);
    const result = demolishMachines(state, ['m2']);
    expect(result).not.toBeNull();
    if (!result) return;
    expect(result.removed).toBe(1);
    expect(result.refund).toBe(190);
    expect(result.state.money).toBe(1190);
    expect(result.state.machines.some((machine) => machine.id === 'm2')).toBe(false);
    expect(result.state.machines.find((machine) => machine.id === 'm1')?.outputTarget).toBe('w1');
    expect(result.state.metrics.demolished).toBe(1);
  });

  it('пять разобранных зданий открывают оптимизатора', () => {
    const state = idleMachines(createInitialState());
    state.metrics.demolished = 4;
    const result = demolishMachines(state, ['m3']);
    expect(result?.state.achievements).toContain('optimizer');
  });

  it('группа зданий двигается одним действием', () => {
    const state = createInitialState();
    const moved = moveMachines(state, [
      { id: 'm1', position: { x: 120, y: 120 } },
      { id: 'm2', position: { x: 340, y: 120 } },
    ]);
    expect(moved.machines[0].position).toEqual({ x: 120, y: 120 });
    expect(moved.machines[1].position).toEqual({ x: 340, y: 120 });
    const clamped = moveMachines(moved, [{ id: 'm1', position: { x: 99999, y: -99999 } }]);
    expect(clamped.machines[0].position).toEqual({ x: 10000, y: -10000 });
  });

  it('за один тик проходит несколько циклов и не теряет остаток', () => {
    const state = idleMachines(createInitialState());
    give(state, 'logs', 10);
    state.machines[1].enabled = true;
    state.machines[1].outputTarget = 'w1';
    const next = advance(state, 50);
    expect(next.warehouses[0].stock.planks).toBe(4);
    expect(next.warehouses[0].stock.sawdust).toBe(2);
    expect(next.machines[1].progress).toBeCloseTo(10, 5);
    expect(next.machines[1].xp).toBe(2);
  });

  it('логистика удешевляет копирование и ускоряет разветвитель', () => {
    const state = idleMachines(createInitialState());
    state.money = 5000;
    state.researched.push('logistics');
    expect(copyCost(state, ['m1', 'm2'])).toBe(578);
    const result = copyMachines(state, ['m1', 'm2']);
    expect(result?.cost).toBe(578);
    expect(result?.state.money).toBe(5000 - 578);
    expect(splitterRate(result?.state ?? state)).toBeCloseTo(1.5, 5);
  });

  it('новые столярные рецепты требуют технологию', () => {
    let state = idleMachines(createInitialState());
    expect(setRecipe(state, 'm4', 'shelf')).toBe(state);
    state.researched.push('joinery');
    expect(setRecipe(state, 'm4', 'shelf')).not.toBe(state);
    state = setRecipe(state, 'm4', 'shelf');
    state.machines[3].enabled = true;
    state.machines[3].outputTarget = 'w1';
    give(state, 'planks', 1);
    give(state, 'fittings', 1);
    const next = run(state, 12);
    expect(next.warehouses[0].stock.shelf).toBe(1);
  });
});

describe('дни, аренда и банкротство', () => {
  it('конец дня списывает аренду и пишет историю цен', () => {
    const state = idleMachines(createInitialState());
    const next = advance(state, DAY_LENGTH);
    expect(next.day).toBe(2);
    expect(next.money).toBe(START_MONEY - RENT);
    expect(next.dayTime).toBe(0);
    expect(next.history.planks).toHaveLength(1);
    expect(next.stats.revenue).toBe(0);
  });

  it('спрос дня переключается', () => {
    let state = idleMachines(createInitialState());
    state = advance(state, DAY_LENGTH);
    expect(state.featuredItem).toBe(DEMAND_ROTATION[1]);
    expect(sellPrice(state, 'table')).toBe(297);
  });

  it('цена восстанавливается после дня', () => {
    let state = idleMachines(createInitialState());
    give(state, 'planks', 10);
    state = sell(state, 'planks', 10);
    expect(state.prices.planks.factor).toBeCloseTo(0.8, 5);
    state = advance(state, DAY_LENGTH);
    expect(state.prices.planks.factor).toBeCloseTo(0.85, 5);
  });

  it('минус в кассе означает банкротство', () => {
    const state = idleMachines(createInitialState());
    state.money = 10;
    const next = advance(state, DAY_LENGTH);
    expect(next.status).toBe('bankrupt');
    expect(next.money).toBe(10 - RENT);
  });

  it('банкрот не двигает время', () => {
    const state = createInitialState();
    state.status = 'bankrupt';
    expect(advance(state, 1)).toBe(state);
  });
});

describe('раскладка', () => {
  it('новое здание не пересекается со старыми', () => {
    const state = createInitialState();
    const position = findFreePosition(state);
    const occupied = [
      ...state.machines.map((machine) => machine.position),
      ...state.warehouses.map((warehouse) => warehouse.position),
    ];
    for (const point of occupied) {
      const apart = Math.abs(point.x - position.x) >= 214 || Math.abs(point.y - position.y) >= 128;
      expect(apart).toBe(true);
    }
  });

  it('здания и склады перемещаются с ограничением мира', () => {
    const state = createInitialState();
    const moved = moveMachine(state, 'm1', { x: 500, y: -250 });
    expect(moved.machines[0].position).toEqual({ x: 500, y: -250 });
    const clamped = moveMachine(moved, 'm1', { x: 99999, y: -99999 });
    expect(clamped.machines[0].position).toEqual({ x: 10000, y: -10000 });
  });
});
