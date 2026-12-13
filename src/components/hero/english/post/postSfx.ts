import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../../services/village/uiSfx';

/** Sons do posto do Olheiro, no tom da Vila. */
let ctx: AudioContext | null = null;
const audio = (): AudioContext | null => {
  try { ctx ??= new AudioContext(); } catch { /* sem áudio */ }
  return ctx;
};

const SFX = {
  /** A luneta entra em foco: o tubo corre e trava. */
  luneta: (c: AudioContext, t: number) => { [0, 0.07, 0.14].forEach((d, i) => sfxWood(c, t + d, 0.09, 1500 + i * 300, 0.04)); sfxTone(c, 1320, t + 0.24, 0.35, 0.05, { lp: 5000 }); },
  selo: (c: AudioContext, t: number, i = 0) => { sfxWood(c, t, 0.12, 900, 0.04); sfxTone(c, [N.G4, N.B4, N.D5][i % 3]!, t + 0.02, 0.24, 0.08, { type: 'triangle', lp: 2600 }); },
  peca: (c: AudioContext, t: number) => { sfxWood(c, t, 0.08, 2800, 0.05); sfxWood(c, t + 0.05, 0.05, 2200, 0.04); },
  /** O papel se enrola. */
  enrola: (c: AudioContext, t: number) => { for (let i = 0; i < 8; i++) sfxWood(c, t + i * 0.04, 0.07 + i * 0.006, 3100 - i * 190, 0.06); sfxThump(c, t + 0.34, 0.16); },
  joga: (c: AudioContext, t: number) => sfxTone(c, 340, t, 0.2, 0.05, { endFreq: 760, lp: 1500, atk: 0.05 }),
  /** O bico fecha no papel. */
  bico: (c: AudioContext, t: number) => { sfxWood(c, t, 0.2, 2500, 0.03); sfxWood(c, t + 0.05, 0.1, 1500, 0.04); },
  /** Uma batida de asa: ar, não apito. */
  asa: (c: AudioContext, t: number) => { sfxWood(c, t, 0.16, 380, 0.14); sfxWood(c, t + 0.05, 0.09, 620, 0.1); },
  /** O grito do falcão. */
  grito: (c: AudioContext, t: number) => { sfxTone(c, 2300, t, 0.34, 0.045, { type: 'triangle', endFreq: 1500, lp: 4200, atk: 0.03 }); sfxTone(c, 2100, t + 0.4, 0.26, 0.03, { type: 'triangle', endFreq: 1400, lp: 3800, atk: 0.03 }); },
  /** O quadro desce na corda e bate na trave. */
  quadro: (c: AudioContext, t: number) => { sfxThump(c, t, 0.4); sfxWood(c, t, 0.22, 520, 0.08); sfxWood(c, t + 0.15, 0.1, 480, 0.06); },
  pincel: (c: AudioContext, t: number) => { for (let i = 0; i < 4; i++) sfxWood(c, t + i * 0.09, 0.08, 1900 + (i % 2) * 500, 0.09); },
  certo: (c: AudioContext, t: number, i = 0) => [N.G4, N.B4, N.D5].forEach((f, k) => sfxTone(c, f * (1 + i * 0.12), t + k * 0.06, 0.26, 0.07, { type: 'triangle', lp: 3200 })),
  /** O pintor não entendeu: tinta escorrendo. */
  mancha: (c: AudioContext, t: number) => { sfxWood(c, t, 0.14, 420, 0.16); sfxTone(c, N.E5, t, 0.32, 0.06, { endFreq: N.G4, lp: 1300 }); },
  cai: (c: AudioContext, t: number) => { sfxTone(c, 620, t, 0.26, 0.05, { endFreq: 240, lp: 1600 }); sfxWood(c, t + 0.26, 0.12, 700, 0.05); },
  naoServe: (c: AudioContext, t: number) => { sfxWood(c, t, 0.18, 520, 0.06); sfxWood(c, t + 0.09, 0.14, 420, 0.06); },
  encaixa: (c: AudioContext, t: number) => { sfxThump(c, t, 0.26); sfxWood(c, t, 0.22, 900, 0.05); sfxTone(c, N.G5, t + 0.05, 0.3, 0.08, { type: 'triangle', lp: 3400 }); },
  festa: (c: AudioContext, t: number) => [N.G4, N.B4, N.D5, N.G5, N.E5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.1, i === 5 ? 0.6 : 0.2, 0.12, { type: 'triangle', lp: 2800 })),
  bolsa: (c: AudioContext, t: number) => { sfxThump(c, t, 0.3); [0.03, 0.08, 0.14, 0.2].forEach((d, i) => sfxTone(c, 1700 + i * 210, t + d, 0.1, 0.04, { type: 'triangle', lp: 5200 })); },
} as const;

export function postSfx(on: boolean, name: keyof typeof SFX, i?: number): void {
  if (on) withSfx(audio(), true, (c, t) => SFX[name](c, t, i));
}
