// Saguão do Museu: a caixa do achado de hoje e as portas dos lugares. Porta aberta leva à sala das peças que ele trouxe de lá.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DOOR_NAME, HALL, type DoorId } from '../../../config/achadoArt';
import { resolveLook } from '../../../config/doll';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import type { FindPlace } from '../../../data/achados/types';
import { readMs } from '../../../services/village/tunnel';
import Corners from './Corners';
import { HallScene } from './hallScene';
import { useAchadoSfx } from './useAchadoSfx';
import { useSageVoice } from './useSageVoice';
import { useSceneKeys } from './useSceneKeys';

type Box = { x: number; y: number; w: number; h: number };
const DOORS = Object.keys(HALL.land.arches) as DoorId[];

interface Props {
  /** Lugar do achado que espera na caixa; nulo quando o de hoje já foi aberto. */
  waiting: FindPlace | null;
  /** O pai desligou o dia: não há caixa hoje. */
  off?: boolean;
  open: FindPlace[];
  onPlay: () => void;
  onRoom: (place: FindPlace) => void;
  onClose: () => void;
}

const MuseumHall: React.FC<Props> = ({ waiting, off = false, open, onPlay, onRoom, onClose }) => {
  const { village } = useVillage();
  const { isSoundEnabled } = useSound();
  const look = useMemo(() => resolveLook(village.character, village.gear), [village.character, village.gear]);
  const { sfx, unlock } = useAchadoSfx(isSoundEnabled);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HallScene | null>(null);
  const { speak, hush } = useSageVoice(isSoundEnabled, (on) => scene.current?.talk(on));
  const [ready, setReady] = useState(false);
  const [curtain, setCurtain] = useState(true);
  const [busy, setBusy] = useState(false);
  const [eye, setEye] = useState<{ x: number; y: number } | null>(null);
  const [say, setSay] = useState('');
  const [boxes, setBoxes] = useState<{ crate: Box; doors: Partial<Record<DoorId, Box>> } | null>(null);
  const fade = useRef(0);

  const measure = useCallback((): void => {
    const s = scene.current;
    if (s) setBoxes({ crate: s.crateBox(), doors: Object.fromEntries(DOORS.map((d) => [d, s.doorBox(d)])) });
  }, []);

  /** A fala fica o tempo de ler e some: o que está na tela não tampa as portas. */
  const tell = useCallback((line: string, stay = false): void => {
    window.clearTimeout(fade.current);
    setSay(line);
    void speak(line);
    if (!stay) fade.current = window.setTimeout(() => setSay(''), readMs(line) + 1400);
  }, [speak]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let alive = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = new HallScene(canvas, reduced, (c) => sfx(c), Boolean(waiting), open);
    scene.current = s;
    const ro = new ResizeObserver(() => { s.resize(); measure(); });
    ro.observe(canvas);
    void s.load(look).then(async () => {
      if (!alive) return;
      setCurtain(false);
      await s.enter();
      if (!alive) return;
      measure();
      setReady(true);
      s.beckon(Boolean(waiting));
      tell(waiting ? 'O achado de hoje chegou! Abra a caixa.' : open.length ? 'Escolha uma porta para ver suas peças.' : 'Hoje não chegou caixa.', Boolean(waiting));
    }).catch((e) => {
      console.error('Museu: não carregou a arte', e);
      if (alive) onClose();
    });
    return () => {
      alive = false;
      window.clearTimeout(fade.current);
      ro.disconnect();
      s.destroy();
      scene.current = null;
    };
    // a cena nasce uma vez; voltar ao saguão monta outra
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Um destino só: saiu enquanto a caixa abria, o jogo não abre mais. */
  const leaving = useRef(0);
  useEffect(() => () => window.clearTimeout(leaving.current), []);
  const go = (then: () => void): void => {
    if (leaving.current || !scene.current) return;
    hush();
    sfx('porta');
    setCurtain(true);
    leaving.current = window.setTimeout(then, 560);
  };
  const root = useRef<HTMLDivElement>(null);
  useSceneKeys(root, () => go(onClose));
  const touch = (f: (s: HallScene) => Promise<void>): void => {
    const s = scene.current;
    if (!s || busy || leaving.current) return;
    unlock();
    void f(s);
  };

  const crate = (): void => touch(async (s) => {
    if (!waiting) {
      sfx('toca');
      tell(off ? 'Hoje não chegou caixa.' : 'O próximo achado chega amanhã.');
      return;
    }
    setBusy(true);
    hush();
    window.clearTimeout(fade.current);
    setSay('');
    await s.unpack(waiting);
    if (leaving.current || !scene.current) return;
    setEye(s.doorEye(waiting));
    go(onPlay);
  });

  const door = (d: DoorId): void => touch(async (s) => {
    const place = open.find((p) => p === d);
    if (!place) {
      s.knock(d);
      sfx('tranca');
      tell(waiting ? 'Abra a caixa primeiro.' : 'Esta porta abre com um achado de lá.', false);
      return;
    }
    setBusy(true);
    sfx('trava');
    await s.visit(d);
    if (leaving.current || !scene.current) return;
    setEye(s.doorEye(d));
    go(() => onRoom(place));
  });

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="Museu" tabIndex={-1} className="ac ac-saguao" data-testid="museu-saguao" data-ready={ready && !busy}>
      <canvas ref={canvasRef} className="ac-canvas" />
      <Corners onExit={() => go(onClose)} exitLabel="Voltar à Vila" />
      <p className="ac-lido" aria-live="polite">{say}</p>
      {say && <p key={say} className="ac-topo">{say}</p>}
      {ready && !busy && boxes && (
        <>
          {DOORS.map((d) => {
            const b = boxes.doors[d];
            return b && (
              <button
                key={d} type="button" className="ac-toque" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} onClick={() => door(d)} data-testid={`museu-porta-${d}`}
                aria-label={open.some((p) => p === d) ? `${DOOR_NAME[d]}: ver as peças` : `${DOOR_NAME[d]}: ainda fechada`}
              />
            );
          })}
          <button type="button" className="ac-toque" style={{ left: boxes.crate.x, top: boxes.crate.y, width: boxes.crate.w, height: boxes.crate.h }} onClick={crate} aria-label={waiting ? 'Abrir a caixa do achado de hoje' : 'Caixa vazia: o próximo achado chega amanhã'} data-testid="museu-caixa" />
        </>
      )}
      <div className={`ac-pano${curtain ? ' is-fechado' : ''}`} style={eye ? { '--olho-x': `${eye.x}px`, '--olho-y': `${eye.y}px` } as React.CSSProperties : undefined} aria-hidden />
    </div>
  );
};

export default MuseumHall;
