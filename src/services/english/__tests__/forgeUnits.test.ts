import { expect, run, test } from './harness';
import { frasesOf, slotOf } from '../forgeBank';
import { typedAccepts } from '../forgeMolds';
import { noteMistakeBar } from '../review';
import { currentUnit, knownLemmas, unitAfterForge, type UnitBook } from '../units';

const book = (id: string, startedOn: string): UnitBook => ({
  unit: { id, startedOn, forges: [] },
  units: {},
});

test('selo no dia 2, sem selo, e para rever', () => {
  const day1 = unitAfterForge(book('u1', '2026-10-01'), { date: '2026-10-01', first: 6, max: 6 });
  expect(day1.sealed).toBe(false);
  expect(day1.book.unit.id).toBe('u1');
  const sealed = unitAfterForge(day1.book, { date: '2026-10-02', first: 5, max: 6 });
  expect(sealed.sealed).toBe(true);
  expect(sealed.book.unit.id).toBe('u2');
  expect(sealed.book.units.u1?.sealedOn).toBe('2026-10-02');

  const weak = unitAfterForge(day1.book, { date: '2026-10-02', first: 4, max: 6 });
  expect(weak.sealed).toBe(false);
  expect(weak.book.unit.id).toBe('u1');

  let open = book('u1', '2026-10-01');
  for (let i = 0; i < 6; i++) {
    const date = `2026-10-0${i + 1}`;
    open = unitAfterForge(open, { date, first: 3, max: 6 }).book;
  }
  expect(open.unit.id).toBe('u2');
  expect(open.units.u1?.review).toBe(true);
  expect(currentUnit(null).id).toBe('u1');
});

test('escrever aceita apóstrofo, maiúscula e does not', () => {
  const typed = slotOf(frasesOf('u8')[0]!, 1).type;
  if (!typed) throw new Error('sem escrever');
  expect(typedAccepts(typed, "Doesn't")).toBe(true);
  expect(typedAccepts(typed, 'does not')).toBe(true);
  expect(typedAccepts(typed, 'doesnt')).toBe(true);
});

test('o erro do Recado vira barra', () => {
  const bar = noteMistakeBar('I want play soccer.', 'I want to play soccer.');
  expect(bar.kind).toBe('gap');
  if (bar.kind === 'gap') expect(bar.options[bar.answer]).toBe('I want to play soccer.');
});

test('palavra conhecida é a vista 3 vezes', () => {
  expect(knownLemmas({ cat: { seen: 2 }, dog: { seen: 3 }, egg: { seen: 5 } })).toEqual(['egg', 'dog']);
  expect(knownLemmas({})).toEqual([]);
});

void run();
