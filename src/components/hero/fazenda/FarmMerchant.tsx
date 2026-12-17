// O Comerciante no portão da fazenda: chega pela trilha, fica parado respirando e acena. Quadros da folha do NPC.
import React, { useEffect, useState } from 'react';
import { NPC_CELL, NPC_FOOT_Y } from '../../../services/village/npcPose';
import { stillMotion } from '../english/base/ForgeStage';
import type { Pt } from './farmLayout';

const SHEET = '/assets/char/npc/comerciante.png';
const SHEET_W = 1196;
/** px do mundo por px da folha (a prévia aprovada usa 100 px para a célula de 92). */
const S = 1.09;
const ROWS = { idle: { row: 1, n: 8, ms: 220, loop: true }, wave: { row: 2, n: 9, ms: 130, loop: false }, north: { row: 5, n: 8, ms: 150, loop: true }, south: { row: 3, n: 8, ms: 150, loop: true } } as const;
export type MerchantAct = keyof typeof ROWS;
export const MERCHANT_WAVE_MS = ROWS.wave.n * ROWS.wave.ms;

interface Props {
  at: Pt;
  act: MerchantAct;
  /** Muda a cada aceno, para repetir. */
  n: number;
  /** Tempo do deslocamento até `at`. */
  ms: number;
  onClick?: () => void;
  label?: string;
}

const FarmMerchant: React.FC<Props> = ({ at, act, n, ms, onClick, label }) => {
  const [col, setCol] = useState(0);
  const [cur, setCur] = useState<MerchantAct>(act);
  useEffect(() => { setCur(act); setCol(0); }, [act, n]);
  useEffect(() => {
    if (stillMotion()) return undefined;
    const r = ROWS[cur];
    const t = window.setTimeout(() => {
      if (col + 1 < r.n || r.loop) setCol((c) => (c + 1) % r.n);
      else { setCur('idle'); setCol(0); }
    }, r.ms);
    return () => window.clearTimeout(t);
  }, [cur, col]);
  const C = NPC_CELL * S;
  return (
    <button
      type="button" className="fz-comerciante" onClick={onClick} aria-label={label ?? 'Comerciante'} data-testid="fz-comerciante"
      style={{ transform: `translate(${at.x}px, ${at.y}px)`, transition: ms ? `transform ${ms}ms linear` : 'none', zIndex: Math.round(at.y) }}
    >
      <i style={{ left: -C / 2, top: -NPC_FOOT_Y * S, width: C, height: C, backgroundImage: `url('${SHEET}')`, backgroundSize: `${SHEET_W * S}px auto`, backgroundPosition: `${-col * C}px ${-ROWS[cur].row * C}px` }} />
    </button>
  );
};

export default FarmMerchant;
