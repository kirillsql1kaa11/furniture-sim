export type ItemId =
  | 'logs'
  | 'ore'
  | 'pigment'
  | 'oil'
  | 'fiber'
  | 'sand'
  | 'sawdust'
  | 'fuel'
  | 'planks'
  | 'blanks'
  | 'fabric'
  | 'upholstery'
  | 'paint'
  | 'fittings'
  | 'glass'
  | 'plastic'
  | 'ingots'
  | 'stool'
  | 'table'
  | 'wardrobe'
  | 'paintedStool'
  | 'paintedTable'
  | 'bed'
  | 'sofa'
  | 'set'
  | 'glassTable'
  | 'plasticChair'
  | 'gardenSet'
  | 'shelf'
  | 'armchair'
  | 'dresser'
  | 'kitchen';

export type MachineType =
  | 'logger'
  | 'mine'
  | 'quarry'
  | 'oilWell'
  | 'plantation'
  | 'sandpit'
  | 'sawmill'
  | 'metalworks'
  | 'smelter'
  | 'planer'
  | 'workbench'
  | 'loom'
  | 'sewing'
  | 'paintMill'
  | 'furnace'
  | 'glassworks'
  | 'chemical'
  | 'paintShop'
  | 'upholsterer'
  | 'assembly'
  | 'splitter';

export type RecipeId =
  | 'planks'
  | 'blanks'
  | 'fabric'
  | 'upholstery'
  | 'paint'
  | 'fittings'
  | 'fuel'
  | 'glass'
  | 'plastic'
  | 'ingots'
  | 'stool'
  | 'table'
  | 'wardrobe'
  | 'paintedStool'
  | 'paintedTable'
  | 'bed'
  | 'sofa'
  | 'set'
  | 'glassTable'
  | 'plasticChair'
  | 'gardenSet'
  | 'shelf'
  | 'armchair'
  | 'dresser'
  | 'kitchen';

export type TechId =
  | 'lean'
  | 'marketing'
  | 'glassTech'
  | 'plasticTech'
  | 'metallurgy'
  | 'luxury'
  | 'logistics'
  | 'joinery'
  | 'comfort'
  | 'modular'
  | 'export';

export type AchievementId =
  | 'firstThousand'
  | 'hundredGoods'
  | 'tenBuildings'
  | 'fuelMaster'
  | 'firstRepay'
  | 'threeWarehouses'
  | 'fourTechs'
  | 'magnate'
  | 'tirage'
  | 'copier'
  | 'logistics'
  | 'sortingHub'
  | 'marketPlayer'
  | 'turnover'
  | 'assortment'
  | 'builder'
  | 'optimizer'
  | 'academy'
  | 'week'
  | 'catalog'
  | 'benchMaster'
  | 'fullRange'
  | 'capital'
  | 'industrialist'
  | 'trader'
  | 'megacity'
  | 'perfectionist'
  | 'month'
  | 'splitterWeb'
  | 'cloneArmy';

export type MachineCategory = 'extract' | 'craft' | 'logistics';

export type OutputTarget = string;

export type GameStatus = 'running' | 'bankrupt';

export type LogKind = 'info' | 'money' | 'warn' | 'day';

export interface Point {
  x: number;
  y: number;
}

export interface ItemDef {
  name: string;
  basePrice: number;
  marketSize: number;
}

export interface RecipeDef {
  id: RecipeId;
  machine: MachineType;
  name: string;
  inputs: Partial<Record<ItemId, number>>;
  output: ItemId;
  outputAmount: number;
  extraOutputs?: Partial<Record<ItemId, number>>;
  seconds: number;
  tech?: TechId;
}

export interface MachineDef {
  type: MachineType;
  name: string;
  cost: number;
  category: MachineCategory;
  extract?: ItemId;
  recipes: RecipeId[];
  tech?: TechId;
  splitter?: boolean;
}

export interface TechDef {
  id: TechId;
  name: string;
  description: string;
  cost: number;
  requires: TechId[];
  unlocks: string[];
  effects?: {
    price?: number;
    copyDiscount?: number;
    splitSpeed?: number;
  };
}

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  bonus: string;
  target: number;
  progress: (state: GameState) => number;
  reward?: number;
  effect?: {
    price?: number;
    speed?: number;
    research?: number;
  };
}

export interface MachineState {
  id: string;
  type: MachineType;
  recipeId: RecipeId | null;
  enabled: boolean;
  progress: number;
  level: number;
  xp: number;
  position: Point;
  outputTarget: OutputTarget;
  byproductTarget: OutputTarget;
  inputSource: OutputTarget;
  splitTargets?: [OutputTarget, OutputTarget];
  splitCursor?: number;
  buffer: Partial<Record<ItemId, number>>;
}

export interface WarehouseState {
  id: string;
  position: Point;
  stock: Partial<Record<ItemId, number>>;
}

export interface PriceState {
  factor: number;
}

export interface LogEntry {
  id: number;
  day: number;
  text: string;
  kind: LogKind;
}

export interface DayStats {
  revenue: number;
  spent: number;
}

export interface Metrics {
  produced: number;
  revenue: number;
  sold: number;
  built: number;
  researched: number;
  copied: number;
  demolished: number;
  builtTypes: MachineType[];
  maxMoney: number;
  byItem: Partial<Record<ItemId, number>>;
}

export interface GameState {
  version: number;
  status: GameStatus;
  money: number;
  day: number;
  dayTime: number;
  debt: number;
  featuredItem: ItemId;
  warehouses: WarehouseState[];
  machines: MachineState[];
  prices: Record<ItemId, PriceState>;
  history: Record<ItemId, number[]>;
  log: LogEntry[];
  logSeq: number;
  nextMachineId: number;
  nextWarehouseId: number;
  slotLimit: number;
  slotPurchases: number;
  researched: TechId[];
  achievements: AchievementId[];
  claimed: AchievementId[];
  repaidLoans: number;
  metrics: Metrics;
  stats: DayStats;
}

export interface MissingInput {
  id: ItemId;
  need: number;
  have: number;
}
