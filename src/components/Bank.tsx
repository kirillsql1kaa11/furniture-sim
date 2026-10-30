import { useState } from 'react';
import { formatMoney } from '../format';
import {
  CREDIT_DISCOUNT_MAX,
  LOAN_LIMIT,
  LOAN_RATE_TIERS,
  LOAN_STEP,
  LOAN_MIN_RATE,
} from '../sim/data';
import { baseLoanRate, loanRate } from '../sim/engine';
import { useGame } from '../store';

const QUICK_LOANS = [1000, 5000, 10000];

export function Bank() {
  const money = useGame((store) => store.state.money);
  const debt = useGame((store) => store.state.debt);
  const repaid = useGame((store) => store.state.repaidLoans);
  const take = useGame((store) => store.takeLoan);
  const repay = useGame((store) => store.repayLoan);
  const [amount, setAmount] = useState(LOAN_STEP);

  const available = Math.max(0, LOAN_LIMIT - debt);
  const rate = loanRate(debt, repaid);
  const interest = Math.ceil(debt * rate);
  const discount = Math.min(CREDIT_DISCOUNT_MAX, repaid * 0.01);
  const canTake = amount > 0 && amount <= available;
  const repayAll = Math.min(debt, Math.max(0, Math.floor(money)));
  const maxedRate = baseLoanRate(debt);

  return (
    <div className="bank-panel">
      <div className="bank-stats">
        <div>
          <span>Долг</span>
          <strong className={debt > 0 ? 'negative' : ''}>{formatMoney(debt)}</strong>
        </div>
        <div>
          <span>Доступно</span>
          <strong>{formatMoney(available)}</strong>
        </div>
        <div>
          <span>Ставка</span>
          <strong>{Math.round(rate * 100)}%</strong>
        </div>
        <div>
          <span>Проценты за день</span>
          <strong>{formatMoney(interest)}</strong>
        </div>
      </div>

      <div className="bank-section">
        <div className="section-title">
          <h3>Взять кредит</h3>
          <span className="muted small">лимит {formatMoney(LOAN_LIMIT)}</span>
        </div>
        <div className="quick-row">
          {QUICK_LOANS.map((value) => (
            <button
              key={value}
              className={`quick-btn ${amount === value ? 'active' : ''}`}
              onClick={() => setAmount(value)}
              disabled={value > available}
            >
              +{formatMoney(value)}
            </button>
          ))}
        </div>
        <div className="money-input">
          <label className="field grow">
            <span>Сумма</span>
            <input
              type="number"
              min={100}
              max={available}
              step={100}
              value={amount}
              onChange={(event) => {
                const next = Number(event.target.value);
                setAmount(Number.isFinite(next) ? Math.max(0, Math.min(available, Math.round(next))) : 0);
              }}
            />
          </label>
          <button className="btn btn-primary" onClick={() => take(amount)} disabled={!canTake}>
            Взять
          </button>
        </div>
        <p className="hint-inline">
          {canTake
            ? `Если взять ${formatMoney(amount)}: ставка ${Math.round(loanRate(debt + amount, repaid) * 100)}%. `
            : `Ставка сейчас: ${Math.round(rate * 100)}%. `}
          История: {repaid} закрытых кредитов, скидка {Math.round(discount * 100)}%.
        </p>
      </div>

      <div className="bank-section">
        <div className="section-title">
          <h3>Погасить</h3>
          <span className="muted small">из кассы {formatMoney(money)}</span>
        </div>
        <div className="quick-row">
          <button className="btn btn-ghost btn-sm" onClick={() => repay(1000)} disabled={debt <= 0 || money <= 0}>
            −{formatMoney(1000)}
          </button>
          <button className="btn btn-accent btn-sm" onClick={() => repay(debt)} disabled={repayAll <= 0}>
            Погасить всё · {formatMoney(repayAll)}
          </button>
        </div>
        <p className="hint-inline">
          Полное погашение улучшает кредитную историю навсегда: −1% к ставке, максимум −
          {Math.round(CREDIT_DISCOUNT_MAX * 100)}%.
        </p>
      </div>

      <div className="bank-section">
        <div className="section-title">
          <h3>Ставки по сумме долга</h3>
          <span className="muted small">минимум {Math.round(LOAN_MIN_RATE * 100)}%</span>
        </div>
        <ul className="rate-list">
          {LOAN_RATE_TIERS.map((tier) => (
            <li key={tier.upTo} className={maxedRate === tier.rate ? 'active' : ''}>
              <span>до {formatMoney(tier.upTo)}</span>
              <strong>{Math.round(tier.rate * 100)}% в день</strong>
            </li>
          ))}
        </ul>
        <p className="hint-inline">
          Проценты добавляются к долгу в конце дня. Чем больше долг, тем выше ставка; аренда и минус в кассе
          могут привести к банкротству.
        </p>
      </div>
    </div>
  );
}
