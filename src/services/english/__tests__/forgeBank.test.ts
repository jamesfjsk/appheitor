import { expect, run, test } from './harness';
import { BARS, HARD_FOR_QUICK, MIX, UNIT_ORDER } from '../../../config/englishUnits';
import type { BaseDoc, ForgeKind } from '../../../types/english';
import { clueOf } from '../clue';
import { deckOf, frasesOf, slotOf } from '../forgeBank';
import { hardCount, kindFor, piecesOrder, playedItems, stepAfter } from '../forgeLadder';
import { checkForgeItem, deckSeedOf, forgeSlotsFor, mixSlotsFor, soleAnswer } from '../forgeMolds';
import { closeForge, medalsOf, mixUnits, oldBarsFor, studyUnit, unitsDue } from '../review';
import { currentUnit, lessonFirst, startStep } from '../units';

const fail = (bad: string[]): void => { if (bad.length) throw new Error(bad.slice(0, 12).join(' | ')); };
type Book = Pick<BaseDoc, 'unit' | 'units' | 'reviewQueue'>;

test('banco: 36 frases por assunto, curtas, com tradução, sem nenhuma repetida', () => {
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const u of UNIT_ORDER) {
    const list = frasesOf(u);
    expect(list).toHaveLength(36);
    for (const f of list) {
      if (f.full.split(' ').length > 9) bad.push(`longa: ${f.full}`);
      if (!f.pt || !/[.?]$/.test(f.full) || !f.rule) bad.push(`falta algo: ${f.full}`);
      if (seen.has(f.full)) bad.push(`repetida: ${f.full}`);
      seen.add(f.full);
    }
  }
  fail(bad);
});

test('toda forma de toda frase passa na conferência, acende uma pista e tem uma barra difícil', () => {
  const bad: string[] = [];
  for (const u of UNIT_ORDER) for (const f of frasesOf(u)) {
    const slot = slotOf(f, 3);
    for (const [k, item] of Object.entries(slot)) {
      const p = checkForgeItem(item);
      if (p.length || !soleAnswer(item)) bad.push(`${u} ${k} ${p.join()}: ${f.full}`);
      if (item.kind !== 'scramble' && !clueOf(u, item).length) bad.push(`sem pista: ${f.full}`);
    }
    if (slot.gap.kind !== 'gap' || slot.gap.options[slot.gap.answer] !== f.options[0]) bad.push(`resposta: ${f.full}`);
    if (!slot.build && !slot.type) bad.push(`só fácil: ${f.full}`);
  }
  fail(bad);
});

test('6 dias seguidos no mesmo assunto não repetem nenhuma frase, e o dia mistura as regras', () => {
  for (const u of UNIT_ORDER) {
    const seed = deckSeedOf('crianca', u);
    const said = [1, 2, 3, 4, 5, 6].flatMap((d) => forgeSlotsFor(u, d, seed, d * 13).map((s) => (s.gap.kind === 'gap' ? s.gap.sentence + s.gap.options[s.gap.answer] : '')));
    expect(new Set(said).size).toBe(36);
    for (let d = 0; d < 6; d++) {
      const day = deckOf(u, seed).slice(d * 6, d * 6 + 6);
      if (new Set(day.map((f) => f.rule)).size < 2) throw new Error(`${u} dia ${d + 1}: uma regra só`);
    }
  }
});

test('outra Ferraria no mesmo dia, pedida pelo pai, traz frases diferentes', () => {
  const of = (again: number): string[] => forgeSlotsFor('u7', 2, 99, 5, again).map((s) => (s.build ?? s.gap).pt ?? '');
  expect(of(0).some((x) => of(2).includes(x))).toBe(false);
});

test('a escada sobe com dois acertos seguidos e desce com um erro', () => {
  expect([[], [true], [true, true], [true, true, true, true]].map((o) => stepAfter(2, o))).toEqual([2, 2, 3, 4]);
  expect([[false], [false, false, false], [true, false], [true, true, false]].map((o) => stepAfter(2, o))).toEqual([1, 1, 1, 2]);
  expect(stepAfter(4, [true, true, true])).toBe(4);
});

/** Joga o dia com a lista de acertos e devolve as barras que apareceram. */
const playDay = (u: string, day: number, oks: boolean[]): ForgeKind[] => {
  const slots = forgeSlotsFor(u, day, 77, 5);
  const kinds: ForgeKind[] = [];
  slots.forEach((s, i) => kinds.push(kindFor(s, stepAfter(2, oks.slice(0, i)), kinds[i - 1])));
  return kinds;
};

test('tudo certo no primeiro dia sempre passa por pelo menos 4 barras difíceis, em qualquer assunto', () => {
  for (const u of UNIT_ORDER) for (let d = 1; d <= 6; d++) {
    const kinds = playDay(u, d, Array(6).fill(true));
    const slots = forgeSlotsFor(u, d, 77, 5);
    const items = playedItems({ items: slots.map((s) => s.gap), ladder: slots }, kinds);
    if (hardCount(items) < HARD_FOR_QUICK) throw new Error(`${u} dia ${d}: ${kinds.join()}`);
  }
  // quem erra tudo só vê barra de escolher
  expect(playDay('u5', 1, Array(6).fill(false)).slice(1).every((k) => k === 'choose')).toBe(true);
});

const day1 = (first: number, u = 'u5'): ReturnType<typeof closeForge> => {
  const slots = forgeSlotsFor(u, 1, 77, 5);
  const kinds = playDay(u, 1, Array(6).fill(true));
  return closeForge({ unit: { id: u, startedOn: '2026-12-10', forges: [] }, units: {} }, {
    date: '2026-12-10', unitId: u, items: playedItems({ items: slots.map((s) => s.gap), ladder: slots }, kinds),
    perItem: Array.from({ length: 6 }, (_, i) => (i < first ? 1 : 0)), first, max: BARS,
  });
};

test('tudo certo no primeiro dia ganha a medalha na hora; com um erro, não', () => {
  const won = day1(6);
  expect(won.seals).toEqual(['u5']);
  expect(won.unit.id).toBe('u6');
  expect(won.units.u5?.quick).toBe(true);
  expect(day1(5).seals).toEqual([]);
  // barras fáceis não provam nada: um plano antigo, só de escolher, não sela no primeiro dia
  const easy = forgeSlotsFor('u5', 1, 77, 5).map((s) => s.gap);
  expect(closeForge({ unit: { id: 'u5', startedOn: '', forges: [] } }, { date: '2026-12-10', unitId: 'u5', items: easy, perItem: [1, 1, 1, 1, 1, 1], first: 6, max: 6 }).seals).toEqual([]);
});

test('o que ele ganhou no primeiro dia volta em 3 dias; o resto, em 7', () => {
  const units = { u1: { sealedOn: '2026-12-07', quick: true as const }, u2: { sealedOn: '2026-12-07' } };
  expect(unitsDue(units, 'u3', '2026-12-10')).toEqual(['u1']);
  expect(unitsDue({ u1: { ...units.u1, last: '2026-12-10' } }, 'u3', '2026-12-13')).toEqual([]);
});

test('onde a escada começa, e quando a lição abre sozinha', () => {
  const b = (forges: { date: string; first: number; max: number }[], units = {}): Book => ({ unit: { id: 'u5', startedOn: '', forges }, units });
  const bad = [{ date: '2026-12-09', first: 2, max: 6 }];
  const fair = [{ date: '2026-12-09', first: 4, max: 6 }];
  expect([b([]), b([], { u4: { sealedOn: '2026-12-09', quick: true } }), b(bad), b(fair)].map((x) => startStep(x, '2026-12-10'))).toEqual([2, 3, 1, 2]);
  expect([b([]), b(bad), b(fair)].map((x) => lessonFirst(currentUnit(x), '2026-12-10'))).toEqual([true, true, false]);
});

test('terminou o último assunto: vem a mistura, com 6 assuntos por dia e todos rodando', () => {
  const date = (d: number): string => `2027-01-${String(d).padStart(2, '0')}`;
  let book: Book = { unit: { id: 'u20', startedOn: '', forges: [{ date: '2026-12-31', first: 6, max: 6 }] }, units: Object.fromEntries(UNIT_ORDER.slice(0, 19).map((u) => [u, { sealedOn: '2026-12-01' }])) };
  const last = closeForge(book, { date: date(1), unitId: 'u20', items: [], perItem: [], first: 5, max: 6 });
  expect([last.seals[0], last.unit.id]).toEqual(['u20', MIX]);
  book = last;
  const met = new Set<string>();
  for (let d = 2; d <= 6; d++) {
    const units = mixUnits(book.units, date(d));
    expect(new Set(units).size).toBe(6);
    units.forEach((u) => met.add(u));
    const slots = mixSlotsFor(units, d, 5);
    expect(slots.every((s, i) => s.gap.from === units[i])).toBe(true);
    const done = closeForge(book, { date: date(d), unitId: MIX, items: slots.map((s) => s.gap), perItem: [1, 1, 1, 1, 1, d === 2 ? 0 : 1], first: 6, max: 6 });
    expect([done.unit.id, done.seals.length]).toEqual([MIX, 0]);
    // errou na mistura: a medalha perde o brilho e aquele assunto volta amanhã, primeiro da fila
    if (d === 2) { expect(done.units[units[5]!]?.dull).toBe(true); expect(mixUnits(done.units, date(3))[0]).toBe(units[5]); }
    book = done;
  }
  expect(met.size).toBe(20);
  expect(oldBarsFor(book, date(20), () => { throw new Error('na mistura não há barra de medalha extra'); })).toEqual([]);
  expect(UNIT_ORDER.includes(studyUnit(book, date(7)) as 'u1')).toBe(true);
  expect(medalsOf(book).every((m) => m.state === 'won' || m.state === 'dull')).toBe(true);
});

test('quem parou no "because" quando ele era o último segue para o assunto 11', () => {
  const units = Object.fromEntries(UNIT_ORDER.slice(0, 10).map((u) => [u, { sealedOn: '2026-12-01' }]));
  expect(currentUnit({ unit: { id: 'u10', startedOn: '', forges: [] }, units }, '2026-12-10').id).toBe('u11');
});

test('na barra de montar há uma peça errada, e as peças nunca vêm na ordem da frase', () => {
  const build = frasesOf('u1').map((f) => slotOf(f, 1).build);
  expect(build.every((b) => b?.kind === 'scramble' && Boolean(b.decoy) && !b.words.includes(b.decoy ?? ''))).toBe(true);
  for (let s = 0; s < 200; s++) expect(piecesOrder(['I want', 'to play', 'soccer', 'play'], s).join()).not.toBe('0,1,2,3');
});

void run();
