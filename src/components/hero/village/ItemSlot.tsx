import React from 'react';
import type { Item, ItemState } from '../../../types/items';
import { RARITY } from '../../../config/items';
import { cosmeticSwatchHex } from '../../../config/village';
import GarmentIcon from './GarmentIcon';
import type { TipContext } from './ItemTooltip';
import { useItemTip } from './useItemTip';

const STATE_LABEL: Record<ItemState, string> = {
  bloqueado: 'Bloqueado',
  a_venda: 'À venda',
  seu: 'Seu',
  equipado: 'Equipado',
  novo: 'Novo',
  em_breve: 'Prêmio',
};

function thumb(item: Item): React.ReactNode {
  if (item.slot === 'shirt' || item.slot === 'pants') {
    return <GarmentIcon kind={item.slot} hex={cosmeticSwatchHex(item.id) || undefined} />;
  }
  if (item.slot === 'cape' && item.kind === 'cosmetic' && !item.icon.includes('milestone')) {
    return <GarmentIcon kind={item.id === 'cape_vila' ? 'scarf' : 'cape'} hex={cosmeticSwatchHex(item.id) || '#B33A2B'} />;
  }
  const hex = item.kind === 'cosmetic' && (item.slot === 'skin' || item.slot === 'hair') ? cosmeticSwatchHex(item.id) : null;
  if (hex) {
    return <span className="mn-item-swatch" style={{ background: hex }} />;
  }
  return <img src={item.icon} alt="" className="w-8 h-8 mc-pixel" draggable={false} onError={(e) => { e.currentTarget.style.opacity = '0.25'; }} />;
}

const ItemSlot: React.FC<{
  item: Item;
  state?: ItemState;
  qty?: number;
  selected?: boolean;
  onClick?: () => void;
  costChip?: React.ReactNode;
  /** Contexto do tooltip (nível, o que ele tem); sem isso o tooltip mostra só o item. */
  tip?: TipContext;
}> = ({ item, state = 'a_venda', qty, selected, onClick, costChip, tip }) => {
  const rarity = RARITY[item.rarity] || RARITY.comum;
  const t = useItemTip();
  return (
    <>
      <button
        type="button"
        className={`mc-slot mn-rare-slot p-1 w-full min-h-[88px] flex flex-col items-center justify-center gap-0.5 text-center ${selected ? 'mc-slot-selected' : ''}`}
        style={{ '--rare': rarity.color, '--rare-glow': rarity.glow } as React.CSSProperties}
        data-rarity={item.rarity}
        onClick={onClick}
        aria-label={`${item.name}, ${rarity.label}`}
        {...t.bind}
      >
        {thumb(item)}
        <span className="text-sm leading-tight truncate w-full">{item.name}</span>
        {typeof qty === 'number' && (
          <span className="mc-num text-white" style={{ fontSize: 12 }}>{qty}</span>
        )}
        {state === 'novo' && <span className="text-sm mc-warn">Novo</span>}
        {state !== 'novo' && state !== 'a_venda' && (
          <span className="text-sm mc-muted">{STATE_LABEL[state]}</span>
        )}
        {costChip}
      </button>
      {t.render(item, { state, ...tip })}
    </>
  );
};

export default ItemSlot;
