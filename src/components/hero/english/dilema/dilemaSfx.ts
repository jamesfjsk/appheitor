// Sons do Dilema do Sábio. O que já existe no Achado (passos, brilho, estrela, porta) vem de lá; aqui ficam
// a pedra no prato de metal, a balança rangendo, o fogo, a fumaça e o giz.
import { useCallback, useEffect, useRef, useState } from 'react';
import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../../services/village/uiSfx';
import { achadoSfx, type AchadoSound } from '../../achado/achadoSfx';
import { achadoAudio, useAchadoSfx } from '../../achado/useAchadoSfx';

export type DilemaSound = AchadoSound | 'pedra' | 'range' | 'pula' | 'fumaca' | 'giz' | 'estala' | 'treme' | 'nuvem' | 'pesa';

type Own = Exclude<DilemaSound, AchadoSound>;

const OWN: Record<Own, (c: AudioContext, t: number, i: number) => void> = {
  // pedra no prato de metal: o baque, o tim do metal e a corrente chacoalhando
  pedra: (c, t) => {
    sfxThump(c, t, 0.32);
    sfxTone(c, N.E5 * 2, t + 0.01, 0.5, 0.05, { type: 'triangle', lp: 5200 });
    sfxTone(c, N.B5 * 1.5, t + 0.01, 0.3, 0.025, { type: 'triangle', lp: 5200 });
    [0.05, 0.09, 0.14, 0.2].forEach((d, k) => sfxWood(c, t + d, 0.05 - k * 0.008, 3000 + k * 300, 0.03));
  },
  // a trave de madeira descendo
  range: (c, t) => {
    sfxTone(c, 240, t, 0.36, 0.035, { type: 'sawtooth', endFreq: 170, lp: 900, atk: 0.04 });
    for (let k = 0; k < 4; k++) sfxWood(c, t + k * 0.07, 0.04, 520 + k * 40, 0.05);
  },
  pula: (c, t) => sfxTone(c, N.G4, t, 0.22, 0.06, { type: 'triangle', endFreq: N.D5 * 2, lp: 3000 }),
  fumaca: (c, t) => { sfxWood(c, t, 0.05, 420, 0.5); sfxWood(c, t + 0.12, 0.04, 680, 0.45); },
  giz: (c, t) => sfxWood(c, t, 0.025, 2400 + Math.random() * 700, 0.018),
  estala: (c, t) => { const n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) sfxWood(c, t + k * (0.03 + Math.random() * 0.05), 0.03 + Math.random() * 0.03, 1400 + Math.random() * 1400, 0.02); },
  treme: (c, t) => { sfxWood(c, t, 0.16, 380, 0.1); sfxWood(c, t + 0.08, 0.12, 340, 0.1); sfxThump(c, t + 0.02, 0.12); },
  nuvem: (c, t) => [N.G4, N.D5, N.G5].forEach((f, k) => sfxTone(c, f, t + k * 0.09, 0.5, 0.045, { type: 'sine', lp: 2200, atk: 0.06 })),
  // o Sábio pesa: um sino grave e lento
  pesa: (c, t) => { sfxTone(c, N.G4 / 2, t, 1.1, 0.07, { type: 'triangle', lp: 1400, atk: 0.02 }); sfxTone(c, N.D5 / 2, t + 0.02, 0.9, 0.03, { type: 'sine', lp: 1400 }); },
};

const isOwn = (s: DilemaSound): s is Own => s in OWN;

/** Os sons da cena e o toque que libera o áudio. Usa o mesmo contexto de áudio do Achado. */
export function useDilemaSfx(on: boolean): { sfx: (s: DilemaSound, i?: number) => void; unlock: () => void } {
  const { unlock } = useAchadoSfx(on);
  const sound = useRef(on);
  sound.current = on;
  const [base] = useState(() => achadoSfx(achadoAudio, () => sound.current));
  const sfx = useCallback((s: DilemaSound, i = 0): void => {
    if (isOwn(s)) withSfx(achadoAudio(), sound.current, (c, t) => OWN[s](c, t, i));
    else base(s, i);
  }, [base]);
  // o fogo estala sozinho de vez em quando
  useEffect(() => {
    let id = 0;
    const next = (): void => { id = window.setTimeout(() => { sfx('estala'); next(); }, 700 + Math.random() * 1600); };
    next();
    return () => window.clearTimeout(id);
  }, [sfx]);
  return { sfx, unlock };
}
