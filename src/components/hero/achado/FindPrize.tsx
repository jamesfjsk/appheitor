// O prêmio do dia: cada descoberta solta da peça o que ela vale. Acerto de primeira, moeda e estrela;
// consertou depois de aprender, só a estrela. O número sobe quando elas chegam.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ESTRELA, GOLD, GOLD_GIRO } from '../../../config/arte';
import type { FindPay } from '../../../services/achado/session';
import { useCount } from '../english/tunnel/TunnelHud';
import type { AchadoSound } from './achadoSfx';

const GAP = 250;
const FLY = 620;
type Goal = [x: number, y: number];

const Up: React.FC<{ value: number }> = ({ value }) => <b>+{useCount(value, 200, 0)}</b>;

const FindPrize: React.FC<{ pays: FindPay[]; from: Goal; sfx: (s: AchadoSound, i?: number) => void; onDone: () => void }> = ({ pays, from, sfx, onDone }) => {
  const goldRef = useRef<HTMLImageElement>(null);
  const xpRef = useRef<HTMLImageElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const [goal, setGoal] = useState<{ gold: Goal; xp: Goal } | null>(null);
  /** Quantas descobertas já chegaram no contador. */
  const [got, setGot] = useState(0);
  const sum = (k: 'gold' | 'xp', n = pays.length): number => pays.slice(0, n).reduce((a, p) => a + p[k], 0);
  const hasGold = sum('gold') > 0;

  useLayoutEffect(() => {
    const mid = (el: HTMLElement | null): Goal => {
      const r = el?.getBoundingClientRect();
      return r ? [r.left + r.width / 2, r.top + r.height / 2] : from;
    };
    setGoal({ gold: mid(goldRef.current), xp: mid(xpRef.current) });
    const late: number[] = [];
    const at = (ms: number, f: () => void): void => { late.push(window.setTimeout(f, ms)); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setGot(pays.length);
      at(400, () => done.current());
    } else {
      pays.forEach((p, i) => at(350 + i * GAP + FLY, () => { setGot(i + 1); sfx(p.gold ? 'moeda' : 'estrela', i); }));
      at(350 + pays.length * GAP + FLY + 250, () => { sfx('brilho'); done.current(); });
    }
    return () => late.forEach((t) => window.clearTimeout(t));
    // o prêmio conta uma vez só
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // a tela girou no meio: os contadores mudam de lugar
  useEffect(() => {
    const f = (): void => setGoal(null);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);

  const fly = (i: number, to: Goal, kind: 'gold' | 'xp'): React.ReactNode => {
    const a = (i / pays.length) * Math.PI * 2 - Math.PI / 2;
    const x = from[0] + Math.cos(a) * 70;
    const y = from[1] + Math.sin(a) * 46;
    return (
      <span key={`${kind}${i}`} className={`ac-voa is-${kind}`} style={{ left: x, top: y, '--t': `${350 + i * GAP + (kind === 'xp' ? 60 : 0)}ms`, '--x': `${to[0] - x}px`, '--y': `${to[1] - y}px`, '--lado': `${Math.cos(a) * 90 + (kind === 'xp' ? 46 : -46)}px` } as React.CSSProperties} aria-hidden>
        <i>{kind === 'gold' ? <em style={{ backgroundImage: `url('${GOLD_GIRO}')` }} /> : <img src={ESTRELA} alt="" draggable={false} />}</i>
      </span>
    );
  };

  return (
    <div className="ac-premio" data-testid="achado-premio">
      <div className="ac-ganho" role="status" aria-label={`${hasGold ? `${sum('gold')} de gold e ` : ''}${sum('xp')} de XP`}>
        {hasGold && <span className={`is-gold${sum('gold', got) ? ' is-vivo' : ''}`}><img key={sum('gold', got)} ref={goldRef} src={GOLD} alt="" draggable={false} /><Up value={sum('gold', got)} /></span>}
        <span className={`is-xp${got ? ' is-vivo' : ''}`}><img key={sum('xp', got)} ref={xpRef} src={ESTRELA} alt="" draggable={false} /><Up value={sum('xp', got)} /></span>
      </div>
      {goal && pays.map((p, i) => <React.Fragment key={i}>{p.gold > 0 && fly(i, goal.gold, 'gold')}{p.xp > 0 && fly(i, goal.xp, 'xp')}</React.Fragment>)}
    </div>
  );
};

export default FindPrize;
