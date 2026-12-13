// Quem está no posto: o herói da criança, o Olheiro e o falcão. Todo movimento é quadro desenhado.
import React, { useEffect, useRef, useState } from 'react';
import { resolveLook } from '../../../../config/doll';
import { FALCAO, type FalcaoAct } from '../../../../config/recados';
import { NPC_CELL, NPC_FOOT_Y } from '../../../../services/village/npcPose';
import type { VillageCharacter, VillageGear } from '../../../../types/village';
import CharacterPreview from '../../village/CharacterPreview';
import { drawDollDuo, loadDollDuo, type DollDuoModel } from '../../village/dollDuo';
import { ACT_BREATH, ACT_RAISED, ACT_READY, drawDollAct, loadDollAct, type DollActModel } from '../../village/dollAct';
import Sheet from '../../lab/Sheet';
import { stillMotion } from '../base/ForgeStage';

/** [folha, coluna, ms]: 'joga' arremessa o rolo, 'chama' oferece o braço, 'festa' ergue a picareta duas vezes. */
type Move = [sheet: 'duo' | 'act', col: number, ms: number];
const MOVES: Record<'joga' | 'chama' | 'festa', Move[]> = {
  joga: [['duo', 8, 110], ['duo', 9, 150], ['duo', 10, 70], ['duo', 11, 120], ['duo', 12, 130]],
  chama: [['duo', 13, 90], ['duo', 14, 90], ['duo', 15, 90], ['duo', 16, 90], ['duo', 17, 900], ['duo', 16, 90], ['duo', 14, 90]],
  festa: [['act', ACT_READY, 120], ['act', 1, 90], ['act', ACT_RAISED, 420], ['act', 1, 90], ['act', ACT_READY, 140], ['act', 1, 90], ['act', ACT_RAISED, 620], ['act', 1, 90], ['act', ACT_READY, 300], ['act', ACT_BREATH, 200]],
};
export type HeroMove = keyof typeof MOVES;
/** Quando o rolo sai da mão. */
export const THROW_AT = 260;
const BOX = 128;
const FOOT = 118;

export const Hero: React.FC<{ character: VillageCharacter; gear?: VillageGear; x: number; feet: number; s: number; move: HeroMove | null }> = ({ character, gear, x, feet, s, move }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);
  const models = useRef<{ duo?: DollDuoModel; act?: DollActModel }>({});
  useEffect(() => {
    const look = resolveLook(character, gear);
    let gone = false;
    void loadDollDuo(look).then((m) => { if (!gone) models.current.duo = m; }).catch(() => undefined);
    void loadDollAct(look).then((m) => { if (!gone) models.current.act = m; }).catch(() => undefined);
    return () => { gone = true; };
  }, [character, gear]);
  useEffect(() => {
    if (!move || stillMotion()) { setOn(false); return undefined; }
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return undefined;
    let t = 0;
    const late = MOVES[move].map(([sheet, col, ms]) => {
      const at = t;
      t += ms;
      return window.setTimeout(() => {
        const { duo, act } = models.current;
        if (sheet === 'duo' ? !duo : !act) return;
        ctx.clearRect(0, 0, BOX, BOX);
        if (sheet === 'duo') drawDollDuo(ctx, duo!, col, false, BOX / 2, FOOT, 1, false);
        else drawDollAct(ctx, act!, col, BOX / 2, FOOT);
        setOn(true);
      }, at);
    });
    late.push(window.setTimeout(() => setOn(false), t));
    return () => { late.forEach((n) => window.clearTimeout(n)); setOn(false); };
  }, [move]);
  return (
    <div className="po-gente po-heroi" style={{ left: x, top: feet }} data-move={on ? move : undefined}>
      <div style={{ position: 'absolute', left: -50 * s, top: -96 * s, visibility: on ? 'hidden' : undefined }}><CharacterPreview character={character} gear={gear} size={100 * s} /></div>
      <canvas ref={ref} width={BOX} height={BOX} style={{ position: 'absolute', left: (-BOX / 2) * s, top: -FOOT * s, width: BOX * s, height: BOX * s, visibility: on ? undefined : 'hidden' }} />
    </div>
  );
};

/** Linhas da folha: parado, acenando e olhando pelo binóculo. */
const OLHEIRO: Record<'quieto' | 'acena' | 'olha', { row: number; n: number; ms: number; loop: boolean }> = {
  quieto: { row: 1, n: 8, ms: 220, loop: true },
  acena: { row: 2, n: 9, ms: 130, loop: false },
  olha: { row: 6, n: 13, ms: 150, loop: false },
};
export type OlheiroAct = keyof typeof OLHEIRO;

export const Olheiro: React.FC<{ x: number; feet: number; s: number; act: OlheiroAct; n: number }> = ({ x, feet, s, act, n }) => {
  const [col, setCol] = useState(0);
  const [cur, setCur] = useState<OlheiroAct>(act);
  useEffect(() => { setCur(act); setCol(0); }, [act, n]);
  useEffect(() => {
    if (stillMotion()) return undefined;
    const o = OLHEIRO[cur];
    const t = window.setTimeout(() => {
      if (col + 1 < o.n || o.loop) setCol((c) => (c + 1) % o.n);
      else { setCur('quieto'); setCol(0); }
    }, o.ms);
    return () => window.clearTimeout(t);
  }, [cur, col]);
  const C = NPC_CELL * s;
  return <i className="po-gente po-olheiro" style={{ left: x - C / 2, top: feet - NPC_FOOT_Y * s, width: C, height: C, backgroundSize: `${1196 * s}px auto`, backgroundPosition: `${-col * C}px ${-OLHEIRO[cur].row * C}px` }} />;
};

/** Linha do pé na folha do falcão. */
const BIRD_FOOT = 84;

export interface BirdState {
  act: FalcaoAct;
  /** Onde os pés estão (no poleiro) ou o meio do corpo (voando). */
  x: number; y: number;
  flip?: boolean;
  /** Tempo do deslocamento até aqui. */
  ms?: number;
  ease?: string;
  gone?: boolean;
}

export const Bird: React.FC<{ b: BirdState; s: number; onFrame?: (n: number) => void; onEnd?: () => void; onWing?: () => void }> = ({ b, s, onFrame, onEnd, onWing }) => (
  <div
    className="po-falcao" data-act={b.act}
    style={{ transform: `translate(${Math.round(b.x - 48 * s)}px, ${Math.round(b.y - BIRD_FOOT * s)}px)`, transition: b.ms ? `transform ${b.ms}ms ${b.ease ?? 'linear'}` : 'none', visibility: b.gone ? 'hidden' : undefined }}
  >
    <Sheet key={b.act} def={FALCAO[b.act]} scale={s} play style={{ transform: b.flip ? 'scaleX(-1)' : undefined, display: 'block' }} onFrame={(n) => { onFrame?.(n); if ((b.act === 'volta' || b.act === 'bolsa' || b.act === 'voa') && n === 2) onWing?.(); }} onEnd={onEnd} />
  </div>
);
