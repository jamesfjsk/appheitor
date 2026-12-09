import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  COSMETICS,
  COSMETIC_ICON,
  FREE_COSMETIC_IDS,
  GEAR,
  GEAR_SPRITE,
  cosmeticHasSprite,
  pickaxeInfo,
  kidName,
} from '../../../config/village';
import {
  DOLL_SEX,
  GEAR_CAPE,
  HAIR_STYLES,
  dollLookKey,
  ownsPiece,
  resolveLook,
} from '../../../config/doll';
import { useVillage } from '../../../contexts/VillageContext';
import { useSound } from '../../../contexts/SoundContext';
import { useData } from '../../../contexts/DataContext';
import { calculateLevelSystem } from '../../../utils/levelSystem';
import type { PickaxeLevel, VillageCharacter, VillageGear } from '../../../types/village';
import CharacterPreview from './CharacterPreview';
import { ITEM_BY_ID } from '../../../config/items';
import type { Item } from '../../../types/items';
import LookPicker from './LookPicker';
import TipButton from './TipButton';
import GarmentIcon from './GarmentIcon';

export type DollSlot =
  | 'look'
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'cape'
  | 'pet'
  | 'pickaxe'
  | 'boots'
  | 'lamp';

const DOLL_SLOTS: DollSlot[] = ['look', 'top', 'bottom', 'shoes', 'cape', 'pet', 'pickaxe', 'boots', 'lamp'];
/** Peças de roupa do boneco em camadas (09/12/2026). */
const WEAR: Array<'top' | 'bottom' | 'shoes'> = ['top', 'bottom', 'shoes'];
const OPTIONAL: Array<'cape' | 'pet'> = ['cape', 'pet'];
const PICK_WOOD = '/assets/village/items/pickaxe-madeira.png';
const BOOTS = '/assets/village/items/boots.png';

const SHORT: Record<DollSlot, string> = {
  look: 'Visual',
  top: 'Roupa',
  bottom: 'Calça',
  shoes: 'Calçado',
  cape: 'Capa',
  pet: 'Pet',
  pickaxe: 'Arma',
  boots: 'Botas',
  lamp: 'Luz',
};

const GHOST: Partial<Record<DollSlot, string>> = {
  cape: '/assets/village/items/cape.png',
  pet: '/assets/village/pets/lobo.png',
  pickaxe: PICK_WOOD,
  boots: BOOTS,
  lamp: '/assets/village/items/lantern.png',
};

const HINT: Record<DollSlot, string> = {
  look: 'Escolha quem você é, o cabelo e a pele.',
  top: 'A roupa de cima.',
  bottom: 'A calça.',
  shoes: 'O que vai no pé.',
  cape: 'Com capa, ela fica no lugar da mochila.',
  pet: 'O bicho que anda com você.',
  pickaxe: 'Vai nas costas. Quanto melhor, mais material e mais força na Mina.',
  boots: 'As botas da Ferraria dão XP a mais. Não mudam o desenho do pé.',
  lamp: 'A lanterna ainda não abriu.',
};

/** Peças iniciais que não estão no catálogo (sem preço nem forja), para o tooltip. */
const BASE_ITEMS: Record<string, Item> = {
  pickaxe_wood: { id: 'pickaxe_wood', name: 'Picareta de madeira', kind: 'gear', slot: 'pickaxe', icon: PICK_WOOD, rarity: 'comum', description: 'A picareta inicial.', stats: ['Picareta inicial: sem bônus'], source: 'gratis', howToGet: 'Peça inicial.' },
  boots_leather: { id: 'boots_leather', name: 'Botas de couro', kind: 'gear', slot: 'boots', icon: BOOTS, rarity: 'comum', description: 'As botas iniciais.', stats: ['Botas iniciais: sem bônus'], source: 'gratis', howToGet: 'Peça inicial.' },
};

function ownedOf(id: string, free: boolean | undefined, owned: string[]): boolean {
  return Boolean(free) || FREE_COSMETIC_IDS.includes(id) || ownsPiece(owned, id);
}

function iconOf(id: string): React.ReactNode {
  if (id === GEAR_CAPE) return <img src={GEAR_SPRITE.cape} alt="" className="mn-eq-img mc-pixel" draggable={false} />;
  if (COSMETIC_ICON[id]) {
    return <img src={COSMETIC_ICON[id]} alt="" className="mn-eq-img mc-pixel" draggable={false} />;
  }
  return null;
}

function slotGhost(slot: DollSlot): React.ReactNode {
  if (slot === 'cape') return <GarmentIcon kind="cape" ghost />;
  if (GHOST[slot]) return <img src={GHOST[slot]} alt="" className="mn-eq-ghost mc-pixel" draggable={false} />;
  return null;
}

/** Visual completo gravado: sexo, cabelo, pele e as três peças (já resolvidos), mais capa e pet. */
function fullCharacter(c: VillageCharacter): VillageCharacter {
  const look = resolveLook(c);
  return { ...c, sex: look.sex, hairStyle: look.hairStyle, hairColor: look.hairColor, skin: look.skin, top: look.top, bottom: look.bottom, shoes: look.shoes };
}

const sameLook = (a: VillageCharacter, b: VillageCharacter) =>
  dollLookKey(resolveLook(a)) === dollLookKey(resolveLook(b)) && (a.cape || null) === (b.cape || null) && (a.pet || null) === (b.pet || null);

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
        ariaLabel={item && !empty ? `${label}: ${item.name}` : label}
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
}> = ({ onClose, onBuy, onForge, embedded, startSlot = 'top' }) => {
  const { village, saveCharacter } = useVillage();
  const { progress } = useData();
  const { playClick } = useSound();
  const levelSys = calculateLevelSystem(progress.totalXP || 0);
  const level = levelSys.currentLevel;
  const [tab, setTab] = useState<DollSlot>(DOLL_SLOTS.includes(startSlot) ? startSlot : 'top');
  const [draft, setDraft] = useState<VillageCharacter>(() => fullCharacter(village.character));
  const [lookGear, setLookGear] = useState<VillageGear>(village.gear);
  /** Aviso da tela: aparece na linha de dica, no lugar dos toasts que empilhavam a cada toque. */
  const [notice, setNotice] = useState<string | null>(null);
  const look = resolveLook(draft);

  useEffect(() => {
    setLookGear((prev) => ({
      ...village.gear,
      pickaxe: prev.pickaxe > village.gear.pickaxe ? prev.pickaxe : village.gear.pickaxe,
    }));
  }, [village.gear]);

  // Inventário mostra só o que ele TEM (pedido do pai, 08/12/2026). O que falta mora no Mercado
  // (roupas, capas e pets) e na Ferraria (picaretas, botas, lanterna), com prévia lá.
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
  const gearCape = tab === 'cape' && village.gear.cape >= 1;
  const emptyOnTab = cosmetics.length === 0 && gearItems.length === 0 && !gearCape && (tab === 'pet' || tab === 'cape' || tab === 'lamp');

  const itemOf = (id: string | null | undefined): Item | null => (id ? ITEM_BY_ID[id === GEAR_CAPE ? 'cape' : id] || BASE_ITEMS[id] || null : null);
  const currentName = (() => {
    if (tab === 'look') return `${DOLL_SEX.find((s) => s.id === look.sex)?.label} · ${HAIR_STYLES[look.sex].find((h) => h.id === look.hairStyle)?.label}`;
    if (tab === 'pickaxe') return pickaxeInfo(lookGear.pickaxe).label;
    if (tab === 'boots') return village.gear.boots >= 1 ? 'Botas' : 'Botas de couro';
    if (tab === 'lamp') return village.gear.lamp >= 1 ? 'Lanterna' : 'Vazio';
    const id = tab === 'top' || tab === 'bottom' || tab === 'shoes' ? look[tab] : draft[tab];
    if (!id) return 'Nenhum';
    if (id === GEAR_CAPE) return ITEM_BY_ID.cape?.name || 'Capa';
    return COSMETICS.find((c) => c.id === id)?.label || String(id);
  })();

  const patch = (p: Partial<VillageCharacter>) => {
    playClick();
    setDraft((prev) => ({ ...prev, ...p }));
    setNotice(null);
  };
  const pickCosmetic = (id: string | null) => {
    if (tab === 'top' || tab === 'bottom' || tab === 'shoes') {
      if (id) patch({ [tab]: id });
      return;
    }
    if (tab === 'cape' || tab === 'pet') patch({ [tab]: id });
  };
  /** Picareta: a melhor forjada anda nas costas; tocar numa anterior é só para ver no boneco. */
  const pickGear = (id: string) => {
    playClick();
    if (id === 'pickaxe_wood' || GEAR.find((x) => x.id === id)?.slot === 'pickaxe') {
      const lv = id === 'pickaxe_wood' ? 0 : (GEAR.find((x) => x.id === id)?.level as PickaxeLevel);
      setLookGear({ ...village.gear, pickaxe: lv });
      setNotice(lv === village.gear.pickaxe ? 'Essa é a que anda com você.' : 'Só para ver: a melhor que você forjou é a que anda com você.');
      return;
    }
    setNotice('Já está equipado.');
  };

  /** Só grava peça que já é dele (proteção; o inventário só lista as dele). */
  const ownedDraft = (): VillageCharacter => {
    const next = fullCharacter(draft);
    const saved = fullCharacter(village.character);
    for (const slot of WEAR) {
      const id = next[slot];
      if (id && !ownedOf(id, COSMETICS.find((c) => c.id === id)?.free, village.owned)) next[slot] = saved[slot];
    }
    for (const slot of OPTIONAL) {
      const id = next[slot];
      if (id === GEAR_CAPE && village.gear.cape >= 1) continue;
      if (id && !ownedOf(id, COSMETICS.find((c) => c.id === id)?.free, village.owned)) next[slot] = null;
    }
    return next;
  };

  const savable = !sameLook(ownedDraft(), village.character)
    || (village.character.sex === undefined && village.character.hairStyle === undefined && village.character.top === undefined);

  const save = () => {
    playClick();
    const next = ownedDraft();
    if (!savable) return;
    void saveCharacter(next);
    setDraft(next);
    setNotice('Visual salvo.');
    if (!embedded) onClose();
  };

  const pickItemOf = (lv: number): Item | null => (lv <= 0 ? BASE_ITEMS.pickaxe_wood : itemOf(GEAR.find((g) => g.slot === 'pickaxe' && g.level === lv)?.id));
  const dollItem: Record<DollSlot, Item | null> = {
    look: null,
    top: itemOf(look.top),
    bottom: itemOf(look.bottom),
    shoes: itemOf(look.shoes),
    cape: itemOf(draft.cape),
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
            {draft.cape ? iconOf(draft.cape) : null}
          </EqSlot>
          <EqSlot area="look" item={null} label="Visual" selected={tab === 'look'} onClick={() => go('look')}>
            <CharacterPreview character={draft} size={48} portrait />
          </EqSlot>
          <EqSlot area="pickaxe" item={dollItem.pickaxe} label="Picareta" selected={tab === 'pickaxe'} onClick={() => go('pickaxe')}>
            <img src={pickaxeSprite} alt="" className="mn-eq-img mc-pixel" draggable={false} />
          </EqSlot>
          <EqSlot area="top" item={dollItem.top} label="Roupa" selected={tab === 'top'} onClick={() => go('top')}>
            {iconOf(look.top)}
          </EqSlot>
          <div className={`mn-doll-body mn-look-stage ${previewAny ? 'is-prev' : ''}`}>
            <CharacterPreview character={draft} gear={lookGear} size={200} petApart back={tab === 'cape' || tab === 'pickaxe'} />
            {previewAny ? <span className="mn-look-prev">Prévia</span> : null}
          </div>
          <EqSlot area="lamp" item={dollItem.lamp} label="Lanterna" selected={tab === 'lamp'} onClick={() => go('lamp')}>
            {village.gear.lamp >= 1 ? <img src={GEAR_SPRITE.lamp} alt="" className="mn-eq-img mc-pixel" draggable={false} /> : null}
          </EqSlot>
          <EqSlot area="bottom" item={dollItem.bottom} label="Calça" selected={tab === 'bottom'} onClick={() => go('bottom')}>
            {iconOf(look.bottom)}
          </EqSlot>
          <EqSlot area="boots" item={dollItem.boots} label="Botas" selected={tab === 'boots'} onClick={() => go('boots')}>
            <img src={BOOTS} alt="" className="mn-eq-img mc-pixel" draggable={false} />
          </EqSlot>
          <EqSlot area="pet" item={dollItem.pet} label="Pet" selected={tab === 'pet'} onClick={() => go('pet')}>
            {draft.pet ? iconOf(draft.pet) : null}
          </EqSlot>
          <EqSlot area="shoes" item={dollItem.shoes} label="Calçado" selected={tab === 'shoes'} onClick={() => go('shoes')}>
            {iconOf(look.shoes)}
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
        {tab === 'look' ? <LookPicker character={draft} onChange={patch} /> : (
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
            {(tab === 'cape' || tab === 'pet') && (
              <button
                type="button"
                className={`mn-inv-slot mc-slot mn-inv-none ${draft[tab] == null ? 'is-on' : ''}`}
                title="Nenhum"
                aria-label="Nenhum"
                onClick={() => pickCosmetic(null)}
              >
                <span className="mn-inv-none-x" aria-hidden="true" />
                <span className="mn-inv-tag is-plain">Nenhum</span>
              </button>
            )}
            {cosmetics.map((c) => {
              const current = tab === 'top' || tab === 'bottom' || tab === 'shoes' ? look[tab] : tab === 'cape' || tab === 'pet' ? draft[tab] : null;
              const selected = current === c.id;
              return (
                <TipButton
                  key={c.id}
                  item={itemOf(c.id)}
                  ctx={tipCtx(true, selected)}
                  className={`mn-inv-slot mc-slot ${selected ? 'is-on' : ''}`}
                  onClick={() => pickCosmetic(c.id)}
                >
                  {iconOf(c.id)}
                </TipButton>
              );
            })}
            {gearCape && (
              <TipButton
                item={itemOf(GEAR_CAPE)}
                ctx={tipCtx(true, draft.cape === GEAR_CAPE)}
                className={`mn-inv-slot mc-slot ${draft.cape === GEAR_CAPE ? 'is-on' : ''}`}
                onClick={() => pickCosmetic(GEAR_CAPE)}
              >
                {iconOf(GEAR_CAPE)}
              </TipButton>
            )}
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
        )}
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
