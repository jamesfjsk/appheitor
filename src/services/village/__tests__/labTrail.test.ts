import { expect, run, test } from '../../english/__tests__/harness';
import { LAYERS } from '../../../config/engenheiroCamadas';
import { openTrainings, seeded } from '../labTrail';

const trail = [{ n: 1, unlocks: [2, 3] }, { n: 2, unlocks: [4] }, { n: 3, unlocks: [99] }, { n: 4, unlocks: [] }];

test('o primeiro treino está sempre aberto e entregar abre os próximos, sem esperar o pai', () => {
  expect(openTrainings(trail, [])).toEqual([1]);
  expect(openTrainings(trail, [1])).toEqual([1, 2, 3]);
  expect(openTrainings(trail, [1, 2, 3])).toEqual([1, 2, 3, 4]);
});

test('treino que não existe não abre', () => {
  expect(openTrainings(trail, [3]).includes(99)).toBe(false);
});

test('a ordem das opções é a mesma ao voltar, e nada some', () => {
  const list = ['a', 'b', 'c'];
  expect(seeded(list, 7)).toEqual(seeded(list, 7));
  expect([...seeded(list, 7)].sort()).toEqual(list);
  const firsts = new Set(Array.from({ length: 30 }, (_, i) => seeded(list, i + 1)[0]));
  expect(firsts.size).toBe(3);
});

test('todo treino tem previsão com três opções diferentes, o porquê e o que melhorar', () => {
  const weak = Array.from({ length: 14 }, (_, i) => i + 1).filter((n) => {
    const l = LAYERS[n];
    return !l || new Set(l.guess.opts).size !== 3 || !l.guess.why || l.better.length < 2;
  });
  expect(weak).toEqual([]);
});

run();
