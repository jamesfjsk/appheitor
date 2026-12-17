import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../services/village/uiSfx';

/** Sons da fazenda, no tom da Vila. Cada ação tem o seu, com o peso dela. */
let ctx: AudioContext | null = null;
const audio = (): AudioContext | null => {
  try { ctx ??= new AudioContext(); } catch { /* sem áudio */ }
  return ctx;
};

const SFX = {
  /** O dedo cava e a semente cai na terra. */
  planta: (c: AudioContext, t: number) => { sfxWood(c, t, 0.09, 420, 0.09); sfxWood(c, t + 0.1, 0.07, 360, 0.08); sfxThump(c, t + 0.26, 0.12); },
  /** Água caindo do regador. */
  rega: (c: AudioContext, t: number) => { for (let i = 0; i < 14; i++) sfxWood(c, t + i * 0.06, 0.035 + (i % 3) * 0.008, 3400 + (i % 4) * 500, 0.05); },
  /** A planta bebeu e dá um pulinho. */
  bebe: (c: AudioContext, t: number) => sfxTone(c, N.D5, t, 0.18, 0.06, { type: 'triangle', endFreq: N.G5, lp: 3200 }),
  /** Arrancou pela raiz. */
  arranca: (c: AudioContext, t: number) => { sfxWood(c, t, 0.12, 900, 0.07); sfxWood(c, t + 0.04, 0.1, 600, 0.12); sfxTone(c, 300, t + 0.05, 0.16, 0.05, { endFreq: 700, lp: 1800 }); },
  /** O corvo grasna e sai voando. */
  corvo: (c: AudioContext, t: number) => { sfxTone(c, 520, t, 0.16, 0.05, { type: 'triangle', endFreq: 380, lp: 1600 }); sfxTone(c, 500, t + 0.2, 0.14, 0.045, { type: 'triangle', endFreq: 360, lp: 1600 }); for (let i = 0; i < 3; i++) sfxWood(c, t + 0.36 + i * 0.1, 0.1, 420, 0.1); },
  /** Um fruto saltando para o cesto (sobe a cada um). */
  colhe: (c: AudioContext, t: number, i = 0) => { sfxWood(c, t, 0.06, 1200, 0.05); sfxTone(c, [N.G4, N.B4, N.D5, N.G5, N.B5][i % 5]!, t + 0.02, 0.2, 0.07, { type: 'triangle', lp: 3000 }); },
  /** Fruto caindo no caixote de madeira. */
  caixote: (c: AudioContext, t: number) => { sfxWood(c, t, 0.12, 700, 0.06); sfxThump(c, t, 0.08); },
  /** Moeda de cobre: mais grave que o gold. */
  cobre: (c: AudioContext, t: number, i = 0) => { sfxTone(c, 1250 + (i % 4) * 90, t, 0.12, 0.04, { type: 'triangle', lp: 4200 }); sfxTone(c, 1880 + (i % 4) * 90, t + 0.03, 0.1, 0.025, { type: 'triangle', lp: 5200 }); },
  /** Gold da troca. */
  gold: (c: AudioContext, t: number, i = 0) => { [N.D5, N.G5, N.B5].forEach((f, k) => sfxTone(c, f * (1 + i * 0.06), t + k * 0.05, 0.22, 0.06, { type: 'triangle', lp: 4800 })); },
  /** Não serve: volta para trás. */
  volta: (c: AudioContext, t: number) => { sfxWood(c, t, 0.16, 520, 0.06); sfxTone(c, N.E5, t + 0.02, 0.24, 0.05, { endFreq: N.G4, lp: 1400 }); },
  /** A placa errada tomba. */
  tomba: (c: AudioContext, t: number) => { sfxTone(c, 620, t, 0.26, 0.05, { endFreq: 240, lp: 1600 }); sfxWood(c, t + 0.26, 0.14, 500, 0.08); },
  /** Uma pilha conta (sobe o tom). */
  conta: (c: AudioContext, t: number, i = 0) => sfxTone(c, N.G4 * Math.pow(1.122, i), t, 0.16, 0.06, { type: 'triangle', lp: 3200 }),
  certo: (c: AudioContext, t: number) => [N.G4, N.B4, N.D5].forEach((f, k) => sfxTone(c, f, t + k * 0.06, 0.26, 0.07, { type: 'triangle', lp: 3200 })),
  festa: (c: AudioContext, t: number) => [N.G4, N.B4, N.D5, N.G5, N.E5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.1, i === 5 ? 0.6 : 0.2, 0.12, { type: 'triangle', lp: 2800 })),
  /** Abrir o canteiro: enxada na terra dura. */
  abre: (c: AudioContext, t: number) => { for (let i = 0; i < 3; i++) { sfxThump(c, t + i * 0.22, 0.12); sfxWood(c, t + i * 0.22, 0.1, 700, 0.07); } },
  /** Ainda não: o relógio. */
  tique: (c: AudioContext, t: number) => { sfxWood(c, t, 0.06, 2600, 0.03); sfxWood(c, t + 0.18, 0.05, 2200, 0.03); },
  /** Pacotes abrindo em leque. */
  leque: (c: AudioContext, t: number) => { for (let i = 0; i < 4; i++) sfxWood(c, t + i * 0.04, 0.05, 2400 - i * 200, 0.04); },
} as const;

export type FarmSfx = keyof typeof SFX;

export function farmSfx(on: boolean, name: FarmSfx, i?: number): void {
  if (on) withSfx(audio(), true, (c, t) => SFX[name](c, t, i));
}
