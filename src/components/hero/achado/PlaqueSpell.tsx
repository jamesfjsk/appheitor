// A palavra da placa se conserta (aprovado pelo pai em 16/12/2026). A palavra que ele escreveu sobe grande, as
// letras erradas caem no chão, o Sábio fala a palavra e ele toca a letra certa entre 3. Errou: a placa cai e a
// cena mostra como ficaria ("com ss fica deissaria"). Acertou: a letra encaixa e a família aparece.
import React, { useEffect, useRef, useState } from 'react';
import { markIn, withPiece, type SpellGap, type SpellTry } from '../../../services/achado/spelling';
import type { AchadoSound } from './achadoSfx';

type Stage = 'sobe' | 'cai' | 'escolhe' | 'certo';

interface Props {
  gaps: SpellGap[];
  speak: (line: string) => Promise<boolean>;
  sfx: (s: AchadoSound) => void;
  onDone: (tries: SpellTry[]) => void;
}

const PlaqueSpell: React.FC<Props> = ({ gaps, speak, sfx, onDone }) => {
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<Stage>('sobe');
  const [bad, setBad] = useState<string[]>([]);
  const tries = useRef<SpellTry[]>([]);
  const shownAt = useRef(0);
  const timers = useRef<number[]>([]);
  const gap = gaps[at]!;
  const later = (ms: number, f: () => void): void => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // cada palavra: sobe inteira, as letras erradas caem e o Sábio fala a palavra certa
  useEffect(() => {
    setStage('sobe');
    setBad([]);
    later(900, () => { setStage('cai'); sfx('letras'); });
    later(1700, () => {
      setStage('escolhe');
      shownAt.current = Date.now();
      void speak(gap.para);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  /** A próxima palavra entra já do começo: nem um quadro com a resposta dela à mostra. */
  const advance = (): void => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (at + 1 >= gaps.length) { onDone(tries.current); return; }
    setStage('sobe');
    setBad([]);
    setAt(at + 1);
  };
  const next = (): void => { if (stage === 'certo') advance(); };

  const pick = (opt: string): void => {
    if (stage !== 'escolhe' || bad.includes(opt)) return;
    const ok = opt === gap.right;
    const firstTry = bad.length === 0;
    if (firstTry) tries.current.push({ gap, pick: opt, ok, second: false, ms: Date.now() - shownAt.current });
    if (!ok) {
      sfx('errado');
      setBad((b) => [...b, opt]);
      void speak(gap.para);
      return;
    }
    if (!firstTry) tries.current[tries.current.length - 1]!.second = true;
    sfx('encaixa');
    setStage('certo');
    later(gap.familia.length ? 3200 : 2000, advance);
  };

  const lastBad = bad[bad.length - 1];
  const top = stage === 'certo'
    ? (gap.familia.length ? `A família toda é com ${gap.right}` : gap.para)
    : lastBad !== undefined ? `Com "${lastBad}" fica "${withPiece(gap, lastBad)}". Ouça de novo.`
      : stage === 'escolhe' ? 'Qual completa a palavra?' : '';
  const word = (
    <div className={`ac-orto-pal is-${stage}`} style={{ '--n': gap.head.length + Math.max(gap.wrong.length, gap.right.length, 1) + gap.tail.length } as React.CSSProperties} aria-hidden>
      {[...gap.head].map((c, i) => <b key={`h${i}`}>{c}</b>)}
      {stage === 'sobe' || stage === 'cai' ? (
        [...gap.wrong].map((c, i) => <b key={`w${i}`} className="is-errada" style={{ '--i': i } as React.CSSProperties}>{c}</b>)
      ) : stage === 'certo' ? (
        <b className="is-certa">{gap.right}</b>
      ) : <span className="ac-orto-vao" />}
      {stage === 'cai' && !gap.wrong && <span className="ac-orto-vao" />}
      {[...gap.tail].map((c, i) => <b key={`t${i}`}>{c}</b>)}
    </div>
  );

  return (
    <div className="ac-orto" onClick={(e) => { e.stopPropagation(); next(); }} data-testid="achado-orto" data-stage={stage}>
      {top && <p key={top} className="ac-orto-topo">{top}</p>}
      <div className="ac-orto-palco">
        {stage === 'escolhe' && (
          <button type="button" className="ac-orto-ouvir" aria-label="Ouvir a palavra de novo" onClick={(e) => { e.stopPropagation(); void speak(gap.para); }} data-testid="achado-orto-ouvir">
            <img src="/assets/ui/hud/btn-som.png" alt="" draggable={false} />
          </button>
        )}
        {word}
        {stage === 'escolhe' && (
          <div className="ac-orto-placas">
            {gap.opts.map((o, i) => (
              <button key={o} type="button" disabled={bad.includes(o)} className={`ac-placa${bad.includes(o) ? ` is-errada is-solta${o === lastBad ? ' is-agora' : ''}` : ''}`}
                style={{ '--i': i } as React.CSSProperties} onClick={(e) => { e.stopPropagation(); pick(o); }} data-testid={`achado-orto-${i}`}>
                {o}
              </button>
            ))}
          </div>
        )}
        {stage === 'certo' && gap.familia.length > 0 && (
          <div className="ac-orto-fam">
            {[...gap.familia, gap.para].map((w, i) => {
              const [a, m, z] = markIn(w, gap);
              return <span key={w} style={{ '--i': i } as React.CSSProperties}>{a}<i>{m}</i>{z}</span>;
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlaqueSpell;
