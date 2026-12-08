import { expect, run, test } from '../../english/__tests__/harness';
import { arrangeQuizOptions } from '../optionOrder';

const prova = (n: number, width = 4) =>
  Array.from({ length: n }, (_, i) => ({
    question: `Pergunta ${i + 1}?`,
    answer: `certa ${i + 1}`,
    options: [`certa ${i + 1}`, ...Array.from({ length: width - 1 }, (_, k) => `errada ${i + 1}.${k + 1}`)],
  }));

test('a IA põe a certa na A: depois de arrumar, 8 perguntas usam cada letra 2 vezes', () => {
  for (let day = 1; day <= 200; day++) {
    const out = arrangeQuizOptions(prova(8), `uid_2026-12-${day}`);
    const pos = [0, 0, 0, 0];
    out.forEach((q) => pos[q.options.indexOf(q.answer)]++);
    expect(pos).toEqual([2, 2, 2, 2]);
  }
});

test('prova de 6: nenhuma letra favorecida e nenhuma passa de 2', () => {
  const pos = [0, 0, 0, 0];
  for (let day = 1; day <= 400; day++) {
    const each = [0, 0, 0, 0];
    arrangeQuizOptions(prova(6), `uid_6_${day}`).forEach((q) => each[q.options.indexOf(q.answer)]++);
    each.forEach((n, p) => { expect(n <= 2).toBeTruthy(); pos[p] += n; });
  }
  // 2400 perguntas: cada letra perto de 600
  pos.forEach((n) => expect(n > 520 && n < 680).toBeTruthy());
});

test('mesma prova, mesma ordem (recarregar não troca as letras); outra prova, outra ordem', () => {
  const a = arrangeQuizOptions(prova(8), 'uid_2026-12-09');
  const b = arrangeQuizOptions(prova(8), 'uid_2026-12-09');
  const c = arrangeQuizOptions(prova(8), 'uid_2026-12-10');
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  expect(JSON.stringify(a) === JSON.stringify(c)).toBeFalsy();
});

test('nenhuma opção some ou se repete; o resto da pergunta fica igual', () => {
  const src = prova(8);
  const out = arrangeQuizOptions(src, 'uid_x');
  out.forEach((q, i) => {
    expect([...q.options].sort()).toEqual([...src[i].options].sort());
    expect(q.answer).toBe(src[i].answer);
    expect(q.question).toBe(src[i].question);
  });
});

test('perguntas de 2 e 3 opções e doc estragado (certa fora das opções) não quebram', () => {
  const mixed = [...prova(3, 2), ...prova(3, 3), { question: 'x?', answer: 'sumiu', options: ['a', 'b', 'c', 'd'] }];
  const out = arrangeQuizOptions(mixed, 'uid_y');
  out.slice(0, 6).forEach((q) => expect(q.options.includes(q.answer)).toBeTruthy());
  expect(out[6].options).toEqual(['a', 'b', 'c', 'd']);
});

void run();
