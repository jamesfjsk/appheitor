import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Item, ItemState } from '../../../types/items';
import type { Material } from '../../../types/english';
import type { VillageRare } from '../../../types/village';
import { RARITY, SLOT_LABEL } from '../../../config/items';
import CostLine from './CostLine';

/**
 * Status do item ao passar o mouse (ou segurar o dedo no tablet): nome na cor da raridade, raridade,
 * o que faz no jogo, como se consegue, preço com o que falta, nível exigido e estado.
 * Vai num portal: os painéis da Mochila e do Mercado cortam (overflow hidden) qualquer balão dentro deles.
 */

const STATE_TEXT: Partial<Record<ItemState, string>> = {
  equipado: 'Equipado',
  seu: 'É seu',
  novo: 'Novo · é seu',
};

export interface TipContext {
  state?: ItemState;
  level?: number;
  have?: { materials: Partial<Record<Material, number>>; rare: Partial<VillageRare> };
  /** Linha extra no fim (ex.: "Toque para ver no boneco"). */
  note?: string;
}

const ItemTooltip: React.FC<{ item: Item; anchor: DOMRect; ctx: TipContext }> = ({ item, anchor, ctx }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const gap = 8;
    let top = anchor.top - h - gap;
    if (top < 8) top = Math.min(window.innerHeight - h - 8, anchor.bottom + gap);
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, anchor.left + anchor.width / 2 - w / 2));
    setPos({ left, top });
  }, [anchor, item.id]);

  const rarity = RARITY[item.rarity] || RARITY.comum;
  const slot = item.slot ? SLOT_LABEL[item.slot] : item.kind === 'material' ? 'Material' : item.kind === 'rare' ? 'Raro' : null;
  const lockedByLevel = typeof item.minLevel === 'number' && item.minLevel > 0 && typeof ctx.level === 'number' && ctx.level < item.minLevel;
  const owned = ctx.state === 'seu' || ctx.state === 'equipado' || ctx.state === 'novo';
  const hasPrice = Boolean(
    (item.cost && Object.values(item.cost).some((n) => Number(n) > 0))
    || (item.rareCost && Object.values(item.rareCost).some((n) => Number(n) > 0))
  );
  const stats = item.stats ?? [];
  const isWearable = item.kind === 'cosmetic' || item.kind === 'gear';

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      className="mn-tip"
      style={{
        left: pos?.left ?? -9999,
        top: pos?.top ?? -9999,
        borderColor: rarity.color,
        boxShadow: `0 0 0 2px #0d0b0a, 0 0 18px ${rarity.glow}, 0 6px 0 #0d0b0a`,
      }}
    >
      <p className="mn-tip-name" style={{ color: rarity.color }}>{item.name}</p>
      <p className="mn-tip-kind">
        <span style={{ color: rarity.color }}>{rarity.label}</span>
        {slot ? <span> · {slot}</span> : null}
      </p>
      {isWearable && (
        <div className="mn-tip-sec">
          {stats.length
            ? stats.map((s) => <p key={s} className="mn-tip-stat">{s}</p>)
            : <p className="mn-tip-muted">Só visual: não muda a força.</p>}
        </div>
      )}
      {!isWearable && item.description ? <div className="mn-tip-sec"><p className="mn-tip-muted">{item.description}</p></div> : null}
      {isWearable && (
        <div className="mn-tip-sec">
          {!owned && hasPrice ? (
            <>
              <p className="mn-tip-lbl">{item.kind === 'gear' ? 'Forja com' : 'Preço'}</p>
              <CostLine cost={item.cost} rare={item.rareCost} have={ctx.have} />
            </>
          ) : null}
          {!owned && !hasPrice && item.howToGet ? <p className="mn-tip-muted">{item.howToGet}</p> : null}
          {lockedByLevel ? <p className="mn-tip-bad">Requer nível {item.minLevel} (você está no {ctx.level})</p> : null}
          {ctx.state && STATE_TEXT[ctx.state] ? <p className="mn-tip-good">{STATE_TEXT[ctx.state]}</p> : null}
        </div>
      )}
      {ctx.note ? <p className="mn-tip-note">{ctx.note}</p> : null}
    </div>,
    document.body
  );
};

export default ItemTooltip;
