// A palavra da placa se conserta (16/12/2026): o que o Sábio aponta vira lacuna, 3 placas e a família.
import { applyFixes, gapOf, gapsOf, markIn, parseFixes, spellItems, withPiece } from '../../achado/spelling';
import { finishPatch, logItems, type AchadoDay } from '../../achado/record';
import { expect, run, test } from '../../english/__tests__/harness';

test('a lacuna fica só na letra trocada, e a dele nunca volta como placa', () => {
  const v = gapOf({ de: 'vuador', para: 'voador', familia: ['voar', 'voo'] })!;
  expect(`${v.head}_${v.tail}`).toBe('v_ador');
  expect(v.right).toBe('o');
  expect(v.wrong).toBe('u');
  expect(v.opts.length).toBe(3);
  expect(v.opts.includes('o')).toBe(true);
  expect(v.opts.includes('u')).toBe(false);
  const d = gapOf({ de: 'deicharia', para: 'deixaria', familia: ['deixa', 'deixar'] })!;
  expect(`${d.head}_${d.tail}`).toBe('dei_aria');
  expect(d.wrong).toBe('ch');
  expect(d.opts.includes('ch')).toBe(false);
  expect(new Set(d.opts).size).toBe(3);
  expect(withPiece(d, 'ss')).toBe('deissaria');
  // acento fica de fora da lacuna: "trânsito" já vem com o acento, a dúvida é s ou z
  const t = gapOf({ de: 'tranzito', para: 'trânsito', familia: [] })!;
  expect(`${t.head}_${t.tail}`).toBe('trân_ito');
  expect(t.right).toBe('s');
});

test('não vira cena: só acento, palavra que separa, troca grande', () => {
  expect(gapOf({ de: 'voce', para: 'você', familia: [] })).toBe(null);
  expect(gapOf({ de: 'agente', para: 'a gente', familia: [] })).toBe(null);
  expect(gapOf({ de: 'abcdefgh', para: 'abzzzzzh', familia: [] })).toBe(null);
});

test('letra que falta: a lacuna pega a vizinha, e sempre há o que encaixar', () => {
  const g = gapOf({ de: 'vooar', para: 'voar', familia: [] })!;
  expect(g.right.length > 0).toBe(true);
  expect(withPiece(g, g.right)).toBe('voar');
  const h = gapOf({ de: 'oje', para: 'hoje', familia: [] })!;
  expect(withPiece(h, h.right)).toBe('hoje');
});

test('a família: só palavra que tem a mesma letra, sem repetir a própria', () => {
  const d = gapOf({ de: 'deicharia', para: 'deixaria', familia: ['deixa', 'Deixaria', 'deichar', 'deixar', 'deixe'] })!;
  expect(d.familia.join(',')).toBe('deixa,deixar');
  expect(markIn('deixar', d).join('|')).toBe('dei|x|ar');
});

test('o que o Sábio manda é conferido: está no texto, é palavra, no máximo 2, nome fica', () => {
  const text = 'Eu faria um carro vuador que deicharia a gente voar sem tranzito em Paris';
  const got = parseFixes([
    { de: 'vuador', para: 'voador', familia: ['voar'] },
    { de: 'xyz', para: 'abc' },
    { de: 'Paris', para: 'Pariz' },
    { de: 'deicharia', para: 'deixaria' },
    { de: 'tranzito', para: 'trânsito' },
  ], text, ['Paris']);
  expect(got.map((f) => f.de).join(',')).toBe('vuador,deicharia');
  expect(parseFixes('nada', text).length).toBe(0);
  expect(parseFixes([{ de: 'vuador', para: 'vuador' }], text).length).toBe(0);
  // na ordem do texto
  expect(gapsOf([got[1]!, got[0]!], text).map((g) => g.de).join(',')).toBe('vuador,deicharia');
});

test('consertar troca a palavra inteira, onde aparecer, e guarda a maiúscula', () => {
  expect(applyFixes('Vuador! o vuador, e o vuadores', [{ de: 'vuador', para: 'voador' }])).toBe('Voador! o voador, e o vuadores');
});

test('conta no nível de "como se escreve", fora do placar do dia', () => {
  const g = gapOf({ de: 'deicharia', para: 'deixaria', familia: [] })!;
  const items = spellItems([{ gap: g, pick: 'ss', ok: false, second: false, ms: 4200 }]);
  expect(items[0]!.skill).toBe('por_escreve');
  expect(items[0]!.key).toBe(g.opts.indexOf('x'));
  expect(items[0]!.pick).toBe(g.opts.indexOf('ss'));
  expect(items[0]!.ok).toBe(false);
  const day = { find: 'catorzebis', rev: 'abc1234', plan: [], visit: 0 } as unknown as AchadoDay;
  const log = logItems(day, [], [{ gap: g, pick: 'x', ok: true, second: false, ms: 3000 }]);
  expect(log[0]!.ref).toBe('catorzebis#placa:escrita@abc1234');
  const patch = finishPatch({ plan: [{}, {}] } as unknown as AchadoDay, {
    items: [], guess: 0, text: 'deixaria', seconds: 10, pays: [],
    spell: { tries: [{ gap: g, pick: 'ss', ok: false, second: false, ms: 1 }], orig: 'deicharia' },
  }, 'x');
  expect(patch.reflection).toBe('deixaria');
  expect(patch.reflectionOrig).toBe('deicharia');
  expect(patch.score).toBe(0);
  expect(JSON.stringify(patch.spelling)).toBe('[{"de":"deicharia","para":"deixaria","ok":false}]');
});


test('letra dobrada vira "ss ou s", e maiúscula não entrega a certa (revisão 16/12)', () => {
  const p = gapOf({ de: 'pasou', para: 'passou', familia: [] })!;
  expect(`${p.head}_${p.tail}`).toBe('pa_ou');
  expect(p.right).toBe('ss');
  expect(withPiece(p, 'ss')).toBe('passou');
  const c = gapOf({ de: 'caro', para: 'carro', familia: [] })!;
  expect(c.right).toBe('rr');
  const x = gapOf({ de: 'Xuva', para: 'Chuva', familia: [] })!;
  expect(x.opts.every((o) => o === o.toLowerCase())).toBe(true);
  expect(applyFixes('Xuva forte', [x])).toBe('Chuva forte');
});

run();
