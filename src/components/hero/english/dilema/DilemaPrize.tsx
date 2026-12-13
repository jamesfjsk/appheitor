// O prêmio do Dilema: a pedra brilha no prato e solta as pedras ganhas e as estrelas de XP, que voam até o
// contador no alto. O número sobe quando cada uma chega. Mesmo desenho e mesmo voo do prêmio do Achado.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ESTRELA } from '../../../../config/arte';
import { useCount } from '../tunnel/TunnelHud';
import type { DilemaSound } from './dilemaSfx';

const GAP = 230;
const FLY = 620;
type Goal = [x: number, y: number];
export interface PrizeKind { id: 'material' | 'xp'; icon: string; label: string; value: number }

const Up: React.FC<{ value: number }> = ({ value }) => <b>+{useCount(value, 200, 0)}</b>;

/** Quantos voos cada contador recebe e quanto cada voo leva. */
function flightsOf(kinds: PrizeKind[]): Array<{ kind: number; add: number }> {
  const out: Array<{ kind: number; add: number }> = [];
  kinds.forEach((k, i) => {
    if (k.value <= 0) return;
    const n = Math.min(k.id === 'material' ? k.value : 4, 5);
    for (let j = 0; j < n; j++) out.push({ kind: i, add: Math.floor(k.value / n) + (j < k.value % n ? 1 : 0) });
  });
  return out;
}

const DilemaPrize: React.FC<{ kinds: PrizeKind[]; from: Goal; sfx: (s: DilemaSound, i?: number) => void; onDone: () => void }> = ({ kinds, from, sfx, onDone }) => {
  const refs = useRef<Array<HTMLImageElement | null>>([]);
  const done = useRef(onDone);
  done.current = onDone;
  const [flights] = useState(() => flightsOf(kinds));
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [got, setGot] = useState(0);
  const sum = (kind: number, n = flights.length): number => flights.slice(0, n).reduce((a, f) => a + (f.kind === kind ? f.add : 0), 0);

  useLayoutEffect(() => {
    setGoals(kinds.map((_, i) => {
      const r = refs.current[i]?.getBoundingClientRect();
      return r ? [r.left + r.width / 2, r.top + r.height / 2] as Goal : from;
    }));
    const late: number[] = [];
    const at = (ms: number, f: () => void): void => { late.push(window.setTimeout(f, ms)); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setGot(flights.length);
      at(500, () => done.current());
    } else {
      flights.forEach((f, i) => at(300 + i * GAP + FLY, () => { setGot(i + 1); sfx(kinds[f.kind]!.id === 'material' ? 'pedra' : 'estrela', i); }));
      at(300 + flights.length * GAP + FLY + 300, () => { sfx('brilho'); done.current(); });
    }
    return () => late.forEach((t) => window.clearTimeout(t));
    // o prêmio conta uma vez só
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const f = (): void => setGoals(null);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);

  const label = kinds.filter((k) => k.value > 0).map((k) => `${k.value} ${k.label}`).join(' e ');
  return (
    <div className="ac-premio" data-testid="dilema-premio">
      <div className="ac-ganho" role="status" aria-label={`Ganhou ${label}`}>
        {kinds.map((k, i) => k.value > 0 && (
          <span key={k.id} className={`is-${k.id === 'xp' ? 'xp' : 'gold'}${sum(i, got) ? ' is-vivo' : ''}`}>
            <img key={sum(i, got)} ref={(el) => { refs.current[i] = el; }} src={k.icon} alt="" draggable={false} />
            <Up value={sum(i, got)} />
          </span>
        ))}
      </div>
      {goals && flights.map((f, i) => {
        const to = goals[f.kind] ?? from;
        const a = (i / flights.length) * Math.PI * 2 - Math.PI / 2;
        const x = from[0] + Math.cos(a) * 60;
        const y = from[1] + Math.sin(a) * 40;
        return (
          <span key={i} className="ac-voa" style={{ left: x, top: y, '--t': `${300 + i * GAP}ms`, '--x': `${to[0] - x}px`, '--y': `${to[1] - y}px`, '--lado': `${Math.cos(a) * 80}px` } as React.CSSProperties} aria-hidden>
            <i><img src={kinds[f.kind]!.icon || ESTRELA} alt="" draggable={false} /></i>
          </span>
        );
      })}
    </div>
  );
};

export default DilemaPrize;
