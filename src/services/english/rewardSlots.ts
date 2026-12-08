// ========================================
// Mina: quem recebe XP e gold no dia. Módulo puro (o quadro e a conclusão usam o mesmo).
// Decisão do pai em 08/12/2026: o contrato mais difícil do dia (o Desafio) sempre paga,
// para não valer a pena guardar as vagas para o Comerciante, que é o mais fácil.
// ========================================

import type { ContractType } from '../../types/english';
import { REWARDED_OTHER_SLOTS } from '../../config/englishRewards';

interface SlotPlan {
  order: string[];
  contracts: Record<string, { type: ContractType } | undefined>;
  rewardedIds: string[];
}

/** O Desafio do dia: a primeira Ferraria do plano; sem Ferraria, a primeira Carta. */
export function challengeIdOf(plan: Pick<SlotPlan, 'order' | 'contracts'>): string | null {
  const firstOf = (type: ContractType) => plan.order.find((id) => plan.contracts[id]?.type === type) ?? null;
  return firstOf('forge') ?? firstOf('letter');
}

/** Vagas comuns já usadas: não contam o Recado nem o Desafio. */
export function sharedSlotsUsed(plan: SlotPlan): number {
  const challenge = challengeIdOf(plan);
  return plan.rewardedIds.filter((id) => id !== challenge && plan.contracts[id]?.type !== 'note').length;
}

export function sharedSlotsLeft(plan: SlotPlan): number {
  return Math.max(0, REWARDED_OTHER_SLOTS - sharedSlotsUsed(plan));
}

/** Este contrato ainda tem vaga? Recado e Desafio sempre têm. */
export function slotFreeFor(plan: SlotPlan, contractId: string): boolean {
  if (plan.contracts[contractId]?.type === 'note') return true;
  if (contractId === challengeIdOf(plan)) return true;
  return sharedSlotsUsed(plan) < REWARDED_OTHER_SLOTS;
}
