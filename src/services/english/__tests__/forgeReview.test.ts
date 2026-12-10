import { expect, run, test } from './harness';
import { UNIT_ORDER } from '../../../config/englishUnits';
import type { BaseDoc, ForgeItem } from '../../../types/english';
import { piecesOrder } from '../forgeLadder';
import { checkForgeItem, forgeSlotsFor, oldBarOf, soleAnswer } from '../forgeMolds';
import { closeForge, medalsAfter, medalsOf, oldBarsFor, queueAfter, unitsDue } from '../review';
import { dayInUnit } from '../units';

type Book = Pick<BaseDoc, 'unit' | 'units' | 'reviewQueue'>;
const barsOf = (unit: string, day: number, seed: number): ForgeItem[] => forgeSlotsFor(unit, day, 1, seed).map((s) => s.gap);
const bar = (unit: string): ForgeItem => oldBarOf(unit, 3, 7);
const open = (id: string): Book['unit'] => ({ id, startedOn: '2026-12-01', forges: [] });

test('medalhas: ganha, sem brilho, atual e apagada', () => {
  const m = medalsOf({ unit: { id: 'u4', startedOn: '2026-12-01', forges: [{ date: '2026-12-02', first: 5, max: 6 }, { date: '2026-12-03', first: 2, max: 6 }] }, units: { u1: { sealedOn: '2026-10-11' }, u2: { sealedOn: '2026-10-30', dull: true }, u3: { review: true } } });
  expect(m.map((x) => x.state).join(' ')).toBe(['won dull dull now', ...Array(16).fill('todo')].join(' '));
  expect(m[3].days).toBe(1);
  expect(medalsOf(null).map((x) => x.state).slice(0, 2)).toEqual(['now', 'todo']);
});

test('quem volta hoje: sem brilho primeiro, depois os mais esquecidos, e só depois de 7 dias', () => {
  const units = { u1: { sealedOn: '2026-10-11', last: '2026-12-01' }, u2: { sealedOn: '2026-10-30' }, u3: { sealedOn: '2026-12-04', dull: true as const, last: '2026-12-08' }, u4: { sealedOn: '2026-12-05' } };
  expect(unitsDue(units, 'u5', '2026-12-10')).toEqual(['u3', 'u2', 'u1']);
  // errou hoje: só volta amanhã
  expect(unitsDue({ u3: { sealedOn: '2026-12-04', dull: true, last: '2026-12-10' } }, 'u5', '2026-12-10')).toEqual([]);
  expect(unitsDue(units, 'u2', '2026-12-10')).toEqual(['u3', 'u1']);
});

test('no máximo 2 barras antigas: uma de medalha e uma que ele errou', () => {
  const wrong = (unit: string, due: string) => ({ key: `${unit}|x`, unit, box: 1 as const, due, item: bar(unit) });
  const units = { u1: { sealedOn: '2026-10-11' }, u2: { sealedOn: '2026-10-30' }, u3: { sealedOn: '2026-11-04' } };
  const two = oldBarsFor({ unit: open('u5'), units, reviewQueue: [wrong('u5', '2026-12-09'), wrong('u4', '2026-12-20')] }, '2026-12-10', bar);
  expect(two.map((x) => x.old)).toEqual([{ unit: 'u1' }, { unit: 'u5', key: 'u5|x' }]);
  expect(oldBarsFor({ unit: open('u5'), units }, '2026-12-10', bar).map((x) => x.old?.unit)).toEqual(['u1', 'u2']);
  expect(oldBarsFor({ unit: open('u1') }, '2026-12-10', bar)).toEqual([]);
});

test('as barras antigas levam a marca e nunca são de montar', () => {
  const old = oldBarsFor({ unit: open('u5'), units: { u1: { sealedOn: '2026-10-11' }, u2: { sealedOn: '2026-10-30' } } }, '2026-12-10', bar);
  expect(old.map((x) => x.old?.unit)).toEqual(['u1', 'u2']);
  expect(old.every((x) => x.kind !== 'scramble')).toBe(true);
});

test('toda barra antiga passa no validador e tem uma resposta só', () => {
  const bad: string[] = [];
  for (const id of UNIT_ORDER) for (let d = 0; d < 12; d++) {
    const item = oldBarOf(id, d, d * 31);
    const p = checkForgeItem(item);
    if (p.length || !soleAnswer(item)) bad.push(`${id} d${d} ${p.join()}`);
  }
  expect(bad).toEqual([]);
});

test('errou: perde o brilho. Acertou depois: brilha de novo. Uma vez por dia', () => {
  const b = (ok: boolean) => [{ unit: 'u1', item: { ...bar('u1'), old: { unit: 'u1' } }, ok }];
  const miss = medalsAfter({ u1: { sealedOn: '2026-10-11' } }, b(false), '2026-12-10');
  expect(miss.units.u1).toEqual({ sealedOn: '2026-10-11', last: '2026-12-10', dull: true });
  expect(miss.changes).toEqual([{ unit: 'u1', to: 'dull' }]);
  const again = medalsAfter(miss.units, b(false), '2026-12-11');
  expect(again.changes).toEqual([]);
  const back = medalsAfter(miss.units, b(true), '2026-12-11');
  expect(back.units.u1).toEqual({ sealedOn: '2026-10-11', last: '2026-12-11' });
  expect(back.changes).toEqual([{ unit: 'u1', to: 'won' }]);
  expect(medalsAfter(back.units, b(false), '2026-12-11').changes).toEqual([]);
});

test('assunto que passou sem selo ganha a medalha em 3 dias certos', () => {
  let units: NonNullable<BaseDoc['units']> = { u1: { review: true } };
  for (const day of ['2026-12-01', '2026-12-02', '2026-12-03']) {
    const r = medalsAfter(units, [{ unit: 'u1', item: { ...bar('u1'), old: { unit: 'u1' } }, ok: true }], day);
    units = r.units;
    expect(r.sealed).toEqual(day === '2026-12-03' ? ['u1'] : []);
  }
  expect(units.u1).toEqual({ sealedOn: '2026-12-03', last: '2026-12-03' });
});

test('a barra errada volta em 1, 3 e 7 dias, e errar de novo volta para 1', () => {
  const item = barsOf('u5', 1, 5)[2]!;
  let q = queueAfter([], [{ unit: 'u5', item, ok: false }], '2026-12-10');
  expect([q.length, q[0].box, q[0].due]).toEqual([1, 1, '2026-12-11']);
  const back = (): ForgeItem => ({ ...q[0].item, old: { unit: 'u5', key: q[0].key } });
  q = queueAfter(q, [{ unit: 'u5', item: back(), ok: true }], '2026-12-11');
  expect([q[0].box, q[0].due]).toEqual([3, '2026-12-14']);
  q = queueAfter(q, [{ unit: 'u5', item: back(), ok: false }], '2026-12-14');
  expect([q[0].box, q[0].due]).toEqual([1, '2026-12-15']);
  q = queueAfter(q, [{ unit: 'u5', item: back(), ok: true }], '2026-12-15');
  q = queueAfter(q, [{ unit: 'u5', item: back(), ok: true }], '2026-12-18');
  expect(q[0].box).toBe(7);
  expect(queueAfter(q, [{ unit: 'u5', item: back(), ok: true }], '2026-12-25')).toEqual([]);
});

test('fechar a Ferraria: sela, abre o próximo assunto no dia 1 e não conta plano velho', () => {
  const items = barsOf('u5', 2, 3);
  const base: Book = { unit: { id: 'u5', startedOn: '2026-12-01', forges: [{ date: '2026-12-08', first: 6, max: 6 }] }, units: {} };
  const done = closeForge(base, { date: '2026-12-10', unitId: 'u5', items, perItem: [1, 1, 1, 1, 1, 0], first: 5, max: 6 });
  expect(done.seals).toEqual(['u5']);
  expect(done.unit.id).toBe('u6');
  expect(done.reviewQueue).toHaveLength(1);
  expect(dayInUnit(done.unit, '2026-12-11')).toBe(1);
  // a Ferraria do dia seguinte foi montada antes do selo: era do u5, não pode contar para o u6
  const stale = closeForge({ unit: done.unit, units: done.units, reviewQueue: [] }, { date: '2026-12-11', unitId: 'u5', items, perItem: [1, 1, 1, 1, 1, 1], first: 6, max: 6 });
  expect([stale.unit.id, stale.unit.forges.length, stale.seals.length]).toEqual(['u6', 0, 0]);
});

test('as peças nunca vêm na ordem da frase, e a certa não fica sempre no mesmo lugar', () => {
  for (let s = 0; s < 200; s++) expect(piecesOrder(['I want', 'to play', 'soccer'], s).join()).not.toBe('0,1,2');
  const at = new Set<number>();
  for (let s = 2; s < 60; s++) for (const item of barsOf('u10', 2, s)) if (item.kind === 'gap' && item.options.length === 3) at.add(item.answer);
  expect([...at].sort()).toEqual([0, 1, 2]);
});

void run();
