import React from 'react';
import type { Item } from '../../../types/items';
import type { VillageCharacter, VillageGear } from '../../../types/village';
import CharacterPreview from './CharacterPreview';

const ItemCard: React.FC<{
  item: Item;
  character: VillageCharacter;
  gear: VillageGear;
  children?: React.ReactNode;
}> = ({ item, character, gear, children }) => {
  const draft: VillageCharacter = { ...character };
  if (item.kind === 'cosmetic' && (item.slot === 'top' || item.slot === 'bottom' || item.slot === 'shoes' || item.slot === 'cape' || item.slot === 'pet')) {
    draft[item.slot] = item.id;
  }
  return (
    <div className="mc-card p-3 flex flex-col sm:flex-row gap-3 items-center sm:items-start">
      <div className="mc-slot p-1 shrink-0 flex items-end justify-center mn-try">
        <CharacterPreview character={draft} gear={gear} size={150} petApart back={item.slot === 'cape'} />
      </div>
      <div className="min-w-0 w-full flex-1">
        <p className="font-bold">{item.name}</p>
        <p className="text-xs mc-muted">{item.description}</p>
        {children}
      </div>
    </div>
  );
};

export default ItemCard;
