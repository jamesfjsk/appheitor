import type { Material } from '../types/english';
import type { Item, ItemRarity, ItemSlot, ItemState } from '../types/items';
import { REWARD_ICONS } from './rewardIcons';
import {
  COSMETICS,
  COSMETIC_ICON,
  GEAR,
  GEAR_SPRITE,
  PET_SPRITE,
  SKIN_SPRITE,
  cosmeticHasSprite,
} from './village';
import { MATERIAL_ICONS, MATERIAL_LABELS } from './englishBase';
import { DIAMANTE } from './arte';
import { NATAL_ITENS } from './natal';

/** Raridade: nome, cor (moldura, nome no tooltip) e ordem. Uma tabela só para Mercado, Ferraria, Mochila e Torre. */
export const RARITY: Record<ItemRarity, { label: string; color: string; glow: string; order: number }> = {
  comum: { label: 'Comum', color: '#a8a29a', glow: 'rgba(168, 162, 154, 0)', order: 0 },
  incomum: { label: 'Incomum', color: '#5fcf4f', glow: 'rgba(95, 207, 79, 0.25)', order: 1 },
  raro: { label: 'Raro', color: '#4f9dff', glow: 'rgba(79, 157, 255, 0.3)', order: 2 },
  epico: { label: 'Épico', color: '#b46cff', glow: 'rgba(180, 108, 255, 0.35)', order: 3 },
  lendario: { label: 'Lendário', color: '#ffa424', glow: 'rgba(255, 164, 36, 0.45)', order: 4 },
};

/**
 * Raridade de cada peça, escolhida a dedo (antes era deduzida do id e a coroa comum saía igual à de marco).
 * O que não está aqui é comum (as cores iniciais de camisa, calça, pele e cabelo).
 */
const ITEM_RARITY: Record<string, ItemRarity> = {
  shirt_team: 'incomum',
  hat_cap: 'incomum',
  hair_2: 'incomum',
  hair_3: 'incomum',
  hair_4: 'incomum',
  hat_deco: 'raro',
  cape_red: 'raro',
  pet_wolf: 'raro',
  pet_cat: 'raro',
  pet_parrot: 'epico',
  cape_blue: 'epico',
  hat_crown: 'epico',
  milestone_10: 'raro',
  milestone_20: 'epico',
  milestone_30: 'epico',
  milestone_40: 'lendario',
  hat_mestre_obras: 'epico',
  cape_vila: 'epico',
  top_moletom: 'incomum',
  top_sueter: 'incomum',
  shoes_noel: 'incomum',
  bottom_noel: 'raro',
  top_noel: 'raro',
  cape_noel: 'raro',
  pet_reindeer: 'epico',
  top_time: 'incomum',
  bottom_jeans: 'incomum',
  shoes_tenis: 'incomum',
  shoes_ferro: 'epico',
  shoes_diamante: 'lendario',
  top_jaqueta: 'raro',
  bottom_cargo: 'raro',
  top_ferro: 'epico',
  bottom_ferro: 'epico',
  top_diamante: 'lendario',
  bottom_diamante: 'lendario',
  pickaxe_stone: 'incomum',
  pickaxe_iron: 'raro',
  pickaxe_gold: 'epico',
  pickaxe_diamond: 'lendario',
  boots: 'incomum',
  helmet: 'raro',
  lamp: 'raro',
  cape: 'epico',
};

const rarityOf = (id: string): ItemRarity => ITEM_RARITY[id] || 'comum';

const MARCO_LEVEL: Record<string, number> = { milestone_10: 10, milestone_20: 20, milestone_30: 30, milestone_40: 40 };

function cosmeticHowToGet(c: (typeof COSMETICS)[number]): string {
  if (c.free) return 'Peça inicial: já é sua.';
  if (MARCO_LEVEL[c.id]) return `Prêmio do nível ${MARCO_LEVEL[c.id]}. Não se compra.`;
  if (c.id === 'hat_mestre_obras') return 'Prêmio da conquista Base completa.';
  if (c.id === 'cape_vila') return 'Prêmio da conquista Todo mundo.';
  if (NATAL_ITENS.has(c.id)) return 'Só vende no Natal, até 31/12.';
  return 'Vende no Mercado.';
}

function cosmeticIcon(id: string, slot: string): string {
  if (COSMETIC_ICON[id]) return COSMETIC_ICON[id];
  if (slot === 'skin') return SKIN_SPRITE[id] || '/assets/village/char/miner-base.png';
  if (slot === 'hat') return '/assets/village/items/cap.png';
  if (slot === 'cape') return '/assets/village/items/cape.png';
  if (slot === 'pet') return PET_SPRITE[id] || '/assets/village/pets/lobo.png';
  return '/assets/village/items/mochila.png';
}

export const ITEMS: Item[] = [
  ...COSMETICS.filter((c) => cosmeticHasSprite(c.id)).map((c): Item => ({
    id: c.id,
    name: c.label,
    kind: 'cosmetic',
    slot: c.slot as ItemSlot,
    icon: cosmeticIcon(c.id, c.slot),
    rarity: rarityOf(c.id),
    description: cosmeticHowToGet(c),
    howToGet: cosmeticHowToGet(c),
    stats: [],
    cost: c.cost,
    rareCost: c.rare,
    minLevel: c.minLevel,
    source: c.free ? 'gratis' : (c.id.startsWith('milestone') || c.id === 'hat_mestre_obras' || c.id === 'cape_vila' ? 'marco' : 'loja'),
  })),
  ...GEAR.map((g): Item => ({
    id: g.id,
    name: g.label,
    kind: 'gear',
    slot: g.slot,
    icon: GEAR_SPRITE[g.id] || '/assets/village/items/pickaxe-ferro.png',
    rarity: rarityOf(g.id),
    description: g.effect,
    stats: g.slot === 'cape' ? [] : g.effect.split(' · ').map((t) => t.trim()).filter(Boolean),
    howToGet: g.id === 'lamp' ? 'Ainda não abriu na Ferraria.' : 'Forja na Ferraria.',
    cost: g.cost,
    rareCost: g.rare,
    minLevel: g.minLevel,
    source: 'oficina',
  })),
  ...(Object.keys(MATERIAL_LABELS) as Material[]).map((m): Item => ({
    id: m,
    name: MATERIAL_LABELS[m],
    kind: 'material',
    icon: MATERIAL_ICONS[m],
    rarity: m === 'redstone' ? 'incomum' : 'comum',
    description: m === 'madeira' ? 'Vem das missões da manhã.' : m === 'pedra' ? 'Vem das missões da tarde.' : m === 'ferro' ? 'Vem das missões da noite.' : 'Vem da Mina e da Queima.',
    source: 'evento',
  })),
  {
    id: 'gold',
    name: 'Gold',
    kind: 'rare',
    icon: '/assets/village/rewards/dinheiro.png',
    rarity: 'raro',
    description: 'Dinheiro dos prêmios de verdade e do Cofrinho. Roupas e pets se pagam com materiais.',
    source: 'evento',
  },
  {
    id: 'esmeralda',
    name: 'Esmeralda',
    kind: 'rare',
    icon: '/assets/english/ui/emerald.webp',
    rarity: 'epico',
    description: 'Raro de marco: prova 8/8, Baú e patentes.',
    source: 'patente',
  },
  {
    id: 'diamante',
    name: 'Diamante',
    kind: 'rare',
    icon: DIAMANTE,
    rarity: 'lendario',
    description: 'Raro de marco: patentes e Baú das tochas.',
    source: 'patente',
  },
  ...REWARD_ICONS.map((r): Item => ({
    id: `reward:${r.id}`,
    name: r.label,
    kind: 'reward_icon',
    icon: r.file,
    rarity: 'comum',
    description: 'Prêmio de verdade cadastrado pelo pai.',
    source: 'evento',
  })),
  {
    id: 'trophy_bronze',
    name: 'Troféu de bronze',
    kind: 'milestone',
    icon: '/assets/village/items/trophy_bronze.png',
    rarity: 'incomum',
    description: 'Baú das 7 tochas.',
    source: 'evento',
  },
  {
    id: 'trophy_prata',
    name: 'Troféu de prata',
    kind: 'milestone',
    icon: '/assets/village/items/trophy_prata.png',
    rarity: 'raro',
    description: 'Baú das 14 tochas.',
    source: 'evento',
  },
  {
    id: 'trophy_ouro',
    name: 'Troféu de ouro',
    kind: 'milestone',
    icon: '/assets/village/items/trophy_ouro.png',
    rarity: 'epico',
    description: 'Baú das 21 tochas.',
    source: 'evento',
  },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export function itemFrame(rarity: ItemRarity): { color: string; glow: string; label: string } {
  const r = RARITY[rarity] || RARITY.comum;
  return { color: r.color, glow: r.glow, label: r.label };
}

export function itemState(args: {
  owned: boolean;
  equipped: boolean;
  isNew: boolean;
  minLevel?: number;
  level: number;
  forSale: boolean;
}): ItemState {
  if (args.isNew) return 'novo';
  if (args.equipped) return 'equipado';
  if (args.owned) return 'seu';
  if (typeof args.minLevel === 'number' && args.level < args.minLevel) return 'bloqueado';
  if (args.forSale) return 'a_venda';
  return 'em_breve';
}

export const SLOT_LABEL: Record<ItemSlot, string> = {
  skin: 'Pele',
  hair: 'Cabelo',
  shirt: 'Camisa',
  pants: 'Calça',
  hat: 'Chapéu',
  cape: 'Capa',
  pet: 'Pet',
  top: 'Roupa',
  bottom: 'Calça',
  shoes: 'Calçado',
  pickaxe: 'Picareta',
  helmet: 'Capacete',
  boots: 'Botas',
  lamp: 'Lanterna',
};
