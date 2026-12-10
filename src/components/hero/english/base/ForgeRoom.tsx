// Entrar na Ferraria: a forja por dentro, com a prancha das 10 medalhas na parede. Dela sai o trabalho do dia.
// Com a Ferraria de hoje já feita, dá para entrar só para ver as medalhas.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { GOLD } from '../../../../config/arte';
import { MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import type { Medal } from '../../../../services/english/review';
import type { Material } from '../../../../types/english';
import ForgeStage, { HIT, ROW_IDLE, ROW_WORK, stillMotion, useForgeStage, useIdle } from './ForgeStage';
import MedalRack from './Medals';

interface Props {
  medals: Medal[];
  /** O que a Ferraria de hoje paga. */
  material: Material;
  /** Ainda dá gold hoje. */
  gold?: boolean;
  /** Sem isto, a Ferraria de hoje já foi feita. */
  onStart?: () => void;
  onQuit: () => void;
}

const ForgeRoom: React.FC<Props> = ({ medals, material, gold = false, onStart, onQuit }) => {
  const stage = useForgeStage();
  const idle = useIdle();
  const [swing, setSwing] = useState(-1);
  const working = Boolean(onStart);

  // enquanto a criança olha as medalhas, ele trabalha: um golpe de tempos em tempos
  useEffect(() => {
    if (!working || stillMotion()) return undefined;
    const late: number[] = [];
    const hit = (): void => {
      let t = 0;
      for (const [f, ms] of HIT) { late.push(window.setTimeout(() => setSwing(f), t)); t += ms; }
      late.push(window.setTimeout(() => setSwing(-1), t));
    };
    const first = window.setTimeout(hit, 700);
    const loop = window.setInterval(hit, 3200);
    return () => { window.clearTimeout(first); window.clearInterval(loop); late.forEach((x) => window.clearTimeout(x)); };
  }, [working]);

  return createPortal(
    <div className="sl-cena is-sala" data-testid="forge-room">
      <ForgeStage stage={stage} pose={swing >= 0 ? [ROW_WORK, swing] : [ROW_IDLE, idle % 8]} metal={onStart ? 1 : 0} />
      <MedalRack medals={medals} className="sl-topo" />
      <button type="button" className="sl-sair" aria-label="Sair da Ferraria" data-testid="forge-room-quit" onClick={onQuit} />
      {onStart && (
        <button type="button" className="mc-btn mc-btn-green sl-comecar" data-testid="accept-contract" onClick={onStart}>
          Começar
          <img src={MATERIAL_ICONS[material]} alt={MATERIAL_LABELS[material]} draggable={false} />
          {gold && <img src={GOLD} alt="gold" draggable={false} />}
        </button>
      )}
    </div>,
    document.body,
  );
};

export default ForgeRoom;
