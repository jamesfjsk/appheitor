import React, { useEffect, useRef } from 'react';
import { ISO_MINER, PET_SPRITE, lookBodySrc } from '../../../config/village';
import type { VillageCharacter, VillageGear } from '../../../types/village';
import { lookKey, lookOverlaySrc, paintCharacterLook } from './drawCharacter';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

interface Props {
  character: VillageCharacter;
  gear?: VillageGear;
  size?: number;
  className?: string;
  /**
   * Pet como imagem própria ao lado do boneco, na MESMA escala de texel (size / 64 por pixel).
   * Dentro do canvas ele era reduzido de 32 para 22 px e saía com outra densidade (auditoria visual 08/12/2026).
   */
  petApart?: boolean;
}

const CharacterPreview: React.FC<Props> = ({ character, gear, size = 96, className = '', petApart = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = lookKey(character, gear);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let cancelled = false;
    const petSrc = character.pet && !petApart ? PET_SPRITE[character.pet] : null;
    const overlay = lookOverlaySrc(character, gear);
    void (async () => {
      try {
        const [base, iso, pet, cape, pickaxe] = await Promise.all([
          loadImage(lookBodySrc(character)),
          loadImage(ISO_MINER),
          petSrc ? loadImage(petSrc).catch(() => null) : Promise.resolve(null),
          overlay.cape ? loadImage(overlay.cape).catch(() => null) : Promise.resolve(null),
          overlay.pickaxe ? loadImage(overlay.pickaxe).catch(() => null) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        paintCharacterLook(ctx, base, null, character, { pet, cape, pickaxe, gear, iso }, 'iso');
      } catch {
        if (!cancelled) ctx.clearRect(0, 0, 64, 64);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [character, gear, key, petApart]);

  const canvas = (
    <canvas
      ref={ref}
      width={64}
      height={64}
      className={`mc-pixel ${className}`}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      aria-label="Minerador"
    />
  );
  const petSrc = petApart && character.pet ? PET_SPRITE[character.pet] : null;
  if (!petSrc) return canvas;
  const t = size / 64;
  // Herói ocupa os texels 13..53 e pisa no 62; o pet (32 px) tem ~5 de margem e pisa no 28.
  return (
    <span className="mn-preview-pair" style={{ display: 'inline-flex', alignItems: 'flex-end' }}>
      {canvas}
      <img
        src={petSrc}
        alt=""
        className="mc-pixel"
        draggable={false}
        style={{ width: 32 * t, height: 32 * t, marginLeft: -14 * t, marginBottom: -2 * t, imageRendering: 'pixelated', position: 'relative', zIndex: 1 }}
      />
    </span>
  );
};

export default CharacterPreview;
