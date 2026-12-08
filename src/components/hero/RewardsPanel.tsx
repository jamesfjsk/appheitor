// ========================================
// Loja de prêmios de verdade (trocas por gold), estilo A, refeita em 08/12/2026.
// O pai pediu: menos texto, nada de abas, visual de jogo. A vitrine se organiza sozinha
// (src/utils/rewardShop.ts): pode pedir > falta missão > juntando gold > esperando > nível.
// Cada prêmio é um cartão de pergaminho com o desenho grande; o estado é botão, barra ou cadeado.
// ========================================

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { REDEEM_MIN_TASKS } from '../../config/rules';
import { useData } from '../../contexts/DataContext';
import { useSound } from '../../contexts/SoundContext';
import { Reward } from '../../types';
import { calculateLevelSystem } from '../../utils/levelSystem';
import { rewardIconFor } from '../../config/rewardIcons';
import { dueTasksOn } from '../../services/village/schedule';
import { useVillage } from '../../contexts/VillageContext';
import { useClock } from '../../contexts/ClockContext';
import { rewardState, sortRewards, type RewardState } from '../../utils/rewardShop';

const HUD = '/assets/ui/hud';
const GOLD = '/assets/english/ui/gold.webp';

interface RewardsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  embedded?: boolean;
  browseOnly?: boolean;
  /** sem uso desde 22/09 ("Criar meta no Banco" saiu da loja); a Vila ainda passa, para voltar sem mexer no chamador */
  onCreateGoal?: (title: string, gold: number, rewardId?: string) => void;
}

const RewardsPanel: React.FC<RewardsPanelProps> = ({ isOpen, onClose, embedded, browseOnly }) => {
  const { rewards, redemptions, progress, redeemReward, tasks } = useData();
  const { playClick } = useSound();
  const { economy } = useVillage();
  const { today } = useClock();
  const [confirming, setConfirming] = useState<Reward | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  const level = calculateLevelSystem(progress.totalXP || 0).currentLevel;
  const gold = progress.availableGold || 0;
  const dueToday = dueTasksOn(tasks, today);
  const doneToday = dueToday.filter((t) => {
    const full = tasks.find((x) => x.id === t.id);
    return full?.status === 'done' && full.lastCompletedDate === today;
  }).length;
  const minRequired = Math.min(economy.redeemMinTasks ?? REDEEM_MIN_TASKS, dueToday.length);
  const gateOpen = doneToday >= minRequired;

  const pendingOf = (rewardId: string) => redemptions.some((r) => r.rewardId === rewardId && r.status === 'pending');
  const view = (r: Reward) => ({
    costGold: r.costGold || 0,
    requiredLevel: r.requiredLevel || 1,
    goalOnly: r.goalOnly,
    pending: pendingOf(r.id),
    gold,
    level,
    gateOpen,
  });

  const shown = useMemo(
    () => sortRewards(rewards.filter((r) => r.active !== false), view),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rewards, redemptions, gold, level, gateOpen],
  );

  const handleRedeem = async (reward: Reward) => {
    if (rewardState(view(reward)) !== 'ready') { setConfirming(null); return; }
    try {
      setRedeeming(true);
      await redeemReward(reward.id);
      setConfirming(null);
    } catch (error) {
      console.error('Erro ao resgatar recompensa:', error);
    } finally {
      setRedeeming(false);
    }
  };

  if (!isOpen) return null;

  const footer = (r: Reward, state: RewardState) => {
    const cost = r.costGold || 0;
    if (state === 'gold') {
      const pct = cost > 0 ? Math.min(100, Math.round((gold / cost) * 100)) : 0;
      return (
        <div className="hk-reward-save" title={`Faltam ${cost - gold} gold`}>
          <span className="hk-reward-bar"><i style={{ width: `${pct}%` }} /></span>
          <span className="hk-reward-save-n">{gold}/{cost}</span>
        </div>
      );
    }
    if (state === 'pending') return <p className="hk-reward-note"><img src={`${HUD}/seal-wait.png`} alt="" />Esperando o pai</p>;
    if (state === 'goal') return <p className="hk-reward-note">Só pelo Cofrinho</p>;
    if (state === 'level' || browseOnly) return null;
    return (
      <button
        type="button"
        disabled={state !== 'ready'}
        title={state === 'gate' ? `Faça ${minRequired - doneToday} ${minRequired - doneToday === 1 ? 'missão' : 'missões'} hoje para pedir` : `Pedir ${r.title}`}
        className="mc-btn mc-btn-green hk-reward-go"
        onClick={() => { playClick(); setConfirming(r); }}
      >
        Pedir
      </button>
    );
  };

  const inner = (
    <div className="hk-shop" data-testid="rewards-shop">
      <div className="hk-shop-top">
        {minRequired > 0 && (
          <div className="hk-tokens" title={gateOpen ? 'Trocas abertas hoje' : `As trocas abrem com ${minRequired} missões feitas hoje`} aria-label={`${Math.min(doneToday, minRequired)} de ${minRequired} missões para abrir as trocas`} data-testid="rewards-gate">
            {Array.from({ length: minRequired }, (_, i) => (
              <span key={i} className={`hk-token ${i < doneToday ? 'is-lit' : ''}`}>
                {i < doneToday && <img src={`${HUD}/seal-star.png`} alt="" />}
              </span>
            ))}
            {gateOpen && <img src={`${HUD}/seal-open.png`} alt="" className="hk-tokens-open" />}
          </div>
        )}
        <span className="hk-plaque is-gold" title="Seu gold">
          <img src={GOLD} alt="" draggable={false} />
          <span className="hk-n">{gold}</span>
        </span>
        {!embedded && (
          <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" aria-label="Fechar" onClick={onClose}>
            <span aria-hidden>×</span>
          </button>
        )}
      </div>

      {shown.length > 0 ? (
        <div className="hk-rewards">
          {shown.map((r) => {
            const state = rewardState(view(r));
            return (
              <motion.div
                key={r.id}
                layout
                className={`hk-reward is-${state}`}
                data-testid={`reward-${state}`}
                title={r.description || r.title}
              >
                <div className="hk-reward-art">
                  <img src={rewardIconFor(r)} alt="" draggable={false} className="hk-reward-ico" />
                  {state === 'level' && (
                    <span className="hk-reward-lock" title={`Libera no nível ${r.requiredLevel}`}>
                      <img src={`${HUD}/seal-lock.png`} alt="" />
                      <span>Nv {r.requiredLevel}</span>
                    </span>
                  )}
                  {state === 'pending' && <img src={`${HUD}/seal-wait.png`} alt="" className="hk-reward-corner" />}
                </div>
                <p className="hk-reward-name">{r.title}</p>
                <p className="hk-reward-price"><img src={GOLD} alt="" /><span>{r.costGold || 0}</span></p>
                {footer(r, state)}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="hk-card hk-shop-empty">
          <img src={rewardIconFor({ title: 'presente' })} alt="" />
          <p>O pai ainda não colocou prêmios aqui.</p>
        </div>
      )}

      {redemptions.length > 0 && (
        <div className="hk-orders">
          <p className="hk-orders-title"><img src={`${HUD}/seal-wait.png`} alt="" />Pedidos</p>
          <div className="hk-orders-list">
            {redemptions.slice(0, 8).map((o) => {
              const reward = rewards.find((r) => r.id === o.rewardId);
              const title = reward?.title || o.rewardTitle || '';
              if (!title) return null;
              const seal = o.status === 'pending' ? 'seal-wait' : o.status === 'rejected' ? 'seal-must' : 'seal-done';
              const label = o.status === 'pending' ? 'Esperando' : o.status === 'approved' ? 'Aprovado' : o.status === 'rejected' ? 'Recusado' : 'Entregue';
              return (
                <div key={o.id} className={`hk-order is-${o.status}`} title={`${label} · ${o.createdAt.toLocaleDateString('pt-BR')}`}>
                  <img src={rewardIconFor(reward ?? { title })} alt="" className="hk-order-ico" />
                  <span className="hk-order-name">{title}</span>
                  <span className="hk-order-gold">-{o.costGold}</span>
                  <img src={`${HUD}/${seal}.png`} alt={label} className="hk-order-seal" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {confirming && (
        <div className="hk-confirm-veil" onClick={() => !redeeming && setConfirming(null)}>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="hk-confirm hk-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Trocar ${confirming.costGold || 0} gold por ${confirming.title}`}
          >
            <img src={rewardIconFor(confirming)} alt="" className="hk-confirm-ico" />
            <p className="hk-confirm-name">{confirming.title}</p>
            {confirming.description && <p className="hk-confirm-desc">{confirming.description}</p>}
            <p className="hk-reward-price is-big"><img src={GOLD} alt="" /><span>{confirming.costGold || 0}</span></p>
            <div className="hk-confirm-act">
              <button type="button" disabled={redeeming} onClick={() => void handleRedeem(confirming)} className="mc-btn mc-btn-gold px-5 min-h-[48px]">Trocar</button>
              <button type="button" onClick={() => setConfirming(null)} className="mc-btn mc-btn-stone px-5 min-h-[48px]">Voltar</button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );

  if (embedded) return inner;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-2 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="mc-modal mn-child-sheet rounded-lg w-full max-w-3xl text-white overflow-hidden">{inner}</div>
    </motion.div>
  );
};

export default RewardsPanel;
