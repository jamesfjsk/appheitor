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
import { challengeIdOf } from '../../../../services/english/rewardSlots';
import { GOLD_BY_MATERIAL } from '../../../../config/englishRewards';
import { visibleCracks } from '../../../../config/village';
import { useVillage } from '../../../../contexts/VillageContext';
import { CADEADO, ESTRELA, FEITO, GOLD } from '../../../../config/arte';

const HUD = '/assets/ui/hud';

/** Um jogo da Mina (Túnel, Vagoneta) no mesmo quadro dos contratos. */
export interface GameCard {
  id: string;
  label: string;
  title: string;
  art: string;
  loot: string[];
  /** Jogou hoje. */
  done: boolean;
  /** Ainda pode jogar hoje. */
  canPlay: boolean;
  /** Falta o Recado: o cadeado leva até ele. */
  locked: boolean;
  onOpen: () => void;
}

interface Props {
  plan: DailyPlan;
  games?: GameCard[];
  base: BaseDoc;
  onOpen: (contractId: string) => void;
  onRedo: (contractId: string) => Promise<void>;
  onGoVillage?: () => void;
}

const canRedo = (c: Contract): boolean =>
  c.status === 'done' && c.result !== null && c.result.materialEarned === 0 && !c.retryUsed && (c.type === 'merchant' || c.type === 'letter');

const ContractBoard: React.FC<Props> = ({ plan, base, games = [], onOpen, onRedo, onGoVillage }) => {
  const [redoing, setRedoing] = useState<string | null>(null);
  /** Ferraria já feita: o papel dela abre a forja, só para ver as medalhas. */
  const [forge, setForge] = useState<Contract | null>(null);
  const { village } = useVillage();

  const challengeId = challengeIdOf(plan);
  const isDone = (c: Contract | undefined): boolean => Boolean(c && (c.status === 'done' || c.result));
  const doneCount = plan.order.filter((id) => isDone(plan.contracts[id])).length;
  const furnaceBonus = doneCount === 0 && base.buildings.fornalha >= 1 && !visibleCracks(village.cracks).includes('fornalha');
  // contratos e jogos no mesmo quadro: abertos primeiro, feitos no fim
  const cards: Array<{ id: string; done: boolean; game?: GameCard }> = [
    ...plan.order.map((id) => ({ id, done: isDone(plan.contracts[id]) })),
    ...games.map((g) => ({ id: g.id, done: g.done, game: g })),
  ];
  const shown = [...cards.filter((c) => !c.done), ...cards.filter((c) => c.done)];
  const allDone = plan.order.length > 0 && cards.every((c) => c.done);
  const shownDone = cards.filter((c) => c.done).length;

  /** Premiado: todo contrato que não é refazimento (sem vagas desde 11/12/2026) */
  const willReward = (c: Contract): boolean => {
    if (c.type === 'note') return true;
    if (c.status === 'done') return Boolean(c.result?.rewarded);
    return !c.retryUsed;
  };
  const paysGold = (c: Contract): boolean => GOLD_BY_MATERIAL[c.type][3] > 0;

  const redo = async (id: string) => {
    setRedoing(id);
    try {
      await onRedo(id);
    } finally {
      setRedoing(null);
    }
  };

  const renderGame = (g: GameCard, i: number) => (
    <div
      key={g.id}
      className={`hk-note ${g.done ? 'is-done' : ''}`}
      style={{ ['--tilt' as string]: `${[-1.6, 1.2, -0.8, 1.5, -1.1, 0.9][i % 6]}deg` }}
      data-testid={`game-card-${g.id}`}
      data-status={g.done ? 'done' : 'open'}
      title={g.locked ? `${g.label}: primeiro o Recado` : g.label}
    >
      <span className="hk-nail" aria-hidden />
      <p className="hk-note-kind">{g.label}</p>
      <img src={g.art} alt="" className="hk-note-art is-npc" draggable={false} />
      <p className="hk-note-title">{g.title}</p>
      {!g.done && <div className="hk-note-loot">{g.loot.map((src) => <img key={src} src={src} alt="" />)}</div>}
      {g.done && <img src={FEITO} alt="Feito" className="hk-note-stamp" />}
      {g.locked ? (
        <button onClick={g.onOpen} className="mc-btn mc-btn-wood hk-note-go" data-testid={`open-game-${g.id}`} aria-label={`${g.label}: primeiro o Recado`}>
          <img src={CADEADO} alt="" className="hk-note-lock" />
        </button>
      ) : g.canPlay && (
        <button onClick={g.onOpen} className={`mc-btn ${g.done ? 'mc-btn-wood' : 'mc-btn-green'} hk-note-go`} data-testid={`open-game-${g.id}`} aria-label={`Jogar ${g.label}`}>
          <span className="hk-play" aria-hidden />
        </button>
      )}
    </div>
  );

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
      isChallenge ? 'Desafio do dia' : null,
      !done ? (rewarded ? `Dá ${MATERIAL_LABELS[c.material].toLowerCase()}, XP${paysGold(c) ? ' e gold' : ''}` : `Refazer: ${MATERIAL_LABELS[c.material].toLowerCase()} e o XP mínimo`) : null,
    ].filter(Boolean).join(' · ');
    return (
      <div
        key={id}
        className={`hk-note ${done ? 'is-done' : ''} ${isNote && !done ? 'is-need' : ''}`}
        style={{ ['--tilt' as string]: `${[-1.6, 1.2, -0.8, 1.5, -1.1, 0.9][i % 6]}deg` }}
        data-testid={`contract-card-${c.type}`}
        data-status={done ? 'done' : 'open'}
        title={tip}
      >
        <span className="hk-nail" aria-hidden />
        {isNote && !done && <img src={`${HUD}/seal-must.png`} alt="Obrigatório" className="hk-note-seal" />}
        {isChallenge && <img src={`${HUD}/seal-challenge.png`} alt="Desafio" className="hk-note-ribbon" data-testid="challenge-badge" />}
        <p className="hk-note-kind">{CONTRACT_LABELS[c.type]}</p>
        <img src={CONTRACT_ICONS[c.type]} alt="" className={`hk-note-art ${c.type === 'merchant' || c.type === 'forge' || c.type === 'dilema' ? 'is-npc' : ''}`} draggable={false} />
        <p className="hk-note-title">{c.title}</p>

        {!done && (
          <div className="hk-note-loot" aria-label={rewarded ? (paysGold(c) ? 'material, XP e gold' : 'material e XP') : 'só material'}>
            <img src={MATERIAL_ICONS[c.material]} alt={MATERIAL_LABELS[c.material]} />
            {rewarded && paysGold(c) && <img src={GOLD} alt="gold" />}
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

  return (
    <div data-testid="contract-board" className="hk-boardwrap">
      <div className="hk-board-top">
        {/* uma ficha por cartão: acende quando ele fica feito */}
        <div className="hk-tokens" title={`${shownDone} de ${cards.length} feitos hoje`} aria-label={`${shownDone} de ${cards.length} feitos hoje`}>
          {cards.map((c, i) => (
            <span key={c.id} className={`hk-token ${i < shownDone ? 'is-lit' : ''}`}>
              {i < shownDone && <img src={FEITO} alt="" />}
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


      <div className={`hk-board${cards.length >= 6 ? ' is-six' : ''}`}>
        {shown.map((c, i) => (c.game ? renderGame(c.game, i) : renderCard(c.id, i)))}
      </div>

      {forge && <ForgeRoom medals={medalsOf(base, plan.date)} material={forge.material} onQuit={() => setForge(null)} />}

      {allDone && (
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
