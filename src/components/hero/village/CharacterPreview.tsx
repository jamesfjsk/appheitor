import React, { useEffect, useRef } from 'react';
import { PET_SPRITE } from '../../../config/village';
import { DOLL_FOOT_Y, dollLookKey, resolveLook } from '../../../config/doll';
import type { VillageCharacter, VillageGear } from '../../../types/village';
import { COL_REST, drawDoll, loadDoll } from './paperDoll';

interface Props {
  character: VillageCharacter;
  /** Picareta e lanterna da Ferraria (sem isto aparece a picareta de madeira). */
  gear?: VillageGear;
  size?: number;
  className?: string;
  /** Pet como imagem própria ao lado do boneco, na mesma escala de pixel do boneco. */
  petApart?: boolean;
  /** De costas (capa, mochila e picareta). */
  back?: boolean;
  /** Só a pessoa e a roupa, sem nada nas costas (miniaturas). */
  bare?: boolean;
  /** Só o rosto e o cabelo (avatar e botão Visual). */
  portrait?: boolean;
}

/** Quadro quadrado com o boneco de frente no meio, com folga para cabelo alto e picareta. */
const BOX = 100;
const FOOT = 96;
/** Retrato: quadro de 56 px com a cabeça no meio (o pé fica fora). */
const FACE = 56;
const FACE_FOOT = 88;

const CharacterPreview: React.FC<Props> = ({ character, gear, size = 96, className = '', petApart = false, back = false, bare = false, portrait = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const full = resolveLook(character, gear);
  const look = bare || portrait ? { ...full, back: '', pick: -1, lamp: false } : full;
  const key = dollLookKey(look);

  const box = portrait ? FACE : BOX;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    let cancelled = false;
    void loadDoll(look)
      .then((model) => {
        if (cancelled) return;
        ctx.clearRect(0, 0, box, box);
        drawDoll(ctx, model, back ? 'north' : 'south', COL_REST, box / 2, portrait ? FACE_FOOT : FOOT, 1, DOLL_FOOT_Y);
      })
      .catch(() => {
        if (!cancelled) ctx.clearRect(0, 0, box, box);
      });
    return () => {
      cancelled = true;
    };
    // a chave resume o visual inteiro
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, back, portrait]);

  const canvas = (
    <canvas
      ref={ref}
      width={box}
      height={box}
      className={`mc-pixel ${className}`}
      style={{ width: size, height: size, imageRendering: size < box ? 'auto' : 'pixelated' }}
      aria-label="Personagem"
    />
  );
  // miniaturas pequenas (topo, cartões) mostram só o boneco; o pet vai ao lado quando há espaço
  const petSrc = petApart && character.pet ? PET_SPRITE[character.pet] : null;
  if (!petSrc) return canvas;
  const t = size / BOX;
  return (
    <span className="mn-preview-pair" style={{ display: 'inline-flex', alignItems: 'flex-end' }}>
      {canvas}
      <img
        src={petSrc}
        alt=""
        className="mc-pixel"
        draggable={false}
        style={{ width: 32 * t, height: 32 * t, marginLeft: -16 * t, marginBottom: 0, imageRendering: 'pixelated', position: 'relative', zIndex: 1 }}
      />
    </span>
  );
};

export default CharacterPreview;
