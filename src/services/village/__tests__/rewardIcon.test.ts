import { expect, run, test } from '../../english/__tests__/harness';
import { rewardIconId } from '../../../config/rewardIcons';

test('prêmio cadastrado com chave reward:* usa o ícone dela', () => {
  expect(rewardIconId({ emoji: 'reward:pesca', title: 'Vara de pesca' })).toBe('pesca');
  expect(rewardIconId({ emoji: 'reward:dormir', title: 'x' })).toBe('dormir-tarde');
});

test('emoji ou 🎁 genérico: o título decide o ícone (prêmios reais do pai, 08/12)', () => {
  expect(rewardIconId({ emoji: '🎁', title: 'Vara de pesca', category: 'toy' })).toBe('pesca');
  expect(rewardIconId({ emoji: '🎁', title: 'JOGAR 2H SPORE' })).toBe('videogame');
  expect(rewardIconId({ emoji: '🎁', title: 'Video Cubo magico 2h' })).toBe('blocos');
  expect(rewardIconId({ emoji: '🎁', title: 'Chamar amigo para brincar ' })).toBe('amigo');
  expect(rewardIconId({ emoji: '🎁', title: 'Assitir documentario e dormir na sala' })).toBe('filme');
  expect(rewardIconId({ emoji: '🎁', title: 'Pé de pato (natacao)' })).toBe('piscina');
  expect(rewardIconId({ emoji: '🎁', title: 'Kart' })).toBe('carrinho');
  expect(rewardIconId({ emoji: '🎁', title: '50 folhas' })).toBe('livro');
  expect(rewardIconId({ emoji: '🎭', title: 'Sessão de cinema' })).toBe('filme');
  expect(rewardIconId({ emoji: '✈️', title: 'Viagem de fim de semana' })).toBe('passeio');
  expect(rewardIconId({ emoji: '🎮', title: '4 partidas de ROCKET LEAGUE COM PAPAI' })).toBe('videogame');
  expect(rewardIconId({ emoji: '🎁', title: 'Boné da BMW' })).toBe('presente');
  expect(rewardIconId({ emoji: '🥪', title: 'Escolher o lanche' })).toBe('jantar');
});

test('sem pista nenhuma: ícone da categoria', () => {
  expect(rewardIconId({ emoji: '', title: 'Surpresa', category: 'treat' })).toBe('doce');
  expect(rewardIconId({ emoji: '🎁', title: 'Surpresa', category: 'treat' })).toBe('presente');
  expect(rewardIconId({ emoji: '', title: 'Algo', category: 'toy' })).toBe('brinquedo');
});

void run();
