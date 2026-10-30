import { formatMoney, formatTrend } from '../format';
import { FEATURED_BONUS, ITEMS, ITEM_ORDER } from '../sim/data';
import { sellPrice, totalStock } from '../sim/engine';
import { useGame } from '../store';

export function Market() {
  const state = useGame((store) => store.state);
  const sellAction = useGame((store) => store.sell);
  const featured = ITEMS[state.featuredItem];
  const stock = totalStock(state);

  return (
    <div className="market-panel">
      <p className="demand-line">
        <span className="demand-badge">+{Math.round((FEATURED_BONUS - 1) * 100)}%</span>
        Сегодня дороже: <strong>{featured.name}</strong>
        <span className="muted small">· цена восстанавливается за ночь</span>
      </p>
      <p className="hint-inline">
        Продажа вручную с любого склада. Стрелка «Продажа» продаёт автоматически по текущей цене.
      </p>

      <div className="market-grid">
        {ITEM_ORDER.map((id) => {
          const def = ITEMS[id];
          const count = stock[id] ?? 0;
          const factor = state.prices[id].factor;
          const trend = Math.round((factor - 1) * 100);
          const isFeatured = id === state.featuredItem;
          const canSell = count > 0;
          return (
            <article key={id} className={['market-card', isFeatured ? 'featured' : ''].filter(Boolean).join(' ')}>
              <header>
                <div>
                  <strong>{def.name}</strong>
                  <span className="muted small">на складах: {count}</span>
                </div>
                <span className={`trend ${trend > 0 ? 'up' : trend < 0 ? 'down' : ''}`}>
                  {formatTrend(factor)}
                </span>
              </header>
              <div className="market-card-foot">
                <span className="price">{formatMoney(sellPrice(state, id))}</span>
                {isFeatured && <span className="demand-chip">спрос</span>}
                <div className="market-actions">
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() => sellAction(id, 1)}
                    disabled={!canSell}
                    aria-label={`Продать 1: ${def.name}`}
                    title="Продать 1"
                  >
                    1
                  </button>
                  <button
                    className="btn btn-sm btn-accent"
                    onClick={() => sellAction(id, count)}
                    disabled={!canSell}
                    aria-label={`Продать всё: ${def.name}`}
                    title="Продать всё"
                  >
                    Всё
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
