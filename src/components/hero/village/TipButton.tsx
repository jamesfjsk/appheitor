import React from 'react';
import type { Item } from '../../../types/items';
import { RARITY } from '../../../config/items';
import type { TipContext } from './ItemTooltip';
import { useItemTip } from './useItemTip';

/** Botão com o tooltip do item e a moldura da raridade (para listas, onde hook direto no map não cabe). */
const TipButton: React.FC<{
  item?: Item | null;
  ctx?: TipContext;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  children?: React.ReactNode;
  testId?: string;
}> = ({ item, ctx, className, onClick, ariaLabel, children, testId }) => {
  const t = useItemTip();
  const rarity = item ? RARITY[item.rarity] || RARITY.comum : null;
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={onClick}
        aria-label={ariaLabel || (item ? `${item.name}, ${rarity?.label}` : undefined)}
        data-rarity={item?.rarity}
        data-testid={testId}
        style={rarity ? ({ '--rare': rarity.color, '--rare-glow': rarity.glow } as React.CSSProperties) : undefined}
        {...t.bind}
      >
        {children}
      </button>
      {t.render(item, ctx)}
    </>
  );
};

export default TipButton;
