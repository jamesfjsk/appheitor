import type { Material } from './english';
import type { GearSlot } from './village';

export type ItemKind = 'cosmetic' | 'gear' | 'material' | 'rare' | 'reward_icon' | 'milestone';
/** Cinco níveis, na convenção que criança conhece de jogo: cinza, verde, azul, roxo, laranja (08/12/2026). */
export type ItemRarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario';
export type ItemSource = 'loja' | 'oficina' | 'patente' | 'marco' | 'npc' | 'evento' | 'gratis';
export type ItemSlot =
  | 'skin'
  | 'hair'
  | 'shirt'
  | 'pants'
  | 'hat'
  | 'cape'
  | 'pet'
  | 'top'
  | 'bottom'
  | 'shoes'
  | GearSlot;

export type ItemState = 'bloqueado' | 'a_venda' | 'seu' | 'equipado' | 'novo' | 'em_breve';

export interface Item {
  id: string;
  name: string;
  kind: ItemKind;
  slot?: ItemSlot;
  icon: string;
  sprite?: string;
  rarity: ItemRarity;
  description: string;
  price?: number;
  cost?: Partial<Record<Material, number>>;
  rareCost?: { diamante?: number; esmeralda?: number };
  minLevel?: number;
  stage?: number;
  source: ItemSource;
  /** O que o item faz no jogo, uma linha por efeito (vazio = só visual). */
  stats?: string[];
  /** Como se consegue, em uma frase curta (ex.: "Prêmio do nível 30"). */
  howToGet?: string;
  qty?: number;
}

export interface ItemSlotView {
  item: Item;
  state: ItemState;
  qty?: number;
  isNew?: boolean;
}
