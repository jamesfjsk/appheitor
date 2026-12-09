import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useVillage } from '../../../contexts/VillageContext';
import { useData } from '../../../contexts/DataContext';
import { ITEM_BY_ID } from '../../../config/items';
import { MATERIAL_ICONS, MATERIAL_LABELS } from '../../../config/englishBase';
import type { Material } from '../../../types/english';
import { calculateLevelSystem } from '../../../utils/levelSystem';
import { kidName } from '../../../config/village';
import CharacterPreview from './CharacterPreview';
import CharacterEditor, { type DollSlot } from './CharacterEditor';
import IconTabs from '../../hud/IconTabs';

export type PackTab = 'ficha' | 'sacola';

const BAG_SIZE = 24;

const Mochila: React.FC<{
  onClose: () => void;
  onOpenWorkshop: () => void;
  onOpenMarket: () => void;
  startTab?: PackTab;
  startSlot?: DollSlot;
}> = ({ onClose, onOpenWorkshop, onOpenMarket, startTab = 'ficha', startSlot = 'top' }) => {
  const { village, materials, seeItems } = useVillage();
  const { progress } = useData();
  const level = calculateLevelSystem(progress.totalXP || 0).currentLevel;
  const [tab, setTab] = useState<PackTab>(startTab);
  const close = () => {
    void seeItems();
    onClose();
  };

  const bag = useMemo(() => {
    const filled: Array<{ key: string; icon: string; name: string; qty: number }> = (
      Object.keys(MATERIAL_LABELS) as Material[]
    ).map((m) => ({
      key: m,
      icon: MATERIAL_ICONS[m],
      name: MATERIAL_LABELS[m],
      qty: materials[m] || 0,
    }));
    filled.push(
      { key: 'esmeralda', icon: ITEM_BY_ID.esmeralda.icon, name: 'Esmeralda', qty: village.rare.esmeralda },
      { key: 'diamante', icon: ITEM_BY_ID.diamante.icon, name: 'Diamante', qty: village.rare.diamante },
    );
    return Array.from({ length: BAG_SIZE }, (_, i) => filled[i] ?? null);
  }, [materials, village.rare]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 mn-veil" onClick={close}>
      <div className="mc-modal mc-pop mn-pack-modal mn-child-sheet rounded-lg w-full max-w-4xl text-white" onClick={(e) => e.stopPropagation()}>
        <div className="mn-wood-head flex justify-between items-center shrink-0">
          <h2 className="mc-title text-sm hk-title" title={`${kidName(village.characterName)} · Nível ${level}`}>Mochila</h2>
          <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" onClick={close} aria-label="Fechar"><X /></button>
        </div>
        <div className="mn-child-body p-4">
          <IconTabs
            size="sm"
            className="mb-3"
            value={tab}
            onChange={(id) => setTab(id)}
            tabs={[
              { id: 'ficha', icon: '', figure: <CharacterPreview character={village.character} size={44} portrait />, label: 'Ficha do minerador' },
              { id: 'sacola', icon: '/assets/ui/hud/dock-mochila.png', label: 'Sacola de materiais' },
            ]}
          />

          {tab === 'ficha' && (
            <CharacterEditor
              embedded
              startSlot={startSlot}
              onClose={close}
              onBuy={onOpenMarket}
              onForge={onOpenWorkshop}
            />
          )}

          {tab === 'sacola' && (
            <div className="mn-bag-wrap">
              <div className="mn-bag">
                {bag.map((item, i) => (
                  item ? (
                    <div key={item.key} className={`mn-bag-slot mc-slot ${item.qty <= 0 ? 'is-empty' : ''}`} title={`${item.name}: ${item.qty}`}>
                      <img src={item.icon} alt="" className="mn-eq-img mc-pixel" draggable={false} />
                      <span className="mn-bag-qty mc-num">{item.qty}</span>
                    </div>
                  ) : (
                    <div key={`empty-${i}`} className="mn-bag-slot mc-slot is-empty" />
                  )
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Mochila;
