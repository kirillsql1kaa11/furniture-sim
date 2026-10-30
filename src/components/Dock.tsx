import type { ReactNode } from 'react';
import { ACHIEVEMENTS, TECH_ORDER } from '../sim/data';
import { totalStock } from '../sim/engine';
import type { PanelId } from '../store';
import { useGame } from '../store';
import { IconBank, IconBox, IconBuild, IconLog, IconMarket, IconTech, IconTrophy } from './icons';

function compactMoney(value: number): string {
  if (value >= 1000) {
    const thousands = Math.round(value / 100) / 10;
    return `${thousands.toLocaleString('ru-RU')} тыс.`;
  }
  return String(Math.round(value));
}

interface DockButtonProps {
  id: PanelId;
  label: string;
  badge?: string;
  alert?: boolean;
  icon: ReactNode;
  primary?: boolean;
  active: boolean;
  onClick: () => void;
}

function DockButton({ id, label, badge, alert, icon, primary, active, onClick }: DockButtonProps) {
  return (
    <button
      className={['dock-btn', primary ? 'primary' : '', active ? 'active' : '', alert ? 'alert' : '']
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      aria-expanded={active}
      aria-controls="panel-drawer"
      aria-label={label}
      title={label}
      data-panel={id}
    >
      <span className="dock-icon">{icon}</span>
      <span className="dock-label">{label}</span>
      {badge && <span className="dock-badge">{badge}</span>}
    </button>
  );
}

export function Dock() {
  const state = useGame((store) => store.state);
  const panel = useGame((store) => store.panel);
  const togglePanel = useGame((store) => store.togglePanel);

  const totals = totalStock(state);
  const units = Object.values(totals).reduce((sum, count) => sum + (count ?? 0), 0);
  const sellable = Object.values(totals).filter((count) => (count ?? 0) > 0).length;
  const researchReady = TECH_ORDER.filter((id) => !state.researched.includes(id)).length;

  return (
    <nav className="dock" aria-label="Разделы">
      <div className="dock-group">
        <DockButton
          id="shop"
          label="Построить"
          badge={`${state.machines.length}/${state.slotLimit}`}
          icon={<IconBuild />}
          primary
          active={panel === 'shop'}
          onClick={() => togglePanel('shop')}
        />
      </div>
      <div className="dock-group dock-scroll">
        <DockButton
          id="warehouse"
          label="Склад"
          badge={String(units)}
          icon={<IconBox />}
          active={panel === 'warehouse'}
          onClick={() => togglePanel('warehouse')}
        />
        <DockButton
          id="market"
          label="Рынок"
          badge={String(sellable)}
          icon={<IconMarket />}
          active={panel === 'market'}
          onClick={() => togglePanel('market')}
        />
        <DockButton
          id="bank"
          label="Банк"
          badge={state.debt > 0 ? compactMoney(state.debt) : '0'}
          alert={state.debt > 0}
          icon={<IconBank />}
          active={panel === 'bank'}
          onClick={() => togglePanel('bank')}
        />
        <DockButton
          id="tech"
          label="Технологии"
          badge={`${state.researched.length}/${TECH_ORDER.length}`}
          alert={researchReady > 0 && state.money >= 1000}
          icon={<IconTech />}
          active={panel === 'tech'}
          onClick={() => togglePanel('tech')}
        />
        <DockButton
          id="achievements"
          label="Достижения"
          badge={`${state.achievements.length}/${ACHIEVEMENTS.length}`}
          icon={<IconTrophy />}
          active={panel === 'achievements'}
          onClick={() => togglePanel('achievements')}
        />
        <DockButton
          id="log"
          label="Журнал"
          icon={<IconLog />}
          active={panel === 'log'}
          onClick={() => togglePanel('log')}
        />
      </div>
    </nav>
  );
}
