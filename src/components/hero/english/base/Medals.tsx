// A prancha com as 10 medalhas do Ferreiro: a mesma na Mina, no fim da Ferraria e na cena do selo.
// Tocar numa medalha mostra o assunto e uma frase de exemplo, com voz.
import React, { useEffect, useRef, useState } from 'react';
import { unitById } from '../../../../config/englishUnits';
import { SELO, selo } from '../../../../config/selos';
import { playText } from '../../../../services/englishTts';
import type { Medal, MedalState } from '../../../../services/english/review';
import '../../../../styles/selos.css';

export const MedalPic: React.FC<{ unit: string; state: MedalState; className?: string }> = ({ unit, state, className = '' }) => (
  <img
    src={state === 'todo' ? SELO.vaga : state === 'now' ? SELO.crua : selo(unit)}
    alt="" draggable={false}
    className={`sl-medalha is-${state} ${className}`}
  />
);

const SAYS: Record<MedalState, string> = { won: 'ganha', dull: 'sem brilho, acerte na revisão', now: 'na bigorna', todo: 'ainda não chegou' };

interface Props {
  medals: Medal[];
  /** Só de ver: sem toque. */
  still?: boolean;
  /** Medalha que acabou de mudar. */
  fresh?: string[];
  className?: string;
}

const MedalRack = React.forwardRef<HTMLDivElement, Props>(({ medals, still = false, fresh = [], className = '' }, ref) => {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e: PointerEvent): void => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    window.addEventListener('pointerdown', off);
    return () => window.removeEventListener('pointerdown', off);
  }, [open]);

  const at = medals.findIndex((m) => m.unit === open);
  const shown = at >= 0 ? medals[at] : null;
  const unit = shown ? unitById(shown.unit) : null;
  const ex = unit?.examples[0];
  return (
    <div className={`sl-raiz ${className}`} ref={root} data-testid="medal-rack">
      <div className="sl-prancha" ref={ref}>
        {medals.map((m) => {
          const pic = (
            <>
              <MedalPic unit={m.unit} state={m.state} className={fresh.includes(m.unit) ? 'is-nova' : ''} />
              {m.state === 'now' && <span className="sl-dias" aria-hidden><i className={m.days >= 1 ? 'is-on' : ''} /><i className={m.days >= 2 ? 'is-on' : ''} /></span>}
            </>
          );
          const label = `${unitById(m.unit).name}: ${SAYS[m.state]}`;
          return still
            ? <span key={m.unit} className="sl-lugar" role="img" aria-label={label} data-unit={m.unit} data-state={m.state}>{pic}</span>
            : (
              <button key={m.unit} type="button" className={`sl-lugar${open === m.unit ? ' is-aberta' : ''}`} aria-label={label} aria-expanded={open === m.unit} data-unit={m.unit} data-state={m.state} data-testid={`medal-${m.unit}`} onClick={() => setOpen(open === m.unit ? null : m.unit)}>
                {pic}
              </button>
            );
        })}
        {shown && unit && ex && (
          <div className="sl-etiqueta" style={{ '--c10': at, '--c5': at % 5, '--linha': at < 5 ? 1 : 2 } as React.CSSProperties} data-testid="medal-tag">
            <b>{unit.name}</b>
            <button type="button" onClick={() => void playText(ex.en)} aria-label={`Ouvir: ${ex.en}`}>
              <span>{ex.en}</span><img src="/assets/ui/hud/btn-som.png" alt="" draggable={false} />
            </button>
            <em>{ex.pt}</em>
            {shown.state === 'now' && <small>{shown.days ? 'Falta 1 dia com 5 acertos.' : '2 dias com 5 acertos ganham a medalha.'}</small>}
            {shown.state === 'dull' && <small>Acerte na Ferraria e ela brilha de novo.</small>}
          </div>
        )}
      </div>
    </div>
  );
});
MedalRack.displayName = 'MedalRack';

export default MedalRack;
