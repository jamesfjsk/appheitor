import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../services/village/uiSfx';
import type { StageCue } from './stage';

/** Sons do Achado do Dia, no tom da Vila. Cada gesto tem o peso dele. */
export type AchadoSound = StageCue | 'palpite' | 'toca' | 'roda' | 'certo' | 'errado' | 'momento' | 'nome' | 'prego' | 'grava' | 'porta' | 'solta' | 'moeda' | 'estrela' | 'tranca' | 'marca' | 'letras' | 'encaixa';

export function achadoSfx(getContext: () => AudioContext | null, enabled: () => boolean): (s: AchadoSound, i?: number) => void {
  const tones = (ctx: AudioContext, t: number, list: number[], step: number, dur: number, peak: number): void =>
    list.forEach((f, i) => sfxTone(ctx, f, t + i * step, i === list.length - 1 ? dur * 2 : dur, peak, { type: 'triangle', lp: 2500 }));
  const play: Record<AchadoSound, (ctx: AudioContext, t: number, i: number) => void> = {
    passo: (c, t) => sfxWood(c, t, 0.035, 420, 0.05),
    bate: (c, t) => { sfxThump(c, t, 0.3); sfxWood(c, t, 0.26, 1500, 0.07); sfxWood(c, t + 0.02, 0.16, 520, 0.12); },
    racha: (c, t) => [0, 0.05, 0.11, 0.16, 0.23].forEach((d, i) => sfxWood(c, t + d, 0.13, 700 + i * 240, 0.05)),
    cai: (c, t) => { sfxThump(c, t, 0.12); sfxWood(c, t, 0.07, 300 + Math.random() * 160, 0.1); },
    // duas raspadas de cerdas: vai e volta
    pincel: (c, t) => { for (let i = 0; i < 6; i++) sfxWood(c, t + i * 0.022, 0.035 + i * 0.005, 1700 + i * 90, 0.07); for (let i = 0; i < 6; i++) sfxWood(c, t + 0.19 + i * 0.022, 0.06 - i * 0.006, 2250 - i * 110, 0.07); },
    foco: (c, t) => sfxWood(c, t, 0.08, 1900, 0.025),
    trava: (c, t) => { sfxWood(c, t, 0.2, 900, 0.06); sfxTone(c, N.D5, t + 0.02, 0.3, 0.07, { type: 'triangle' }); },
    pousa: (c, t) => { sfxThump(c, t, 0.4); sfxWood(c, t, 0.2, 300, 0.2); },
    brilho: (c, t) => tones(c, t, [N.G4, N.B4, N.D5, N.G5, N.B5], 0.07, 0.2, 0.1),
    // a roldana range enquanto a peça desce
    desce: (c, t) => { for (let i = 0; i < 5; i++) sfxTone(c, 760 + (i % 2) * 140, t + i * 0.16, 0.09, 0.025, { type: 'triangle', endFreq: 620, lp: 1800 }); },
    // a névoa escapa pela chaminé
    sopro: (c, t) => { for (let i = 0; i < 9; i++) sfxWood(c, t + i * 0.035, 0.045 - i * 0.003, 3200 - i * 120, 0.06); },
    // o punhado cai no fogo e ele sobe
    chama: (c, t) => { sfxTone(c, 110, t, 0.5, 0.08, { endFreq: 330, lp: 700 }); for (let i = 0; i < 5; i++) sfxWood(c, t + 0.05 + i * 0.05, 0.05, 900 + i * 200, 0.05); },
    // o ladrilho de pedra cai inteiro: mais pesado que a terra, com cascalho
    pedra: (c, t) => { sfxThump(c, t, 0.26); sfxWood(c, t, 0.12, 180 + Math.random() * 80, 0.16); for (let i = 0; i < 3; i++) sfxWood(c, t + 0.05 + i * 0.04, 0.05, 1300 + i * 300, 0.03); },
    // o registro de metal gira e range
    registro: (c, t) => { sfxTone(c, 520, t, 0.07, 0.04, { type: 'square', endFreq: 610, lp: 1600 }); sfxWood(c, t + 0.03, 0.06, 2400, 0.02); },
    // o punhado sai da mão
    joga: (c, t) => { for (let i = 0; i < 5; i++) sfxWood(c, t + i * 0.03, 0.03 + i * 0.006, 2600 - i * 300, 0.05); },
    // a cor aparece no pano
    tinta: (c, t) => tones(c, t, [N.E5, N.G5, N.B5], 0.09, 0.16, 0.05),
    palpite: (c, t) => { sfxWood(c, t, 0.18, 1200, 0.06); tones(c, t + 0.04, [N.B4, N.E5], 0.08, 0.14, 0.07); },
    toca: (c, t) => sfxWood(c, t, 0.14, 1100, 0.05),
    roda: (c, t) => { sfxWood(c, t, 0.12, 1500, 0.04); sfxWood(c, t + 0.05, 0.08, 900, 0.04); },
    certo: (c, t) => { sfxWood(c, t, 0.14, 1400, 0.07); tones(c, t + 0.02, [N.D5, N.G5, N.B5], 0.06, 0.16, 0.1); },
    errado: (c, t) => { sfxWood(c, t, 0.2, 480, 0.12); sfxThump(c, t + 0.06, 0.18); sfxTone(c, N.E5 / 2, t + 0.05, 0.22, 0.05, { endFreq: N.G4 / 2, lp: 1200 }); },
    momento: (c, t, i) => tones(c, t, [[N.G4, N.B4, N.D5, N.G5][Math.min(3, i)]!], 0.05, 0.14, 0.08),
    nome: (c, t) => tones(c, t, [N.D5, N.G5, N.E5, N.G5, N.B5], 0.1, 0.22, 0.12),
    prego: (c, t) => [0, 0.14, 0.28, 0.42].forEach((d) => { sfxWood(c, t + d, 0.2, 2100, 0.05); sfxThump(c, t + d, 0.14); }),
    grava: (c, t) => sfxWood(c, t, 0.03, 2200 + Math.random() * 400, 0.02),
    porta: (c, t) => { sfxTone(c, 180, t, 0.5, 0.06, { endFreq: 90, lp: 600 }); sfxWood(c, t + 0.1, 0.06, 400, 0.14); },
    // caixa do dia: a corda estala, a tampa range e a luz sai
    corda: (c, t) => { sfxWood(c, t, 0.24, 2600, 0.04); sfxWood(c, t + 0.03, 0.16, 1700, 0.06); sfxTone(c, 320, t, 0.16, 0.06, { endFreq: 90, lp: 900 }); },
    tampa: (c, t) => { for (let i = 0; i < 7; i++) sfxWood(c, t + i * 0.055, 0.05 + i * 0.006, 380 + i * 55, 0.05); sfxTone(c, 140, t, 0.42, 0.04, { endFreq: 230, lp: 700 }); },
    abre: (c, t) => tones(c, t, [N.G4, N.D5, N.G5, N.B5], 0.06, 0.24, 0.11),
    raio: (c, t) => { sfxTone(c, N.G4, t, 0.6, 0.09, { type: 'triangle', endFreq: N.B5, lp: 3000 }); for (let i = 0; i < 6; i++) sfxTone(c, N.G5 * (1 + i * 0.12), t + i * 0.09, 0.08, 0.03, { type: 'triangle' }); },
    portao: (c, t) => { sfxThump(c, t, 0.34); for (let i = 0; i < 5; i++) sfxWood(c, t + 0.06 + i * 0.07, 0.08, 300 + i * 40, 0.08); sfxWood(c, t + 0.44, 0.2, 260, 0.16); },
    tranca: (c, t) => { sfxWood(c, t, 0.2, 620, 0.08); sfxWood(c, t + 0.1, 0.16, 520, 0.08); sfxThump(c, t, 0.16); },
    // sobe um degrau a cada uma que chega
    moeda: (c, t, i) => { const f = [N.G5, N.B5, N.D5 * 2, N.E5 * 2][i % 4]!; sfxTone(c, f, t, 0.07, 0.1, { type: 'square', lp: 4200 }); sfxTone(c, f * 1.335, t + 0.06, 0.24, 0.09, { type: 'square', lp: 4200 }); },
    estrela: (c, t, i) => tones(c, t, [[N.B4, N.D5, N.E5, N.G5][i % 4]!, [N.D5, N.G5, N.G5, N.B5][i % 4]!], 0.05, 0.12, 0.08),
    solta: (c, t, i) => sfxWood(c, t, 0.09, 700 + (i % 5) * 60, 0.05),
    // a palavra da placa pede retoque: um brilho baixinho, que não soa como erro
    marca: (c, t) => tones(c, t, [N.E5, N.A5], 0.12, 0.16, 0.06),
    // as letras erradas soltam e caem no chão, uma depois da outra
    letras: (c, t) => { sfxWood(c, t, 0.08, 1800, 0.04); sfxTone(c, N.B5, t + 0.02, 0.22, 0.04, { type: 'triangle', endFreq: N.E5, lp: 2600 }); sfxWood(c, t + 0.34, 0.12, 520, 0.08); sfxWood(c, t + 0.44, 0.08, 640, 0.07); },
    // a letra certa entra na lacuna e trava
    encaixa: (c, t) => { sfxWood(c, t, 0.22, 1300, 0.04); sfxThump(c, t + 0.01, 0.1); tones(c, t + 0.05, [N.G5, N.D5 * 2], 0.06, 0.14, 0.08); },
  };
  return (s, i = 0) => withSfx(getContext(), enabled(), (c, t) => play[s](c, t, i));
}
