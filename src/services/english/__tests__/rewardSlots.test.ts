import { expect, run, test } from './harness';
import { challengeIdOf, sharedSlotsLeft, slotFreeFor } from '../rewardSlots';
import type { ContractType } from '../../../types/english';

const planOf = (types: ContractType[], rewardedIds: string[] = []) => {
  const order = types.map((_, i) => `c${i}`);
  const contracts = Object.fromEntries(types.map((type, i) => [`c${i}`, { type }]));
  return { order, contracts, rewardedIds };
};

test('Desafio do dia: a primeira Ferraria; sem Ferraria, a primeira Carta; sem as duas, nenhum', () => {
  expect(challengeIdOf(planOf(['note', 'merchant', 'letter', 'forge']))).toBe('c3');
  expect(challengeIdOf(planOf(['note', 'letter', 'merchant', 'letter']))).toBe('c1');
  expect(challengeIdOf(planOf(['note', 'merchant', 'merchant']))).toBe(null);
});

test('guardar as vagas para o Comerciante não tira o prêmio do Desafio (revisão 08/12)', () => {
  // Recado, dois Comerciantes e a Ferraria: os Comerciantes gastam as 2 vagas comuns.
  const plan = planOf(['note', 'merchant', 'merchant', 'forge', 'letter'], ['c0', 'c1', 'c2']);
  expect(sharedSlotsLeft(plan)).toBe(0);
  expect(slotFreeFor(plan, 'c3')).toBe(true); // Desafio
  expect(slotFreeFor(plan, 'c0')).toBe(true); // Recado
  expect(slotFreeFor(plan, 'c4')).toBe(false); // Carta comum, sem vaga
});

test('o Desafio premiado não gasta vaga comum', () => {
  const plan = planOf(['note', 'forge', 'merchant', 'letter'], ['c0', 'c1']);
  expect(sharedSlotsLeft(plan)).toBe(2);
  expect(slotFreeFor(plan, 'c2')).toBe(true);
  const after = { ...plan, rewardedIds: ['c0', 'c1', 'c2', 'c3'] };
  expect(sharedSlotsLeft(after)).toBe(0);
});

void run();
