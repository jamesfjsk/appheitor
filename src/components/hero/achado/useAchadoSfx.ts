import { useCallback, useEffect, useRef, useState } from 'react';
import { achadoSfx, type AchadoSound } from './achadoSfx';

/** Um só contexto de áudio para o saguão, as salas e o jogo: o navegador limita quantos podem existir. */
let shared: AudioContext | null = null;
const wake = (): void => {
  try {
    shared ??= new AudioContext();
    if (shared.state === 'suspended') void shared.resume();
  } catch { /* som opcional */ }
};

/** O mesmo contexto, para outra cena do Sábio que tem sons próprios (o Dilema). */
export const achadoAudio = (): AudioContext | null => shared;

/** Os sons da cena e o toque que libera o áudio no navegador. */
export function useAchadoSfx(on: boolean): { sfx: (s: AchadoSound, i?: number) => void; unlock: () => void } {
  const sound = useRef(on);
  sound.current = on;
  const [sfx] = useState(() => achadoSfx(() => shared, () => sound.current));
  // o toque que abriu a cena na Vila já libera o áudio: o primeiro passo se ouve
  useEffect(wake, []);
  const unlock = useCallback(wake, []);
  return { sfx, unlock };
}
