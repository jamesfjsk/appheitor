import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { COSMETICS, COSMETIC_ICON, ISO_NPC, cosmeticHasSprite } from '../../../config/village';
import { ownsPiece, resolveLook } from '../../../config/doll';
import { ITEMS, RARITY, itemState } from '../../../config/items';
import { canBuy, costOf, isForSale, isShopOpen, missingFor } from '../../../services/village/shop';
import { referenceIncome } from '../../../services/village/income';
import { listGoldTransactions } from '../../../services/goldTx';
import { useVillage } from '../../../contexts/VillageContext';
import { useData } from '../../../contexts/DataContext';
import { useSound } from '../../../contexts/SoundContext';
import { useModules } from '../../../hooks/useModules';
import { useAuth } from '../../../contexts/AuthContext';
import { buyMaterials } from '../../../services/villageService';
import { claimKey, hasClaim } from '../../../services/village/claims';
import { getTodayBrazil } from '../../../utils/clock';
import { MATERIAL_ICONS, MATERIAL_LABELS } from '../../../config/englishBase';
import type { Material } from '../../../types/english';
import { calculateLevelSystem } from '../../../utils/levelSystem';
import ItemSlot from './ItemSlot';
import ItemCard from './ItemCard';
import CostLine from './CostLine';
import RewardsPanel from '../RewardsPanel';
import IconTabs from '../../hud/IconTabs';
import { DIAMANTE } from '../../../config/arte';
import { isNatal, natalArt, NATAL_ITENS } from '../../../config/natal';

const COMERCIANTE = ISO_NPC.comerciante;
/** Prateleiras por figura (regra do pai: pouco texto). */
const FILTERS = [
  { id: 'natal', label: 'Natal, só até 31/12', icon: natalArt('presentes') },
  { id: 'all', label: 'Tudo', icon: '/assets/village/items/mochila.png' },
  { id: 'top', label: 'Roupas', icon: COSMETIC_ICON.top_ferro },
  { id: 'bottom', label: 'Calças', icon: COSMETIC_ICON.bottom_jeans },
  { id: 'shoes', label: 'Calçados', icon: COSMETIC_ICON.shoes_tenis },
  { id: 'cape', label: 'Capas', icon: COSMETIC_ICON.cape_red },
  { id: 'pet', label: 'Pets', icon: COSMETIC_ICON.pet_wolf },
] as const;

const Mercado: React.FC<{
  onClose: () => void;
  onOpenRewards: () => void;
  onCreateGoal?: (title: string, gold: number, rewardId?: string) => void;
}> = ({ onClose, onCreateGoal }) => {
  const { village, settings, economy, buyCosmetic, saveCharacter, materials } = useVillage();
  const { progress } = useData();
  const { childUid } = useAuth();
  const { playClick } = useSound();
  const modules = useModules();
  const shopOpen = isShopOpen(settings, modules);
  const [picked, setPicked] = useState<'real' | 'shop' | 'merchant' | null>(null);
  const [confirmBuy, setConfirmBuy] = useState(false);
  const natal = isNatal(getTodayBrazil());
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>(natal ? 'natal' : 'all');
  const [cardId, setCardId] = useState<string | null>(null);
  const tab = picked ?? (shopOpen ? 'shop' : 'real');
  const level = calculateLevelSystem(progress.totalXP || 0).currentLevel;
  const gold = progress.availableGold || 0;
  const [r7, setR7] = useState(economy.incomeDayGold);
  useEffect(() => {
    if (!childUid) return;
    void listGoldTransactions(childUid, 200).then((txs) => {
      const week = txs.filter((t) => Date.now() - t.createdAt.getTime() < 7 * 86400000);
      setR7(referenceIncome(week, economy.incomeDayGold, { launchedOn: village.launchedOn }));
    });
  }, [childUid, economy.incomeDayGold, village.launchedOn]);
  // Loja da Vila cobra materiais da Mina e raros (08/12/2026); o gold fica para os Prêmios de verdade.
  const have = { materials, rare: village.rare };
  const totalCost = (id: string) => {
    const { cost, rare } = costOf(id);
    return Object.values(cost).reduce((a, n) => a + n, 0) + rare.esmeralda * 10 + rare.diamante * 25;
  };
  const rarityOrder = (id: string) => RARITY[ITEMS.find((i) => i.id === id)?.rarity || 'comum'].order;
  const look = resolveLook(village.character);
  const wearing = (id: string) => [look.top, look.bottom, look.shoes, village.character.cape, village.character.pet].includes(id);
  const shopItems = COSMETICS.filter((c) => cosmeticHasSprite(c.id) && isForSale(c)).filter((c) => filter === 'all' || (filter === 'natal' ? NATAL_ITENS.has(c.id) : c.slot === filter)).sort((a, b) => {
    const oa = ownsPiece(village.owned, a.id);
    const ob = ownsPiece(village.owned, b.id);
    if (oa !== ob) return oa ? 1 : -1;
    const ga = canBuy(village, have, a, level);
    const gb = canBuy(village, have, b, level);
    if (ga.ok !== gb.ok) return ga.ok ? -1 : 1;
    return rarityOrder(a.id) - rarityOrder(b.id) || totalCost(a.id) - totalCost(b.id);
  });
  // "Só se ganha": peças de marco e conquista (o raro de verdade). Antes apareciam como "Em breve", o que enganava.
  const exclusive = ITEMS.filter((i) => i.kind === 'cosmetic' && i.source === 'marco' && i.slot !== 'hat');
  const selected = shopItems.find((c) => c.id === cardId);
  // o provador abre em cima das prateleiras: tocou na peça, vê no boneco
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (cardId) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [cardId]);

  /** Veste na hora, sem passar pela Mochila. */
  const wear = (c: (typeof COSMETICS)[number]) => {
    if (c.slot !== 'top' && c.slot !== 'bottom' && c.slot !== 'shoes' && c.slot !== 'cape' && c.slot !== 'pet') return;
    void saveCharacter({ ...village.character, [c.slot]: c.id });
  };

  // decisão 42: 2 gold viram 10 de um material; até N compras por dia; nada de vender material por gold
  const buyPrice = economy.merchantBuy.gold;
  const buyQty = economy.merchantBuy.materials;
  const buyCap = economy.merchantBuy.dailyCap || 2;
  const todayKey = getTodayBrazil();
  let buysUsed = 0;
  for (let i = 1; i <= buyCap; i += 1) if (hasClaim(village, claimKey('merchant', todayKey, i))) buysUsed += 1;
  const buysLeft = Math.max(0, buyCap - buysUsed);
  const buy = async (m: Material) => {
    if (!childUid) return;
    playClick();
    try {
      const r = await buyMaterials(childUid, m, 1);
      toast.success(`+${r.qty} ${MATERIAL_LABELS[m].toLowerCase()} · -${r.gold} gold`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu certo');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 mn-veil" onClick={onClose}>
      <div className="mc-modal mc-pop mn-child-sheet rounded-lg w-full max-w-5xl text-white" onClick={(e) => e.stopPropagation()}>
        <div className="mn-wood-head flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="mc-title text-sm" title={`Você ganha cerca de ${r7} gold por dia`}>Mercado</h2>
            <IconTabs
              size="sm"
              value={tab}
              onChange={(id) => setPicked(id)}
              tabs={[
                { id: 'real', icon: '/assets/village/rewards/presente.png', label: 'Prêmios de verdade' },
                { id: 'shop', icon: '/assets/ui/hud/dock-mercado.png', label: 'Loja da Vila' },
                { id: 'merchant', icon: COMERCIANTE, label: 'Comerciante' },
              ]}
            />
          </div>
          <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" onClick={onClose} aria-label="Fechar"><X /></button>
        </div>
        <div className="mn-child-body">
        {tab === 'real' && (
          <RewardsPanel isOpen onClose={onClose} embedded onCreateGoal={onCreateGoal} />
        )}
        {tab === 'shop' && !shopOpen && (
          <div className="p-4">
            <div className="mc-paper rounded p-4 text-gray-900 flex gap-3 items-start">
              <img src={COMERCIANTE} alt="" className="w-16 h-16 mc-pixel shrink-0" draggable={false} />
              <p className="text-sm leading-relaxed">Em breve: o Comerciante está arrumando a barraca. Por enquanto, seu gold vale nos Prêmios de verdade.</p>
            </div>
          </div>
        )}
        {tab === 'shop' && shopOpen && (
          <div className="p-4 space-y-3">
            <div className="mn-wallet" aria-label="Seus materiais">
              {(['madeira', 'pedra', 'ferro', 'redstone'] as Material[]).map((m) => (
                <span key={m} className="mn-wallet-part" title={MATERIAL_LABELS[m]}>
                  <img src={MATERIAL_ICONS[m]} alt="" className="mc-pixel" draggable={false} />
                  <span className="mc-num">{materials[m] || 0}</span>
                </span>
              ))}
              <span className="mn-wallet-part" title="Esmeralda"><img src="/assets/english/ui/emerald.webp" alt="" className="mc-pixel" draggable={false} /><span className="mc-num">{village.rare.esmeralda || 0}</span></span>
              <span className="mn-wallet-part" title="Diamante"><img src={DIAMANTE} alt="" className="mc-pixel" draggable={false} /><span className="mc-num">{village.rare.diamante || 0}</span></span>
            </div>
            <p className="text-sm mc-muted">Toque numa peça para provar.</p>
            <IconTabs size="sm" value={filter} onChange={(id) => { setFilter(id); setCardId(null); }} tabs={FILTERS.filter((f) => natal || f.id !== 'natal').map((f) => ({ id: f.id, label: f.label, icon: f.icon }))} />
            {selected && (
              <div ref={cardRef}>
              <ItemCard item={ITEMS.find((i) => i.id === selected.id)!} character={village.character} gear={village.gear}>
                {!ownsPiece(village.owned, selected.id) && <div className="mt-1"><CostLine cost={selected.cost} rare={selected.rare} have={have} /></div>}
                {(() => {
                  const gate = canBuy(village, have, selected, level);
                  const miss = missingFor(have, selected);
                  return (
                    <div className="flex flex-wrap gap-2 mt-2 items-center">
                      <button
                        type="button"
                        disabled={!gate.ok}
                        className={`mc-btn min-h-[44px] px-3 ${gate.ok ? 'mc-btn-gold' : 'mc-btn-stone'}`}
                        onClick={() => { playClick(); setConfirmBuy(true); }}
                      >
                        {gate.reason === 'owned' ? (wearing(selected.id) ? 'Vestido' : 'É seu') : gate.reason === 'level' ? `Libera no nível ${gate.minLevel}` : gate.reason === 'materials' ? `Faltam ${miss.length === 1 ? `${miss[0].need} ${miss[0].key}` : 'materiais'}` : 'Comprar'}
                      </button>
                      {gate.reason === 'owned' && !wearing(selected.id) && (
                        <button type="button" data-testid="shop-wear" className="mc-btn mc-btn-gold min-h-[44px] px-3" onClick={() => { playClick(); wear(selected); }}>Vestir</button>
                      )}
                      <button type="button" className="mc-btn mc-btn-stone min-h-[44px] px-3" onClick={() => { setCardId(null); setConfirmBuy(false); }}>Fechar</button>
                    </div>
                  );
                })()}
                {confirmBuy && !ownsPiece(village.owned, selected.id) && (
                  <div className="mc-paper text-gray-900 rounded p-3 mt-2 space-y-2">
                    <p className="text-sm">Levar {selected.label}? Saem da sua mochila:</p>
                    <CostLine cost={selected.cost} rare={selected.rare} />
                    <div className="flex gap-2">
                      <button type="button" className="mc-btn mc-btn-gold min-h-[44px] px-3" onClick={() => {
                        void buyCosmetic(selected.id).then(() => {
                          setConfirmBuy(false);
                        }).catch((e) => toast.error(e instanceof Error ? e.message : 'Não deu certo'));
                      }}>Sim</button>
                      <button type="button" className="mc-btn mc-btn-stone min-h-[44px] px-3" onClick={() => setConfirmBuy(false)}>Não</button>
                    </div>
                  </div>
                )}
              </ItemCard>
              </div>
            )}
            {filter === 'natal' && (
              <div className="mn-natal-shelf" role="img" aria-label="Peças de Natal, só até 31 de dezembro">
                <img src={natalArt('treno')} alt="" className="mc-pixel" draggable={false} />
                <span>Só até <b>31/12</b></span>
                <img src={natalArt('presentes')} alt="" className="mc-pixel" draggable={false} />
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {shopItems.map((c) => {
                const item = ITEMS.find((i) => i.id === c.id);
                if (!item) return null;
                const owned = ownsPiece(village.owned, c.id);
                const equipped = wearing(c.id);
                const gate = canBuy(village, have, c, level);
                return (
                  <ItemSlot
                    key={c.id}
                    item={item}
                    selected={cardId === c.id}
                    state={itemState({ owned, equipped, isNew: (village.newItems || []).includes(c.id), minLevel: c.minLevel, level, forSale: true })}
                    onClick={() => { playClick(); setCardId(c.id); setConfirmBuy(false); }}
                    tip={{ level, have }}
                    costChip={gate.reason === 'level'
                      ? <span className="text-sm mn-tip-bad">Nível {gate.minLevel}</span>
                      : owned ? undefined : <CostLine cost={c.cost} rare={c.rare} have={have} compact />}
                  />
                );
              })}
            </div>
            {exclusive.length > 0 && (
              <div>
                <p className="mc-lbl mb-1">Só se ganha</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {exclusive.map((item) => (
                    <ItemSlot
                      key={item.id}
                      item={item}
                      state={village.owned.includes(item.id) ? 'seu' : 'em_breve'}
                      tip={{ level }}
                      costChip={village.owned.includes(item.id) ? undefined : <span className="text-sm mc-muted">{item.minLevel ? `Nível ${item.minLevel}` : 'Conquista'}</span>}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {tab === 'merchant' && (
          <div className="p-4 space-y-3">
            <img src={COMERCIANTE} alt="" className="w-16 h-16 mc-pixel" />
            <p className="text-sm">{buyPrice} gold viram {buyQty} de um material. Até {buyCap} compras por dia{buysLeft < buyCap ? ` · hoje ainda ${buysLeft}` : ''}. Redstone só na Fornalha.</p>
            {(Object.keys(MATERIAL_LABELS) as Material[]).filter((m) => m !== 'redstone').map((m) => (
              <div key={m} className="mc-row rounded p-3 flex items-center gap-3" data-testid={`merchant-${m}`}>
                <img src={MATERIAL_ICONS[m]} alt="" className="w-8 h-8 mc-pixel" />
                <span className="flex-1">{MATERIAL_LABELS[m]} · <span className="mc-num" style={{ fontSize: 12 }}>{materials[m] || 0}</span></span>
                <button
                  type="button"
                  className={`mc-btn min-h-[44px] px-3 ${gold < buyPrice || buysLeft <= 0 ? 'mc-btn-stone' : 'mc-btn-gold'}`}
                  disabled={gold < buyPrice || buysLeft <= 0}
                  onClick={() => void buy(m)}
                >
                  {buysLeft <= 0 ? 'Amanhã' : gold < buyPrice ? `Faltam ${buyPrice - gold} gold` : `Comprar ${buyQty} · ${buyPrice} gold`}
                </button>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default Mercado;
