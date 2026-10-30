import { formatClock, formatMoney, plural } from '../format';
import { loanRate } from '../sim/engine';
import { useGame } from '../store';
import { IconMute, IconPause, IconPlay, IconRestart, IconSound } from './icons';

const SPEEDS = [1, 2, 4, 8, 16, 64] as const;

export function TopBar() {
  const state = useGame((store) => store.state);
  const paused = useGame((store) => store.paused);
  const speed = useGame((store) => store.speed);
  const togglePaused = useGame((store) => store.togglePaused);
  const setSpeed = useGame((store) => store.setSpeed);
  const reset = useGame((store) => store.reset);
  const soundOn = useGame((store) => store.soundOn);
  const toggleSound = useGame((store) => store.toggleSound);

  const rate = loanRate(state.debt, state.repaidLoans);

  const handleReset = () => {
    if (window.confirm('Начать заново? Весь прогресс будет удалён.')) reset();
  };

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          МЦ
        </span>
        <div className="brand-text">
          <h1>Мебельный цех</h1>
          <p>Добыча → переработка → мебель</p>
        </div>
      </div>

      <dl className="stats">
        <div className="stat">
          <dt>День</dt>
          <dd>
            {state.day} <span className="stat-sub">{formatClock(state.dayTime)}</span>
          </dd>
        </div>
        <div className="stat">
          <dt>Касса</dt>
          <dd className={state.money < 0 ? 'negative' : ''}>{formatMoney(state.money)}</dd>
        </div>
        <div className="stat">
          <dt>Долг</dt>
          <dd className={state.debt > 0 ? 'negative' : ''}>
            {formatMoney(state.debt)}
            <span className="stat-sub">{state.debt > 0 ? `${Math.round(rate * 100)}% в день` : 'нет'}</span>
          </dd>
        </div>
        <div className="stat hide-small">
          <dt>Здания</dt>
          <dd>
            {state.machines.length} / {state.slotLimit}
            <span className="stat-sub">
              {state.warehouses.length} {plural(state.warehouses.length, 'склад', 'склада', 'складов')}
            </span>
          </dd>
        </div>
      </dl>

      <div className="time-controls">
        <button className="btn btn-primary" onClick={togglePaused} aria-pressed={paused}>
          {paused ? <IconPlay /> : <IconPause />}
          <span className="pause-label">{paused ? 'Продолжить' : 'Пауза'}</span>
        </button>
        <div className="speed" role="group" aria-label="Скорость времени">
          {SPEEDS.map((value) => (
            <button
              key={value}
              className="speed-btn"
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
            >
              ×{value}
            </button>
          ))}
        </div>
        <button
          className="btn btn-ghost btn-icon"
          onClick={toggleSound}
          aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
          aria-pressed={soundOn}
          title={soundOn ? 'Звук включён' : 'Звук выключен'}
        >
          {soundOn ? <IconSound /> : <IconMute />}
        </button>
        <button
          className="btn btn-ghost btn-icon"
          onClick={handleReset}
          aria-label="Начать заново"
          title="Начать заново"
        >
          <IconRestart />
        </button>
      </div>
    </header>
  );
}
