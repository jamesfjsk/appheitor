// ========================================
// O Túnel: o placar durante a luta. À esquerda o herói (rosto, corações, energia do golpe duplo),
// no meio o caminho do nível ou a barra do chefe, à direita os pontos. O que muda é visto mudando:
// o coração quebra, a barra escorre, o número sobe.
// ========================================

import React, { useEffect, useRef, useState } from 'react';
import type { VillageDoc } from '../../../../types/village';
import { MAX_HEARTS, MOBS_PER_LEVEL, SPECIAL_AT, scoreMulti, zoneOf, type TunnelRun } from '../../../../services/village/tunnel';
import CharacterPreview from '../../village/CharacterPreview';
import { PERK, THUD } from './tunnelUi';
import { CORACAO, RAIO } from '../../../../config/arte';

/** O número corre até o valor novo em vez de trocar de uma vez. */
export function useCount(value: number, ms = 450, from = value): number {
  const [shown, setShown] = useState(from);
  const at = useRef(from);
  useEffect(() => {
    const start = at.current;
    if (start === value) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      at.current = value;
      setShown(value);
      return undefined;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number): void => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      at.current = Math.round(start + (value - start) * (1 - (1 - k) ** 2));
      setShown(at.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/** Barra de vida com moldura: a perda fica clara por um instante e depois escorre. */
export const Life: React.FC<{ now: number; max: number; kind: 'chefe' | 'bicho' }> = ({ now, max, kind }) => {
  const w = `${(Math.max(0, now) / max) * 100}%`;
  return (
    <div className={`tn-life is-${kind}`}>
      <div className="tn-life-in" style={{ '--n': max } as React.CSSProperties}>
        <u style={{ width: w }} />
        <i style={{ width: w }} />
        {max > 1 && <s />}
      </div>
    </div>
  );
};

const Heart: React.FC<{ full: boolean }> = ({ full }) => {
  const was = useRef(full);
  const [broke, setBroke] = useState(0);
  useEffect(() => {
    if (was.current && !full) setBroke((n) => n + 1);
    was.current = full;
  }, [full]);
  const src = CORACAO;
  return (
    <span className={`tn-heart${full ? '' : ' is-off'}`}>
      <img key={String(full)} src={src} alt="" draggable={false} />
      {!full && broke > 0 && (
        <span key={broke} className="tn-broke" aria-hidden="true">
          <img src={src} alt="" draggable={false} />
          <img src={src} alt="" draggable={false} />
        </span>
      )}
    </span>
  );
};

/** Ajuda ligada agora e quantas vezes ainda vale. */
const PerkChip: React.FC<{ icon: string; n?: number; name: string; dica: string }> = ({ icon, n, name, dica }) => (
  <div className="tn-chip" data-dica={dica} aria-label={n ? `${name}: ${n}` : name}>
    <img src={icon} alt="" draggable={false} />
    {n ? <b key={n}>{n}</b> : null}
  </div>
);

export const HeroPlate: React.FC<{ run: TunnelRun; village: VillageDoc; pick: string; charged: boolean }> = ({ run, village, pick, charged }) => (
  <div className="tn-me">
    <div className="tn-face" key={run.hearts}>
      <CharacterPreview character={village.character} gear={village.gear} size={112} portrait />
      <img src={`${THUD}retrato.png`} alt="" draggable={false} />
    </div>
    <div className="tn-stats">
      <div className="tn-hearts" data-dica="Suas vidas. Cada erro tira um coração." aria-label={`${run.hearts} corações`}>
        {Array.from({ length: Math.min(MAX_HEARTS, run.maxHearts) }, (_, i) => <Heart key={i} full={i < run.hearts} />)}
        {run.shield && <img src="/assets/village/tunnel/escudo.png" alt="Escudo" data-dica="Escudo: segura o próximo erro." className="is-shield" draggable={false} />}
      </div>
      <div className={`tn-charge${charged ? ' is-full' : ''}`} data-dica={charged ? 'Golpe duplo pronto! Vale por dois golpes.' : `Golpe duplo: acerte ${SPECIAL_AT} seguidas e bata por dois.`}>
        <img src={RAIO} alt="" draggable={false} />
        <div className="tn-energy">{Array.from({ length: SPECIAL_AT }, (_, i) => <i key={i} className={i < run.charge || charged ? 'is-on' : ''} />)}</div>
      </div>
      <div className="tn-chips">
        {run.hammer > 0 && <PerkChip icon={pick} n={run.hammer} name="Golpe duplo" dica={`Prêmio do baú: ${run.hammer === 1 ? 'mais 1 golpe que vale' : `mais ${run.hammer} golpes que valem`} por dois.`} />}
        {run.lantern > 0 && <PerkChip icon={PERK.lanterna.icon!} n={run.lantern} name="Tocha" dica={`Tocha: apaga uma resposta errada. ${run.lantern === 1 ? 'Vale mais 1 pergunta.' : `Vale mais ${run.lantern} perguntas.`}`} />}
        {run.level <= run.doubleUntil && <PerkChip icon={PERK.dobro.icon!} name="Pontos em dobro" dica="Estrela: pontos em dobro neste nível." />}
      </div>
    </div>
  </div>
);

/** Caminho do nível: quatro bichos e o chefe, ligados por um trilho. */
export const LevelPath: React.FC<{ run: TunnelRun }> = ({ run }) => (
  <div className="tn-path" data-dica={`Nível ${run.level}: vença ${MOBS_PER_LEVEL} bichos e chegue ao chefe.`} aria-label={`Nível ${run.level}`}>
    <b className="tn-level">Nível {run.level}</b>
    <div className="tn-nodes" style={{ '--feito': run.stage / MOBS_PER_LEVEL } as React.CSSProperties}>
      {Array.from({ length: MOBS_PER_LEVEL }, (_, i) => (
        <img key={`${i}${i < run.stage}`} src={`${THUD}no-${i < run.stage ? 'feito' : i === run.stage ? 'agora' : 'vazio'}.png`} alt="" className={i === run.stage ? 'is-now' : ''} draggable={false} />
      ))}
      <img src={`${THUD}no-chefe.png`} alt="" className={`is-boss${run.stage >= MOBS_PER_LEVEL ? ' is-now' : ''}`} draggable={false} />
    </div>
  </div>
);

export const BossBar: React.FC<{ run: TunnelRun }> = ({ run }) => (
  <div className="tn-boss" data-dica={run.enemy.hp === 1 ? 'Falta 1 golpe para vencer o chefe.' : `Faltam ${run.enemy.hp} golpes para vencer o chefe.`}>
    <b>{zoneOf(run.level).bossName}</b>
    <Life now={run.enemy.hp} max={run.enemy.max} kind="chefe" />
  </div>
);

export const Score: React.FC<{ run: TunnelRun; toBeat: number }> = ({ run, toBeat }) => {
  const shown = useCount(run.score);
  const multi = scoreMulti(run);
  return (
    <div className="tn-score">
      {multi > 1 && <i key={multi} className="tn-multi" data-dica={`Acertos seguidos: cada golpe vale ${multi} vezes mais pontos.`}>x{multi}</i>}
      <div>
        <b data-testid="tunnel-score" data-dica="Seus pontos nesta descida.">{shown.toLocaleString('pt-BR')}</b>
        {toBeat > 0 && (
          <span className={run.score > toBeat ? 'is-best' : ''} data-dica="Seu recorde. Tente passar dele!">
            <img src={`${THUD}coroa.png`} alt="Recorde" draggable={false} />
            {run.score > toBeat ? 'Recorde!' : toBeat.toLocaleString('pt-BR')}
          </span>
        )}
      </div>
    </div>
  );
};
