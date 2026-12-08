import React, { useRef, useState } from 'react';
import type { Item } from '../../../types/items';
import ItemTooltip, { type TipContext } from './ItemTooltip';

const LONG_PRESS_MS = 420;

/** Liga o tooltip num elemento: `const tip = useItemTip(); <button {...tip.bind}/>{tip.render(item, ctx)}`. */
export function useItemTip() {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const press = useRef<number | undefined>(undefined);
  const hide = useRef<number | undefined>(undefined);
  const clear = () => {
    window.clearTimeout(press.current);
    window.clearTimeout(hide.current);
  };
  const bind = {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      clear();
      setRect(e.currentTarget.getBoundingClientRect());
    },
    onMouseLeave: () => {
      clear();
      setRect(null);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      // só foco de teclado: o foco que vem de um toque não deve deixar o balão preso na tela
      if (e.currentTarget.matches(':focus-visible')) setRect(e.currentTarget.getBoundingClientRect());
    },
    onBlur: () => setRect(null),
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      clear();
      const el = e.currentTarget;
      press.current = window.setTimeout(() => setRect(el.getBoundingClientRect()), LONG_PRESS_MS);
    },
    onTouchMove: () => window.clearTimeout(press.current),
    onTouchEnd: () => {
      window.clearTimeout(press.current);
      hide.current = window.setTimeout(() => setRect(null), 1800);
    },
  };
  const render = (item: Item | null | undefined, ctx: TipContext = {}) =>
    rect && item ? <ItemTooltip item={item} anchor={rect} ctx={ctx} /> : null;
  return { bind, render, open: Boolean(rect) };
}
