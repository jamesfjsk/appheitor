import { expect, run, test } from './harness';
import { challengeIdOf } from '../rewardSlots';
import { rewardFor } from '../../../config/englishRewards';
import type { ContractType } from '../../../types/english';

const planOf = (types: ContractType[]) => {
  const order = types.map((_, i) => `c${i}`);
  const contracts = Object.fromEntries(types.map((type, i) => [`c${i}`, { type }]));
  return { order, contracts };
};

test('Desafio do dia: a primeira Ferraria; sem Ferraria, a primeira Carta; sem as duas, nenhum', () => {
  expect(challengeIdOf(planOf(['note', 'merchant', 'letter', 'forge']))).toBe('c3');
  expect(challengeIdOf(planOf(['note', 'letter', 'merchant', 'letter']))).toBe('c1');
  expect(challengeIdOf(planOf(['note', 'merchant', 'merchant']))).toBe(null);
});

test('Comerciante e Carta: material e XP, sem gold (pai, 11/12/2026)', () => {
  expect(rewardFor('merchant', 3).gold).toBe(0);
  expect(rewardFor('letter', 3).gold).toBe(0);
  expect(rewardFor('merchant', 3).xp).toBe(16);
  expect(rewardFor('forge', 3).gold).toBe(3);
  expect(rewardFor('note', 3).gold).toBe(4);
});

void run();
