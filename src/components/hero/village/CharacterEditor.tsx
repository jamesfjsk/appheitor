import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  COSMETICS,
  COSMETIC_ICON,
  FREE_COSMETIC_IDS,
  GEAR,
  GEAR_SPRITE,
  cosmeticHasSprite,
  cosmeticSwatchHex,
  pickaxeInfo,
  kidName,
} from '../../../config/village';
import { useVillage } from '../../../contexts/VillageContext';
import { useSound } from '../../../contexts/SoundContext';
import { useData } from '../../../contexts/DataContext';
import { calculateLevelSystem } from '../../../utils/levelSystem';
import type { PickaxeLevel, VillageCharacter, VillageGear } from '../../../types/village';
import CharacterPreview from './CharacterPreview';
import { ITEM_BY_ID } from '../../../config/items';
import type { Item } from '../../../types/items';
import TipButton from './TipButton';
import GarmentIcon from './GarmentIcon';
import { lookKey } from './drawCharacter';

export type DollSlot =
  | 'hat'
  | 'cape'
  | 'shirt'
  | 'pants'
  | 'pet'
  | 'pickaxe'
  | 'boots'
  | 'lamp';

const DOLL_SLOTS: DollSlot[] = ['hat', 'cape', 'shirt', 'pants', 'pet', 'pickaxe', 'boots', 'lamp'];
const COSMETIC_SLOTS: Array<keyof VillageCharacter> = ['shirt', 'pants', 'hat', 'cape', 'pet'];
const OPTIONAL: Array<keyof VillageCharacter> = ['hat', 'cape', 'pet'];
const PICK_WOOD = '/assets/village/items/pickaxe-madeira.png';
const BOOTS = '/assets/village/items/boots.png';
/** Capacete da mina (o amarelo do sprite base) e o de ferro da Ferraria: o slot da cabeça nunca fica vazio. */
const MINE_HELMET = '/assets/village/merchant/item-helmet.png';
const IRON_HELMET = '/assets/village/items/iron-helmet.png';

const SHORT: Record<DollSlot, string> = {
  hat: 'Cabeça',
  cape: 'Capa',
  shirt: 'Camisa',
  pants: 'Calça',
  pet: 'Pet',
  pickaxe: 'Arma',
  boots: 'Botas',
  lamp: 'Luz',
};

const GHOST: Partial<Record<DollSlot, string>> = {
  hat: '/assets/village/items/cap.png',
  cape: '/assets/village/items/cape.png',
  pet: '/assets/village/pets/lobo.png',
  pickaxe: PICK_WOOD,
  boots: BOOTS,
  lamp: '/assets/village/items/lantern.png',
};

const HINT: Record<DollSlot, string> = {
  shirt: 'A camisa do minerador.',
  pants: 'A calça.',
  hat: 'O que vai na cabeça. Sem chapéu, fica o capacete.',
  cape: 'O pano das costas. O cachecol fica no pescoço.',
  pet: 'O bicho que anda com você.',
  pickaxe: 'A picareta da mão. Quanto melhor, mais material e mais força na Mina.',
  boots: 'As botas. A Ferraria faz as novas.',
  lamp: 'A lanterna ainda não abriu.',
};

/** Peças iniciais que não estão no catálogo (sem preço nem forja), para o tooltip. */
const BASE_ITEMS: Record<string, Item> = {
  pickaxe_wood: { id: 'pickaxe_wood', name: 'Picareta de madeira', kind: 'gear', slot: 'pickaxe', icon: PICK_WOOD, rarity: 'comum', description: 'A picareta inicial.', stats: ['Picareta inicial: sem bônus'], source: 'gratis', howToGet: 'Peça inicial.' },
  boots_leather: { id: 'boots_leather', name: 'Botas de couro', kind: 'gear', slot: 'boots', icon: BOOTS, rarity: 'comum', description: 'As botas iniciais.', stats: ['Botas iniciais: sem bônus'], source: 'gratis', howToGet: 'Peça inicial.' },
  mine_helmet: { id: 'mine_helmet', name: 'Capacete da mina', kind: 'gear', slot: 'helmet', icon: MINE_HELMET, rarity: 'comum', description: 'O capacete amarelo.', stats: ['Capacete inicial: sem bônus'], source: 'gratis', howToGet: 'Peça inicial.' },
};

function ownedOf(id: string, free: boolean | undefined, owned: string[]): boolean {
  return Boolean(free) || FREE_COSMETIC_IDS.includes(id) || owned.includes(id);
}

function slotThumb(id: string, slot: DollSlot): React.ReactNode {
  if (slot === 'shirt' || slot === 'pants') {
    return <GarmentIcon kind={slot} hex={cosmeticSwatchHex(id) || undefined} />;
  }
  if (slot === 'cape') {
    return <GarmentIcon kind={id === 'cape_vila' ? 'scarf' : 'cape'} hex={cosmeticSwatchHex(id) || '#B33A2B'} />;
  }
  if (COSMETIC_ICON[id]) {
    return <img src={COSMETIC_ICON[id]} alt="" className="mn-eq-img mc-pixel" draggable={false} />;
  }
  return null;
}

function slotGhost(slot: DollSlot): React.ReactNode {
  if (slot === 'shirt' || slot === 'pants') {
    return <GarmentIcon kind={slot} ghost />;
  }
  if (slot === 'cape') {
    return <GarmentIcon kind="cape" ghost />;
  }
  if (GHOST[slot]) {
    return <img src={GHOST[slot]} alt="" className="mn-eq-ghost mc-pixel" draggable={false} />;
  }
  return null;
}

function EqSlot({
  label,
  area,
  selected,
  onClick,
  children,
  item,
}: {
  label: string;
  area: DollSlot;
  selected: boolean;
  onClick: () => void;
  children?: React.ReactNode;
  item?: Item | null;
}) {
  const empty = !children;
  return (
    <div className={`mn-eq-cell mn-eq-${area}`}>
      <TipButton
        item={empty ? null : item}
        ctx={{ state: 'equipado', note: 'Toque para trocar' }}
        className={`mn-eq mc-slot ${selected ? 'is-on' : ''} ${empty ? 'is-empty' : ''}`}
        ariaLabel={item && !empty ? `${label}: ${item.name}` : `${label}: vazio`}
        onClick={onClick}
      >
        {children || slotGhost(area)}
      </TipButton>
      <span className="mn-eq-lab">{SHORT[area]}</span>
    </div>
  );
}

const CharacterEditor: React.FC<{
  onClose: () => void;
  onBuy: () => void;
  onForge?: () => void;
  embedded?: boolean;
  startSlot?: DollSlot;
}> = ({ onClose, onBuy, onForge, embedded, startSlot = 'shirt' }) => {
  const { village, saveCharacter } = useVillage();
  const { progress } = useData();
  const { playClick } = useSound();
  const levelSys = calculateLevelSystem(progress.totalXP || 0);
  const level = levelSys.currentLevel;
  const [tab, setTab] = useState<DollSlot>(DOLL_SLOTS.includes(startSlot) ? startSlot : 'shirt');
  const [draft, setDraft] = useState<VillageCharacter>(village.character);
  const [lookGear, setLookGear] = useState<VillageGear>(village.gear);
  /** Aviso da tela: aparece na linha de dica, no lugar dos toasts que empilhavam a cada toque. */
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setLookGear((prev) => ({
      ...village.gear,
      pickaxe: prev.pickaxe > village.gear.pickaxe ? prev.pickaxe : village.gear.pickaxe,
    }));
  }, [village.gear.pickaxe, village.gear.boots, village.gear.helmet, village.gear.lamp, village.gear.cape]);

  // Inventário mostra só o que ele TEM (pedido do pai, 08/12/2026). O que falta mora no Mercado
  // (cosméticos) e na Ferraria (picaretas, botas, lanterna), com prévia lá.
  const tabCosmetics = useMemo(
    () => COSMETICS.filter((c) => c.slot === tab && cosmeticHasSprite(c.id)),
    [tab]
  );
  const cosmetics = useMemo(
    () => tabCosmetics.filter((c) => ownedOf(c.id, c.free, village.owned)),
    [tabCosmetics, village.owned]
  );
  const gearItems = useMemo(
    () => (tab === 'pickaxe' || tab === 'boots' || tab === 'lamp'
      ? GEAR.filter((g) => g.slot === tab).filter((g) => (g.slot === 'pickaxe' ? village.gear.pickaxe >= g.level : village.gear[g.slot] >= 1))
      : []),
    [tab, village.gear]
  );

  const lockedOnTab = tabCosmetics.some((c) => !ownedOf(c.id, c.free, village.owned));
  const emptyOnTab = cosmetics.length === 0 && gearItems.length === 0 && (tab === 'pet' || tab === 'cape' || tab === 'lamp');
  const currentName = (() => {
    if (tab === 'pickaxe') return pickaxeInfo(lookGear.pickaxe).label;
    if (tab === 'boots') return village.gear.boots >= 1 ? 'Botas' : 'Botas de couro';
    if (tab === 'lamp') return village.gear.lamp >= 1 ? 'Lanterna' : 'Vazio';
    const id = draft[tab as keyof VillageCharacter];
    if (!id && tab === 'hat') return village.gear.helmet >= 1 ? 'Capacete de ferro' : 'Capacete da mina';
    if (!id) return 'Nenhum';
    return COSMETICS.find((c) => c.id === id)?.label || String(id);
  })();
  const pickCosmetic = (id: string | null) => {
    playClick();
    setDraft({ ...draft, [tab]: id });
    setNotice(null);
  };

  /** Picareta: a melhor forjada fica na mão; tocar numa anterior é só para ver no boneco. */
  const pickGear = (id: string) => {
    playClick();
    if (id === 'pickaxe_wood' || GEAR.find((x) => x.id === id)?.slot === 'pickaxe') {
      const lv = id === 'pickaxe_wood' ? 0 : (GEAR.find((x) => x.id === id)?.level as PickaxeLevel);
      setLookGear({ ...village.gear, pickaxe: lv });
      setNotice(lv === village.gear.pickaxe ? 'Essa é a que está na mão.' : 'Só para ver: a melhor picareta que você forjou fica na mão.');
      return;
    }
    setNotice('Já está equipado.');
  };

  const ownedDraft = (): VillageCharacter => {
    const next = { ...draft };
    COSMETIC_SLOTS.forEach((slot) => {
      const id = next[slot];
      if (!id) return;
      const item = COSMETICS.find((c) => c.id === id);
      if (!item || ownedOf(id, item.free, village.owned)) return;
      if (slot === 'hat' || slot === 'cape' || slot === 'pet') {
        next[slot] = null;
        return;
      }
      const fallback = village.character[slot];
      if (fallback) next[slot] = fallback;
    });
    return next;
  };

  const save = () => {
    playClick();
    const next = ownedDraft();
    if (lookKey(next) === lookKey(village.character)) return;
    void saveCharacter(next);
    setDraft(next);
    setNotice('Visual salvo.');
    if (!embedded) onClose();
  };

  const itemOf = (id: string | null | undefined): Item | null => (id ? ITEM_BY_ID[id] || BASE_ITEMS[id] || null : null);
  const pickItemOf = (lv: number): Item | null => (lv <= 0 ? BASE_ITEMS.pickaxe_wood : itemOf(GEAR.find((g) => g.slot === 'pickaxe' && g.level === lv)?.id));
  const dollItem: Record<DollSlot, Item | null> = {
    hat: draft.hat ? itemOf(draft.hat) : village.gear.helmet >= 1 ? itemOf('helmet') : BASE_ITEMS.mine_helmet,
    cape: itemOf(draft.cape),
    shirt: itemOf(draft.shirt),
    pants: itemOf(draft.pants),
    pet: itemOf(draft.pet),
    pickaxe: pickItemOf(lookGear.pickaxe),
    boots: village.gear.boots >= 1 ? itemOf('boots') : BASE_ITEMS.boots_leather,
    lamp: village.gear.lamp >= 1 ? itemOf('lamp') : null,
  };
  const tipCtx = (owned: boolean, on: boolean) => ({ state: on ? ('equipado' as const) : owned ? ('seu' as const) : undefined, level, note: on ? undefined : 'Toque para vestir' });

  const go = (slot: DollSlot) => {
    playClick();
    setTab(slot);
    setNotice(null);
  };

  const pickaxeSprite = pickaxeInfo(lookGear.pickaxe).sprite;

  // O que o salvar grava de fato: só peças que já são dele (proteção; o inventário só lista as dele).
  const savable = lookKey(ownedDraft()) !== lookKey(village.character);
  const previewAny = lookGear.pickaxe !== village.gear.pickaxe;

  const inner = (
    <div className="mn-ficha">
      <div className="mn-doll-wrap">
        <div className="mn-ficha-head">
          <p className="mn-panel-k">Equipado</p>
          <p className="mn-ficha-item">{kidName(village.characterName)}</p>
        </div>
        <div className="mn-doll">
          <EqSlot area="cape" item={dollItem.cape} label="Capa" selected={tab === 'cape'} onClick={() => go('cape')}>
            {draft.cape ? slotThumb(draft.cape, 'cape') : null}
          </EqSlot>
          <EqSlot area="hat" item={dollItem.hat} label="Cabeça" selected={tab === 'hat'} onClick={() => go('hat')}>
            {draft.hat
              ? slotThumb(draft.hat, 'hat')
              : <img src={village.gear.helmet >= 1 ? IRON_HELMET : MINE_HELMET} alt="" className="mn-eq-img mc-pixel" draggable={false} />}
          </EqSlot>
          <EqSlot area="pickaxe" item={dollItem.pickaxe} label="Picareta" selected={tab === 'pickaxe'} onClick={() => go('pickaxe')}>
            <img src={pickaxeSprite} alt="" className="mn-eq-img mc-pixel" draggable={false} />
          </EqSlot>
          <EqSlot area="shirt" item={dollItem.shirt} label="Camisa" selected={tab === 'shirt'} onClick={() => go('shirt')}>
            {slotThumb(draft.shirt, 'shirt')}
          </EqSlot>
          <div className={`mn-doll-body mn-look-stage ${previewAny ? 'is-prev' : ''}`}>
            {/* 128 = 64 × 2: escala inteira, o pixel do boneco e o do pet saem iguais */}
            <CharacterPreview character={draft} gear={lookGear} size={128} petApart />
            {previewAny ? <span className="mn-look-prev">Prévia</span> : null}
          </div>
          <EqSlot area="lamp" item={dollItem.lamp} label="Lanterna" selected={tab === 'lamp'} onClick={() => go('lamp')}>
            {village.gear.lamp >= 1 ? <img src={GEAR_SPRITE.lamp} alt="" className="mn-eq-img mc-pixel" draggable={false} /> : null}
          </EqSlot>
          <EqSlot area="pants" item={dollItem.pants} label="Calça" selected={tab === 'pants'} onClick={() => go('pants')}>
            {slotThumb(draft.pants, 'pants')}
          </EqSlot>
          <EqSlot area="boots" item={dollItem.boots} label="Botas" selected={tab === 'boots'} onClick={() => go('boots')}>
            <img src={BOOTS} alt="" className="mn-eq-img mc-pixel" draggable={false} />
          </EqSlot>
          <EqSlot area="pet" item={dollItem.pet} label="Pet" selected={tab === 'pet'} onClick={() => go('pet')}>
            {draft.pet ? slotThumb(draft.pet, 'pet') : null}
          </EqSlot>
        </div>
        <div className="mn-doll-plate">
          <p className="mn-doll-rank">Nível {level} · {levelSys.levelTitle}</p>
          <div className="mc-bar mn-doll-bar" aria-hidden="true">
            <div className="mc-bar-fill is-gold" style={{ width: `${Math.round(levelSys.progressPercentage)}%` }} />
          </div>
          <p className="mn-doll-xpnum">
            {levelSys.isMaxLevel
              ? 'Nível máximo'
              : `${levelSys.currentXP - levelSys.xpForCurrentLevel} / ${levelSys.xpForNextLevel - levelSys.xpForCurrentLevel} XP · faltam ${levelSys.xpNeededForNext}`}
          </p>
        </div>
      </div>

      <div className="mn-ficha-inv">
        <div className="mn-ficha-head">
          <p className="mn-panel-k">{SHORT[tab]}</p>
          <p className="mn-ficha-item">{currentName}</p>
        </div>
        <p className={`mn-look-hint ${notice ? 'is-notice' : ''}`} role="status" aria-live="polite">
          {notice || (emptyOnTab
            ? (tab === 'lamp' ? HINT.lamp : `Você ainda não tem ${tab === 'pet' ? 'pet' : 'capa'}. Tem no Mercado.`)
            : HINT[tab])}
        </p>
        <div className="mn-inv">
          {tab === 'pickaxe' && (
            <TipButton
              item={BASE_ITEMS.pickaxe_wood}
              ctx={tipCtx(true, lookGear.pickaxe === 0)}
              className={`mn-inv-slot mc-slot ${lookGear.pickaxe === 0 ? 'is-on' : ''}`}
              onClick={() => pickGear('pickaxe_wood')}
            >
              <img src={pickaxeInfo(0).sprite} alt="" className="mn-eq-img mc-pixel" draggable={false} />
            </TipButton>
          )}
          {tab === 'boots' && (
            <TipButton
              item={BASE_ITEMS.boots_leather}
              ctx={tipCtx(true, village.gear.boots === 0)}
              className={`mn-inv-slot mc-slot ${village.gear.boots === 0 ? 'is-on' : ''}`}
              onClick={() => pickGear('boots_leather')}
            >
              <img src={BOOTS} alt="" className="mn-eq-img mc-pixel" draggable={false} />
            </TipButton>
          )}
          {OPTIONAL.includes(tab as keyof VillageCharacter) && (
            <button
              type="button"
              className={`mn-inv-slot mc-slot mn-inv-none ${draft[tab as keyof VillageCharacter] == null ? 'is-on' : ''}`}
              title={tab === 'hat' ? 'Sem chapéu (fica o capacete)' : 'Nenhum'}
              aria-label={tab === 'hat' ? 'Sem chapéu' : 'Nenhum'}
              onClick={() => pickCosmetic(null)}
            >
              {tab === 'hat'
                ? <img src={village.gear.helmet >= 1 ? IRON_HELMET : MINE_HELMET} alt="" className="mn-eq-img mc-pixel" draggable={false} />
                : <span className="mn-inv-none-x" aria-hidden="true" />}
              <span className="mn-inv-tag is-plain">{tab === 'hat' ? 'Capacete' : 'Nenhum'}</span>
            </button>
          )}
          {cosmetics.map((c) => {
            const selected = draft[tab as keyof VillageCharacter] === c.id;
            return (
              <TipButton
                key={c.id}
                item={itemOf(c.id)}
                ctx={tipCtx(true, selected)}
                className={`mn-inv-slot mc-slot ${selected ? 'is-on' : ''}`}
                onClick={() => pickCosmetic(c.id)}
              >
                {slotThumb(c.id, tab)}
              </TipButton>
            );
          })}
          {gearItems.map((g) => {
            const on = g.slot === 'pickaxe' ? lookGear.pickaxe === g.level : true;
            return (
              <TipButton
                key={g.id}
                item={itemOf(g.id)}
                ctx={tipCtx(true, on)}
                className={`mn-inv-slot mc-slot ${on ? 'is-on' : ''}`}
                onClick={() => pickGear(g.id)}
              >
                <img src={GEAR_SPRITE[g.id]} alt="" className="mn-eq-img mc-pixel" draggable={false} />
              </TipButton>
            );
          })}
        </div>
        <div className="mn-look-foot">
          {!embedded && (
            <button type="button" className="mc-btn mc-btn-stone h-12 px-4 font-bold" onClick={() => { playClick(); onClose(); }}>
              Fechar
            </button>
          )}
          <button
            type="button"
            data-testid="look-save"
            disabled={!savable}
            className={`mc-btn flex-1 h-12 font-bold ${savable ? 'mc-btn-gold' : 'mc-btn-stone'}`}
            onClick={save}
          >
            {savable ? 'Salvar visual' : 'Salvo'}
          </button>
          {lockedOnTab && (
            <button type="button" className="mc-btn mc-btn-dark h-12 px-3 font-bold" onClick={() => { playClick(); onBuy(); }}>
              Mercado
            </button>
          )}
          {(tab === 'pickaxe' || tab === 'boots' || tab === 'lamp') && onForge && (
            <button type="button" className="mc-btn mc-btn-stone h-12 px-3 font-bold" onClick={() => { playClick(); onForge(); }}>
              Ferraria
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) return inner;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 mn-veil" onClick={onClose}>
      <div className="mc-modal mc-pop mn-child-sheet rounded-lg max-w-3xl w-full text-white" onClick={(e) => e.stopPropagation()}>
        <div className="mn-wood-head flex justify-between items-center shrink-0">
          <h2 className="mc-title text-sm">Personagem</h2>
          <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" onClick={onClose} aria-label="Fechar"><X /></button>
        </div>
        <div className="mn-child-body p-4">{inner}</div>
      </div>
    </div>
  );
};

export default CharacterEditor;
