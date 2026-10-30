import { formatMoney } from '../format';
import { ACHIEVEMENTS } from '../sim/data';
import { pendingRewards } from '../sim/engine';
import { useGame } from '../store';
import { IconLock, IconTrophy } from './icons';

export function AchievementsPanel() {
  const state = useGame((store) => store.state);
  const claim = useGame((store) => store.claimRewards);
  const pending = pendingRewards(state);

  return (
    <div className="achievements-panel">
      <div className="panel-summary">
        <div>
          <strong>
            {state.achievements.length} / {ACHIEVEMENTS.length}
          </strong>
          <span className="muted small"> достижений открыто</span>
        </div>
        {pending > 0 && (
          <button className="btn btn-sm btn-primary" onClick={claim}>
            Забрать награды · {formatMoney(pending)}
          </button>
        )}
      </div>
      <p className="hint-inline">
        Достижения дают постоянные бонусы сразу, а денежные награды ждут, пока их заберут. Прогресс считается сам.
      </p>

      <div className="achievement-grid">
        {ACHIEVEMENTS.map((def) => {
          const unlocked = state.achievements.includes(def.id);
          const claimed = state.claimed.includes(def.id);
          const progress = Math.min(def.target, def.progress(state));
          const percent = Math.round((progress / def.target) * 100);
          return (
            <article key={def.id} className={['achievement-card', unlocked ? 'done' : ''].filter(Boolean).join(' ')}>
              <header>
                <span className="achievement-icon">{unlocked ? <IconTrophy /> : <IconLock />}</span>
                <div>
                  <h3>{def.name}</h3>
                  <p>{def.description}</p>
                </div>
              </header>
              <div className="achievement-progress">
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${percent}%` }} />
                </div>
                <span className="muted small">
                  {progress.toLocaleString('ru-RU')} / {def.target.toLocaleString('ru-RU')}
                </span>
              </div>
              <div className="achievement-foot">
                <span className="bonus">{def.bonus}</span>
                {unlocked && (
                  <span className={`chip ${def.reward && !claimed ? 'chip-warn' : 'chip-ok'}`}>
                    {def.reward && !claimed ? 'Награда ждёт' : 'Открыто'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
