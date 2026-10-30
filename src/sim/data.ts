import type {
  AchievementDef,
  AchievementId,
  ItemDef,
  ItemId,
  MachineDef,
  MachineState,
  MachineType,
  Point,
  RecipeDef,
  RecipeId,
  TechDef,
  TechId,
} from './types';

export const DAY_LENGTH = 90;
export const START_MONEY = 500;
export const RENT = 40;
export const SAVE_VERSION = 5;
export const BUFFER_LIMIT = 30;
export const MAX_LEVEL = 4;
export const UPGRADE_COST = 200;
export const XP_THRESHOLDS = [0, 12, 40, 100];
export const LOAN_STEP = 1000;
export const LOAN_LIMIT = 30000;
export const LOAN_MIN_RATE = 0.05;
export const CREDIT_DISCOUNT = 0.01;
export const CREDIT_DISCOUNT_MAX = 0.1;
export const LOAN_RATE_TIERS: { upTo: number; rate: number }[] = [
  { upTo: 5000, rate: 0.05 },
  { upTo: 10000, rate: 0.1 },
  { upTo: 15000, rate: 0.15 },
  { upTo: 20000, rate: 0.2 },
  { upTo: 25000, rate: 0.25 },
  { upTo: 30000, rate: 0.3 },
];
export const FEATURED_BONUS = 1.35;
export const EXTRACT_SECONDS = 12;
export const SPLIT_SECONDS = 0.4;
export const NODE_W = 210;
export const NODE_H = 112;
export const START_SLOTS = 8;
export const SLOT_STEP = 4;
export const SLOT_COST = 300;
export const SLOT_COST_GROWTH = 1.2;
export const WAREHOUSE_COST = 450;
export const WAREHOUSE_COST_STEP = 250;
export const WAREHOUSE_LIMIT = 6;

export const ITEMS: Record<ItemId, ItemDef> = {
  logs: { name: 'Брёвна', basePrice: 8, marketSize: 40 },
  ore: { name: 'Руда', basePrice: 10, marketSize: 30 },
  pigment: { name: 'Пигмент', basePrice: 12, marketSize: 30 },
  oil: { name: 'Масло', basePrice: 6, marketSize: 40 },
  fiber: { name: 'Волокно', basePrice: 7, marketSize: 40 },
  sand: { name: 'Песок', basePrice: 6, marketSize: 50 },
  sawdust: { name: 'Опилки', basePrice: 2, marketSize: 80 },
  fuel: { name: 'Топливо', basePrice: 18, marketSize: 40 },
  planks: { name: 'Доски', basePrice: 24, marketSize: 30 },
  blanks: { name: 'Заготовки', basePrice: 60, marketSize: 18 },
  fabric: { name: 'Ткань', basePrice: 38, marketSize: 20 },
  upholstery: { name: 'Обивка', basePrice: 90, marketSize: 14 },
  paint: { name: 'Краска', basePrice: 34, marketSize: 20 },
  fittings: { name: 'Фурнитура', basePrice: 22, marketSize: 40 },
  glass: { name: 'Стекло', basePrice: 70, marketSize: 20 },
  plastic: { name: 'Пластик', basePrice: 44, marketSize: 24 },
  ingots: { name: 'Слитки', basePrice: 55, marketSize: 20 },
  stool: { name: 'Табурет', basePrice: 110, marketSize: 15 },
  table: { name: 'Стол', basePrice: 220, marketSize: 8 },
  wardrobe: { name: 'Шкаф', basePrice: 380, marketSize: 5 },
  paintedStool: { name: 'Крашеный табурет', basePrice: 190, marketSize: 12 },
  paintedTable: { name: 'Крашеный стол', basePrice: 380, marketSize: 6 },
  bed: { name: 'Кровать', basePrice: 480, marketSize: 5 },
  sofa: { name: 'Диван', basePrice: 520, marketSize: 6 },
  set: { name: 'Набор мебели', basePrice: 450, marketSize: 5 },
  glassTable: { name: 'Стеклянный стол', basePrice: 620, marketSize: 6 },
  plasticChair: { name: 'Пластиковый стул', basePrice: 170, marketSize: 16 },
  gardenSet: { name: 'Садовый набор', basePrice: 1150, marketSize: 4 },
  shelf: { name: 'Стеллаж', basePrice: 300, marketSize: 9 },
  armchair: { name: 'Кресло', basePrice: 430, marketSize: 7 },
  dresser: { name: 'Комод', basePrice: 520, marketSize: 6 },
  kitchen: { name: 'Кухонный гарнитур', basePrice: 980, marketSize: 4 },
};

export const RECIPES: Record<RecipeId, RecipeDef> = {
  planks: {
    id: 'planks',
    machine: 'sawmill',
    name: 'Распиловка',
    inputs: { logs: 1 },
    output: 'planks',
    outputAmount: 2,
    extraOutputs: { sawdust: 1 },
    seconds: 20,
  },
  blanks: {
    id: 'blanks',
    machine: 'planer',
    name: 'Строжка',
    inputs: { planks: 2 },
    output: 'blanks',
    outputAmount: 1,
    extraOutputs: { sawdust: 1 },
    seconds: 18,
  },
  fabric: {
    id: 'fabric',
    machine: 'loom',
    name: 'Ткачество',
    inputs: { fiber: 2 },
    output: 'fabric',
    outputAmount: 1,
    seconds: 25,
  },
  upholstery: {
    id: 'upholstery',
    machine: 'sewing',
    name: 'Обивка',
    inputs: { fabric: 2 },
    output: 'upholstery',
    outputAmount: 1,
    seconds: 22,
  },
  paint: {
    id: 'paint',
    machine: 'paintMill',
    name: 'Замес краски',
    inputs: { pigment: 1, oil: 1 },
    output: 'paint',
    outputAmount: 1,
    seconds: 16,
  },
  fittings: {
    id: 'fittings',
    machine: 'metalworks',
    name: 'Металлообработка',
    inputs: { ore: 1 },
    output: 'fittings',
    outputAmount: 1,
    seconds: 20,
  },
  fuel: {
    id: 'fuel',
    machine: 'furnace',
    name: 'Топка печи',
    inputs: { sawdust: 2 },
    output: 'fuel',
    outputAmount: 1,
    seconds: 14,
  },
  glass: {
    id: 'glass',
    machine: 'glassworks',
    name: 'Варка стекла',
    inputs: { sand: 2, fuel: 1 },
    output: 'glass',
    outputAmount: 1,
    seconds: 22,
    tech: 'glassTech',
  },
  plastic: {
    id: 'plastic',
    machine: 'chemical',
    name: 'Полимеризация',
    inputs: { oil: 2 },
    output: 'plastic',
    outputAmount: 1,
    seconds: 24,
    tech: 'plasticTech',
  },
  ingots: {
    id: 'ingots',
    machine: 'smelter',
    name: 'Плавка',
    inputs: { ore: 2, fuel: 1 },
    output: 'ingots',
    outputAmount: 1,
    seconds: 26,
    tech: 'metallurgy',
  },
  stool: {
    id: 'stool',
    machine: 'workbench',
    name: 'Табурет',
    inputs: { blanks: 1, fittings: 1 },
    output: 'stool',
    outputAmount: 1,
    extraOutputs: { sawdust: 1 },
    seconds: 15,
  },
  table: {
    id: 'table',
    machine: 'workbench',
    name: 'Стол',
    inputs: { blanks: 2, fittings: 2 },
    output: 'table',
    outputAmount: 1,
    extraOutputs: { sawdust: 1 },
    seconds: 30,
  },
  wardrobe: {
    id: 'wardrobe',
    machine: 'workbench',
    name: 'Шкаф',
    inputs: { blanks: 4, fittings: 2 },
    output: 'wardrobe',
    outputAmount: 1,
    extraOutputs: { sawdust: 2 },
    seconds: 40,
  },
  paintedStool: {
    id: 'paintedStool',
    machine: 'paintShop',
    name: 'Крашеный табурет',
    inputs: { stool: 1, paint: 1 },
    output: 'paintedStool',
    outputAmount: 1,
    seconds: 12,
  },
  paintedTable: {
    id: 'paintedTable',
    machine: 'paintShop',
    name: 'Крашеный стол',
    inputs: { table: 1, paint: 2 },
    output: 'paintedTable',
    outputAmount: 1,
    seconds: 20,
  },
  bed: {
    id: 'bed',
    machine: 'upholsterer',
    name: 'Кровать',
    inputs: { blanks: 3, upholstery: 2, fittings: 1 },
    output: 'bed',
    outputAmount: 1,
    seconds: 45,
  },
  sofa: {
    id: 'sofa',
    machine: 'upholsterer',
    name: 'Диван',
    inputs: { blanks: 2, upholstery: 3, fittings: 2 },
    output: 'sofa',
    outputAmount: 1,
    seconds: 50,
  },
  set: {
    id: 'set',
    machine: 'assembly',
    name: 'Набор',
    inputs: { stool: 1, table: 1 },
    output: 'set',
    outputAmount: 1,
    seconds: 25,
  },
  glassTable: {
    id: 'glassTable',
    machine: 'workbench',
    name: 'Стеклянный стол',
    inputs: { blanks: 2, glass: 2, fittings: 2 },
    output: 'glassTable',
    outputAmount: 1,
    seconds: 38,
    tech: 'glassTech',
  },
  plasticChair: {
    id: 'plasticChair',
    machine: 'workbench',
    name: 'Пластиковый стул',
    inputs: { plastic: 2, fittings: 1 },
    output: 'plasticChair',
    outputAmount: 1,
    seconds: 18,
    tech: 'plasticTech',
  },
  gardenSet: {
    id: 'gardenSet',
    machine: 'assembly',
    name: 'Садовый набор',
    inputs: { plasticChair: 2, glassTable: 1, ingots: 2 },
    output: 'gardenSet',
    outputAmount: 1,
    seconds: 55,
    tech: 'luxury',
  },
  shelf: {
    id: 'shelf',
    machine: 'workbench',
    name: 'Стеллаж',
    inputs: { planks: 1, fittings: 1 },
    output: 'shelf',
    outputAmount: 1,
    extraOutputs: { sawdust: 1 },
    seconds: 12,
    tech: 'joinery',
  },
  dresser: {
    id: 'dresser',
    machine: 'workbench',
    name: 'Комод',
    inputs: { planks: 3, fittings: 2, paint: 1 },
    output: 'dresser',
    outputAmount: 1,
    extraOutputs: { sawdust: 1 },
    seconds: 24,
    tech: 'joinery',
  },
  armchair: {
    id: 'armchair',
    machine: 'upholsterer',
    name: 'Кресло',
    inputs: { planks: 1, upholstery: 2, fabric: 1 },
    output: 'armchair',
    outputAmount: 1,
    seconds: 28,
    tech: 'comfort',
  },
  kitchen: {
    id: 'kitchen',
    machine: 'assembly',
    name: 'Кухонный гарнитур',
    inputs: { planks: 3, glass: 1, fittings: 3, paint: 1 },
    output: 'kitchen',
    outputAmount: 1,
    seconds: 42,
    tech: 'modular',
  },
};

export const MACHINES: Record<MachineType, MachineDef> = {
  logger: { type: 'logger', name: 'Делянка', cost: 300, category: 'extract', extract: 'logs', recipes: [] },
  mine: { type: 'mine', name: 'Рудник', cost: 340, category: 'extract', extract: 'ore', recipes: [] },
  quarry: { type: 'quarry', name: 'Карьер пигмента', cost: 320, category: 'extract', extract: 'pigment', recipes: [] },
  oilWell: { type: 'oilWell', name: 'Маслобойня', cost: 360, category: 'extract', extract: 'oil', recipes: [] },
  plantation: { type: 'plantation', name: 'Плантация', cost: 330, category: 'extract', extract: 'fiber', recipes: [] },
  sandpit: {
    type: 'sandpit',
    name: 'Песчаный карьер',
    cost: 340,
    category: 'extract',
    extract: 'sand',
    recipes: [],
    tech: 'glassTech',
  },
  sawmill: { type: 'sawmill', name: 'Пилорама', cost: 380, category: 'craft', recipes: ['planks'] },
  metalworks: { type: 'metalworks', name: 'Металлоцех', cost: 360, category: 'craft', recipes: ['fittings'] },
  smelter: {
    type: 'smelter',
    name: 'Литейный цех',
    cost: 560,
    category: 'craft',
    recipes: ['ingots'],
    tech: 'metallurgy',
  },
  planer: { type: 'planer', name: 'Строгальня', cost: 420, category: 'craft', recipes: ['blanks'] },
  workbench: {
    type: 'workbench',
    name: 'Верстак',
    cost: 320,
    category: 'craft',
    recipes: ['stool', 'table', 'wardrobe', 'glassTable', 'plasticChair', 'shelf', 'dresser'],
  },
  loom: { type: 'loom', name: 'Ткацкий станок', cost: 430, category: 'craft', recipes: ['fabric'] },
  sewing: { type: 'sewing', name: 'Швейная', cost: 400, category: 'craft', recipes: ['upholstery'] },
  paintMill: { type: 'paintMill', name: 'Красочная', cost: 380, category: 'craft', recipes: ['paint'] },
  furnace: { type: 'furnace', name: 'Печь', cost: 300, category: 'craft', recipes: ['fuel'] },
  glassworks: {
    type: 'glassworks',
    name: 'Стеклодувня',
    cost: 480,
    category: 'craft',
    recipes: ['glass'],
    tech: 'glassTech',
  },
  chemical: {
    type: 'chemical',
    name: 'Химзавод',
    cost: 520,
    category: 'craft',
    recipes: ['plastic'],
    tech: 'plasticTech',
  },
  paintShop: {
    type: 'paintShop',
    name: 'Покрасочная',
    cost: 460,
    category: 'craft',
    recipes: ['paintedStool', 'paintedTable'],
  },
  upholsterer: {
    type: 'upholsterer',
    name: 'Обивочная',
    cost: 540,
    category: 'craft',
    recipes: ['bed', 'sofa', 'armchair'],
  },
  assembly: {
    type: 'assembly',
    name: 'Сборка',
    cost: 620,
    category: 'craft',
    recipes: ['set', 'gardenSet', 'kitchen'],
  },
  splitter: {
    type: 'splitter',
    name: 'Разветвитель',
    cost: 180,
    category: 'logistics',
    recipes: [],
    splitter: true,
  },
};

export const MACHINE_GROUPS: { title: string; types: MachineType[] }[] = [
  { title: 'Добыча', types: ['logger', 'mine', 'quarry', 'oilWell', 'plantation', 'sandpit'] },
  {
    title: 'Переработка',
    types: ['sawmill', 'planer', 'metalworks', 'smelter', 'loom', 'sewing', 'paintMill', 'furnace', 'glassworks', 'chemical'],
  },
  { title: 'Мебель', types: ['workbench', 'paintShop', 'upholsterer', 'assembly'] },
  { title: 'Логистика', types: ['splitter'] },
];

export const TECHS: Record<TechId, TechDef> = {
  lean: {
    id: 'lean',
    name: 'Бережливое производство',
    description: '+10% к скорости всех зданий',
    cost: 1000,
    requires: [],
    unlocks: ['Ускорение производства'],
  },
  marketing: {
    id: 'marketing',
    name: 'Маркетинг',
    description: '+10% к цене продажи',
    cost: 1200,
    requires: [],
    unlocks: ['Наценка на все товары'],
  },
  glassTech: {
    id: 'glassTech',
    name: 'Стеклодувное дело',
    description: 'Песок, стекло и стеклянная мебель',
    cost: 1600,
    requires: ['lean'],
    unlocks: ['Песчаный карьер', 'Стеклодувня', 'Стеклянный стол'],
  },
  plasticTech: {
    id: 'plasticTech',
    name: 'Полимеры',
    description: 'Пластик из масла и пластиковая мебель',
    cost: 1800,
    requires: ['marketing'],
    unlocks: ['Химзавод', 'Пластиковый стул'],
  },
  metallurgy: {
    id: 'metallurgy',
    name: 'Металлургия',
    description: 'Слитки из руды и топлива',
    cost: 2000,
    requires: ['lean'],
    unlocks: ['Литейный цех', 'Слитки'],
  },
  luxury: {
    id: 'luxury',
    name: 'Премиальная линейка',
    description: 'Садовый набор из стекла, пластика и металла',
    cost: 2600,
    requires: ['glassTech', 'plasticTech', 'metallurgy'],
    unlocks: ['Садовый набор'],
  },
  logistics: {
    id: 'logistics',
    name: 'Логистика',
    description: 'Быстрые разветвители и скидка на копирование',
    cost: 1100,
    requires: ['lean'],
    unlocks: ['Разветвители на 50% быстрее', 'Копирование дешевле на 15%'],
    effects: { splitSpeed: 0.5, copyDiscount: 0.15 },
  },
  joinery: {
    id: 'joinery',
    name: 'Столярное дело',
    description: 'Новые изделия из досок и фурнитуры',
    cost: 1400,
    requires: ['lean'],
    unlocks: ['Стеллаж', 'Комод'],
  },
  comfort: {
    id: 'comfort',
    name: 'Комфорт',
    description: 'Мягкая мебель для гостиной',
    cost: 1500,
    requires: ['marketing'],
    unlocks: ['Кресло'],
  },
  modular: {
    id: 'modular',
    name: 'Модульные решения',
    description: 'Кухонный гарнитур из дерева, стекла и фурнитуры',
    cost: 2600,
    requires: ['joinery', 'comfort'],
    unlocks: ['Кухонный гарнитур'],
  },
  export: {
    id: 'export',
    name: 'Экспорт',
    description: 'Дальние поставки поднимают цену продажи',
    cost: 2200,
    requires: ['marketing', 'logistics'],
    unlocks: ['+10% к цене продажи'],
    effects: { price: 0.1 },
  },
};

export const TECH_ORDER: TechId[] = [
  'lean',
  'marketing',
  'glassTech',
  'plasticTech',
  'metallurgy',
  'luxury',
  'logistics',
  'joinery',
  'comfort',
  'modular',
  'export',
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'firstThousand',
    name: 'Первая тысяча',
    description: 'Заработать 1 000 ₽ на продажах',
    bonus: '+5% к цене продажи',
    target: 1000,
    progress: (state) => state.metrics.revenue,
    effect: { price: 0.05 },
  },
  {
    id: 'hundredGoods',
    name: 'Поток',
    description: 'Произвести 100 единиц продукции',
    bonus: '+5% к скорости',
    target: 100,
    progress: (state) => state.metrics.produced,
    effect: { speed: 0.05 },
  },
  {
    id: 'tenBuildings',
    name: 'Заводской масштаб',
    description: 'Держать 10 зданий одновременно',
    bonus: '−10% к стоимости исследований',
    target: 10,
    progress: (state) => state.machines.length,
    effect: { research: 0.1 },
  },
  {
    id: 'fuelMaster',
    name: 'Печник',
    description: 'Произвести 20 топлива',
    bonus: '+5% к скорости',
    target: 20,
    progress: (state) => state.metrics.byItem.fuel ?? 0,
    effect: { speed: 0.05 },
  },
  {
    id: 'firstRepay',
    name: 'С чистой совестью',
    description: 'Полностью погасить первый кредит',
    bonus: '+300 ₽ сразу',
    target: 1,
    progress: (state) => state.repaidLoans,
    reward: 300,
  },
  {
    id: 'threeWarehouses',
    name: 'Складская империя',
    description: 'Построить три склада',
    bonus: '+500 ₽ сразу',
    target: 3,
    progress: (state) => state.warehouses.length,
    reward: 500,
  },
  {
    id: 'fourTechs',
    name: 'Научный подход',
    description: 'Изучить четыре технологии',
    bonus: '+5% к скорости',
    target: 4,
    progress: (state) => state.researched.length,
    effect: { speed: 0.05 },
  },
  {
    id: 'magnate',
    name: 'Магнат',
    description: 'Накопить 25 000 ₽ в кассе',
    bonus: '+10% к цене продажи',
    target: 25000,
    progress: (state) => state.metrics.maxMoney,
    effect: { price: 0.1 },
  },
  {
    id: 'tirage',
    name: 'Тираж',
    description: 'Скопировать три здания',
    bonus: '+250 ₽ сразу',
    target: 3,
    progress: (state) => state.metrics.copied,
    reward: 250,
  },
  {
    id: 'copier',
    name: 'Копировальщик',
    description: 'Скопировать 25 зданий',
    bonus: '+5% к скорости',
    target: 25,
    progress: (state) => state.metrics.copied,
    effect: { speed: 0.05 },
  },
  {
    id: 'logistics',
    name: 'Логист',
    description: 'Держать пять разветвителей одновременно',
    bonus: '+5% к скорости',
    target: 5,
    progress: (state) => state.machines.filter((machine) => MACHINES[machine.type].splitter).length,
    effect: { speed: 0.05 },
  },
  {
    id: 'sortingHub',
    name: 'Сортировочный узел',
    description: 'Держать десять разветвителей одновременно',
    bonus: '+750 ₽ сразу',
    target: 10,
    progress: (state) => state.machines.filter((machine) => MACHINES[machine.type].splitter).length,
    reward: 750,
  },
  {
    id: 'marketPlayer',
    name: 'Рыночный игрок',
    description: 'Продать 500 единиц товара',
    bonus: '+5% к цене продажи',
    target: 500,
    progress: (state) => state.metrics.sold,
    effect: { price: 0.05 },
  },
  {
    id: 'turnover',
    name: 'Оборот',
    description: 'Заработать 10 000 ₽ на продажах',
    bonus: '+1 000 ₽ сразу',
    target: 10000,
    progress: (state) => state.metrics.revenue,
    reward: 1000,
  },
  {
    id: 'assortment',
    name: 'Ассортимент',
    description: 'Произвести десять разных товаров',
    bonus: '−5% к стоимости исследований',
    target: 10,
    progress: (state) => Object.values(state.metrics.byItem).filter((count) => (count ?? 0) > 0).length,
    effect: { research: 0.05 },
  },
  {
    id: 'builder',
    name: 'Застройщик',
    description: 'Построить 30 зданий за всё время',
    bonus: '+500 ₽ сразу',
    target: 30,
    progress: (state) => state.metrics.built,
    reward: 500,
  },
  {
    id: 'optimizer',
    name: 'Оптимизатор',
    description: 'Разобрать пять зданий',
    bonus: '+300 ₽ сразу',
    target: 5,
    progress: (state) => state.metrics.demolished,
    reward: 300,
  },
  {
    id: 'academy',
    name: 'Академия',
    description: 'Изучить все технологии',
    bonus: '+10% к скорости',
    target: TECH_ORDER.length,
    progress: (state) => state.researched.length,
    effect: { speed: 0.1 },
  },
  {
    id: 'week',
    name: 'Полная неделя',
    description: 'Продержаться семь дней',
    bonus: '+500 ₽ сразу',
    target: 7,
    progress: (state) => state.day,
    reward: 500,
  },
];

export const ACHIEVEMENT_BY_ID: Record<AchievementId, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]),
) as Record<AchievementId, AchievementDef>;

export const ITEM_ORDER: ItemId[] = [
  'logs',
  'ore',
  'pigment',
  'oil',
  'fiber',
  'sand',
  'sawdust',
  'fuel',
  'planks',
  'blanks',
  'fabric',
  'upholstery',
  'paint',
  'fittings',
  'glass',
  'plastic',
  'ingots',
  'stool',
  'table',
  'wardrobe',
  'paintedStool',
  'paintedTable',
  'bed',
  'sofa',
  'set',
  'glassTable',
  'plasticChair',
  'gardenSet',
  'shelf',
  'armchair',
  'dresser',
  'kitchen',
];

export const DEMAND_ROTATION: ItemId[] = [
  'stool',
  'table',
  'wardrobe',
  'paintedStool',
  'paintedTable',
  'bed',
  'sofa',
  'set',
  'glassTable',
  'plasticChair',
  'gardenSet',
  'shelf',
  'armchair',
  'dresser',
  'kitchen',
];

export const START_INVENTORY: Partial<Record<ItemId, number>> = {
  fittings: 10,
};

export const SINK_POSITIONS: Record<'market' | 'warehouse', Point> = {
  market: { x: 24, y: 336 },
  warehouse: { x: 254, y: 336 },
};

export function defaultMachinePosition(index: number): Point {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return { x: 24 + col * (NODE_W + 30), y: 24 + row * (NODE_H + 46) };
}

export function warehouseLabel(index: number): string {
  return `Склад ${index + 1}`;
}

export function machineLabels(machines: MachineState[]): Record<string, string> {
  const totals: Partial<Record<MachineType, number>> = {};
  const seen: Partial<Record<MachineType, number>> = {};

  for (const machine of machines) {
    totals[machine.type] = (totals[machine.type] ?? 0) + 1;
  }

  const labels: Record<string, string> = {};
  for (const machine of machines) {
    seen[machine.type] = (seen[machine.type] ?? 0) + 1;
    const index = seen[machine.type] ?? 1;
    labels[machine.id] =
      (totals[machine.type] ?? 0) > 1 ? `${MACHINES[machine.type].name} №${index}` : MACHINES[machine.type].name;
  }
  return labels;
}
