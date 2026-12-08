// ========================================
// Loja de prêmios: estado de cada prêmio e a ordem da vitrine (revisão visual de 08/12/2026).
// Sem abas: a vitrine se organiza sozinha, com o que dá para pedir agora em primeiro.
// Ordem do motivo de bloqueio: pedido pendente > só pelo Cofrinho > nível > gold > missões do dia.
// (Antes o gold vinha antes do nível: a Vara de pesca, nível 50, mostrava "Faltam 2 gold".)
// ========================================

export type RewardState = 'ready' | 'gate' | 'gold' | 'pending' | 'goal' | 'level';

export interface RewardStateInput {
  costGold: number;
  requiredLevel: number;
  goalOnly?: boolean;
  pending: boolean;
  gold: number;
  level: number;
  gateOpen: boolean;
}

export function rewardState(r: RewardStateInput): RewardState {
  if (r.pending) return 'pending';
  if (r.goalOnly) return 'goal';
  if (r.level < Math.max(1, r.requiredLevel || 1)) return 'level';
  if (r.gold < Math.max(0, r.costGold || 0)) return 'gold';
  if (!r.gateOpen) return 'gate';
  return 'ready';
}

const RANK: Record<RewardState, number> = { ready: 0, gate: 1, gold: 2, pending: 3, goal: 4, level: 5 };

/** Vitrine: pode pedir > falta missão > juntando gold (o mais perto primeiro) > esperando > cofrinho > nível (o mais perto primeiro). */
export function sortRewards<T>(items: T[], view: (t: T) => RewardStateInput): T[] {
  return items
    .map((t, i) => ({ t, i, v: view(t), s: rewardState(view(t)) }))
    .sort((a, b) => {
      if (RANK[a.s] !== RANK[b.s]) return RANK[a.s] - RANK[b.s];
      if (a.s === 'gold') return (a.v.costGold - a.v.gold) - (b.v.costGold - b.v.gold) || a.i - b.i;
      if (a.s === 'level') return a.v.requiredLevel - b.v.requiredLevel || a.v.costGold - b.v.costGold || a.i - b.i;
      return a.v.costGold - b.v.costGold || a.i - b.i;
    })
    .map((x) => x.t);
}
