import { formatMoney, recipeSummary } from '../format';
import { BUFFER_LIMIT, EXTRACT_SECONDS, ITEMS, MACHINES, MAX_LEVEL, RECIPES, SPLIT_SECONDS, warehouseLabel } from '../sim/data';
import {
  bufferTotal,
  extractorYield,
  isRecipeUnlocked,
  machineSpeed,
  missingInputs,
  upgradeCost,
  xpNeeded,
} from '../sim/engine';
import type { MachineState, RecipeId, WarehouseState } from '../sim/types';
import { nodeProgress, nodeStatus, recipeFor } from '../machineView';
import { useGame } from '../store';
import { IconClose, IconPause, IconPlay } from './icons';
import { MachineArt } from './MachineArt';

interface InspectorProps {
  machine: MachineState;
  labels: Record<string, string>;
  machines: MachineState[];
  warehouses: WarehouseState[];
  onClose: () => void;
}

export function Inspector({ machine, labels, machines, warehouses, onClose }: InspectorProps) {
  const state = useGame((store) => store.state);
  const toggle = useGame((store) => store.toggleMachine);
  const changeRecipe = useGame((store) => store.setRecipe);
  const changeInput = useGame((store) => store.setInputSource);
  const setTarget = useGame((store) => store.setOutputTarget);
  const setByproduct = useGame((store) => store.setByproductTarget);
  const setSplit = useGame((store) => store.setSplitTarget);
  const upgrade = useGame((store) => store.upgradeMachine);
  const drain = useGame((store) => store.clearBuffer);
  const copyMachine = useGame((store) => store.copyMachines);
  const requestFocus = useGame((store) => store.requestFocus);

  const def = MACHINES[machine.type];
  const extractor = def.category === 'extract';
  const splitter = Boolean(def.splitter);
  const recipe = recipeFor(machine);
  const missing = recipe ? missingInputs(state, machine, recipe) : [];
  const status = nodeStatus(machine, state);
  const stored = bufferTotal(machine.buffer);
  const nextCost = upgradeCost(machine.level);
  const need = xpNeeded(machine.level);
  const maxed = machine.level >= MAX_LEVEL;
  const label = labels[machine.id] ?? def.name;
  const progress = nodeProgress(machine);
  const effect = extractor ? `добыча ×${extractorYield(machine.level)}` : `скорость ×${machineSpeed(machine.level).toFixed(2)}`;
  const nextEffect = extractor ? `×${extractorYield(machine.level + 1)}` : `+25% к скорости`;
  const xpPercent = need ? Math.min(100, (machine.xp / need) * 100) : 100;
  const remaining = extractor
    ? Math.max(0, Math.ceil(EXTRACT_SECONDS - machine.progress))
    : recipe
      ? Math.max(0, Math.ceil((recipe.seconds - machine.progress) / machineSpeed(machine.level)))
      : 0;
  const canUpgrade = !maxed && (need === null || machine.xp >= need) && state.money >= nextCost;
  const targetName = (id: string): string => {
    if (id === 'market') return 'Продажа';
    const index = warehouses.findIndex((warehouse) => warehouse.id === id);
    return index >= 0 ? warehouseLabel(index) : labels[id] ?? id;
  };
  const inputName = machine.inputSource === 'any' ? 'Любой склад' : targetName(machine.inputSource);
  const splitTargets = machine.splitTargets ?? [machine.outputTarget, machine.outputTarget];
  const targetOptions = (
    <>
      {warehouses.map((warehouse, index) => (
        <option key={warehouse.id} value={warehouse.id}>
          {warehouseLabel(index)}
        </option>
      ))}
      <option value="market">Продажа</option>
      {machines
        .filter((item) => item.id !== machine.id && (!splitter || !MACHINES[item.type].splitter))
        .map((item) => (
          <option key={item.id} value={item.id}>
            {labels[item.id]}
          </option>
        ))}
    </>
  );
  const canCopy = state.money >= def.cost && state.machines.length < state.slotLimit;
  const copyOne = () => {
    const created = copyMachine([machine.id]);
    if (created[0]) requestFocus(created[0]);
  };

  return (
    <aside className="inspector" aria-label={`Настройки: ${label}`}>
      <header className="inspector-head">
        <span className="inspector-art" aria-hidden="true">
          <MachineArt kind={machine.type} />
        </span>
        <div>
          <span className="eyebrow">{splitter ? 'Логистика' : extractor ? 'Добыча' : 'Производство'}</span>
          <h2>{label}</h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Закрыть настройки" title="Закрыть">
          <IconClose />
        </button>
      </header>

      <div className="inspector-status">
        <span className={`chip chip-${status === 'Работает' || status === 'Добывает' || status === 'Распределяет' ? 'ok' : machine.enabled ? 'warn' : 'wait'}`}>
          {status}
        </span>
        {machine.progress > 0 && !splitter && <span className="muted small">ещё {remaining} с</span>}
        {splitter ? (
          <span className="muted small">2 выхода</span>
        ) : (
          <span className="muted small">Ур. {machine.level}</span>
        )}
      </div>

      {!splitter && (
        <div className="xp-block">
          <div className="xp-head">
            <span>Опыт</span>
            <span>{need ? `${machine.xp} / ${need} XP` : `${machine.xp} XP · максимум`}</span>
          </div>
          <div className="xp-bar" aria-hidden="true">
            <span style={{ width: `${xpPercent}%` }} />
          </div>
          <p className="hint-inline">
            {maxed
              ? `Максимальный уровень. Сейчас ${effect}.`
              : `До ур. ${machine.level + 1} нужно ${need ?? 0} XP. Опыт капает за каждый цикл.`}
          </p>
        </div>
      )}

      {splitter ? (
        <div className="extract-box">
          <div>
            <span className="muted small">Режим</span>
            <strong>чередование</strong>
          </div>
          <div>
            <span className="muted small">Такт</span>
            <strong>{SPLIT_SECONDS} с</strong>
          </div>
          <div>
            <span className="muted small">Буфер</span>
            <strong>
              {stored}/{BUFFER_LIMIT}
            </strong>
          </div>
        </div>
      ) : extractor && def.extract ? (
        <div className="extract-box">
          <div>
            <span className="muted small">Добывает</span>
            <strong>
              {ITEMS[def.extract].name} ×{extractorYield(machine.level)}
            </strong>
          </div>
          <div>
            <span className="muted small">Цикл</span>
            <strong>{EXTRACT_SECONDS} с</strong>
          </div>
          <div>
            <span className="muted small">Следующий уровень</span>
            <strong>{nextEffect}</strong>
          </div>
        </div>
      ) : (
        <>
          <label className="field">
            <span>Рецепт</span>
            <select
              value={machine.recipeId ?? ''}
              onChange={(event) => changeRecipe(machine.id, event.target.value as RecipeId)}
              disabled={machine.progress > 0 || def.recipes.length === 0}
            >
              {def.recipes.map((id) => {
                const unlocked = isRecipeUnlocked(state, id);
                return (
                  <option key={id} value={id} disabled={!unlocked}>
                    {RECIPES[id].name}
                    {unlocked ? '' : ' · закрыто'}
                  </option>
                );
              })}
            </select>
          </label>
          {recipe && <p className="recipe-line">{recipeSummary(recipe)}</p>}
          {missing.length > 0 && (
            <p className="missing-line">
              Не хватает: {missing.map((item) => `${ITEMS[item.id].name} ${item.have}/${item.need}`).join(', ')}
            </p>
          )}
        </>
      )}

      {!extractor && !splitter && (
        <label className="field">
          <span>Сырьё со склада</span>
          <select value={machine.inputSource} onChange={(event) => changeInput(machine.id, event.target.value)}>
            <option value="any">Любой склад</option>
            {warehouses.map((warehouse, index) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouseLabel(index)}
              </option>
            ))}
          </select>
        </label>
      )}

      {splitter ? (
        <>
          <label className="field">
            <span>Первый выход</span>
            <select value={splitTargets[0]} onChange={(event) => setSplit(machine.id, 0, event.target.value)}>
              {targetOptions}
            </select>
          </label>
          <label className="field">
            <span>Второй выход</span>
            <select value={splitTargets[1]} onChange={(event) => setSplit(machine.id, 1, event.target.value)}>
              {targetOptions}
            </select>
          </label>
        </>
      ) : (
        <label className="field">
          <span>Куда отправлять</span>
          <select value={machine.outputTarget} onChange={(event) => setTarget(machine.id, event.target.value)}>
            {targetOptions}
          </select>
        </label>
      )}

      {recipe && recipe.extraOutputs && Object.keys(recipe.extraOutputs).length > 0 && (
        <label className="field">
          <span>Побочный выход</span>
          <select value={machine.byproductTarget} onChange={(event) => setByproduct(machine.id, event.target.value)}>
            {warehouses.map((warehouse, index) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouseLabel(index)}
              </option>
            ))}
            <option value="market">Продажа</option>
            {machines
              .filter((item) => item.id !== machine.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {labels[item.id]}
                </option>
              ))}
          </select>
        </label>
      )}

      <p className="hint-inline">
        {splitter
          ? `Отдаёт по одной единице каждые ${SPLIT_SECONDS} с: ${targetName(splitTargets[0])} → ${targetName(splitTargets[1])}. Если приёмник заполнен, пробует второй выход.`
          : extractor
            ? `Отправляет: ${targetName(machine.outputTarget)}`
            : `Забирает: ${inputName} · отправляет: ${targetName(machine.outputTarget)}${
                recipe && recipe.extraOutputs && Object.keys(recipe.extraOutputs).length > 0
                  ? ` · отходы: ${targetName(machine.byproductTarget)}`
                  : ''
              }`}
      </p>

      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-label={`${splitter ? 'Заполнение буфера' : 'Прогресс'}: ${label}`}
      >
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="buffer-box">
        <span>
          Буфер {stored}/{BUFFER_LIMIT}
          {stored > 0
            ? `: ${Object.entries(machine.buffer)
                .map(([id, count]) => `${ITEMS[id as keyof typeof ITEMS].name} ${count ?? 0}`)
                .join(', ')}`
            : ''}
        </span>
        {stored > 0 && (
          <button className="text-btn" onClick={() => drain(machine.id)}>
            Выгрузить
          </button>
        )}
      </div>

      {!splitter && (
        <div className="upgrade-box">
          <div>
            <strong>Улучшение</strong>
            <span className="muted small">
              {maxed ? 'Максимум' : `${nextEffect} · ${formatMoney(nextCost)} · опыт ${machine.xp}/${need ?? 0}`}
            </span>
          </div>
          <button
            className="btn btn-sm btn-accent"
            onClick={() => upgrade(machine.id)}
            disabled={!canUpgrade}
            title={!canUpgrade && !maxed ? 'Нужны деньги и опыт' : undefined}
          >
            {maxed ? 'Максимум' : `Улучшить · ${formatMoney(nextCost)}`}
          </button>
        </div>
      )}

      <button
        className="btn btn-ghost"
        onClick={copyOne}
        disabled={!canCopy}
        title="Копия начнёт с первого уровня"
      >
        Копировать · {formatMoney(def.cost)}
      </button>

      <button className="btn btn-ghost" onClick={() => toggle(machine.id)} aria-pressed={!machine.enabled}>
        {machine.enabled ? <IconPause /> : <IconPlay />}
        {machine.enabled ? 'Пауза' : 'Запустить'}
      </button>
    </aside>
  );
}
