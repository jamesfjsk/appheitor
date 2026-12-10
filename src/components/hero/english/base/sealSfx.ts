import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../../services/village/uiSfx';

/** Sons da forja, no tom da Vila. */
let ctx: AudioContext | null = null;
const audio = (): AudioContext | null => {
  try { ctx ??= new AudioContext(); } catch { /* sem áudio */ }
  return ctx;
};

const SFX = {
  /** Martelo no metal: pancada grave e o sino da bigorna. Cada golpe soa mais agudo: a placa vai ficando pronta. */
  martelo: (c: AudioContext, t: number, i = 0) => {
    sfxThump(c, t, 0.5);
    sfxWood(c, t, 0.26, 1900, 0.04);
    [1, 2.76, 5.4].forEach((m, k) => sfxTone(c, (620 + i * 90) * m, t, 0.5 - k * 0.14, 0.07 / (k + 1), { lp: 7000 }));
  },
  erguer: (c: AudioContext, t: number) => sfxWood(c, t, 0.05, 700, 0.09),
  sobe: (c: AudioContext, t: number) => [N.G4, N.B4, N.D5, N.G5, N.B5].forEach((f, i) => sfxTone(c, f, t + i * 0.09, 0.2, 0.07, { type: 'triangle', lp: 3200 })),
  /** A medalha aparece inteira. */
  clarao: (c: AudioContext, t: number) => [N.D5, N.G5, N.E5, N.G5].forEach((f, i) => sfxTone(c, f, t + i * 0.12, i === 3 ? 0.7 : 0.2, 0.13, { type: 'triangle', lp: 2600 })),
  /** Encaixa na prancha de madeira. */
  encaixe: (c: AudioContext, t: number) => { sfxThump(c, t, 0.34); sfxWood(c, t, 0.24, 620, 0.06); sfxTone(c, 1480, t, 0.3, 0.05, { lp: 6000 }); },
  brilho: (c: AudioContext, t: number) => [N.G5, N.B5, 1174].forEach((f, i) => sfxTone(c, f, t + i * 0.07, 0.24, 0.07, { type: 'triangle', lp: 5000 })),
  /** A peça sai da brasa. */
  pega: (c: AudioContext, t: number) => { sfxTone(c, 980, t, 0.12, 0.04, { endFreq: 1500, lp: 5000 }); sfxWood(c, t, 0.06, 2400, 0.05); },
  /** Ferro rachando: estalo seco e dois cacos no chão. */
  racha: (c: AudioContext, t: number) => { sfxThump(c, t, 0.3); sfxWood(c, t, 0.3, 2600, 0.03); sfxWood(c, t + 0.05, 0.2, 1500, 0.05); [0.2, 0.29].forEach((d, i) => sfxTone(c, 900 - i * 190, t + d, 0.1, 0.05, { lp: 4200 })); },
  /** Cada barra entrando na fila do resultado. */
  fila: (c: AudioContext, t: number, i = 0) => sfxTone(c, 700 + i * 80, t, 0.22, 0.06, { lp: 6000 }),
  apaga: (c: AudioContext, t: number) => { sfxWood(c, t, 0.12, 320, 0.2); sfxTone(c, N.E5, t, 0.3, 0.05, { endFreq: N.G4, lp: 1200 }); },
} as const;

export function sealSfx(on: boolean, name: keyof typeof SFX, i?: number): void {
  if (on) withSfx(audio(), true, (c, t) => SFX[name](c, t, i));
}
