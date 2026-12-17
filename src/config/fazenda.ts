// ========================================
// Fazenda da Vila (pai, 16/12/2026): substitui a Entrega do Comerciante.
// Mapa à parte (clareira cercada), plantas crescem ao longo do dia, inglês + contas leves.
// Economia própria em cobre; o Comerciante troca 10 cobre por 1 gold, no máximo 3 gold por dia.
// Prévia aprovada em design/fazenda-2026-12/ (momentos.html).
// ========================================

export type CropId = 'carrot' | 'tomato' | 'pumpkin';

export interface Crop {
  id: CropId;
  /** Nome em inglês, singular e plural (o que o Comerciante fala). */
  en: string;
  enPlural: string;
  pt: string;
  /** Horas de crescimento ativo (sede e bicho pausam). */
  growHours: number;
  /** Preço da semente em cobre (uma semente = um canteiro). */
  seedCost: number;
  /** Quantos frutos um canteiro dá. */
  yield: number;
  /** Venda comum no caixote, por fruto. */
  sell: number;
  /** Pedido do Comerciante em inglês, por fruto (venda comum + 50%, arredondado para cima). */
  order: number;
}

/** Preços aprovados pelo pai em 16/12/2026. */
export const CROPS: Record<CropId, Crop> = {
  carrot: { id: 'carrot', en: 'carrot', enPlural: 'carrots', pt: 'cenoura', growHours: 2, seedCost: 2, yield: 3, sell: 1, order: 2 },
  tomato: { id: 'tomato', en: 'tomato', enPlural: 'tomatoes', pt: 'tomate', growHours: 4, seedCost: 3, yield: 3, sell: 2, order: 3 },
  pumpkin: { id: 'pumpkin', en: 'pumpkin', enPlural: 'pumpkins', pt: 'abóbora', growHours: 6, seedCost: 4, yield: 2, sell: 4, order: 6 },
};
export const CROP_IDS = Object.keys(CROPS) as CropId[];

/** 10 cobre = 1 gold, na troca do fim da visita. */
export const COPPER_PER_GOLD = 10;
/** Teto de gold por dia que sai da fazenda (nível da Ferraria e do Recado). */
export const FARM_GOLD_DAY = 3;

/** Canteiros: começa com 4 e abre até 24 (dois campos, 17/12/2026), pagando material da Vila. */
export const PLOTS_START = 4;
export const PLOTS_MAX = 24;
/** Custo para abrir o canteiro de índice i (0-based), em material da Vila. */
export function plotCost(index: number): { madeira: number; pedra: number } {
  if (index < PLOTS_START) return { madeira: 0, pedra: 0 };
  if (index < 8) return { madeira: 10, pedra: 0 };
  if (index < 12) return { madeira: 10, pedra: 5 };
  // os 12 de fora (dois campos, 17/12/2026): um pouco mais caros, para a fazenda crescer aos poucos
  if (index < 18) return { madeira: 15, pedra: 5 };
  return { madeira: 20, pedra: 10 };
}

/** Sementes de boas-vindas do Comerciante (e de novo se ele ficar sem semente e sem cobre). */
export const GIFT_SEEDS: Partial<Record<CropId, number>> = { carrot: 3 };

/** Onde a planta pede água: fração do crescimento. */
export const THIRST_AT = 0.4;
/** Onde o mato ou a lagarta aparecem, quando aparecem. */
export const PEST_AT = 0.7;
/** Chance de mato ou lagarta numa plantação (sorteio fixo pela semente do canteiro). */
export const PEST_CHANCE = 0.35;
/** Chance de um corvo pousar na planta pronta (um toque espanta; só então colhe). */
export const CROW_CHANCE = 0.3;

/** Ligada no painel (módulo farm). No computador de desenvolvimento também com ?farm na URL, para testar sem mexer no painel. */
export function farmEnabled(moduleOn: boolean | undefined): boolean {
  if (moduleOn === true) return true;
  // ?farm na URL só no computador de desenvolvimento: em produção só a chave do pai liga
  if (!import.meta.env?.DEV) return false;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('farm') !== null; } catch { return false; }
}

/** Números em inglês que o Comerciante usa. */
export const EN_NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
