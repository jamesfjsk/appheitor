// Sala de um lugar: as peças que ele já trouxe, nos nichos. Tocou numa, ela desce no pedestal com a placa que ele escreveu.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveLook } from '../../../config/doll';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import type { Find } from '../../../data/achados/types';
import type { MuseumEntry } from '../../../services/achado/museum';
import Corners from './Corners';
import { plaqueFit } from './plaqueFit';
import { useSceneKeys } from './useSceneKeys';
import { FindScene } from './findScene';
import { useAchadoSfx } from './useAchadoSfx';

type Box = { x: number; y: number; w: number; h: number };
const PAGE = 8;
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dayOf = (date: string): string => `${Number(date.slice(8))} de ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

const MuseumRoom: React.FC<{ pieces: Array<{ find: Find; entry: MuseumEntry }>; onBack: () => void }> = ({ pieces, onBack }) => {
  const { village } = useVillage();
  const { isSoundEnabled } = useSound();
  const look = useMemo(() => resolveLook(village.character, village.gear), [village.character, village.gear]);
  const { sfx, unlock } = useAchadoSfx(isSoundEnabled);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<FindScene | null>(null);
  const [at, setAt] = useState(0);
  const [page, setPage] = useState(0);
  const [moving, setMoving] = useState(true);
  const [curtain, setCurtain] = useState(true);
  const [place, setPlace] = useState<{ niches: Box[]; plaque: React.CSSProperties }>({ niches: [], plaque: {} });
  const pages = Math.ceil(pieces.length / PAGE);
  const shown = pieces.slice(page * PAGE, page * PAGE + PAGE);

  const measure = useCallback((): void => {
    const s = scene.current;
    if (s) setPlace({ niches: s.nicheBoxes(), plaque: s.plaqueStyle() });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let alive = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = new FindScene(canvas, pieces[0]!.find, reduced, (c) => sfx(c), true);
    s.shelf = pieces.map((p) => p.find.id);
    scene.current = s;
    const ro = new ResizeObserver(() => { s.resize(); measure(); });
    ro.observe(canvas);
    void s.load(look).then(async () => {
      if (!alive) return;
      s.shelf = s.shelf.slice(0, PAGE);
      setCurtain(false);
      void s.enter();
      await s.swap(pieces[0]!.find);
      if (alive) setMoving(false);
    }).catch((e) => {
      console.error('Museu: não carregou a sala', e);
      if (alive) onBack();
    });
    return () => {
      alive = false;
      ro.disconnect();
      s.destroy();
      scene.current = null;
    };
    // a sala nasce uma vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const show = async (i: number): Promise<void> => {
    const s = scene.current;
    if (!s || moving || i === at) return;
    unlock();
    sfx('toca');
    setMoving(true);
    setAt(i);
    await s.swap(pieces[i]!.find);
    if (scene.current) setMoving(false);
  };
  const turn = (by: number): void => {
    const next = (page + by + pages) % pages;
    unlock();
    sfx('toca');
    setPage(next);
    if (scene.current) scene.current.shelf = pieces.slice(next * PAGE, next * PAGE + PAGE).map((p) => p.find.id);
  };
  const leaving = useRef(0);
  useEffect(() => () => window.clearTimeout(leaving.current), []);
  const leave = (): void => {
    if (leaving.current) return;
    sfx('porta');
    setCurtain(true);
    leaving.current = window.setTimeout(onBack, 560);
  };
  const root = useRef<HTMLDivElement>(null);
  useSceneKeys(root, leave);

  const { find, entry } = pieces[at]!;
  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="Sala do Museu" tabIndex={-1} className="ac ac-sala" data-testid="museu-sala" data-ready={!moving}>
      <canvas ref={canvasRef} className="ac-canvas" />
      <Corners onExit={leave} exitLabel="Voltar ao saguão" />
      {shown.map((p, i) => {
        const b = place.niches[i];
        const n = page * PAGE + i;
        return b && n !== at && (
          <button key={p.find.id} type="button" className="ac-toque" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} aria-label={`Ver ${p.find.name}`} onClick={() => void show(n)} data-testid={`museu-peca-${p.find.id}`} />
        );
      })}
      {!moving && (
        <div className="ac-placar is-sala" style={place.plaque}>
          <div className="ac-bronze" key={find.id} aria-live="polite">
            <i /><i /><i /><i />
            <strong>{find.name}</strong>
            <p style={plaqueFit(entry.text)}>{entry.text}</p>
            <small>achado em {dayOf(entry.date)}</small>
          </div>
        </div>
      )}
      {pages > 1 && (
        <>
          <button type="button" className="ac-seta is-antes" aria-label="Peças anteriores" onClick={() => turn(-1)} data-testid="museu-antes"><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>
          <button type="button" className="ac-seta" aria-label="Próximas peças" onClick={() => turn(1)} data-testid="museu-depois"><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>
        </>
      )}
      <div className={`ac-pano${curtain ? ' is-fechado' : ''}`} aria-hidden />
    </div>
  );
};

export default MuseumRoom;
