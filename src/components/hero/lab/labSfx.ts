import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../services/village/uiSfx';

/** Sons do Laboratório, no mesmo tom da Vila. */
let ctx: AudioContext | null = null;
const audio = (): AudioContext | null => {
  try { ctx ??= new AudioContext(); } catch { /* sem áudio */ }
  return ctx;
};

const SFX = {
  /** A lupa sai do gancho. */
  pegar: (c: AudioContext, t: number) => { sfxWood(c, t, 0.1, 1500, 0.05); sfxTone(c, N.D5, t, 0.12, 0.05, { endFreq: N.A5, lp: 2600 }); },
  /** Foto: o espelho sobe, a lâmpada estala. */
  foto: (c: AudioContext, t: number) => { sfxWood(c, t, 0.2, 2600, 0.04); sfxWood(c, t + 0.07, 0.22, 900, 0.05); sfxTone(c, 2400, t + 0.1, 0.4, 0.025, { endFreq: 900, lp: 4000 }); },
  papel: (c: AudioContext, t: number) => { [0, 0.05, 0.11].forEach((d, i) => sfxWood(c, t + d, 0.06, 3200 - i * 500, 0.05)); },
  /** Pista que vale: sobe um tom por força. */
  pista: (c: AudioContext, t: number, i = 1) => sfxTone(c, [N.G4, N.B4, N.D5, N.G5][Math.min(3, i)]!, t, 0.22, 0.09, { type: 'triangle', lp: 2500 }),
  pregar: (c: AudioContext, t: number) => { sfxThump(c, t, 0.26); sfxWood(c, t, 0.2, 700, 0.06); [N.D5, N.G5].forEach((f, i) => sfxTone(c, f, t + 0.1 + i * 0.08, 0.2, 0.08, { type: 'triangle', lp: 2500 })); },
  carimbo: (c: AudioContext, t: number) => { sfxThump(c, t, 0.42); sfxWood(c, t + 0.01, 0.24, 380, 0.12); },
  pena: (c: AudioContext, t: number) => { for (let i = 0; i < 7; i++) sfxWood(c, t + i * 0.09, 0.045, 2300 + (i % 3) * 400, 0.06); },
  /** Cada dente da roda do cofre. */
  roda: (c: AudioContext, t: number, i = 0) => { sfxWood(c, t, 0.1, 1150 + (i % 3) * 130, 0.03); sfxWood(c, t + 0.03, 0.05, 2400, 0.02); },
  tranca: (c: AudioContext, t: number) => { sfxThump(c, t, 0.42); sfxWood(c, t, 0.22, 620, 0.06); sfxTone(c, 190, t, 0.3, 0.08, { endFreq: 95, lp: 700 }); },
  /** Porta pesada girando e parando no batente. */
  dobradica: (c: AudioContext, t: number) => { sfxTone(c, 88, t, 0.55, 0.08, { endFreq: 132, lp: 420 }); sfxTone(c, 610, t + 0.04, 0.4, 0.012, { endFreq: 860, lp: 1600 }); sfxThump(c, t + 0.58, 0.3); },
  /** O lacre racha: estalo seco e farelos caindo. */
  lacre: (c: AudioContext, t: number) => { sfxThump(c, t, 0.34); sfxWood(c, t, 0.3, 1700, 0.05); [0.16, 0.24, 0.34, 0.47].forEach((d, i) => sfxWood(c, t + d, 0.09 - i * 0.015, 2600 + i * 350, 0.03)); },
  clarao: (c: AudioContext, t: number) => [N.G4, N.D5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.05, 0.5, 0.06, { type: 'triangle', lp: 3200 })),
  moeda: (c: AudioContext, t: number, i = 0) => sfxTone(c, 1700 + (i % 4) * 190, t, 0.09, 0.045, { type: 'triangle', lp: 5000 }),
  ligar: (c: AudioContext, t: number) => { sfxWood(c, t, 0.12, 1900, 0.04); sfxTone(c, N.G5, t + 0.03, 0.2, 0.06, { type: 'triangle', lp: 3000 }); },
  titulo: (c: AudioContext, t: number) => [N.G4, N.B4, N.D5, N.G5, N.E5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.11, i === 5 ? 0.5 : 0.18, 0.12, { type: 'triangle', lp: 2500 })),
  /** Duas luvas de couro se batendo: estalo curto e abafado. */
  palma: (c: AudioContext, t: number) => { sfxWood(c, t, 0.26, 1250, 0.05); sfxWood(c, t + 0.008, 0.16, 2700, 0.03); sfxThump(c, t, 0.16); },
  /** A máquina reconheceu. */
  achou: (c: AudioContext, t: number) => [N.D5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.07, 0.2, 0.07, { type: 'triangle', lp: 3000 })),
  /** A máquina liga: chave, zumbido subindo e três luzes. */
  maquina: (c: AudioContext, t: number) => { sfxThump(c, t, 0.4); sfxWood(c, t, 0.2, 700, 0.06); sfxTone(c, 55, t + 0.1, 1.5, 0.09, { endFreq: 196, lp: 700, atk: 0.3 }); [N.G4, N.B4, N.D5, N.G5].forEach((f, i) => sfxTone(c, f, t + 1.1 + i * 0.12, 0.35, 0.08, { type: 'triangle', lp: 3200 })); },
  passo: (c: AudioContext, t: number) => sfxWood(c, t, 0.05, 420, 0.05),
} as const;

export type LabSound = keyof typeof SFX;
export function labSfx(on: boolean, name: LabSound, i?: number): void {
  if (on) withSfx(audio(), true, (c, t) => SFX[name](c, t, i));
}
