import { useCallback, useRef } from 'react';
import { useSound } from '../../../contexts/SoundContext';
import { N, sfxThump, sfxTone, sfxWood, withSfx } from '../../../services/village/uiSfx';

export interface ChestSfx {
  creak: () => void;
  ding: () => void;
  thud: () => void;
  /** Cadeado tentando abrir sem estar cheio: chacoalha a argola. */
  rattle: () => void;
  /** Cadeado cheio estoura: metal partindo e lascas. */
  snap: () => void;
  /** Uma moeda chegando ao contador. */
  coin: (i: number) => void;
}

export function createChestSfx(getContext: () => AudioContext | null, enabled: () => boolean): ChestSfx {
  const go = (fn: (ctx: AudioContext, now: number) => void): void => {
    withSfx(getContext(), enabled(), fn);
  };

  return {
    creak: () => {
      go((ctx, now) => {
        sfxWood(ctx, now, 0.11, 240, 0.16);
        sfxWood(ctx, now + 0.08, 0.08, 420, 0.12);
        sfxTone(ctx, 140, now, 0.22, 0.05, { endFreq: 90, lp: 480, type: 'triangle' });
      });
    },
    ding: () => {
      go((ctx, now) => {
        sfxTone(ctx, N.D5, now, 0.12, 0.08, { lp: 2200 });
        sfxTone(ctx, N.G5, now + 0.08, 0.16, 0.09, { lp: 2300 });
        sfxTone(ctx, N.E5, now + 0.18, 0.28, 0.08, { lp: 2200 });
      });
    },
    thud: () => {
      go((ctx, now) => sfxThump(ctx, now, 0.14));
    },
    rattle: () => {
      go((ctx, now) => {
        for (let i = 0; i < 3; i++) sfxWood(ctx, now + i * 0.07, 0.07, 2600 - i * 300, 0.03);
        sfxTone(ctx, N.B4, now, 0.05, 0.02, { lp: 2600 });
      });
    },
    snap: () => {
      go((ctx, now) => {
        // estalo seco, o corpo caindo e duas lascas agudas
        sfxWood(ctx, now, 0.16, 3200, 0.05);
        sfxTone(ctx, N.A5, now, 0.08, 0.05, { endFreq: N.D5, lp: 3400, type: 'triangle' });
        sfxWood(ctx, now + 0.06, 0.09, 1900, 0.04);
        sfxTone(ctx, N.E5, now + 0.1, 0.12, 0.04, { lp: 2800 });
        sfxThump(ctx, now + 0.34, 0.1);
      });
    },
    coin: (i: number) => {
      go((ctx, now) => {
        const notes = [N.D5, N.E5, N.G5, N.A5, N.B5];
        sfxTone(ctx, notes[i % notes.length], now, 0.09, 0.05, { lp: 3000 });
      });
    },
  };
}

/** Um AudioContext só para todos os sons do baú, criado no primeiro som (depois de um toque). Sem áudio, fica mudo e não trava nada. */
let chestCtx: AudioContext | null = null;
const chestAudio = (): AudioContext | null => {
  try {
    if (!chestCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) chestCtx = new AC();
    }
  } catch { /* sem áudio */ }
  return chestCtx;
};

/** Os sons do baú, mudos se o som está desligado. */
export function useChestSfx(): () => ChestSfx {
  const { isSoundEnabled } = useSound();
  const soundOn = useRef(isSoundEnabled);
  soundOn.current = isSoundEnabled;
  const sfxRef = useRef<ChestSfx | null>(null);
  return useCallback(() => {
    sfxRef.current ??= createChestSfx(() => (soundOn.current ? chestAudio() : null), () => soundOn.current);
    return sfxRef.current;
  }, []);
}
