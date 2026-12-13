// ========================================
// Arena de Inglês: tabelas de recompensa (seção 6 da especificação)
// Módulo puro. Materiais 0-3 por contrato; XP/gold por material quando não é refazimento;
// todo contrato terminado paga ao menos MIN_XP.
// ========================================

import type { ContractType, MaterialCount } from '../types/english';

export const MAX_MATERIAL = 3;
export const MIN_XP = 5;
/** Comerciante: teto de material quando o texto completo foi mostrado */
export const MERCHANT_TEXT_SHOWN_CAP: MaterialCount = 2;
/** Ferraria (6 itens): acertos para 3 e para 2 materiais; abaixo disso 0 */
export const FORGE_THRESHOLDS = { three: 5, two: 3 };

/** XP por material 0..3 (índice = material) */
export const XP_BY_MATERIAL: Record<ContractType, [number, number, number, number]> = {
  merchant: [MIN_XP, 8, 12, 16],
  letter: [MIN_XP, 8, 12, 16],
  forge: [MIN_XP, 8, 12, 16],
  note: [MIN_XP, 10, 15, 20],
  dilema: [MIN_XP, 8, 12, 16],
};

/** Gold por material 0..3 (índice = material) */
// metade desde 18/09 (decisão do pai): gold é escolha, não salário.
// Comerciante e Carta sem gold desde 11/12/2026 (pai): dão material e XP; o gold das vagas foi para o Baú do Dia.
export const GOLD_BY_MATERIAL: Record<ContractType, [number, number, number, number]> = {
  merchant: [0, 0, 0, 0],
  letter: [0, 0, 0, 0],
  forge: [0, 2, 2, 3],
  note: [0, 2, 3, 4],
  // Dilema do Sábio (12/12/2026): como a Carta, material e XP sem gold
  dilema: [0, 0, 0, 0],
};

/** XP por nível de construção: construir não paga XP (só a construção) */
export const BUILD_XP: [number, number, number] = [0, 0, 0];

const clampMaterial = (n: number): MaterialCount => Math.max(0, Math.min(MAX_MATERIAL, Math.floor(n))) as MaterialCount;

/** 3 = todos os passos; 2 = errou 1; 1 = acertou pelo menos 1. O texto aberto não corta. */
export function merchantMaterial(hits: number, steps: number, textShown: boolean): MaterialCount {
  void textShown;
  if (steps <= 0) return 0;
  if (hits >= steps) return 3;
  if (hits === steps - 1) return 2;
  if (hits >= 1) return 1;
  return 0;
}

/**
 * Carta: 3/2/1/0 por acertos em `total` perguntas (3, ou 2 quando a validação descartou uma).
 * evidenceOk = false só quando a decisão foi acertada sem localizar a evidência: vale meio acerto.
 */
export function letterMaterial(hits: number, evidenceOk: boolean, total = 3): MaterialCount {
  if (total <= 0) return 0;
  const points = Math.max(0, hits - (evidenceOk ? 0 : 0.5));
  return clampMaterial((points * MAX_MATERIAL) / total);
}

/** Recado: ferro/gold só se o pedido entrou no quadro (nota 2 ou 3). Errar o pedido (0/1) = só XP. */
export function noteMaterial(score: number): MaterialCount {
  if (score >= 3) return 3;
  if (score === 2) return 2;
  return 0;
}

/** Se o Olheiro já ajudou na falta, o teto é o mesmo do texto mostrado no Comerciante. */
export function noteHelpedMaterial(score: number, helped: boolean): MaterialCount {
  const m = noteMaterial(score);
  if (!helped) return m;
  return Math.min(m, MERCHANT_TEXT_SHOWN_CAP) as MaterialCount;
}

/** Ferraria: >= 5 acertos de primeira = 3; 3-4 = 2; senão 0 (a 2ª tentativa é treino, não conta) */
export function forgeMaterial(hits: number): MaterialCount {
  if (hits >= FORGE_THRESHOLDS.three) return 3;
  if (hits >= FORGE_THRESHOLDS.two) return 2;
  return 0;
}

export interface OutcomeParts {
  hits?: number;
  steps?: number;
  total?: number;
  textShown?: boolean;
  evidenceOk?: boolean;
  score?: number;
}

/** Despacho por tipo com as partes relevantes do resultado */
export function materialFor(type: ContractType, parts: OutcomeParts): MaterialCount {
  switch (type) {
    case 'merchant':
      return merchantMaterial(parts.hits ?? 0, parts.steps ?? parts.total ?? 0, parts.textShown ?? false);
    case 'letter':
      return letterMaterial(parts.hits ?? 0, parts.evidenceOk ?? true, parts.total ?? 3);
    case 'note':
      return noteMaterial(parts.score ?? 0);
    case 'forge':
      return forgeMaterial(parts.hits ?? 0);
    case 'dilema':
      return clampMaterial(parts.score ?? 0);
  }
}

/** XP/gold do contrato; sem vaga premiada paga só o XP mínimo de tentativa */
export function rewardFor(type: ContractType, material: number, rewarded = true): { xp: number; gold: number } {
  const m = clampMaterial(material);
  if (!rewarded) return { xp: MIN_XP, gold: 0 };
  return { xp: Math.max(MIN_XP, XP_BY_MATERIAL[type][m]), gold: GOLD_BY_MATERIAL[type][m] };
}

/** XP ao subir uma construção para o nível dado (1..3) */
export function buildXp(level: number): number {
  const i = Math.min(BUILD_XP.length, Math.max(1, Math.floor(level))) - 1;
  return BUILD_XP[i];
}

/** Fornalha n1: +1 material no primeiro contrato do dia, sem passar do teto */
export function applyFurnaceBonus(material: MaterialCount, fornalhaLevel: number, firstOfDay: boolean): MaterialCount {
  if (!firstOfDay || fornalhaLevel < 1 || material <= 0) return material;
  return clampMaterial(material + 1);
}

/**
 * Picareta forjada nos contratos da Mina (teto 3).
 * Pedra: +1 no primeiro; ferro: +1 nos dois primeiros; ouro/diamante: +1 em todo contrato com material.
 */
export function applyPickaxeBonus(material: MaterialCount, pickaxe: number, doneToday: number): MaterialCount {
  if (material <= 0 || pickaxe < 1) return material;
  let add = 0;
  if (pickaxe >= 3) add = 1;
  else if (pickaxe >= 2 && doneToday < 2) add = 1;
  else if (pickaxe >= 1 && doneToday === 0) add = 1;
  return clampMaterial(material + add);
}
