// A prancha com as medalhas do Ferreiro, a mesma na sala da forja e na cena do selo. São 20, em duas pranchas de 10.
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

const PAGE = 10;
const pageOf = (medals: Medal[], unit?: string): number => {
  const at = medals.findIndex((m) => (unit ? m.unit === unit : m.state === 'now'));
  // sem nenhuma na bigorna, ele já fez todas: abre onde falta brilho
  return Math.floor(Math.max(0, at >= 0 ? at : medals.findIndex((m) => m.state === 'dull')) / PAGE);
};

interface Props {
  medals: Medal[];
  /** Só de ver: sem toque. */
  still?: boolean;
  /** Medalha que acabou de mudar. */
  fresh?: string[];
  /** Abre na prancha desta medalha. Sem isto, na da medalha que está na bigorna. */
  focus?: string;
  className?: string;
}

const MedalRack = React.forwardRef<HTMLDivElement, Props>(({ medals, still = false, fresh = [], focus, className = '' }, ref) => {
  const [page, setPage] = useState(() => pageOf(medals, focus));
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e: PointerEvent): void => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    window.addEventListener('pointerdown', off);
    return () => window.removeEventListener('pointerdown', off);
  }, [open]);

  const row = medals.slice(page * PAGE, page * PAGE + PAGE);
  const last = Math.ceil(medals.length / PAGE) - 1;
  const turn = (by: number): void => { setOpen(null); setPage((n) => Math.max(0, Math.min(last, n + by))); };
  const at = row.findIndex((m) => m.unit === open);
  const shown = at >= 0 ? row[at] : null;
  const unit = shown ? unitById(shown.unit) : null;
  const ex = unit?.examples[0];
  return (
    <div className={`sl-raiz ${className}`} ref={root} data-testid="medal-rack">
      {!still && <button type="button" className="sl-vira is-volta" disabled={page === 0} aria-label="Medalhas anteriores" data-testid="rack-prev" onClick={() => turn(-1)}><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>}
      <div className="sl-prancha" ref={ref} key={page} data-page={page}>
        {row.map((m) => {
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
            {shown.state === 'now' && <small>{shown.days ? 'Falta 1 dia com 5 acertos.' : 'Acerte 5 em 2 dias, ou todas no primeiro.'}</small>}
            {shown.state === 'dull' && <small>Acerte na Ferraria e ela brilha de novo.</small>}
          </div>
        )}
      </div>
      {!still && <button type="button" className="sl-vira" disabled={page === last} aria-label="Próximas medalhas" data-testid="rack-next" onClick={() => turn(1)}><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>}
    </div>
  );
});
MedalRack.displayName = 'MedalRack';

export default MedalRack;
