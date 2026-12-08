import { expect, run, test } from '../../services/english/__tests__/harness';
import { rewardState, sortRewards, type RewardStateInput } from '../rewardShop';

const base: RewardStateInput = { costGold: 50, requiredLevel: 1, pending: false, gold: 98, level: 8, gateOpen: true };

test('nível vem antes do gold: a Vara de pesca (nível 50) não diz mais "faltam 2 gold" (print do pai, 08/12)', () => {
  expect(rewardState({ ...base, costGold: 100, requiredLevel: 50 })).toBe('level');
  expect(rewardState({ ...base, costGold: 100 })).toBe('gold');
});

test('estados: pendente, cofrinho, missões do dia e pronto', () => {
  expect(rewardState({ ...base, pending: true, requiredLevel: 50 })).toBe('pending');
  expect(rewardState({ ...base, goalOnly: true })).toBe('goal');
  expect(rewardState({ ...base, gateOpen: false })).toBe('gate');
  expect(rewardState(base)).toBe('ready');
});

test('vitrine sem abas: pode pedir primeiro, depois o gold mais perto, nível por último', () => {
  const items: Array<RewardStateInput & { id: string }> = [
    { ...base, id: 'viagem', costGold: 500, requiredLevel: 50 },
    { ...base, id: 'kart', costGold: 200 },
    { ...base, id: 'vara', costGold: 100 },
    { ...base, id: 'jogo', costGold: 50 },
    { ...base, id: 'piscina', costGold: 40 },
    { ...base, id: 'amigo', costGold: 80, requiredLevel: 25 },
  ];
  expect(sortRewards(items, (x) => x).map((x) => x.id).join(',')).toBe('piscina,jogo,vara,kart,amigo,viagem');
});

void run();
