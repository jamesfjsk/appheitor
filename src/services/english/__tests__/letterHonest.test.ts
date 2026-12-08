import { expect, run, test } from './harness';
import { letterHitCounts, letterOptionOrder } from '../letterGate';

test('opções da Carta embaralhadas: a certa (índice 0) não fica mais sempre em primeiro (revisão 08/12)', () => {
  const firstSlot = [0, 0, 0];
  for (let i = 0; i < 600; i++) {
    const order = letterOptionOrder(3, `c${i}|1|0|Onde está o copo?`);
    expect([...order].sort().join(',')).toBe('0,1,2');
    firstSlot[order.indexOf(0)] += 1;
  }
  // Cada posição recebe a certa perto de 1/3 das vezes (antes: 74% em primeiro).
  for (const n of firstSlot) expect(n > 150 && n < 250).toBe(true);
  expect(letterOptionOrder(3, 'mesma').join()).toBe(letterOptionOrder(3, 'mesma').join());
});

test('acerto depois da frase mostrada pelo app não vale ponto; achada por ele vale', () => {
  expect(letterHitCounts('comprehension', true, 'found')).toBe(true);
  expect(letterHitCounts('comprehension', true, 'shown')).toBe(false);
  expect(letterHitCounts('comprehension', false, 'found')).toBe(false);
  expect(letterHitCounts('decision', true, null)).toBe(true);
  expect(letterHitCounts('comprehension', true, null)).toBe(true);
});

void run();
