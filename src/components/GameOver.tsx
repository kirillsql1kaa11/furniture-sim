import { useEffect, useRef } from 'react';
import { formatMoney } from '../format';
import { useGame } from '../store';

export function GameOver() {
  const status = useGame((store) => store.state.status);
  const day = useGame((store) => store.state.day);
  const money = useGame((store) => store.state.money);
  const reset = useGame((store) => store.reset);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (status === 'bankrupt') {
      buttonRef.current?.focus();
    }
  }, [status]);

  if (status !== 'bankrupt') return null;

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        aria-describedby="gameover-text"
      >
        <h2 id="gameover-title">Производство остановлено</h2>
        <p id="gameover-text">
          Аренда съела остаток кассы. День {day}, в кассе {formatMoney(money)}.
        </p>
        <button ref={buttonRef} className="btn btn-primary" onClick={reset}>
          Начать заново
        </button>
      </div>
    </div>
  );
}
