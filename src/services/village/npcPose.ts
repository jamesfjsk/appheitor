// ========================================
// Qual desenho do NPC aparece agora (arte PixelLab, 09/12/2026). Módulo puro, com teste.
// Regra: o desenho nunca é esticado nem espremido. Sentar, andar, acenar e trabalhar são quadros de verdade.
// Folha: public/assets/char/npc/<npc>.png, células de 92x92, montada por design/npcs-2026-12/montar.cjs.
// ========================================

export const NPC_CELL = 92;
/** Linha da célula onde o pé pisa. */
export const NPC_FOOT_Y = 78;
/** Altura do corpo em px da folha (do topo ao pé). */
export const NPC_BODY_H = 61;

const ROW = { rest: 0, idle: 1, wave: 2, walkSouth: 3, walkEast: 4, walkNorth: 5, work: 6, sit: 7 } as const;
const WAVE_FRAMES = 9;
const WAVE_MS = 130;
export const NPC_WAVE_MS = WAVE_FRAMES * WAVE_MS;
const WALK_MS = 150;

/** Quem faz um serviço de tempos em tempos: quadros, ritmo, repetições e intervalo entre um e outro. */
const WORK: Record<string, { seq: number[]; ms: number; times: number; every: number }> = {
  ferreiro: { seq: [0, 1, 2, 3, 4, 4, 5, 6, 7, 8], ms: 100, times: 3, every: 11000 },
  olheiro: { seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ms: 230, times: 1, every: 14000 },
};

export interface NpcPose {
  row: number;
  col: number;
  flip: boolean;
}

export interface NpcPoseInput {
  npc: string;
  now: number;
  /** de onde veio e para onde vai (só importa andando) */
  dx: number;
  dy: number;
  walking: boolean;
  sitting: boolean;
  /** ms desde o toque nele; Infinity se ninguém tocou */
  sinceTouch: number;
  reduced: boolean;
  /** para cada um respirar no seu tempo */
  seed: number;
}

export function npcPose({ npc, now, dx, dy, walking, sitting, sinceTouch, reduced, seed }: NpcPoseInput): NpcPose {
  const still = (row: number, col = 0): NpcPose => ({ row, col, flip: false });
  if (walking && !reduced) {
    const col = Math.floor(now / WALK_MS) % 8;
    if (Math.abs(dx) >= Math.abs(dy)) return { row: ROW.walkEast, col, flip: dx < 0 };
    return still(dy < 0 ? ROW.walkNorth : ROW.walkSouth, col);
  }
  const t = now + seed * 1370;
  if (sitting) return still(ROW.sit, reduced ? 0 : Math.max(0, (Math.floor(t / 260) % 14) - 6));
  if (reduced) return still(ROW.rest);
  if (sinceTouch >= 0 && sinceTouch < NPC_WAVE_MS) return still(ROW.wave, Math.floor(sinceTouch / WAVE_MS));
  const work = WORK[npc];
  if (work) {
    const at = t % work.every;
    const step = Math.floor(at / work.ms);
    if (step < work.seq.length * work.times) return still(ROW.work, work.seq[step % work.seq.length]);
  }
  return still(ROW.idle, Math.floor(t / 220) % 8);
}
