import { expect, run, test } from '../../english/__tests__/harness';
import { ACH_GOLD_REAL, ACH_XP, GAME_ACHIEVEMENTS, GAME_ACHIEVEMENT_BY_ID, REAL_LIFE_CATEGORIES, isRealLifeCategory, rewardFor } from '../../../data/achievements';
import { BASE_BUILDINGS, achievementGoldRoom, currentOf, materialForForgeLevel, rewardHasGold, rewardLine, stepOf } from '../achievements';

test('ids únicos e nenhuma conquista aponta para o Campinho', () => {
  const ids = GAME_ACHIEVEMENTS.map((a) => a.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect((BASE_BUILDINGS as readonly string[]).includes('campinho')).toBe(false);
  expect(BASE_BUILDINGS).toHaveLength(6);
  expect(GAME_ACHIEVEMENT_BY_ID.vila_verdade.description).toContain('seis');
});

test('base_completa conta só as seis obras: Campinho no zero não trava', () => {
  const b = { fornalha: 3, bau: 3, cerca: 3, torre: 3, mesa: 3, cofre: 3, campinho: 0 };
  expect(currentOf(GAME_ACHIEVEMENT_BY_ID.base_completa, { stats: {}, buildings: b })).toBe(3);
  expect(currentOf(GAME_ACHIEVEMENT_BY_ID.mestre_obras, { stats: {}, buildings: { ...b, cofre: 1 } })).toBe(1);
});

test('XP por tier 10/25/50/100 (08/12/2026, era 30/75/150/300); conquista de nível não paga XP', () => {
  expect(ACH_XP).toEqual({ bronze: 10, prata: 25, ouro: 50, exclusiva: 100 });
  const levelAch = GAME_ACHIEVEMENTS.filter((a) => a.stat === 'level');
  expect(levelAch.map((a) => a.target)).toEqual([5, 10, 20, 30, 40, 50, 60, 75, 100]);
  expect(levelAch.every((a) => a.reward.xp === 0)).toBeTruthy();
  const wrong = GAME_ACHIEVEMENTS.filter((a) => a.stat !== 'level' && a.reward.xp !== ACH_XP[a.tier]).map((a) => a.id);
  expect(wrong).toEqual([]);
});

test('gold só nas categorias de vida real, 3/6/12; jogo paga material e raro', () => {
  expect([...REAL_LIFE_CATEGORIES]).toEqual(['rotina', 'agenda', 'bau', 'biblioteca']);
  expect(ACH_GOLD_REAL.bronze).toBe(3);
  expect(ACH_GOLD_REAL.prata).toBe(6);
  expect(ACH_GOLD_REAL.ouro).toBe(12);
  const goldOutside = GAME_ACHIEVEMENTS.filter((a) => !isRealLifeCategory(a.category) && rewardHasGold(a)).map((a) => a.id);
  expect(goldOutside).toEqual([]);
  const noGoldInside = GAME_ACHIEVEMENTS.filter((a) => isRealLifeCategory(a.category) && !rewardHasGold(a)).map((a) => a.id);
  expect(noGoldInside).toEqual([]);
  expect(rewardFor('rotina', 'bronze')).toEqual({ xp: 10, gold: 3 });
  expect(rewardFor('mina', 'bronze')).toEqual({ xp: 10, material: 1 });
  expect(rewardFor('mina', 'prata')).toEqual({ xp: 25, material: 2 });
  expect(rewardFor('mina', 'ouro')).toEqual({ xp: 50, rare: 'esmeralda' });
  expect(rewardFor('mina', 'exclusiva')).toEqual({ xp: 100, rare: 'diamante' });
  // cosmético entra no lugar do raro, com o XP do tier
  expect(GAME_ACHIEVEMENT_BY_ID.base_completa.reward).toEqual({ xp: 100, cosmetic: 'hat_mestre_obras' });
  expect(GAME_ACHIEVEMENT_BY_ID.todo_mundo.reward).toEqual({ xp: 100, cosmetic: 'cape_vila' });
  expect(GAME_ACHIEVEMENT_BY_ID.cart_perfect_5.reward).toEqual({ xp: 25, rare: 'esmeralda' });
  expect(GAME_ACHIEVEMENT_BY_ID.primeiro_livro.reward).toEqual({ xp: 10, gold: 3 });
});

test('teto semanal de gold de conquista: zera na semana nova, não fica negativo', () => {
  expect(achievementGoldRoom({}, 202639, 20)).toBe(20);
  expect(achievementGoldRoom({ achGoldWeek: 15, achGoldWeekKey: 202639 }, 202639, 20)).toBe(5);
  expect(achievementGoldRoom({ achGoldWeek: 25, achGoldWeekKey: 202639 }, 202639, 20)).toBe(0);
  expect(achievementGoldRoom({ achGoldWeek: 25, achGoldWeekKey: 202638 }, 202639, 20)).toBe(20);
});

test('material do nível da Ferraria e prêmio por extenso; degrau dos trios', () => {
  expect(materialForForgeLevel(0)).toBe('madeira');
  expect(materialForForgeLevel(1)).toBe('madeira');
  expect(materialForForgeLevel(2)).toBe('pedra');
  expect(materialForForgeLevel(3)).toBe('ferro');
  expect(rewardLine(GAME_ACHIEVEMENT_BY_ID.mao_na_massa_10)).toBe('+10 XP · 3 gold');
  expect(rewardLine(GAME_ACHIEVEMENT_BY_ID.cliente_fiel_25, 0)).toBe('+10 XP · 1 madeira');
  expect(rewardLine(GAME_ACHIEVEMENT_BY_ID.cliente_fiel_100, 2)).toBe('+25 XP · 2 pedra');
  expect(rewardLine(GAME_ACHIEVEMENT_BY_ID.cliente_fiel_365, 3)).toBe('+50 XP · 1 esmeralda');
  expect(rewardLine(GAME_ACHIEVEMENT_BY_ID.base_completa)).toBe('+100 XP · Capacete de mestre de obras');
  expect(stepOf(GAME_ACHIEVEMENT_BY_ID.mao_na_massa_10)).toBe(10);
  expect(stepOf(GAME_ACHIEVEMENT_BY_ID.veterano_1000)).toBe(1000);
  expect(stepOf(GAME_ACHIEVEMENT_BY_ID.primeira_picaretada)).toBe(null);
});

test('progresso nunca passa do alvo nem fica negativo (o "Faltam -20" do Flash)', () => {
  const a = GAME_ACHIEVEMENT_BY_ID.primeira_picaretada;
  const cur = currentOf(a, { stats: { missionsDone: 21 } });
  expect(Math.min(cur, a.target)).toBe(1);
  expect(Math.max(0, a.target - cur)).toBe(0);
});

void run();
