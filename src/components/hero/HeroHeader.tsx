// ========================================
// HUD do topo da Vila, estilo A (madeira aconchegante), escolhido pelo pai em 08/12/2026.
// Peças do kit em public/assets/ui/hud (scripts/hud-kit). Jogo de criança: número e ícone,
// quase nenhum texto; o nome de cada coisa aparece ao passar o mouse (title/aria-label).
// ========================================

import React from 'react';
import { motion } from 'framer-motion';
import { ISO_MINER } from '../../config/village';
import { useAuth } from '../../contexts/AuthContext';
import { UserProgress } from '../../types';
import { useSound } from '../../contexts/SoundContext';
import { useClock } from '../../contexts/ClockContext';
import { calculateLevelSystem } from '../../utils/levelSystem';

const HUD = '/assets/ui/hud';
const TORCH = '/assets/english/ui/torch.webp';
const GOLD = '/assets/english/ui/gold.webp';
const SUN = '/assets/english/ui/sun.webp';
const SUNSET = '/assets/english/ui/sunset.webp';
const MOON = '/assets/english/ui/moon.webp';
const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export interface HudMaterial {
  id: string;
  icon: string;
  label: string;
  value: number;
}

interface HeroHeaderProps {
  progress: UserProgress;
  onOpenGold?: () => void;
  onOpenPack?: () => void;
  onOpenTower?: () => void;
  nextEventLabel?: string;
  avatarSrc?: string;
  avatar?: React.ReactNode;
  subtitle?: string;
  /** botão extra (tela cheia), já no formato redondo do kit */
  extraButton?: React.ReactNode;
  fullDays?: number;
  hour?: number;
  compact?: boolean;
  crackLine?: string;
  placaCount?: number;
  placaOpen?: boolean;
  onOpenPlaca?: () => void;
  chatCount?: number;
  onOpenChat?: () => void;
  materials?: HudMaterial[];
}

const badge = (n: number) => (n > 9 ? '9+' : String(n));

/** Botão redondo do kit (ícone já vem com o aro de latão). */
export const HudRoundButton: React.FC<{
  icon: string;
  label: string;
  onClick: () => void;
  count?: number;
  on?: boolean;
  desk?: boolean;
  testId?: string;
  expanded?: boolean;
}> = ({ icon, label, onClick, count, on, desk, testId, expanded }) => (
  <button
    type="button"
    className={`hk-round${on ? ' is-on' : ''}${desk ? ' is-desk' : ''}`}
    onClick={onClick}
    title={label}
    aria-label={count ? `${label}, ${count}` : label}
    aria-expanded={expanded}
    data-testid={testId}
  >
    <img src={icon} alt="" draggable={false} />
    {count ? <span className="hk-badge" aria-hidden>{badge(count)}</span> : null}
  </button>
);

const HeroHeader: React.FC<HeroHeaderProps> = ({
  progress, onOpenGold, onOpenPack, onOpenTower, nextEventLabel, avatarSrc, avatar, subtitle,
  extraButton, fullDays, hour, crackLine, placaCount, placaOpen, onOpenPlaca,
  chatCount, onOpenChat, materials,
}) => {
  const { hour: clockHour, minute, today, weekday, period } = useClock();
  const { logout } = useAuth();
  const { playClick, isSoundEnabled, toggleSound } = useSound();
  const levelSystem = calculateLevelSystem(progress.totalXP || 0);
  const h = typeof hour === 'number' ? hour : clockHour;
  const clock = `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const day = `${WEEKDAY_SHORT[weekday] || ''} ${today.slice(8, 10)}/${today.slice(5, 7)}`;
  const xpNow = Math.round(levelSystem.currentXP - levelSystem.xpForCurrentLevel);
  const xpNeed = Math.round(levelSystem.xpForNextLevel - levelSystem.xpForCurrentLevel);
  const torches = fullDays ?? 0;
  const click = (fn?: () => void) => () => { playClick(); fn?.(); };

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="hk-top hk-bar"
      data-testid="hud"
    >
      <div className="hk-medal">
        <button type="button" className="hk-medal-face" onClick={click(onOpenPack)} title={subtitle ? `${subtitle} · Mochila` : 'Mochila'} aria-label="Abrir a Mochila">
          {avatar || <img src={avatarSrc || ISO_MINER} alt="" className="w-full h-full object-contain mc-pixel" draggable={false} />}
        </button>
        <img src={`${HUD}/medallion.png`} alt="" className="hk-medal-ring hk-px" draggable={false} />
        <button type="button" className="hk-shield hk-px" onClick={click(onOpenTower)} title={`Nível ${levelSystem.currentLevel} · ${levelSystem.levelTitle}`} aria-label={`Nível ${levelSystem.currentLevel}, abrir a Torre`}>
          <span>{levelSystem.currentLevel}</span>
        </button>
      </div>

      <div className="hk-rows">
        <div className="hk-row">
          <button type="button" className="hk-plaque is-gold" onClick={click(onOpenGold)} title="Gold · Extrato" aria-label={`${progress.availableGold || 0} gold, abrir o extrato`}>
            <img src={GOLD} alt="" draggable={false} />
            <span className="hk-n">{progress.availableGold || 0}</span>
          </button>
          <button type="button" className="hk-xp" onClick={click(onOpenTower)} title={`Nível ${levelSystem.currentLevel} · ${levelSystem.levelTitle}`} aria-label={`XP ${xpNow} de ${xpNeed}, abrir a Torre`} data-testid="hud-xp">
            <span className="hk-xp-fill" style={{ width: `${levelSystem.isMaxLevel ? 100 : levelSystem.progressPercentage}%` }} />
            <span className="hk-xp-text">{levelSystem.isMaxLevel ? 'máx' : `${xpNow}/${xpNeed}`}</span>
          </button>
        </div>
        <div className="hk-row is-second">
          <span className="hk-plaque" title={`Tochas seguidas: ${torches}`}>
            <img src={TORCH} alt="" draggable={false} />
            <span className="hk-n">{torches}</span>
          </span>
          <span className="hk-plaque" title={`Relógio da Vila (Brasília) · ${day}${nextEventLabel ? ` · ${nextEventLabel}` : ''}`}>
            <img src={period === 'morning' ? SUN : period === 'afternoon' ? SUNSET : MOON} alt="" draggable={false} />
            <span className="hk-n">{clock}</span>
          </span>
          {(materials ?? []).map((m) => (
            <span key={m.id} className="hk-plaque" title={m.label} data-testid={`hud-mat-${m.id}`}>
              <img src={m.icon} alt="" draggable={false} />
              <span className="hk-n">{m.value}</span>
            </span>
          ))}
          {crackLine && (
            <span className="hk-plaque is-warn" title={crackLine}>
              <span className="hk-n">{crackLine}</span>
            </span>
          )}
        </div>
      </div>

      <div className="hk-btns">
        {onOpenChat && (
          <HudRoundButton icon={`${HUD}/btn-conversa.png`} label="Conversa com o pai" count={chatCount} onClick={click(onOpenChat)} testId="chat-chip" />
        )}
        {onOpenPlaca && (
          <HudRoundButton icon={`${HUD}/btn-placa.png`} label="Placa da Vila" count={placaCount} on={placaOpen} expanded={Boolean(placaOpen)} onClick={click(onOpenPlaca)} testId="placa-chip" />
        )}
        <HudRoundButton
          icon={`${HUD}/${isSoundEnabled ? 'btn-som' : 'btn-mudo'}.png`}
          label={isSoundEnabled ? 'Desligar música e sons' : 'Ligar música'}
          onClick={click(toggleSound)}
        />
        {extraButton}
        <HudRoundButton icon={`${HUD}/btn-sair.png`} label="Sair" onClick={click(logout)} />
      </div>
    </motion.header>
  );
};

export default HeroHeader;
