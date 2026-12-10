import React, { useCallback, useRef, useState } from 'react';

interface Dica { text: string; x: number; y: number; up: boolean }

/**
 * Dica curta ao passar o mouse (ou tocar) em qualquer peça com `data-dica`. Uma plaquinha só,
 * que segue a peça e nunca sai da tela.
 */
export function useDica(): { bind: React.HTMLAttributes<HTMLElement>; dica: React.ReactNode } {
  const [d, setD] = useState<Dica | null>(null);
  const hide = useRef(0);
  const show = useCallback((target: EventTarget | null): void => {
    window.clearTimeout(hide.current);
    const el = target instanceof Element ? target.closest<HTMLElement>('[data-dica]') : null;
    if (!el?.dataset.dica) return setD(null);
    const r = el.getBoundingClientRect();
    const up = r.bottom + 70 > window.innerHeight;
    setD({ text: el.dataset.dica, x: Math.max(130, Math.min(window.innerWidth - 130, r.left + r.width / 2)), y: up ? r.top - 8 : r.bottom + 8, up });
  }, []);
  return {
    bind: {
      onPointerOver: (e) => show(e.target),
      onPointerLeave: () => setD(null),
      onPointerUp: (e) => {
        if (e.pointerType !== 'mouse') hide.current = window.setTimeout(() => setD(null), 2400);
      },
    },
    dica: d && <div role="tooltip" className={`tn-dica${d.up ? ' is-up' : ''}`} style={{ left: d.x, top: d.y }}>{d.text}</div>,
  };
}
