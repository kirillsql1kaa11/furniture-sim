import { formatMoney } from '../format';
import { TECHS, TECH_ORDER } from '../sim/data';
import { researchDiscount, techCost } from '../sim/engine';
import type { TechId } from '../sim/types';
import { useGame } from '../store';
import { IconLock, IconTech } from './icons';

export function TechPanel() {
  const state = useGame((store) => store.state);
  const research = useGame((store) => store.researchTech);
  const discount = researchDiscount(state);

  const canResearch = (id: TechId): boolean => {
    const def = TECHS[id];
    return (
      !state.researched.includes(id) &&
      def.requires.every((required) => state.researched.includes(required)) &&
      state.money >= techCost(state, id)
    );
  };

  return (
    <div className="tech-panel">
      <div className="panel-summary">
        <div>
          <strong>
            {state.researched.length} / {TECH_ORDER.length}
          </strong>
          <span className="muted small"> технологий изучено</span>
        </div>
        {discount > 0 && <span className="chip chip-ok">−{Math.round(discount * 100)}% к цене исследований</span>}
      </div>
      <p className="hint-inline">
        Исследования покупаются за деньги и открывают новые здания, рецепты и бонусы. Ветки зависят друг от друга.
      </p>

      <div className="tech-grid">
        {TECH_ORDER.map((id) => {
          const def = TECHS[id];
          const done = state.researched.includes(id);
          const cost = techCost(state, id);
          const missing = def.requires.filter((required) => !state.researched.includes(required));
          const available = missing.length === 0;
          return (
            <article key={id} className={['tech-card', done ? 'done' : '', available ? '' : 'locked'].filter(Boolean).join(' ')}>
              <header>
                <span className="tech-icon">
                  {done ? <IconTech /> : available ? <IconTech /> : <IconLock />}
                </span>
                <div>
                  <h3>{def.name}</h3>
                  <p>{def.description}</p>
                </div>
              </header>
              <ul className="unlock-list">
                {def.unlocks.map((unlock) => (
                  <li key={unlock}>{unlock}</li>
                ))}
              </ul>
              {missing.length > 0 && (
                <p className="hint-inline">
                  Сначала: {missing.map((required) => TECHS[required].name).join(', ')}
                </p>
              )}
              <div className="tech-foot">
                <span className="price">
                  {discount > 0 && <s>{formatMoney(def.cost)}</s>} {formatMoney(cost)}
                </span>
                {done ? (
                  <span className="chip chip-ok">Изучено</span>
                ) : (
                  <button className="btn btn-sm btn-accent" onClick={() => research(id)} disabled={!canResearch(id)}>
                    {available ? 'Исследовать' : 'Закрыто'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
