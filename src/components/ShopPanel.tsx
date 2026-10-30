import { formatMoney, recipeSummary } from '../format';
import {
  BUFFER_LIMIT,
  EXTRACT_SECONDS,
  ITEMS,
  MACHINE_GROUPS,
  MACHINES,
  MAX_LEVEL,
  RECIPES,
  SLOT_COST_GROWTH,
  SLOT_STEP,
  SPLIT_SECONDS,
  TECHS,
  WAREHOUSE_LIMIT,
  warehouseLabel,
} from '../sim/data';
import {
  extractorYield,
  findFreePosition,
  isMachineUnlocked,
  isRecipeUnlocked,
  slotExpandCost,
  warehouseCost,
} from '../sim/engine';
import type { GameState, MachineType } from '../sim/types';
import { useGame } from '../store';
import { IconBuild, IconLock } from './icons';
import { MachineArt } from './MachineArt';

function BuildCard({
  type,
  state,
  onBuild,
}: {
  type: MachineType;
  state: GameState;
  onBuild: (type: MachineType) => void;
}) {
  const def = MACHINES[type];
  const extractor = def.category === 'extract';
  const splitter = Boolean(def.splitter);
  const locked = !isMachineUnlocked(state, type);
  const techName = def.tech ? TECHS[def.tech].name : null;
  const slotsFree = state.machines.length < state.slotLimit;
  const affordable = state.money >= def.cost;
  const canBuild = !locked && slotsFree && affordable;
  const reason = locked
    ? `Технология: ${techName}`
    : !slotsFree
      ? 'Нет свободных слотов'
      : !affordable
        ? 'Не хватает денег'
        : null;
  const tagClass = splitter ? 'tag-logistics' : extractor ? 'tag-extract' : 'tag-craft';
  const tagLabel = splitter ? 'Логистика' : extractor ? 'Добыча' : 'Производство';

  return (
    <article className={['build-card', locked ? 'is-locked' : ''].filter(Boolean).join(' ')}>
      <div className="build-art" aria-hidden="true">
        <MachineArt kind={type} />
      </div>
      <header className="build-card-head">
        <div>
          <h3>{def.name}</h3>
          <span className={`tag ${tagClass}`}>{tagLabel}</span>
        </div>
        <strong className="build-price">{formatMoney(def.cost)}</strong>
      </header>

      {splitter ? (
        <div className="build-effect">
          <p>
            Принимает поток от одного здания и разводит его по очереди на два выхода. Если приёмник заполнен,
            пробует второй.
          </p>
          <div className="build-meta">
            <span>2 выхода</span>
            <span>такт {SPLIT_SECONDS} с</span>
            <span>буфер {BUFFER_LIMIT}</span>
          </div>
        </div>
      ) : extractor && def.extract ? (
        <div className="build-effect">
          <p>
            Добывает <strong>{ITEMS[def.extract].name}</strong> каждые {EXTRACT_SECONDS} с. За каждый уровень выход
            удваивается: 1 → 2 → 4 → 8.
          </p>
          <div className="build-meta">
            <span>Ур. 1 · ×{extractorYield(1)}</span>
            <span>Ур. 4 · ×{extractorYield(MAX_LEVEL)}</span>
          </div>
        </div>
      ) : (
        <ul className="build-recipes">
          {def.recipes.map((id) => {
            const recipe = RECIPES[id];
            const unlocked = isRecipeUnlocked(state, id);
            return (
              <li key={id} className={unlocked ? '' : 'locked'}>
                <span className="recipe-name">{recipe.name}</span>
                <span className="recipe-flow">{recipeSummary(recipe)}</span>
                {!unlocked && recipe.tech && (
                  <span className="recipe-lock">
                    <IconLock /> {TECHS[recipe.tech].name}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {locked && (
        <p className="build-reason">
          <IconLock /> Нужна технология «{techName}»
        </p>
      )}

      <button className="btn btn-primary btn-block" onClick={() => onBuild(type)} disabled={!canBuild}>
        <IconBuild />
        {reason ?? 'Построить'}
      </button>
    </article>
  );
}

export function ShopPanel() {
  const state = useGame((store) => store.state);
  const build = useGame((store) => store.buildMachine);
  const buildHouse = useGame((store) => store.buildWarehouse);
  const expand = useGame((store) => store.expandSlots);
  const requestFocus = useGame((store) => store.requestFocus);
  const setPanel = useGame((store) => store.setPanel);

  const expandCost = slotExpandCost(state);
  const slotsFull = state.machines.length >= state.slotLimit;
  const houseCost = warehouseCost(state);
  const housesFull = state.warehouses.length >= WAREHOUSE_LIMIT;

  const buyMachine = (type: MachineType) => {
    const snap = useGame.getState().state;
    const id = `m${snap.nextMachineId}`;
    build(type, findFreePosition(snap));
    const after = useGame.getState().state;
    if (after.machines.some((machine) => machine.id === id)) {
      requestFocus(id);
      setPanel(null);
    }
  };

  const buyWarehouse = () => {
    const snap = useGame.getState().state;
    const id = `w${snap.nextWarehouseId}`;
    buildHouse(findFreePosition(snap));
    const after = useGame.getState().state;
    if (after.warehouses.some((warehouse) => warehouse.id === id)) {
      requestFocus(id);
      setPanel(null);
    }
  };

  return (
    <div className="shop-panel">
      <div className="shop-top">
        <div>
          <strong>
            {state.machines.length} / {state.slotLimit}
          </strong>
          <span className="muted small"> зданий</span>
          <p className="hint-inline">
            Лимит можно расширять: +{SLOT_STEP} слота за плату, каждая покупка дороже на{' '}
            {Math.round((SLOT_COST_GROWTH - 1) * 100)}%.
          </p>
        </div>
        <button
          className="btn btn-sm btn-ghost"
          onClick={expand}
          disabled={state.money < expandCost}
          title={`Следующий лимит: ${state.slotLimit + SLOT_STEP}`}
        >
          +{SLOT_STEP} слота · {formatMoney(expandCost)}
        </button>
      </div>

      {slotsFull && (
        <p className="notice-line">Свободных слотов нет. Расширьте лимит, чтобы построить ещё здание.</p>
      )}

      <section className="shop-section">
        <div className="section-title">
          <h3>Склады</h3>
          <span className="muted small">
            {state.warehouses.length} / {WAREHOUSE_LIMIT}
          </span>
        </div>
        <div className="build-grid build-grid-houses">
          <article className="build-card">
            <div className="build-art" aria-hidden="true">
              <MachineArt kind="warehouse" />
            </div>
            <header className="build-card-head">
              <div>
                <h3>Отдельный склад</h3>
                <span className="tag tag-craft">Логистика</span>
              </div>
              <strong className="build-price">{formatMoney(houseCost)}</strong>
            </header>
            <p className="build-effect">
              Собственный запас товаров. Направляйте сюда опилки и топливо, чтобы не смешивать их с мебелью, и
              выбирайте склад как источник сырья в настройках здания.
            </p>
            <p className="build-meta">
              {state.warehouses.map((warehouse, index) => (
                <span key={warehouse.id}>{warehouseLabel(index)}</span>
              ))}
            </p>
            <button className="btn btn-primary btn-block" onClick={buyWarehouse} disabled={housesFull || state.money < houseCost}>
              <IconBuild />
              {housesFull ? 'Максимум складов' : state.money < houseCost ? 'Не хватает денег' : 'Построить склад'}
            </button>
          </article>
        </div>
      </section>

      {MACHINE_GROUPS.map((group) => (
        <section className="shop-section" key={group.title}>
          <div className="section-title">
            <h3>{group.title}</h3>
            <span className="muted small">{group.types.length} зданий</span>
          </div>
          <div className="build-grid">
            {group.types.map((type) => (
              <BuildCard key={type} type={type} state={state} onBuild={buyMachine} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
