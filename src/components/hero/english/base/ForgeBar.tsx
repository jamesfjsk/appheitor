// Peças da barra na bigorna: a placa que esquenta, a que racha, a frase com o buraco e o passo do Ferreiro atrás dela.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BarToken } from '../../../../services/english/clue';
import { HIT, IMPACT, ROW_IDLE, ROW_WALK, ROW_WAVE, ROW_WORK, stillMotion, useIdle, type Bench } from './ForgeStage';

/** Placa de ferro com a palavra. Com `heat`, começa fria e a quente aparece por cima nesse tempo. */
export const Plate: React.FC<{ text: string; look?: 'quente' | 'pronta'; heat?: number }> = ({ text, look = 'quente', heat }) => (
  <span className={`fg-placa is-${look}`} style={heat ? ({ '--ms': `${heat}ms` } as React.CSSProperties) : undefined}>
    {heat ? <span className="fg-fria" aria-hidden>{text}</span> : null}
    <span className={`fg-face${heat ? ' is-esquentando' : ''}`}>{text}</span>
  </span>
);

/** A placa errada: parte no meio e as duas metades caem. */
export const Broken: React.FC<{ text: string }> = ({ text }) => (
  <span className="fg-quebra" aria-hidden>
    {['a', 'b'].map((h) => <span key={h} className={`fg-metade is-${h}`}><Plate text={text} /></span>)}
  </span>
);

/** Guarda de onde a peça saiu; a próxima placa que nascer na barra parte de lá. */
export function useFlight(): { from: (el: Element) => void; land: (el: HTMLElement | null) => void } {
  const src = useRef<DOMRect | null>(null);
  const from = useCallback((el: Element): void => { src.current = el.getBoundingClientRect(); }, []);
  const land = useCallback((el: HTMLElement | null): void => {
    const a = src.current;
    if (!el || !a) return;
    src.current = null;
    if (stillMotion()) return;
    const b = el.getBoundingClientRect();
    const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 34}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 290, easing: 'ease-in' });
  }, []);
  return { from, land };
}

/** Um golpe do Ferreiro: `hit` roda no impacto, `end` quando ele volta. */
export function useSwing(): { swing: number; strike: (hit: () => void, end?: () => void) => void } {
  const [swing, setSwing] = useState(-1);
  const late = useRef<number[]>([]);
  useEffect(() => () => { late.current.forEach((t) => window.clearTimeout(t)); late.current = []; }, []);
  const strike = useCallback((hit: () => void, end?: () => void): void => {
    if (stillMotion()) { hit(); end?.(); return; }
    let t = 0;
    HIT.forEach(([f, ms], i) => {
      late.current.push(window.setTimeout(() => { setSwing(f); if (i === IMPACT) hit(); }, t));
      t += ms;
    });
    late.current.push(window.setTimeout(() => { setSwing(-1); end?.(); }, t));
  }, []);
  return { swing, strike };
}

const STEP_MS = 60;
/** O Ferreiro anda até ficar atrás do buraco da frase, e é lá que ele bate. */
export function useSmith(bench: Bench, target: number, swing: number, happy: boolean): { at: number; flip: boolean; pose: [number, number] } {
  const idle = useIdle();
  const goal = Math.max(bench.walk[0], Math.min(bench.walk[1], target));
  const [walk, setWalk] = useState({ x: goal, f: 0, dir: 0 });
  const stop = swing >= 0;
  useEffect(() => {
    if (stop || stillMotion()) { setWalk({ x: goal, f: 0, dir: 0 }); return undefined; }
    const step = 3 * bench.s;
    const t = window.setInterval(() => setWalk((w) => {
      const d = goal - w.x;
      if (Math.abs(d) <= step) return w.dir || d ? { x: goal, f: 0, dir: 0 } : w;
      return { x: w.x + Math.sign(d) * step, f: w.f + 1, dir: Math.sign(d) };
    }), STEP_MS);
    return () => window.clearInterval(t);
  }, [goal, stop, bench.s]);
  const since = useRef(-99);
  const was = useRef(false);
  if (happy !== was.current) { was.current = happy; if (happy) since.current = idle; }
  if (swing >= 0) return { at: goal, flip: false, pose: [ROW_WORK, swing] };
  if (walk.dir) return { at: walk.x, flip: walk.dir < 0, pose: [ROW_WALK, Math.floor(walk.f / 2) % 8] };
  const n = idle - since.current;
  if (happy && n < 9) return { at: walk.x, flip: false, pose: [ROW_WAVE, n] };
  return { at: walk.x, flip: false, pose: [ROW_IDLE, idle % 8] };
}

/** Meio do buraco na tela, depois de desenhar; sem buraco, o meio da barra. */
export function useGapX(ref: React.RefObject<HTMLElement>, bench: Bench, key: string): number {
  const [x, setX] = useState(bench.hot.x);
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    setX(r ? Math.round(r.left + r.width / 2) : bench.hot.x);
  }, [ref, bench, key]);
  return x;
}

export const BarBox: React.FC<{ bench: Bench; done?: boolean; className?: string; children: React.ReactNode; testid?: string }> = ({ bench: { bar }, done = false, className = '', children, testid }) => (
  <div className={`fg-barra${done ? ' is-pronta' : ''} ${className}`} style={{ left: bar.left, top: bar.top, width: bar.width, minHeight: bar.height }} data-testid={testid}>{children}</div>
);

export const Word: React.FC<{ w: BarToken; lit?: boolean }> = ({ w, lit = false }) => <span className={`fg-palavra${lit ? ' is-acesa' : ''}${w.glue ? ' is-colada' : ''}`}>{w.t}</span>;
