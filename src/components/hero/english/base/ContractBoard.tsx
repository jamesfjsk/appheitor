// ========================================
// Mina: quadro do dia com os contratos, estilo A (refeito em 08/12/2026).
// Papéis pregados num quadro: personagem grande, título curto, prêmio só em ícones
// (material, gold, estrela de XP). Selo vermelho = Recado obrigatório; fita dourada = Desafio
// (sempre paga); carimbo verde = feito. Quase nenhum texto: o detalhe aparece ao passar o mouse.
// ========================================

import React, { useState } from 'react';
import type { BaseDoc, Contract, DailyPlan } from '../../../../types/english';
import { CONTRACT_ICONS, CONTRACT_LABELS, MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import { medalsOf } from '../../../../services/english/review';
import ForgeRoom from './ForgeRoom';
import { REWARDED_OTHER_SLOTS } from '../../../../config/englishRewards';
import { challengeIdOf, sharedSlotsLeft } from '../../../../services/english/rewardSlots';
import { visibleCracks } from '../../../../config/village';
import { useVillage } from '../../../../contexts/VillageContext';
import { ESTRELA, FEITO, GOLD } from '../../../../config/arte';

const HUD = '/assets/ui/hud';

interface Props {
  plan: DailyPlan;
  base: BaseDoc;
  onOpen: (contractId: string) => void;
  onRedo: (contractId: string) => Promise<void>;
  onGoVillage?: () => void;
  /** à esquerda da linha de fichas (troca para a Vagoneta, por ícone) */
  topLeft?: React.ReactNode;
}

const canRedo = (c: Contract): boolean =>
  c.status === 'done' && c.result !== null && c.result.materialEarned === 0 && !c.retryUsed && (c.type === 'merchant' || c.type === 'letter');

const ContractBoard: React.FC<Props> = ({ plan, base, onOpen, onRedo, onGoVillage, topLeft }) => {
  const [redoing, setRedoing] = useState<string | null>(null);
  /** Ferraria já feita: o papel dela abre a forja, só para ver as medalhas. */
  const [forge, setForge] = useState<Contract | null>(null);
  const { village } = useVillage();

  const challengeId = challengeIdOf(plan);
  const slotsLeft = sharedSlotsLeft(plan);
  const isDone = (c: Contract | undefined): boolean => Boolean(c && (c.status === 'done' || c.result));
  const doneCount = plan.order.filter((id) => isDone(plan.contracts[id])).length;
  const furnaceBonus = doneCount === 0 && base.buildings.fornalha >= 1 && !visibleCracks(village.cracks).includes('fornalha');
  // abertos primeiro, feitos no fim do quadro
  const ids = [...plan.order.filter((id) => !isDone(plan.contracts[id])), ...plan.order.filter((id) => isDone(plan.contracts[id]))];

  /** Premiado: Recado e Desafio sempre; os outros enquanto houver vaga e não for refazimento */
  const willReward = (c: Contract): boolean => {
    if (c.type === 'note') return true;
    if (c.status === 'done') return Boolean(c.result?.rewarded);
    if (c.id === challengeId) return !c.retryUsed;
    return slotsLeft > 0 && !c.retryUsed;
  };

  const redo = async (id: string) => {
    setRedoing(id);
    try {
      await onRedo(id);
    } finally {
      setRedoing(null);
    }
  };

  const renderCard = (id: string, i: number) => {
    const c = plan.contracts[id];
    if (!c) {
      return (
        <div key={id} className="hk-note is-coming" style={{ ['--tilt' as string]: `${(i % 2 ? 1 : -1) * 1.2}deg` }}>
          <span className="hk-note-coming">...</span>
        </div>
      );
    }
    const done = isDone(c);
    const rewarded = willReward(c);
    const isNote = c.type === 'note';
    const isChallenge = id === challengeId;
    const result = c.result;
    const tip = [
      CONTRACT_LABELS[c.type],
      c.title,
      `Tema: ${c.theme}`,
      isNote ? 'Obrigatório' : null,
      isChallenge ? 'Desafio: sempre dá XP e gold' : null,
      !done ? (rewarded ? `Dá ${MATERIAL_LABELS[c.material].toLowerCase()}, XP e gold` : `Só ${MATERIAL_LABELS[c.material].toLowerCase()} (as vagas de XP e gold acabaram)`) : null,
    ].filter(Boolean).join(' · ');
    return (
      <div
        key={id}
        className={`hk-note ${done ? 'is-done' : ''} ${isNote && !done ? 'is-need' : ''}`}
        style={{ ['--tilt' as string]: `${[-1.6, 1.2, -0.8, 1.5, -1.1][i % 5]}deg` }}
        data-testid={`contract-card-${c.type}`}
        data-status={done ? 'done' : 'open'}
        title={tip}
      >
        <span className="hk-nail" aria-hidden />
        {isNote && !done && <img src={`${HUD}/seal-must.png`} alt="Obrigatório" className="hk-note-seal" />}
        {isChallenge && <img src={`${HUD}/seal-challenge.png`} alt="Desafio" className="hk-note-ribbon" data-testid="challenge-badge" />}
        <p className="hk-note-kind">{CONTRACT_LABELS[c.type]}</p>
        <img src={CONTRACT_ICONS[c.type]} alt="" className={`hk-note-art ${c.type === 'merchant' || c.type === 'forge' ? 'is-npc' : ''}`} draggable={false} />
        <p className="hk-note-title">{c.title}</p>

        {!done && (
          <div className="hk-note-loot" aria-label={rewarded ? 'material, XP e gold' : 'só material'}>
            <img src={MATERIAL_ICONS[c.material]} alt={MATERIAL_LABELS[c.material]} />
            {rewarded && <img src={GOLD} alt="gold" />}
            {rewarded && <img src={ESTRELA} alt="XP" />}
          </div>
        )}

        {done && result && (
          <div className="hk-note-loot is-earned" data-testid={`done-${c.type}`}>
            {result.materialEarned > 0 && <span><img src={MATERIAL_ICONS[c.material]} alt="" />+{result.materialEarned}</span>}
            {result.xp > 0 && <span><img src={ESTRELA} alt="" />+{result.xp}</span>}
            {result.gold > 0 && <span><img src={GOLD} alt="" />+{result.gold}</span>}
          </div>
        )}
        {done && <img src={FEITO} alt="Feito" className="hk-note-stamp" />}

        {done && c.type === 'forge' && (
          <button type="button" className="hk-note-door" aria-label="Ver as medalhas na Ferraria" data-testid="see-forge" onClick={() => setForge(c)} />
        )}
        {done && canRedo(c) && (
          <button onClick={() => void redo(id)} disabled={redoing !== null} className="mc-btn mc-btn-wood hk-note-go" data-testid={`redo-${c.type}`}>
            De novo
          </button>
        )}
        {!done && (
          <button onClick={() => onOpen(id)} className="mc-btn mc-btn-green hk-note-go" data-testid={`open-${c.type}`} aria-label={c.retryUsed ? `Refazer ${c.title}` : `Jogar ${c.title}`}>
            {c.retryUsed ? 'Refazer' : <span className="hk-play" aria-hidden />}
          </button>
        )}
      </div>
    );
  };

  const slotsTip = `Vagas de XP e gold hoje: Recado${challengeId ? ' e Desafio sempre' : ''} + ${slotsLeft} de ${REWARDED_OTHER_SLOTS}`;

  return (
    <div data-testid="contract-board" className="hk-boardwrap">
      <div className="hk-board-top">
        {topLeft}
        <div className="hk-tokens" title={`${doneCount} de ${plan.order.length} feitos hoje`} aria-label={`${doneCount} de ${plan.order.length} feitos hoje`}>
          {plan.order.map((id, i) => (
            <span key={id} className={`hk-token ${i < doneCount ? 'is-lit' : ''}`}>
              {i < doneCount && <img src={FEITO} alt="" />}
            </span>
          ))}
        </div>
        <div className="hk-tokens is-coins" title={slotsTip} aria-label={slotsTip}>
          {Array.from({ length: REWARDED_OTHER_SLOTS }, (_, i) => (
            <span key={i} className={`hk-token ${i < slotsLeft ? 'is-lit' : ''}`}>
              <img src={GOLD} alt="" className={i < slotsLeft ? '' : 'is-spent'} />
            </span>
          ))}
        </div>
        {furnaceBonus && (
          <span className="hk-plaque" title="Fornalha acesa: +1 material no primeiro contrato de hoje">
            <img src="/assets/village/buildings/fornalha-1.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <span className="hk-n">+1</span>
          </span>
        )}
      </div>


      <div className="hk-board">
        {ids.map(renderCard)}
      </div>

      {forge && <ForgeRoom medals={medalsOf(base, plan.date)} material={forge.material} onQuit={() => setForge(null)} />}

      {doneCount >= plan.order.length && plan.order.length > 0 && (
        <div className="hk-board-end">
          <img src={FEITO} alt="" />
          <p>Tudo feito! Os materiais estão na Vila.</p>
          {onGoVillage && (
            <button type="button" onClick={onGoVillage} className="mc-btn mc-btn-gold px-5 min-h-[48px]">
              Ir para a Vila
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ContractBoard;
