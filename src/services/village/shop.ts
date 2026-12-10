import type { Material } from '../../types/english';
import type { CosmeticItem, VillageDoc, VillageRare } from '../../types/village';
import { COSMETIC_BY_ID, GEAR_BY_ID } from '../../config/village';
import { ownsPiece } from '../../config/doll';
import { isNatal, NATAL_ITENS } from '../../config/natal';
import { getTodayBrazil } from '../../utils/clock';

const MATERIALS: Material[] = ['madeira', 'pedra', 'ferro', 'redstone'];

/** A loja abre pelas chaves do painel (Loja ligada + módulo shop). No localhost abre sempre, para o pai testar antes de ligar. */
export function isShopOpen(settings: { shopEnabled: boolean }, modules: { shop?: boolean }, dev = Boolean(import.meta.env?.DEV)): boolean {
  return dev || (settings.shopEnabled && modules.shop !== false);
}

/** Preço de um cosmético em materiais e raros (08/12/2026: o Mercado não cobra mais gold). */
export function costOf(item: CosmeticItem | string): { cost: Record<Material, number>; rare: VillageRare } {
  const def = typeof item === 'string' ? COSMETIC_BY_ID[item] : item;
  const cost = { madeira: 0, pedra: 0, ferro: 0, redstone: 0 } as Record<Material, number>;
  const rare: VillageRare = { diamante: 0, esmeralda: 0 };
  if (!def || def.free) return { cost, rare };
  for (const m of MATERIALS) cost[m] = Math.max(0, Math.floor(def.cost?.[m] ?? 0));
  rare.diamante = Math.max(0, Math.floor(def.rare?.diamante ?? 0));
  rare.esmeralda = Math.max(0, Math.floor(def.rare?.esmeralda ?? 0));
  return { cost, rare };
}

/** Sem lugar no boneco novo: chapéu saiu, cor de cabelo virou escolha livre, camisa e calça antigas viraram peças. */
const RETIRED_SLOTS = new Set<CosmeticItem['slot']>(['hat', 'hair', 'shirt', 'pants']);

/** Vende no Mercado: tem preço em materiais (peça de marco e inicial não vendem). */
export function isForSale(item: CosmeticItem | string, date = getTodayBrazil()): boolean {
  const def = typeof item === 'string' ? COSMETIC_BY_ID[item] : item;
  if (!def || def.free || RETIRED_SLOTS.has(def.slot)) return false;
  if (NATAL_ITENS.has(def.id) && !isNatal(date)) return false;
  const { cost, rare } = costOf(def);
  return MATERIALS.some((m) => cost[m] > 0) || rare.diamante > 0 || rare.esmeralda > 0;
}

/** O que ainda falta para comprar, por material e raro (só os que faltam, com a quantidade). */
export function missingFor(
  have: { materials: Partial<Record<Material, number>>; rare: Partial<VillageRare> },
  item: CosmeticItem | string
): Array<{ key: Material | keyof VillageRare; need: number }> {
  const { cost, rare } = costOf(item);
  const out: Array<{ key: Material | keyof VillageRare; need: number }> = [];
  for (const m of MATERIALS) {
    const gap = cost[m] - (Number(have.materials[m]) || 0);
    if (gap > 0) out.push({ key: m, need: gap });
  }
  for (const r of ['esmeralda', 'diamante'] as const) {
    const gap = rare[r] - (Number(have.rare[r]) || 0);
    if (gap > 0) out.push({ key: r, need: gap });
  }
  return out;
}

export function canBuy(
  village: Pick<VillageDoc, 'owned'>,
  have: { materials: Partial<Record<Material, number>>; rare: Partial<VillageRare> },
  item: CosmeticItem | string,
  level?: number,
  date?: string
): { ok: boolean; reason: 'ok' | 'owned' | 'materials' | 'unknown' | 'free' | 'level' | 'not_for_sale'; minLevel?: number } {
  const def = typeof item === 'string' ? COSMETIC_BY_ID[item] : item;
  if (!def) return { ok: false, reason: 'unknown' };
  if (def.free) return { ok: false, reason: 'free' };
  if (ownsPiece(village.owned, def.id)) return { ok: false, reason: 'owned' };
  if (!isForSale(def, date)) return { ok: false, reason: 'not_for_sale' };
  const need = def.minLevel ?? 0;
  if (typeof level === 'number' && level < need) return { ok: false, reason: 'level', minLevel: need };
  if (missingFor(have, def).length) return { ok: false, reason: 'materials' };
  return { ok: true, reason: 'ok' };
}

export function canCraft(
  materials: Record<Material, number>,
  rare: VillageRare,
  gearId: string,
  currentLevel = 0,
  minerLevel?: number
): { ok: boolean; reason: 'ok' | 'unknown' | 'materials' | 'rare' | 'already' | 'order' | 'level' | 'soon'; minLevel?: number } {
  const def = GEAR_BY_ID[gearId];
  if (!def) return { ok: false, reason: 'unknown' };
  if (gearId === 'lamp') return { ok: false, reason: 'soon' };
  const need = def.minLevel ?? 0;
  if (typeof minerLevel === 'number' && minerLevel < need) return { ok: false, reason: 'level', minLevel: need };
  if (def.slot === 'pickaxe') {
    if (currentLevel >= def.level) return { ok: false, reason: 'already' };
    if (currentLevel !== def.level - 1) return { ok: false, reason: 'order' };
  } else if (currentLevel >= 1) {
    return { ok: false, reason: 'already' };
  }
  for (const m of MATERIALS) {
    const qty = def.cost[m] ?? 0;
    if ((materials[m] ?? 0) < qty) return { ok: false, reason: 'materials' };
  }
  if ((rare.diamante ?? 0) < (def.rare.diamante ?? 0)) return { ok: false, reason: 'rare' };
  if ((rare.esmeralda ?? 0) < (def.rare.esmeralda ?? 0)) return { ok: false, reason: 'rare' };
  return { ok: true, reason: 'ok' };
}

export function tradePreview(
  from: Material,
  to: Material
): { ok: boolean; fromQty: number; toQty: number; from: Material; to: Material } {
  if (from === to || from === 'redstone' || to === 'redstone') return { ok: false, fromQty: 3, toQty: 1, from, to };
  return { ok: true, fromQty: 3, toQty: 1, from, to };
}
