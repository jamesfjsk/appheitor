// ========================================
// Mina: o Desafio do dia. Módulo puro (o quadro e a ficha usam o mesmo).
// As vagas de XP e gold acabaram em 11/12/2026 (pai): com 4 contratos, todos pagam XP;
// o gold fica no Recado e na Ferraria, e o das vagas foi para o Baú do Dia.
// ========================================

import type { ContractType } from '../../types/english';

interface SlotPlan {
  order: string[];
  contracts: Record<string, { type: ContractType } | undefined>;
}

/** O Desafio do dia: a primeira Ferraria do plano; sem Ferraria, a primeira Carta. */
export function challengeIdOf(plan: SlotPlan): string | null {
  const firstOf = (type: ContractType) => plan.order.find((id) => plan.contracts[id]?.type === type) ?? null;
  return firstOf('forge') ?? firstOf('letter');
}
