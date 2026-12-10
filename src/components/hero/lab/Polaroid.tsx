import React, { useEffect, useState } from 'react';
import { FEITO } from '../../../config/arte';
import { KIND, LAB_ART, type CaseKind } from '../../../config/inspetor';
import { shotUrl } from '../../../services/casesService';
import type { CaseStatus, VillageCase } from '../../../services/village/cases';

const ZOOM = 1.5;
/** Janela da polaroide: largura sobre altura. */
const BOX = 1.0;

/** Um eixo da foto ampliada: quanto da imagem aparece, onde ela fica e onde cai o ponto (tudo em %). */
function axis(at: number, seen: number): { size: string; pos: string; dot: number } {
  const start = Math.min(1 - seen, Math.max(0, at - seen / 2));
  return { size: `${100 / seen}%`, pos: `${seen < 1 ? (start / (1 - seen)) * 100 : 0}%`, dot: ((at - start) / seen) * 100 };
}

function useAspect(src: string | null | undefined): number {
  const [a, setA] = useState(1.6);
  useEffect(() => {
    if (!src) return undefined;
    const im = new Image();
    im.onload = () => setA(im.naturalWidth / Math.max(1, im.naturalHeight));
    im.src = src;
    return () => { im.onload = null; };
  }, [src]);
  return a;
}

/** A foto do caso: a tela dele com a lupa em cima do ponto marcado. Sem foto, o tipo do problema no lugar. */
const Polaroid: React.FC<{
  kind?: CaseKind; src?: string | null; spot?: { x: number; y: number }; label?: string; status?: CaseStatus; className?: string; tilt?: number;
}> = ({ kind, src, spot = { x: 0.5, y: 0.5 }, label, status, className = '', tilt = 0 }) => {
  const a = useAspect(src);
  const x = axis(spot.x, Math.min(1, BOX / a) / ZOOM);
  const y = axis(spot.y, Math.min(1, a / BOX) / ZOOM);
  return (
    <span className={`lb-foto ${className}`} style={{ rotate: `${tilt}deg` }}>
      <span className="lb-foto-in">
        {src ? (
          <>
            <i style={{ backgroundImage: `url("${src}")`, backgroundSize: `${x.size} ${y.size}`, backgroundPosition: `${x.pos} ${y.pos}` }} />
            <img className="lb-foto-lupa" src={`${LAB_ART}lupa.png`} alt="" draggable={false} style={{ left: `${x.dot}%`, top: `${y.dot}%` }} />
          </>
        ) : kind ? <img className="lb-foto-tipo" src={KIND[kind].icon} alt="" draggable={false} /> : null}
      </span>
      <img className="lb-foto-mold" src={`${LAB_ART}foto.png`} alt="" draggable={false} />
      {src && kind && <img className="lb-foto-selo is-tipo" src={KIND[kind].icon} alt="" draggable={false} />}
      {label && <b className="lb-foto-nome">{label}</b>}
      {(status === 'aprovado' || status === 'entrou') && <img className="lb-foto-selo is-status" src={status === 'entrou' ? `${LAB_ART}entrou.png` : FEITO} alt="" draggable={false} />}
      {status === 'pergunta' && <em className="lb-foto-fala" aria-label="Seu pai perguntou">?</em>}
    </span>
  );
};

const urls = new Map<string, string | null>();
/** Endereço da foto guardada no Storage, uma busca por caso. */
export function useShot(c: VillageCase | null): string | null {
  const path = c?.where?.shot;
  const [src, setSrc] = useState<string | null>(path ? urls.get(path) ?? null : null);
  useEffect(() => {
    setSrc(path ? urls.get(path) ?? null : null);
    if (!path || urls.has(path)) return undefined;
    let live = true;
    void shotUrl(path).then((u) => { urls.set(path, u); if (live) setSrc(u); });
    return () => { live = false; };
  }, [path]);
  return src;
}

export const CasePhoto: React.FC<{ c: VillageCase; tilt?: number; className?: string }> = ({ c, tilt, className }) => {
  const src = useShot(c);
  return <Polaroid kind={c.kind} src={src} spot={c.where} status={c.status} tilt={tilt} className={className} label={c.where?.place ?? KIND[c.kind].label} />;
};

export default Polaroid;
