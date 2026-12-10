// Toca uma folha de quadros desenhados, com o tempo de cada quadro. A escala é inteira na tela real: pixel nunca borra.
import React, { useEffect, useRef, useState } from 'react';

export interface SheetDef {
  src: string;
  w: number;
  h: number;
  cols: number;
  rows: number;
  /** Duração de cada quadro em ms. O último fica parado. */
  ms: number[];
  /** Que desenho aparece em cada batida, quando algum se repete. Sem isto, batida e desenho são o mesmo número. */
  seq?: number[];
  /** Volta ao começo em vez de parar no fim. */
  loop?: boolean;
}

const still = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Maior escala que cabe em `max` e cai em pixel inteiro do aparelho. */
export const crisp = (max: number): number => {
  const d = window.devicePixelRatio || 1;
  return Math.max(1 / d, Math.floor(max * d) / d);
};

/** Sem `scale`, a folha enche a caixa em que está: serve para peça encaixada num cenário que muda de tamanho. */
const Sheet: React.FC<{ def: SheetDef; scale?: number; play: boolean; onFrame?: (n: number) => void; onEnd?: () => void; style?: React.CSSProperties; className?: string }> = ({ def, scale, play, onFrame, onEnd, style, className = '' }) => {
  const [n, setN] = useState(0);
  const cb = useRef({ onFrame, onEnd });
  cb.current = { onFrame, onEnd };
  useEffect(() => { const im = new Image(); im.src = def.src; }, [def.src]);
  useEffect(() => {
    if (!play) { setN(0); return undefined; }
    const last = def.ms.length - 1;
    if (def.loop && still()) return undefined;
    if (still()) { setN(last); cb.current.onFrame?.(last); cb.current.onEnd?.(); return undefined; }
    let raf = 0; let at = 0; let due = performance.now();
    const step = (t: number): void => {
      // se o aparelho engasgar, segue do quadro em que está: nenhum som nem quadro é pulado em bloco
      if (t >= due && (at < last || def.loop)) {
        at = at < last ? at + 1 : 0;
        due = t + def.ms[at]!;
        setN(at);
        cb.current.onFrame?.(at);
        if (at === last && !def.loop) { cb.current.onEnd?.(); return; }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [play, def]);
  const pic = def.seq?.[n] ?? n;
  const x = pic % def.cols; const y = Math.floor(pic / def.cols);
  const box: React.CSSProperties = scale
    ? { width: def.w * scale, height: def.h * scale, backgroundSize: `${def.w * def.cols * scale}px auto`, backgroundPosition: `${-x * def.w * scale}px ${-y * def.h * scale}px` }
    : { backgroundSize: `${def.cols * 100}% ${def.rows * 100}%`, backgroundPosition: `${(x / Math.max(1, def.cols - 1)) * 100}% ${(y / Math.max(1, def.rows - 1)) * 100}%` };
  return (
    <i
      className={`lb-folha ${className}`} aria-hidden data-frame={n}
      style={{ backgroundImage: `url('${def.src}')`, ...box, ...style }}
    />
  );
};

export default Sheet;
