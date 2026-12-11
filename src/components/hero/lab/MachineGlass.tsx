// O vidro da máquina: a criança mexe a mão com a placa, a onda sai do movimento dela e a máquina compara com os exemplos
// guardados. Só reconhece o que já foi ensinado nas lições (services/village/gestureMachine.ts).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LAB_ART } from '../../../config/inspetor';
import { EXAMPLES, SIZE, TICK_MS, bet, compare, jolt, knows, moment, since, type Gesture } from '../../../services/village/gestureMachine';
import { labSfx } from './labSfx';

/** Folha da mão: 11 quadros de 208x128. 0 a 4 é o balanço, 5 coração, 6 nota, 7 a 10 a palma. */
const FW = 208, FH = 128, COLS = 11;
const REST = 2, HEART = 5, NOTE = 6;
/** Palma: longe, perto, bateu (o quadro segura no impacto), voltou. */
const CLAP: Array<[frame: number, ms: number]> = [[7, 90], [8, 60], [9, 170], [10, 110]];
const HIT_AT = CLAP[0]![1] + CLAP[1]![1];
const CLAP_MS = CLAP.reduce((s, [, ms]) => s + ms, 0);
const NAME: Record<Gesture, string> = { aceno: 'Aceno', palma: 'Palma', parado: 'Parado' };
const ICON: Record<Gesture, string> = { aceno: `${LAB_ART}ia1.png`, palma: `${LAB_ART}ia2.png`, parado: `${LAB_ART}parado.png` };
const STILL = new Array<number>(SIZE).fill(0);
const ALL: Gesture[] = ['aceno', 'palma', 'parado'];

/** Onda em pixels inteiros: cada coluna liga a medida anterior à de agora. */
function drawWave(c: HTMLCanvasElement | null, w: readonly number[], color: string, keep = false): void {
  const x = c?.getContext('2d');
  if (!c || !x) return;
  const mid = (c.height - 1) / 2;
  if (!keep) {
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(94, 242, 242, 0.13)';
    for (let i = 0; i < c.width; i += 8) x.fillRect(i, 0, 1, c.height);
    x.fillRect(0, Math.round(mid), c.width, 1);
  }
  x.fillStyle = color;
  // onda mais larga que o desenho: a coluna vai do menor ao maior valor dela, senão o tranco da palma some
  const step = w.length / c.width;
  const at = (p: number): number => { const a = Math.min(w.length - 1, Math.max(0, Math.floor(p))); return w[a]! + ((w[a + 1] ?? w[a]!) - w[a]!) * Math.min(1, p - a); };
  for (let i = 0; i < c.width; i++) {
    const v = [at(i * step), at((i + 1) * step)];
    for (let k = Math.ceil(i * step); k < (i + 1) * step; k++) v.push(w[k]!);
    const top = Math.round(mid - Math.max(...v) * (mid - 1)), bottom = Math.round(mid - Math.min(...v) * (mid - 1));
    x.fillRect(i, top, 1, bottom - top + 1);
  }
}

const MachineGlass: React.FC<{ lessons: number[]; snd: boolean; reduced: boolean }> = ({ lessons, snd, reduced }) => {
  const key = lessons.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const brain = useMemo(() => knows(lessons), [key]);
  const hand = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const shelf = useRef<Partial<Record<Gesture, HTMLCanvasElement | null>>>({});
  const [shares, setShares] = useState<Partial<Record<Gesture, number>>>({});
  const [won, setWon] = useState<Gesture | null>(null);
  const [done, setDone] = useState<Gesture[]>([]);
  const [held, setHeld] = useState(false);
  /** Tudo o que muda a cada quadro fica fora do React. */
  const g = useRef({ lean: 0, to: 0, was: 0, clapAt: -1, demo: null as null | { g: Gesture; at: number }, wave: new Array<number>(SIZE).fill(0), tick: 0, jolt: 99, led: 0, ledUntil: 0, moved: -9999, start: 0, judged: false, from: null as null | { x: number; at: number; far: boolean }, won: null as Gesture | null, show: 0 });

  useEffect(() => { ALL.forEach((k) => { if (brain.gestures.includes(k)) drawWave(shelf.current[k] ?? null, EXAMPLES[k], '#8fe6d4'); }); }, [brain]);

  const clap = (): void => { const s = g.current; if (performance.now() - s.clapAt < CLAP_MS) return; s.clapAt = performance.now(); s.to = 0; };
  const demo = (k: Gesture): void => {
    const s = g.current;
    labSfx(snd, 'ligar');
    if (k === 'palma') clap(); else s.demo = { g: k, at: performance.now() };
  };

  useEffect(() => {
    let raf = 0, hit = false, text = '';
    const s = g.current;
    s.tick = performance.now();
    if (!reduced) s.demo = { g: 'aceno', at: performance.now() + 500 };
    const loop = (t: number): void => {
      raf = requestAnimationFrame(loop);
      if (s.demo) {
        const k = t - s.demo.at;
        if (k > 1700) { s.demo = null; s.to = 0; } else if (k >= 0) s.to = s.demo.g === 'aceno' ? Math.sin((k / 1700) * Math.PI * 6) : 0;
      }
      const inClap = t - s.clapAt;
      if (inClap < CLAP_MS) {
        if (inClap >= HIT_AT && !hit) { hit = true; s.jolt = 0; labSfx(snd, 'palma'); }
      } else hit = false;
      // medidas: o balanço vem da velocidade da mão; o tranco, da batida
      for (let n = 0; t - s.tick >= TICK_MS && n < 8; n++) {
        s.tick += TICK_MS;
        s.lean += (s.to - s.lean) * 0.5;
        const v = Math.max(-0.8, Math.min(0.8, (s.lean - s.was) * 2.2));
        s.was = s.lean;
        const m = s.jolt < 13 ? jolt(s.jolt) : v;
        if (Math.abs(m) > 0.14) { if (s.tick - s.moved > 300) { s.start = s.tick; s.judged = false; } s.moved = s.tick; }
        s.wave.push(m);
        s.wave.shift();
        s.jolt++;
      }
      if (t - s.tick > 400) s.tick = t;
      drawWave(live.current, s.wave, '#7df0d0');
      if (s.won && t - s.show < 1100) drawWave(live.current, EXAMPLES[s.won], '#ffd83d', true);
      // a aposta
      const quiet = t - s.moved, when = moment(t - s.start, quiet, s.judged);
      if (when === 'espera') { paint(t, inClap); return; }
      if (quiet >= 200) s.judged = true;
      const now = compare(when === 'parado' ? STILL : since(s.wave, t - s.start), brain.gestures, brain.clear);
      const round = JSON.stringify(Object.values(now).map((n) => Math.round(n * 12)));
      if (round !== text) { text = round; setShares(now); }
      const b = bet(now);
      if (b !== s.won) {
        s.won = b;
        setWon(b);
        const active = when === 'agora';
        if (b && (active || b === 'parado')) s.show = t;
        if (b && b !== 'parado' && active) {
          labSfx(snd, 'achou');
          if (brain.leds) { s.led = b === 'aceno' ? HEART : NOTE; s.ledUntil = t + 2200; }
        }
        if (b && (active || b === 'parado')) setDone((d) => (d.includes(b) ? d : [...d, b]));
      }
      if (s.won === 'parado') s.led = 0;
      paint(t, inClap);
    };
    const paint = (t: number, inClap: number): void => {
      let f = REST;
      if (inClap < CLAP_MS) { let k = inClap; f = CLAP.find(([, ms]) => (k -= ms) < 0)?.[0] ?? REST; }
      else {
        const lean = Math.round(s.lean * 2);
        f = REST + Math.max(-2, Math.min(2, lean));
        if (f === REST && s.led && t < s.ledUntil) f = s.led;
      }
      if (hand.current) hand.current.style.backgroundPosition = `${(f / (COLS - 1)) * 100}% 0`;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [brain, snd, reduced]);

  const down = (e: React.PointerEvent<HTMLDivElement>): void => { e.currentTarget.setPointerCapture(e.pointerId); const s = g.current; s.demo = null; s.from = { x: e.clientX, at: performance.now(), far: false }; setHeld(true); };
  const move = (e: React.PointerEvent): void => {
    const s = g.current;
    if (!s.from) return;
    const d = e.clientX - s.from.x;
    if (Math.abs(d) > 9) s.from.far = true;
    if (s.from.far) s.to = Math.max(-1, Math.min(1, d / 70));
  };
  const up = (): void => { const s = g.current; if (!s.from) return; if (!s.from.far && performance.now() - s.from.at < 400) clap(); s.from = null; s.to = 0; setHeld(false); };
  const keys = (e: React.KeyboardEvent): void => {
    const s = g.current;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') s.to = e.type === 'keyup' ? 0 : e.key === 'ArrowLeft' ? -1 : 1;
    else if ((e.key === ' ' || e.key === 'Enter') && e.type === 'keydown') { if (!e.repeat) clap(); } else return;
    s.demo = null;
    e.preventDefault(); e.stopPropagation();
  };

  return (
    <div className="lb-vidro">
      <div
        className={`lb-mao-cena${held ? ' is-pega' : ''}`} role="button" tabIndex={0} aria-label="Mão com a placa: arraste para acenar, toque para bater palma"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onKeyUp={keys} data-testid="lab-mao"
      >
        <div ref={hand} className="lb-mao" style={{ aspectRatio: `${FW} / ${FH}`, backgroundImage: `url(${LAB_ART}mao.png)`, backgroundSize: `${COLS * 100}% 100%` }} />
        {(!done.includes('aceno') || !done.includes('palma')) && <p className="lb-mao-dica"><span>Arraste para acenar.</span> <span>Toque para bater.</span></p>}
      </div>
      <div className="lb-compara">
        <canvas ref={live} className="lb-onda" width={160} height={41} aria-hidden />
        <div className="lb-exemplos">
          {ALL.map((k) => {
            const has = brain.gestures.includes(k);
            return (
              <button key={k} type="button" disabled={!has} className={`lb-ex${has ? '' : ' is-vazio'}${won === k ? ' is-certo' : ''}`} onClick={() => demo(k)} aria-label={has ? `${NAME[k]}: ver o exemplo` : 'Exemplo ainda não gravado'} data-testid={`lab-ex-${k}`}>
                {has ? <img src={ICON[k]} alt="" draggable={false} /> : <i>?</i>}
                <canvas ref={(el) => { shelf.current[k] = el; }} width={48} height={17} aria-hidden />
                <span className="lb-aposta"><i style={{ width: `${Math.round((shares[k] ?? 0) * 100)}%` }} /></span>
                <b>{has ? NAME[k] : ''}</b>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MachineGlass;
