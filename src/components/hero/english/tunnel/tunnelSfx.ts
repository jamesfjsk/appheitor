import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../../services/village/uiSfx';

/** Sons do Túnel, no mesmo tom da Vila (Sol maior, sem onda quadrada). */
export interface TunnelSfx {
  hit: (combo: number) => void;
  special: () => void;
  hurt: () => void;
  shield: () => void;
  stomp: () => void;
  land: () => void;
  boss: () => void;
  bossDown: () => void;
  perk: () => void;
  over: () => void;
  record: () => void;
  charge: () => void;
  boom: () => void;
  chest: () => void;
  open: () => void;
  coins: () => void;
  crack: () => void;
  fall: () => void;
  /** Trilhos batendo no chão; o vagão rolando; a freada. */
  rail: () => void;
  cart: () => void;
  brake: () => void;
  /** Fim: cada estrela que encaixa; cada prêmio que sai do vagão. */
  star: (i: number) => void;
  sage: () => void;
  learned: () => void;
  /** Lição: a pedra errada cai; cada passo da conta sobe um tom; a esmeralda nasce. */
  drop: () => void;
  step: (i: number) => void;
  gem: () => void;
}

export function createTunnelSfx(getContext: () => AudioContext | null, enabled: () => boolean): TunnelSfx {
  const go = (fn: (ctx: AudioContext, now: number) => void): void => withSfx(getContext(), enabled(), fn);
  const tones = (ctx: AudioContext, t: number, list: number[], step: number, dur: number, peak: number): void => {
    list.forEach((f, i) => sfxTone(ctx, f, t + i * step, i === list.length - 1 ? dur * 2 : dur, peak, { type: 'triangle', lp: 2500 }));
  };
  return {
    // o tom sobe com o combo
    hit: (combo) => go((ctx, t) => {
      const up = Math.min(7, combo) * 26;
      sfxThump(ctx, t, 0.2);
      sfxWood(ctx, t, 0.14, 900 + up * 2, 0.06);
      tones(ctx, t + 0.03, [N.D5 + up, N.G5 + up], 0.07, 0.1, 0.09);
    }),
    special: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.22, 2600, 0.14);
      sfxThump(ctx, t + 0.02, 0.42);
      sfxThump(ctx, t + 0.12, 0.28);
      sfxWood(ctx, t + 0.03, 0.26, 520, 0.2);
      sfxTone(ctx, 98, t, 0.5, 0.18, { endFreq: 49, lp: 500 });
      tones(ctx, t + 0.05, [N.G4, N.D5, N.G5, N.B5], 0.05, 0.14, 0.12);
    }),
    hurt: () => go((ctx, t) => {
      sfxThump(ctx, t, 0.26);
      sfxTone(ctx, N.E5, t, 0.24, 0.1, { endFreq: N.G4 / 2, lp: 1300 });
    }),
    shield: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.2, 1900, 0.09);
      tones(ctx, t, [N.A5, N.E5], 0.06, 0.12, 0.08);
    }),
    stomp: () => go((ctx, t) => sfxThump(ctx, t, 0.3)),
    land: () => go((ctx, t) => {
      sfxThump(ctx, t, 0.22);
      sfxWood(ctx, t, 0.1, 320, 0.1);
    }),
    boss: () => go((ctx, t) => {
      sfxTone(ctx, 98, t, 0.7, 0.16, { endFreq: 65, lp: 420 });
      sfxTone(ctx, 147, t + 0.12, 0.6, 0.1, { endFreq: 98, lp: 520 });
    }),
    bossDown: () => go((ctx, t) => tones(ctx, t, [N.G4, N.B4, N.D5, N.G5, N.E5, N.G5], 0.11, 0.18, 0.12)),
    perk: () => go((ctx, t) => tones(ctx, t, [N.E5, N.G5, N.B5], 0.07, 0.14, 0.09)),
    over: () => go((ctx, t) => tones(ctx, t, [N.G5, N.E5, N.D5, N.G4], 0.16, 0.22, 0.09)),
    charge: () => go((ctx, t) => {
      sfxTone(ctx, N.G4 / 2, t, 0.5, 0.1, { endFreq: N.G5, lp: 2200 });
      [0, 1, 2, 3, 4].forEach((i) => sfxTone(ctx, N.G4 * (1 + i * 0.25), t + i * 0.09, 0.08, 0.045, { type: 'triangle', lp: 3000 }));
    }),
    boom: () => go((ctx, t) => {
      sfxThump(ctx, t, 0.45);
      sfxThump(ctx, t + 0.1, 0.3);
      sfxWood(ctx, t, 0.3, 300, 0.4);
      sfxTone(ctx, 82, t, 0.9, 0.2, { endFreq: 38, lp: 380 });
    }),
    chest: () => go((ctx, t) => {
      sfxThump(ctx, t, 0.34);
      sfxWood(ctx, t, 0.22, 420, 0.12);
      sfxWood(ctx, t + 0.17, 0.12, 520, 0.08);
    }),
    open: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.12, 760, 0.1);
      tones(ctx, t + 0.05, [N.D5, N.G5, N.B5, N.G5 * 2], 0.07, 0.16, 0.1);
    }),
    coins: () => go((ctx, t) => [0, 1, 2, 3, 4, 5].forEach((i) => sfxTone(ctx, 1700 + (i % 3) * 260, t + i * 0.06, 0.07, 0.035, { type: 'triangle', lp: 5000 }))),
    crack: () => go((ctx, t) => {
      sfxThump(ctx, t, 0.3);
      sfxWood(ctx, t, 0.24, 340, 0.16);
      sfxWood(ctx, t + 0.05, 0.14, 900, 0.07);
    }),
    fall: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.26, 260, 0.3);
      sfxTone(ctx, N.G5, t + 0.05, 0.9, 0.06, { endFreq: N.G4 / 2, lp: 1400 });
    }),
    rail: () => go((ctx, t) => {
      for (let i = 0; i < 6; i++) sfxWood(ctx, t + i * 0.075, 0.1, 1500 + i * 90, 0.05);
    }),
    cart: () => go((ctx, t) => {
      for (let i = 0; i < 9; i++) sfxThump(ctx, t + i * 0.13, 0.09);
      sfxTone(ctx, 82, t, 1.2, 0.07, { endFreq: 64, lp: 320 });
    }),
    brake: () => go((ctx, t) => {
      sfxTone(ctx, 1240, t, 0.22, 0.03, { endFreq: 760, lp: 2400 });
      sfxThump(ctx, t + 0.16, 0.24);
      sfxWood(ctx, t + 0.17, 0.14, 700, 0.08);
    }),
    star: (i) => go((ctx, t) => {
      sfxWood(ctx, t, 0.14, 1300 + i * 250, 0.07);
      tones(ctx, t + 0.02, [[N.G4, N.D5], [N.B5 / 2, N.G5], [N.D5, N.B5]][Math.min(2, i)]!, 0.06, 0.16, 0.11);
    }),
    sage: () => go((ctx, t) => tones(ctx, t, [N.B4, N.E5, N.A5], 0.08, 0.2, 0.06)),
    learned: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.12, 1500, 0.07);
      tones(ctx, t + 0.02, [N.G5, N.B5, N.G5 * 2], 0.07, 0.14, 0.1);
    }),
    drop: () => go((ctx, t) => {
      sfxWood(ctx, t, 0.16, 480, 0.1);
      sfxThump(ctx, t + 0.22, 0.16);
    }),
    step: (i) => go((ctx, t) => tones(ctx, t, [[N.G4, N.B4, N.D5, N.G5][Math.min(3, i)]!], 0.05, 0.14, 0.09)),
    gem: () => go((ctx, t) => tones(ctx, t, [N.D5, N.G5, N.B5], 0.06, 0.18, 0.09)),
    record: () => go((ctx, t) => tones(ctx, t, [N.D5, N.G5, N.B5, N.A5, N.B5], 0.12, 0.2, 0.12)),
  };
}
