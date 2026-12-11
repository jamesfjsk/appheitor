import { ENGENHEIRO } from '../../../config/careers';
import { CREATE_AI_GATE } from '../../../config/createAi';
import { expect, run, test } from '../../english/__tests__/harness';
import { EXAMPLES, SIZE, bet, compare, jolt, knows, moment, pathTo, since, type Gesture } from '../gestureMachine';

const wave = (f: (i: number) => number): number[] => Array.from({ length: SIZE }, (_, i) => f(i));
const all: Gesture[] = ['aceno', 'palma', 'parado'];

test('cada exemplo ganha de si mesmo, com e sem o conserto da lição 2', () => {
  for (const clear of [false, true]) for (const g of all) expect(bet(compare(EXAMPLES[g], all, clear))).toBe(g);
});

test('aceno de outro tamanho e de outra velocidade continua aceno', () => {
  for (const [amp, turns] of [[0.45, 2.5], [0.75, 2], [0.9, 4], [0.6, 3.5]]) expect([amp, turns, bet(compare(wave((i) => amp! * Math.sin((i / SIZE) * Math.PI * 2 * turns!)), all, false))]).toEqual([amp, turns, 'aceno']);
});

test('a palma é reconhecida em qualquer momento da janela', () => {
  for (const at of [0, 10, 30, 50]) expect([at, bet(compare(wave((i) => jolt(i - at)), all, false))]).toEqual([at, 'palma']);
});

test('sem a ação Parado, ficar quieto parece um aceno (é a aula da lição 3)', () => {
  const s = compare(wave(() => 0), ['aceno', 'palma'], true);
  expect(bet(s)).toBe('aceno');
  expect(bet(compare(wave(() => 0), all, true))).toBe('parado');
});

test('exemplos claros deixam a máquina mais firme (lição 2)', () => {
  const w = wave((i) => 0.45 * Math.sin((i / SIZE) * Math.PI * 4));
  expect(compare(w, ['aceno', 'palma'], true).aceno! > compare(w, ['aceno', 'palma'], false).aceno!).toBe(true);
});

test('sem lição ela não conhece nada; a soma das apostas dá 1', () => {
  expect(compare(EXAMPLES.aceno, [], false)).toEqual({});
  expect(bet({})).toBe(null);
  const s = compare(EXAMPLES.palma, all, false);
  expect(Math.round((s.aceno! + s.palma! + s.parado!) * 1000)).toBe(1000);
});

test('o fim do aceno não vira palma: depois de julgar, espera a mão ficar quieta', () => {
  expect(moment(200, 0, false)).toBe('espera');
  expect(moment(900, 50, false)).toBe('agora');
  expect(moment(260, 220, false)).toBe('agora');
  expect(moment(1500, 400, true)).toBe('espera');
  expect(moment(4000, 1700, true)).toBe('parado');
});

test('um movimento novo não carrega a sobra do anterior', () => {
  const w = since(EXAMPLES.aceno.map((v, i) => (i < 40 ? v : jolt(i - 46))), 500);
  expect(bet(compare(w, all, false))).toBe('palma');
});

test('o que ela sabe vem das lições entregues', () => {
  expect(knows([])).toEqual({ gestures: [], clear: false, leds: false });
  expect(knows([1, 2])).toEqual({ gestures: ['aceno', 'palma'], clear: true, leds: false });
  expect(knows([1, 2, 3, 4])).toEqual({ gestures: all, clear: true, leds: true });
});

test('o caminho até o dado começa no primeiro treino e termina nele', () => {
  const p = pathTo(ENGENHEIRO.trainings, CREATE_AI_GATE);
  expect(p[0]).toBe(1);
  expect(p[p.length - 1]).toBe(CREATE_AI_GATE);
});

run();
