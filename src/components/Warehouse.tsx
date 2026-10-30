import { useState } from 'react';
import { formatMoney } from '../format';
import { ITEMS, ITEM_ORDER, WAREHOUSE_LIMIT, warehouseLabel } from '../sim/data';
import { findFreePosition, totalStock, warehouseCost, warehouseStockTotal } from '../sim/engine';
import { useGame } from '../store';
import { IconBuild } from './icons';

export function Warehouse() {
  const state = useGame((store) => store.state);
  const buildHouse = useGame((store) => store.buildWarehouse);
  const requestFocus = useGame((store) => store.requestFocus);
  const setPanel = useGame((store) => store.setPanel);
  const [active, setActive] = useState<string>('all');

  const totals = totalStock(state);
  const totalUnits = Object.values(totals).reduce((sum, count) => sum + (count ?? 0), 0);
  const current = state.warehouses.find((warehouse) => warehouse.id === active);
  const stock = current ? current.stock : totals;
  const stockUnits = current ? warehouseStockTotal(current) : totalUnits;
  const nonZero = ITEM_ORDER.filter((id) => (stock[id] ?? 0) > 0);
  const cost = warehouseCost(state);
  const canBuild = state.warehouses.length < WAREHOUSE_LIMIT && state.money >= cost;

  const build = () => {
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
    <div className="warehouse-panel">
      <div className="panel-summary">
        <div>
          <strong>{totalUnits.toLocaleString('ru-RU')}</strong>
          <span className="muted small"> единиц на всех складах</span>
        </div>
        <span className="muted small">
          {state.warehouses.length} / {WAREHOUSE_LIMIT} складов
        </span>
      </div>

      <div className="tabs" role="tablist" aria-label="Склады">
        <button
          className={`tab ${active === 'all' ? 'active' : ''}`}
          role="tab"
          aria-selected={active === 'all'}
          onClick={() => setActive('all')}
        >
          Всего
        </button>
        {state.warehouses.map((warehouse, index) => (
          <button
            key={warehouse.id}
            className={`tab ${active === warehouse.id ? 'active' : ''}`}
            role="tab"
            aria-selected={active === warehouse.id}
            onClick={() => setActive(warehouse.id)}
          >
            {warehouseLabel(index)}
            <span className="tab-badge">{warehouseStockTotal(warehouse)}</span>
          </button>
        ))}
      </div>

      <p className="hint-inline">
        {current
          ? `${warehouseLabel(state.warehouses.indexOf(current))}: отдельный запас. Направляйте сюда нужные товары стрелкой из здания.`
          : 'Общий запас по всем складам. В инспекторе здания можно выбрать конкретный склад как источник сырья.'}
      </p>

      {nonZero.length > 0 ? (
        <div className="stock-chips">
          {nonZero.map((id) => (
            <span key={id} className="stock-chip">
              {ITEMS[id].name} <strong>{stock[id] ?? 0}</strong>
            </span>
          ))}
        </div>
      ) : (
        <p className="hint-inline">Пусто. Направьте сюда товары стрелкой из здания.</p>
      )}

      <div className="stock-head">
        <span>Товар</span>
        <span>{stockUnits} ед.</span>
      </div>
      <ul className="stock-list dense">
        {ITEM_ORDER.map((id) => {
          const count = stock[id] ?? 0;
          return (
            <li key={id} className={count === 0 ? 'stock-row empty' : 'stock-row'}>
              <span className="stock-name">{ITEMS[id].name}</span>
              <span className="stock-count">{count.toLocaleString('ru-RU')}</span>
            </li>
          );
        })}
      </ul>

      <div className="warehouse-build">
        <div>
          <strong>Ещё один склад</strong>
          <span className="muted small">
            {state.warehouses.length >= WAREHOUSE_LIMIT
              ? 'Достигнут максимум'
              : `${formatMoney(cost)} · ${WAREHOUSE_LIMIT - state.warehouses.length} свободно`}
          </span>
        </div>
        <button className="btn btn-sm btn-accent" onClick={build} disabled={!canBuild}>
          <IconBuild />
          Построить
        </button>
      </div>
    </div>
  );
}
