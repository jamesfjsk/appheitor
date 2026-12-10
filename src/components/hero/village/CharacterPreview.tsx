import React, { useEffect, useRef } from 'react';
import { PET_SHEETS } from '../../../config/petMotion';
import { DOLL_FOOT_Y, dollLookKey, resolveLook } from '../../../config/doll';
import type { VillageCharacter, VillageGear } from '../../../types/village';
import { COL_REST, drawDoll, idleDollCol, loadDoll, loadImage } from './paperDoll';
import { drawPetShow } from './petDraw';

interface Props {
  character: VillageCharacter;
  /** Picareta e lanterna da Ferraria (sem isto aparece a picareta de madeira). */
  gear?: VillageGear;
  size?: number;
  className?: string;
  /** Pet ao lado do boneco, no mesmo tamanho de pixel, mostrando o que sabe fazer. */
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
/** Com pet: o boneco vai para a esquerda e o bicho fica ao lado. */
const PAIR_W = 128;
const PAIR_DOLL_X = 42;
const PAIR_PET_X = 95;
/** Retrato: quadro de 56 px com a cabeça no meio (o pé fica fora). */
const FACE = 56;
const FACE_FOOT = 88;

const CharacterPreview: React.FC<Props> = ({ character, gear, size = 96, className = '', petApart = false, back = false, bare = false, portrait = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const full = resolveLook(character, gear);
  const look = bare || portrait ? { ...full, back: '', pick: -1, lamp: false } : full;
  const key = dollLookKey(look);

  const box = portrait ? FACE : BOX;
  const petId = petApart && !portrait && !bare && character.pet && PET_SHEETS[character.pet] ? character.pet : null;
  const canvasW = petId ? PAIR_W : box;
  const canvasH = box;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let cancelled = false;
    let raf = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    void (async () => {
      try {
        const model = await loadDoll(look);
        if (cancelled) return;
        const pet = petId ? await loadImage(PET_SHEETS[petId].src).catch(() => null) : null;
        if (cancelled) return;
        const born = performance.now();
        const paint = (now: number) => {
          if (cancelled) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const foot = portrait ? FACE_FOOT : FOOT;
          drawDoll(ctx, model, back ? 'north' : 'south', petId && !back ? idleDollCol(now, reduced) : COL_REST, petId ? PAIR_DOLL_X : box / 2, foot, 1, DOLL_FOOT_Y);
          if (pet && petId) drawPetShow(ctx, pet, petId, Math.max(0, now - born), PAIR_PET_X, foot, reduced, back);
          if (pet && !back && !reduced) raf = requestAnimationFrame(paint);
        };
        paint(performance.now());
      } catch {
        if (!cancelled) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
    // a chave resume o visual inteiro
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, back, portrait, petId]);

  const wide = Boolean(petId);
  const scale = size / BOX;
  return (
    <canvas
      ref={ref}
      width={canvasW}
      height={canvasH}
      className={`mc-pixel ${className}`}
      style={wide
        ? {
          width: Math.round(canvasW * scale),
          maxWidth: '100%',
          height: 'auto',
          aspectRatio: `${canvasW} / ${canvasH}`,
          imageRendering: 'pixelated',
        }
        : { width: size, height: size, imageRendering: size < box ? 'auto' : 'pixelated' }}
      aria-label={petId ? 'Personagem e pet' : 'Personagem'}
    />
  );
};

export default CharacterPreview;
