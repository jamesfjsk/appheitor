import { useEffect, useRef, type RefObject } from 'react';

const REACH = 'button:not([disabled]), textarea, [tabindex="0"]';

/**
 * A cena é dona do teclado enquanto está aberta: a Vila, atrás, não recebe tecla nem foco.
 * Esc sai (dentro do texto, só larga o texto), Tab dá a volta na cena e Enter sem nada escolhido adianta a fala.
 * `onTextEnter`: Enter dentro do texto entrega (a lousa do Dilema); sem ele, o Enter fica com o texto.
 */
export function useSceneKeys(root: RefObject<HTMLDivElement>, onExit: () => void, onTextEnter?: () => void): void {
  const exit = useRef(onExit);
  exit.current = onExit;
  const enter = useRef(onTextEnter);
  enter.current = onTextEnter;
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const before = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent): void => {
      const now = document.activeElement as HTMLElement | null;
      const inside = Boolean(now && now !== el && el.contains(now));
      if (e.key === 'Tab') {
        const list = [...el.querySelectorAll<HTMLElement>(REACH)].filter((x) => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden');
        const edge = e.shiftKey ? list[0] : list[list.length - 1];
        if (!inside || now === edge) {
          e.preventDefault();
          (e.shiftKey ? list[list.length - 1] : list[0])?.focus();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (now instanceof HTMLTextAreaElement && inside) {
          now.blur();
          el.focus({ preventScroll: true });
        } else if (!e.repeat) exit.current();
      } else if (e.key === 'Enter' && inside && now instanceof HTMLTextAreaElement && enter.current) {
        e.preventDefault();
        if (!e.repeat) enter.current();
      } else if (!inside && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (!e.repeat) (el.querySelector<HTMLElement>('.ac-licao') ?? el).click();
      }
      // os atalhos da Vila ouvem a janela inteira: aqui eles não chegam
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [root]);
}
