// ========================================
// O Túnel: o desenho da lição, solto na terra (sem caixa). Cada tipo de TunnelViz tem o seu; tudo
// é medido no espaço que sobrou, então cabe no celular e na tela grande. Só desenho: o tempo é do
// TunnelLesson. `step` = momento da conta; `done` = a resposta já pode aparecer.
// ========================================

import { DIAMANTE, GOLD as GOLD_SRC } from '../../../../config/arte';
import React from 'react';
import type { TunnelViz } from '../../../../data/tunnel/types';

const OBJ = '/assets/village/tunnel/fx/obj-';
export const thingSrc = (name: string): string => (name.startsWith('obj:') ? `/assets/village/achado/obj/${name.slice(4)}.png` : name === 'moeda' ? GOLD_SRC : name === 'gema' ? DIAMANTE : `${OBJ}${name}.png`);

const GOLD = '#ffd83d';
const GREEN = '#8ff07a';
const RED = '#ff8a78';
const SAND = '#e8d3a8';

/** Resposta que ainda não pode aparecer: onde ela estaria escrita, fica um "?". */
const Veil = React.createContext<string | undefined>(undefined);

interface TProps { x: number; y: number; size: number; color?: string; anchor?: 'start' | 'middle' | 'end'; delay?: number; cls?: string; children: React.ReactNode }
const T: React.FC<TProps> = ({ x, y, size, color = '#fff', anchor = 'middle', delay = 0, cls = 'tv-in', children }) => {
  const veil = React.useContext(Veil);
  return <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} strokeWidth={Math.max(3, size * 0.24)} className={`tv-t ${cls}`} style={{ animationDelay: `${delay}ms` }}>
    {veil !== undefined && String(children) === veil ? '?' : children}
  </text>;
};
/** Pedaço de pedra de verdade (a mesma das respostas), tingido: nada de cor lisa. */
const Stone: React.FC<{ x: number; y: number; w: number; h: number; tint: string; cls?: string; style?: React.CSSProperties; delay?: number }> = ({ x, y, w, h, tint, cls = '', style, delay = 0 }) => (
  <g className={cls} style={{ animationDelay: `${delay}ms` }}>
    <rect x={x} y={style ? undefined : y} width={w} height={style ? undefined : h} fill="url(#tv-rocha)" className={style ? 'tv-grow' : ''} style={style} />
    <rect x={x} y={style ? undefined : y} width={w} height={style ? undefined : h} fill={tint} stroke="#1a0e05" strokeWidth={3.5} className={style ? 'tv-grow' : ''} style={style} />
  </g>
);
const TINT = { blue: 'rgba(40,150,200,.55)', green: 'rgba(70,175,40,.6)', red: 'rgba(190,60,35,.6)', none: 'rgba(0,0,0,0)', dark: 'rgba(16,8,3,.62)', warm: 'rgba(0,0,0,.14)' } as const;
interface OProps { name: string; x: number; y: number; s: number; delay?: number; cls?: string }
const O: React.FC<OProps> = ({ name, x, y, s, delay = 0, cls = 'tv-pop' }) => (
  <image href={thingSrc(name)} x={x} y={y} width={s} height={s} className={cls} style={{ animationDelay: `${delay}ms` }} />
);

/** Largura aproximada de um texto em Fredoka 700. */
const wide = (text: string, size: number): number => text.length * size * 0.56;
const fit = (text: string, size: number, max: number): number => Math.min(size, max / Math.max(1, text.length * 0.56));

interface Props { viz: TunnelViz; w: number; h: number; step: number; done: boolean }

const Grid = ({ viz, w, h, step }: Props & { viz: Extract<TunnelViz, { k: 'grid' }> }): React.ReactElement => {
  const { rows, cols, extra = 0, leave, mark, first = rows } = viz;
  const side = extra ? Math.ceil(extra / rows) : 0;
  const cell = Math.floor(Math.min(42, h / rows, (w - 44) / (cols + (side ? side + 0.8 : 0))));
  const label = Math.max(12, Math.min(22, cell * 0.8));
  const W = cell * (cols + (side ? side + 0.8 : 0)) + 44;
  const x0 = (w - W) / 2;
  const y0 = (h - cell * rows) / 2;
  const out: React.ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    if (r >= first && step < 1) continue;
    const wait = (r >= first ? r - first : r) * 110;
    const off = mark !== undefined && step >= 1 && r >= mark;
    const lit = mark !== undefined && step >= 1 && r < mark;
    out.push(
      <g key={r} className={off ? 'tv-off' : lit ? 'tv-lit' : ''}>
        {Array.from({ length: cols }, (_, c) => <O key={c} name={viz.thing} x={x0 + c * cell} y={y0 + r * cell} s={cell} delay={wait + c * 14} />)}
        {!off && (
          <T x={x0 + cols * cell + 8} y={y0 + r * cell + cell * 0.72} size={label} anchor="start" delay={wait + 90} color={r === rows - 1 || lit ? GOLD : SAND}>
            {leave ? r + 1 : (r + 1) * cols}
          </T>
        )}
      </g>,
    );
  }
  const ex = x0 + cols * cell + 44;
  const gone = leave && step >= 1;
  const show = leave ? true : step >= 1;
  return (
    <>
      {out}
      {show && Array.from({ length: extra }, (_, i) => (
        <O key={`e${i}${gone}`} name={viz.extraThing ?? 'ouro'} x={ex + Math.floor(i / rows) * cell} y={y0 + (i % rows) * cell} s={cell} delay={i * 70} cls={gone ? 'tv-leave' : leave ? 'tv-pop' : 'tv-fly'} />
      ))}
    </>
  );
};

const Bar = ({ viz, w, h, step }: Props & { viz: Extract<TunnelViz, { k: 'bar' }> }): React.ReactElement => {
  const total = viz.parts.reduce((a, p) => a + p.size, 0);
  const W = Math.min(w - 8, 680);
  const bh = Math.min(84, h * 0.46);
  const y = (h - bh) / 2;
  const ghost = viz.parts.every((p) => p.tone === 'base');
  let x = (w - W) / 2;
  return (
    <>
      {viz.parts.map((p, i) => {
        const pw = (p.size / total) * W;
        const at = x;
        x += pw;
        const hidden = ghost && i > 0 && step < 1;
        const out = step >= 1 && p.tone === 'out';
        const win = step >= 1 && (p.tone === 'win' || ghost);
        const dim = step >= 1 && p.tone === 'base' && !ghost;
        return (
          <g key={i} className={`tv-slide${out ? ' tv-sink' : ''}${dim ? ' tv-off' : ''}`}>
            <g className="tv-pop" style={{ animationDelay: `${i * 130}ms` }}>
              <Stone x={at + 2} y={y} w={Math.max(4, pw - 4)} h={bh} tint={hidden ? TINT.dark : p.tone === 'out' ? TINT.red : win ? TINT.green : TINT.blue} />
              <T x={at + pw / 2} y={y + bh / 2 + 9} size={fit(p.label, 28, pw - 8)} cls="">{hidden ? '?' : p.label}</T>
            </g>
          </g>
        );
      })}
    </>
  );
};

const Crates = ({ viz, w, h, step }: Props & { viz: Extract<TunnelViz, { k: 'crates' }> }): React.ReactElement => {
  const n = viz.full + 1;
  const s = Math.min(88, (w - 8) / n - 6, h * 0.62);
  const x0 = (w - n * (s + 6)) / 2;
  const y = (h - s - 30) / 2;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const last = i === viz.full;
        if (last && step < 1) return null;
        const x = x0 + i * (s + 6);
        const d = last ? 0 : i * 130;
        return (
          <g key={i} className={last ? 'tv-lit' : ''}>
            <O name="caixa" x={x} y={y} s={s} delay={d} />
            <O name="tocha" x={x + s * 0.27} y={y + s * 0.2} s={s * 0.5} delay={d + 120} />
            <T x={x + s / 2} y={y + s + 26} size={Math.min(26, s * 0.5)} color={last ? GOLD : '#fff'} delay={d + 120}>{last ? viz.rest : viz.per}</T>
          </g>
        );
      })}
    </>
  );
};

const JUMP = 380;
const Jumps = ({ viz, w, h, done }: Props & { viz: Extract<TunnelViz, { k: 'jumps' }> }): React.ReactElement => {
  const n = viz.stops.length;
  const long = Math.max(...viz.stops.map((s) => s.length));
  const gap = Math.min(170, (w - Math.max(50, Math.min(28, w / n / (long * 0.6)) * long * 0.64 + 8)) / (n - 1));
  const x0 = (w - gap * (n - 1)) / 2;
  const y = h * 0.66;
  const up = Math.min(h * 0.36, gap * 0.55);
  const size = fit('0'.repeat(long), 28, gap - 6);
  const js = Math.min(24, gap * 0.36);
  return (
    <>
      {viz.jumps.map((j, i) => {
        const a = x0 + i * gap;
        const last = i === viz.jumps.length - 1;
        return (
          <g key={i}>
            <path d={`M${a + 8} ${y - 18} Q${a + gap / 2} ${y - 18 - up * 2} ${a + gap - 8} ${y - 18}`} pathLength={1} className="tv-arc" stroke={last ? GOLD : '#7be0ff'} style={{ animationDelay: `${300 + i * JUMP}ms` }} />
            <T x={a + gap / 2} y={y - 26 - up} size={js} color={last ? GOLD : '#bdf0ff'} delay={420 + i * JUMP}>{j}</T>
          </g>
        );
      })}
      {viz.stops.map((s, i) => {
        const last = i === n - 1;
        const d = i ? 300 + (i - 1) * JUMP + 260 : 0;
        return (
          <g key={i} className={last ? 'tv-lit' : ''}>
            <O name={last ? 'esmeralda' : 'pedra'} x={x0 + i * gap - 13} y={y - 14} s={26} delay={d} />
            <T x={x0 + i * gap} y={y + 14 + size} size={size} color={last ? GREEN : '#fff'} delay={d}>{last && !done ? '?' : s}</T>
          </g>
        );
      })}
    </>
  );
};

const Rect = ({ viz, w, h }: Props & { viz: Extract<TunnelViz, { k: 'rect' }> }): React.ReactElement => {
  const fence = viz.mode === 'volta';
  const cell = Math.floor(Math.min(38, (h - (fence ? 60 : 6)) / viz.h, (w - 110) / viz.w));
  const W = cell * viz.w;
  const H = cell * viz.h;
  const x = (w - W) / 2;
  const y = (h - H) / 2;
  if (!fence) {
    return (
      <>
        {Array.from({ length: viz.h }, (_, r) => (
          <g key={r}>
            {Array.from({ length: viz.w }, (_, c) => <Stone key={c} x={x + c * cell + 1} y={y + r * cell + 1} w={cell - 2} h={cell - 2} tint={(r + c) % 2 ? TINT.none : TINT.warm} cls="tv-in" delay={r * 130 + c * 10} />)}
            <T x={x + W + 8} y={y + r * cell + cell * 0.74} size={Math.max(12, Math.min(22, cell * 0.8))} anchor="start" color={r === viz.h - 1 ? GOLD : SAND} delay={r * 130 + 90}>{(r + 1) * viz.w}</T>
          </g>
        ))}
      </>
    );
  }
  const sides: Array<[number, number, number, number, string, number, number, 'start' | 'middle' | 'end']> = [
    [x, y, x + W, y, String(viz.w), x + W / 2, y - 10, 'middle'],
    [x + W, y, x + W, y + H, String(viz.h), x + W + 12, y + H / 2 + 8, 'start'],
    [x + W, y + H, x, y + H, String(viz.w), x + W / 2, y + H + 28, 'middle'],
    [x, y + H, x, y, String(viz.h), x - 12, y + H / 2 + 8, 'end'],
  ];
  return (
    <>
      <rect x={x} y={y} width={W} height={H} fill="rgba(110,160,70,.35)" />
      {sides.map(([x1, y1, x2, y2, t, tx, ty, an], i) => (
        <g key={i}>
          <path d={`M${x1} ${y1} L${x2} ${y2}`} pathLength={1} className="tv-arc is-fence" stroke={GOLD} style={{ animationDelay: `${i * 420}ms` }} />
          <T x={tx} y={ty} size={24} anchor={an} color={GOLD} delay={i * 420 + 200}>{t}</T>
        </g>
      ))}
    </>
  );
};

const Fractions = ({ viz, w, h, done }: Props & { viz: Extract<TunnelViz, { k: 'fractions' }> }): React.ReactElement => {
  const n = viz.bars.length;
  const rowH = Math.min(52, h / n);
  const bh = rowH * 0.66;
  const size = Math.min(26, bh);
  const lw = Math.max(...viz.bars.map((b) => wide(`${b.n}/${b.d}`, size))) + 16;
  const W = Math.min(w - lw - 12, 520);
  const x0 = (w - W - lw) / 2 + lw;
  const y0 = (h - rowH * n) / 2;
  return (
    <>
      {viz.bars.map((b, i) => {
        const y = y0 + i * rowH + (rowH - bh) / 2;
        const pw = W / b.d;
        return (
          <g key={i} className={done ? (b.win ? 'tv-lit' : n > 2 ? 'tv-off' : '') : ''}>
            <T x={x0 - 12} y={y + bh * 0.8} size={size} anchor="end" delay={i * 260} color={done && b.win ? GREEN : '#fff'}>{`${b.n}/${b.d}`}</T>
            {Array.from({ length: b.d }, (_, k) => (
              <Stone key={k} x={x0 + k * pw + 1} y={y} w={pw - 2} h={bh} tint={k < b.n ? (b.win ? TINT.green : TINT.blue) : TINT.dark} cls="tv-in" delay={i * 260 + k * 30} />
            ))}
          </g>
        );
      })}
    </>
  );
};

const Pillars = ({ viz, w, h, step, done }: Props & { viz: Extract<TunnelViz, { k: 'pillars' }> }): React.ReactElement => {
  const n = viz.items.length;
  const gap = Math.min(170, w / n);
  const pw = Math.min(84, gap * 0.6);
  const x0 = (w - gap * n) / 2;
  const base = h - 6;
  const top = 40;
  const max = Math.max(...viz.items.map((i) => i.v));
  const flat = viz.level !== undefined && step >= 1;
  const size = fit('0'.repeat(Math.max(...viz.items.map((i) => i.label.length))), 28, gap - 8);
  const H = (v: number): number => Math.max(8, ((base - top) * v) / max);
  return (
    <>
      {viz.items.map((it, i) => {
        const hh = H(flat ? (viz.level as number) : it.v);
        const x = x0 + i * gap + (gap - pw) / 2;
        const win = flat || (done && it.win);
        return (
          <g key={i} className={done && !flat && !it.win && viz.items.some((o) => o.win) ? 'tv-off' : ''}>
            <g className="tv-in" style={{ animationDelay: `${i * 180}ms` }}>
              <Stone x={x} y={0} w={pw} h={0} tint={win ? TINT.green : TINT.none} style={{ y: `${base - hh}px`, height: `${hh}px` } as React.CSSProperties} />
              <g className="tv-grow" style={{ transform: `translateY(${base - hh - 10}px)` }}>
                <T x={x + pw / 2} y={0} size={size} cls="" color={win ? GREEN : '#fff'}>{flat && done ? viz.level : flat ? '?' : it.label}</T>
              </g>
            </g>
          </g>
        );
      })}
    </>
  );
};

const Stack = ({ viz, w, h, step }: Props & { viz: Extract<TunnelViz, { k: 'stack' }> }): React.ReactElement => {
  const veil = React.useContext(Veil);
  const size = Math.min(44, h / 3.7);
  const cw = size * 0.72;
  const n = Math.max(viz.a.length, viz.b.length, viz.sum.length);
  const right = w / 2 + (n * cw) / 2;
  const line = (text: string, y: number, color: string, delay: number): React.ReactElement[] =>
    [...text].reverse().map((ch, i) => <T key={`${y}${i}`} x={right - i * cw - cw / 2} y={y} size={size} color={ch === ',' ? GOLD : color} delay={delay + i * 90}>{ch}</T>);
  const y1 = (h - size * 3.4) / 2 + size;
  return (
    <>
      <rect x={right - 2 * cw - cw} y={y1 - size} width={cw} height={size * 3.4} fill="rgba(255,216,61,.16)" className="tv-in" />
      {line(viz.a, y1, '#fff', 0)}
      {line(viz.b, y1 + size * 1.1, '#fff', 320)}
      <T x={right - n * cw - cw * 0.5} y={y1 + size * 1.1} size={size} color={SAND} delay={320}>+</T>
      <path d={`M${right - (n + 1) * cw} ${y1 + size * 1.35} L${right + 6} ${y1 + size * 1.35}`} pathLength={1} className="tv-arc" stroke={SAND} style={{ animationDelay: '700ms' }} />
      {step >= 1 && line(veil === viz.sum ? viz.sum.replace(/\d/g, '?') : viz.sum, y1 + size * 2.35, GREEN, 0)}
    </>
  );
};

const GEMS = ['rubi', 'gema', 'ouro', 'moeda'];
const Queue = ({ viz, w, h, done }: Props & { viz: Extract<TunnelViz, { k: 'queue' }> }): React.ReactElement => {
  const gap = Math.min(150, w / viz.names.length);
  const x0 = (w - gap * viz.names.length) / 2;
  const s = Math.min(60, gap * 0.6, h * 0.36);
  const y = (h - s) / 2;
  return (
    <>
      {viz.names.map((name, i) => {
        const x = x0 + i * gap + gap / 2;
        const win = done && i === viz.win;
        return (
          <g key={name} className={win ? 'tv-lit' : done ? 'tv-off' : ''}>
            <T x={x} y={y - 12} size={24} color={win ? GOLD : SAND} delay={i * 260}>{`${i + 1}º`}</T>
            <O name={GEMS[i % 4]!} x={x - s / 2} y={y} s={s} delay={i * 260} cls="tv-fly" />
            <T x={x} y={y + s + 28} size={fit(name, 26, gap - 6)} color={win ? GREEN : '#fff'} delay={i * 260}>{name}</T>
          </g>
        );
      })}
    </>
  );
};

const Balance = ({ viz, w, h, step, done }: Props & { viz: Extract<TunnelViz, { k: 'balance' }> }): React.ReactElement => {
  const s = Math.min(84, h * 0.5, w / 6);
  const gap = s * 1.7;
  const x0 = w / 2 - gap * 1.5;
  const y = (h - s - 34) / 2;
  const split = step >= 1;
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i} className={split ? 'tv-lit' : ''}>
          <O name="gema" x={x0 + i * gap + (gap - s) / 2} y={y} s={s} delay={i * 160} />
          <T x={x0 + (i + 0.5) * gap} y={y + s + 32} size={28} color={done ? GREEN : SAND} delay={i * 160}>{done ? viz.x : '?'}</T>
        </g>
      ))}
      <g className={`tv-slide${split ? ' tv-sink' : ''}`}>
        <O name="ouro" x={x0 + 2 * gap + (gap - s) / 2} y={y} s={s} delay={320} />
        <T x={x0 + 2.5 * gap} y={y + s + 32} size={28} color={GOLD} delay={320}>{viz.y}</T>
      </g>
      {[1, 2].map((i) => !(split && i === 2) && <T key={i} x={x0 + i * gap} y={y + s * 0.68} size={32} color={SAND} delay={i * 160}>+</T>)}
    </>
  );
};

const Truth = ({ viz, w, h, done }: Props & { viz: Extract<TunnelViz, { k: 'truth' }> }): React.ReactElement => {
  const W = Math.min(w - 4, 520);
  const x0 = (w - W) / 2;
  const first = W * 0.34;
  const cw = (W - first) / viz.heads.length;
  const row = Math.min(46, h / (viz.rows.length + 1));
  const y0 = (h - row * (viz.rows.length + 1)) / 2;
  const size = Math.min(24, row * 0.62);
  return (
    <>
      {viz.heads.map((n, i) => <T key={n} x={x0 + first + (i + 0.5) * cw} y={y0 + row * 0.7} size={size} color={SAND}>{n}</T>)}
      {viz.rows.map((r, i) => (
        <g key={r.label} className={done ? (r.win ? 'tv-lit' : 'tv-off') : ''}>
          <T x={x0 + first - 14} y={y0 + (i + 1) * row + row * 0.7} size={size} anchor="end" color={done && r.win ? GREEN : '#fff'} delay={300 + i * 520}>{`foi ${r.label}?`}</T>
          {r.marks.map((ok, k) => <T key={k} x={x0 + first + (k + 0.5) * cw} y={y0 + (i + 1) * row + row * 0.7} size={size * 1.2} color={ok ? GREEN : RED} delay={420 + i * 520 + k * 110}>{ok ? '✓' : '✗'}</T>)}
        </g>
      ))}
    </>
  );
};

const Pairs = ({ viz, w, h }: Props & { viz: Extract<TunnelViz, { k: 'pairs' }> }): React.ReactElement => {
  const single = viz.rows.length === 1;
  const twoCols = viz.rows.length > 4 && w > 520;
  const per = twoCols ? Math.ceil(viz.rows.length / 2) : viz.rows.length;
  const colW = twoCols ? w / 2 : w;
  const row = Math.min(single ? 100 : per > 3 ? 58 : 74, h / per);
  const longL = Math.max(...viz.rows.map(([a]) => a.length));
  const longR = Math.max(...viz.rows.map(([, b]) => b.length));
  const size = Math.min(single ? 60 : per > 3 ? 34 : 42, row * 0.62, (colW - 12) / ((longL + longR + 6) * 0.56));
  const lw = longL * size * 0.56;
  const tw = lw + (longR + 6) * size * 0.56;
  const y0 = (h - row * per) / 2;
  return (
    <>
      {viz.rows.map(([a, b], i) => {
        const col = twoCols ? Math.floor(i / per) : 0;
        // a conta já deixa lugar para a tocha, sempre encostada na palavra
        const cx = col * colW + (colW - tw) / 2 + lw + size * 1.4;
        const y = y0 + (i % per) * row + row * 0.68;
        const hit = i === viz.hit;
        const d = i * 130;
        return (
          <g key={i} className={hit ? 'tv-hit' : 'tv-faint'}>
            {hit && !single && <O name="tocha" x={cx - a.length * size * 0.52 - size * 1.5} y={y - size * 1.05} s={size * 1.35} delay={600} />}
            <T x={cx} y={y} size={size} anchor="end" color={hit ? '#fff' : SAND} delay={d}>{a}</T>
            <T x={cx + size * 0.95} y={y} size={size * 0.9} color={hit ? GOLD : SAND} delay={d + 60}>{single ? '↔' : '→'}</T>
            <T x={cx + size * 1.9} y={y} size={size} anchor="start" color={hit ? GREEN : SAND} delay={d + 120}>{b}</T>
          </g>
        );
      })}
    </>
  );
};

const Place = ({ viz, w, h }: Props & { viz: Extract<TunnelViz, { k: 'place' }> }): React.ReactElement => {
  // na tela estreita a palavra vai embaixo do desenho
  const tall = w < 480;
  const s = Math.min(96, h * (tall ? 0.38 : 0.5));
  const g = s * 0.56;
  const two = viz.where === 'between';
  const cx = tall ? w / 2 : w / 2 - Math.min(w * 0.16, 120);
  const cy = (tall ? h * 0.38 : h / 2) + (viz.where === 'under' ? -g * 0.45 : viz.where === 'on' ? g * 0.45 : 0);
  const gem: Record<string, [number, number]> = {
    in: [0, s * 0.06], on: [0, -s / 2 - g * 0.44], under: [0, s / 2 + g * 0.46], behind: [s * 0.42, -s * 0.36], 'next to': [s / 2 + g * 0.62, (s - g) / 2], between: [0, (s - g) / 2],
  };
  const [gx, gy] = gem[viz.where] ?? [0, 0];
  const stone = <O name="gema" x={cx + gx - g / 2} y={cy + gy - g / 2} s={g} delay={420} cls="tv-fly" />;
  return (
    <>
      {viz.where === 'behind' && stone}
      <O name="caixa" x={cx - s / 2 - (two ? s * 0.85 : 0)} y={cy - s / 2} s={s} />
      {two && <O name="caixa" x={cx - s / 2 + s * 0.85} y={cy - s / 2} s={s} />}
      {viz.where !== 'behind' && stone}
      <T x={tall ? cx : cx + s * (two ? 1.75 : 1.45)} y={tall ? h - 10 : h / 2 + 14} size={tall ? 40 : fit(viz.where, 48, w * 0.36)} anchor={tall ? 'middle' : 'start'} color={GREEN} delay={700}>{viz.where}</T>
    </>
  );
};

const Letters = ({ viz, w, h }: Props & { viz: Extract<TunnelViz, { k: 'letters' }> }): React.ReactElement => {
  const veiled = React.useContext(Veil) !== undefined;
  const size = Math.min(76, h * 0.5, (w - 10) / (viz.word.length * 0.74));
  const cw = size * 0.74;
  const x0 = (w - cw * viz.word.length) / 2 + cw / 2;
  const y = h / 2 + size * 0.34;
  return (
    <>
      {[...viz.word].map((ch, i) => {
        const hot = i >= viz.from && i < viz.to;
        return <T key={i} x={x0 + i * cw} y={y} size={hot ? size * 1.14 : size} color={hot ? GOLD : '#fff'} delay={hot ? 700 + (i - viz.from) * 160 : i * 60} cls={hot ? 'tv-drop' : 'tv-in'}>{hot && veiled ? '?' : ch}</T>;
      })}
    </>
  );
};

const ART = { grid: Grid, bar: Bar, crates: Crates, jumps: Jumps, rect: Rect, fractions: Fractions, pillars: Pillars, stack: Stack, queue: Queue, balance: Balance, truth: Truth, pairs: Pairs, place: Place, letters: Letters } as const;

/** Quanto tempo cada momento precisa para a animação terminar e ele olhar. */
export function stepMs(viz: TunnelViz, step: number): number {
  switch (viz.k) {
    case 'grid': return step === 0 ? 1300 + Math.min(viz.first ?? viz.rows, 9) * 90 : 1500;
    case 'jumps': return 1100 + viz.jumps.length * JUMP;
    case 'rect': return viz.mode === 'volta' ? 2700 : 1500 + viz.h * 130;
    case 'truth': return 3200;
    case 'queue': return 2200;
    case 'fractions': return 1900;
    case 'pairs': return 1900 + viz.rows.length * 130;
    case 'letters': return 2200;
    default: return 1700;
  }
}

const LessonArt: React.FC<Props & { veil?: string }> = ({ veil, ...p }) => {
  const Art = ART[p.viz.k] as React.FC<Props>;
  return (
    <svg width={p.w} height={p.h} viewBox={`0 0 ${p.w} ${p.h}`} aria-hidden="true" className="tv">
      <defs>
        <pattern id="tv-rocha" width="120" height="40" patternUnits="userSpaceOnUse">
          <svg width="120" height="40" viewBox="32 15 60 20" preserveAspectRatio="none"><image href="/assets/village/tunnel/fx/pedra-normal.png" width="120" height="44" style={{ imageRendering: 'pixelated' }} /></svg>
        </pattern>
      </defs>
      <Veil.Provider value={veil}><Art {...p} /></Veil.Provider>
    </svg>
  );
};
export default LessonArt;
