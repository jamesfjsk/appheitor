// Mini-baú do canto (pai, 11/12/2026): o Baú do Dia pequeno com uma barrinha por cadeado.
// O estado aparece em barra, sem frase; tocar abre a cena do baú.
import React, { useEffect, useState } from 'react';
import { AMPULHETA } from '../../../config/arte';
import { CHEST_DAILY, CHEST_DAILY_OPEN } from '../../../config/village';
import { BAU_CADEADOS, BAU_ROTULO } from '../../../config/bau';
import type { BauDoDia } from '../../../hooks/useBauDoDia';

/** Quanto tempo a ampulheta fica no mini-baú depois do toque (o mesmo do balão no mapa). */
const PING_MS = 1800;

const MiniBau: React.FC<{
  bau: BauDoDia;
  onOpen: () => void;
  className?: string;
  testId?: string;
  /** Toque no baú já aberto (performance.now): treme e mostra a ampulheta, volta amanhã. */
  ping?: number | null;
}> = ({ bau, onOpen, className = '', testId = 'dock-chest', ping = null }) => {
  const aberto = bau.reason === 'already';
  const [pingVivo, setPingVivo] = useState<number | null>(null);
  useEffect(() => {
    if (ping == null) return undefined;
    setPingVivo(ping);
    const id = window.setTimeout(() => setPingVivo(null), PING_MS);
    return () => window.clearTimeout(id);
  }, [ping]);
  const label = aberto
    ? 'Baú do Dia: aberto hoje'
    : bau.ok
      ? 'Baú do Dia: pronto para abrir'
      : `Baú do Dia: ${bau.locks.map((l) => `${BAU_ROTULO[l.id]} ${l.done} de ${l.need}`).join(', ')}`;
  return (
    <button
      type="button"
      className={`hk-tile mn-minibau ${bau.ok ? 'is-ready' : aberto ? 'is-done' : 'is-wait'}${pingVivo != null ? ' is-ping' : ''} ${className}`}
      onClick={onOpen}
      aria-label={label}
      title={label}
      data-testid={testId}
    >
      <img key={pingVivo ?? 'parado'} src={aberto ? CHEST_DAILY_OPEN : CHEST_DAILY} alt="" className="hk-ico" draggable={false} />
      {pingVivo != null && <img key={`amp-${pingVivo}`} src={AMPULHETA} alt="" className="mn-minibau-amp" draggable={false} data-testid="chest-ping" />}
      {!aberto && (
        <span className="mn-minibau-barras" aria-hidden>
          {BAU_CADEADOS.map((c) => {
            const l = bau.locks.find((x) => x.id === c.id);
            const pct = !l || l.need === 0 ? 100 : Math.round((l.done / l.need) * 100);
            return (
              <span key={c.id} className={`mn-minibau-barra is-${c.id}${pct >= 100 ? ' is-cheia' : ''}`}>
                <b style={{ width: `${pct}%` }} />
              </span>
            );
          })}
        </span>
      )}
    </button>
  );
};

export default MiniBau;
