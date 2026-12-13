import type { EconomySettings, GameGoldSource } from '../../types/village';
import { DEFAULT_ECONOMY } from '../../config/village';
import type { GoldTransaction } from '../../types';

export const GAME_GOLD_SOURCES: readonly GameGoldSource[] = [
  'chest',
  'streak_chest',
  'challenge',
  'achievement',
  'goal_interest',
  'merchant_sale',
  'trophy',
  'repair',
] as const;

export function isGameGoldSource(source: string): source is GameGoldSource {
  return (GAME_GOLD_SOURCES as readonly string[]).includes(source);
}

export function gameGoldRoom(
  transactionsToday: GoldTransaction[],
  transactionsWeek: GoldTransaction[],
  settings: Pick<EconomySettings, 'gameGoldDailyCap' | 'gameGoldWeeklyCap'> = DEFAULT_ECONOMY
): { day: number; week: number; room: number } {
  const goldOf = (t: GoldTransaction): number => {
    if (!isGameGoldSource(t.source)) return 0;
    // a parte do Baú do Dia que veio das antigas vagas da Mina fica fora do teto, como era na Mina (11/12/2026)
    if (t.source === 'chest') {
      const free = Number((t.metadata as { capFree?: number } | undefined)?.capFree) || 0;
      return Math.max(0, t.amount - Math.max(0, free));
    }
    if (t.source === 'goal_interest') {
      const meta = t.metadata as { savedAfter?: number; savedBefore?: number } | undefined;
      if (typeof meta?.savedAfter === 'number' && typeof meta?.savedBefore === 'number') {
        return Math.max(0, meta.savedAfter - meta.savedBefore);
      }
    }
    return t.amount > 0 ? t.amount : 0;
  };
  const sum = (list: GoldTransaction[]) => list.reduce((s, t) => s + goldOf(t), 0);
  const dayUsed = sum(transactionsToday);
  const weekUsed = sum(transactionsWeek);
  const day = Math.max(0, (settings.gameGoldDailyCap ?? 35) - dayUsed);
  const week = Math.max(0, (settings.gameGoldWeeklyCap ?? 100) - weekUsed);
  return { day, week, room: Math.min(day, week) };
}

export function capGold(amount: number, room: number): { paid: number; capped: boolean } {
  const want = Math.max(0, Math.floor(amount));
  const paid = Math.min(want, Math.max(0, Math.floor(room)));
  return { paid, capped: paid < want };
}
