import { useEffect } from 'react';
import { dismissBoot } from './bootOverlay';

/** A Vila tira a abertura quando o fundo e o herói já foram desenhados; isto é só o limite de espera. */
export function SceneBoot({ maxMs = 4000 }: { maxMs?: number }) {
  useEffect(() => {
    const t = window.setTimeout(() => dismissBoot(), maxMs);
    return () => window.clearTimeout(t);
  }, [maxMs]);
  return null;
}

/** Tira o boot da mina quando a tela de verdade já está no ar. */
export function useDismissBoot(ready = true) {
  useEffect(() => {
    if (ready) dismissBoot();
  }, [ready]);
}

export function ReadyBoot() {
  useDismissBoot(true);
  return null;
}
