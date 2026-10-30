import { useCallback, useEffect, useRef, useState } from 'react';
import { formatMoney, plural } from './format';
import { AchievementsPanel } from './components/AchievementsPanel';
import { Bank } from './components/Bank';
import { Dock } from './components/Dock';
import { Drawer } from './components/Drawer';
import { GameOver } from './components/GameOver';
import { LogFeed } from './components/LogFeed';
import { Market } from './components/Market';
import { ShopPanel } from './components/ShopPanel';
import { TechPanel } from './components/TechPanel';
import { TopBar } from './components/TopBar';
import { Warehouse } from './components/Warehouse';
import { Workshop } from './components/Workshop';
import { IconTrophy } from './components/icons';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, FEATURED_BONUS, ITEMS, LOAN_LIMIT, TECH_ORDER } from './sim/data';
import { totalStock } from './sim/engine';
import { saveState, useGame } from './store';
import { playSound, startMusic } from './sound';
import type { PanelId } from './store';
import './styles.css';

const STEP = 1 / 20;

const TITLES: Record<PanelId, string> = {
  shop: 'Постройки',
  warehouse: 'Склады',
  market: 'Рынок',
  bank: 'Банк',
  tech: 'Технологии',
  achievements: 'Достижения',
  log: 'Журнал',
};

export default function App() {
  const panel = useGame((store) => store.panel);
  const setPanel = useGame((store) => store.setPanel);
  const achievements = useGame((store) => store.state.achievements);
  const achievementCount = achievements.length;
  const lastAchievement = achievements[achievements.length - 1];
  const state = useGame((store) => store.state);
  const previousAchievements = useRef(achievements.length);
  const [toast, setToast] = useState<{ name: string; bonus: string } | null>(null);

  useEffect(() => {
    let last = performance.now();
    let acc = 0;
    let frameId = 0;

    const frame = (now: number) => {
      const elapsed = Math.min((now - last) / 1000, 0.5);
      last = now;
      acc += elapsed;
      while (acc >= STEP) {
        useGame.getState().tick(STEP);
        acc -= STEP;
      }
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    const start = () => {
      if (useGame.getState().soundOn) startMusic();
    };
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, []);

  useEffect(() => {
    const save = () => saveState(useGame.getState().state);
    const interval = window.setInterval(save, 3000);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', save);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', save);
      save();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target.tagName)) return;
      event.preventDefault();
      useGame.getState().togglePaused();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (achievementCount > previousAchievements.current && lastAchievement) {
      const def = ACHIEVEMENT_BY_ID[lastAchievement];
      setToast({
        name: def.name,
        bonus: def.reward ? `${def.bonus} · заберите в «Достижениях»` : def.bonus,
      });
      playSound('achievement');
      previousAchievements.current = achievementCount;
      const timer = window.setTimeout(() => setToast(null), 4200);
      return () => window.clearTimeout(timer);
    }
    previousAchievements.current = achievementCount;
    return undefined;
  }, [achievementCount, lastAchievement]);

  const closePanel = useCallback(() => setPanel(null), [setPanel]);

  const units = Object.values(totalStock(state)).reduce((sum, count) => sum + (count ?? 0), 0);
  const subtitles: Record<PanelId, string> = {
    shop: 'Полные характеристики, рецепты и лимит зданий',
    warehouse: `${state.warehouses.length} ${plural(state.warehouses.length, 'склад', 'склада', 'складов')} · ${units.toLocaleString('ru-RU')} единиц`,
    market: `Спрос дня: ${ITEMS[state.featuredItem].name} +${Math.round((FEATURED_BONUS - 1) * 100)}%`,
    bank: `Долг ${formatMoney(state.debt)} · лимит ${formatMoney(LOAN_LIMIT)}`,
    tech: `${state.researched.length} из ${TECH_ORDER.length} изучено`,
    achievements: `${state.achievements.length} из ${ACHIEVEMENTS.length} открыто`,
    log: 'Последние события смены',
  };

  return (
    <div className="app">
      <TopBar />
      <Workshop />
      <Dock />
      <Drawer open={panel !== null} title={panel ? TITLES[panel] : ''} subtitle={panel ? subtitles[panel] : ''} onClose={closePanel}>
        {panel === 'shop' && <ShopPanel />}
        {panel === 'warehouse' && <Warehouse />}
        {panel === 'market' && <Market />}
        {panel === 'bank' && <Bank />}
        {panel === 'tech' && <TechPanel />}
        {panel === 'achievements' && <AchievementsPanel />}
        {panel === 'log' && <LogFeed />}
      </Drawer>
      <GameOver />
      {toast && (
        <div className="toast" role="status">
          <span className="toast-icon">
            <IconTrophy />
          </span>
          <div>
            <strong>Достижение «{toast.name}»</strong>
            <span>{toast.bonus}</span>
          </div>
        </div>
      )}
    </div>
  );
}
