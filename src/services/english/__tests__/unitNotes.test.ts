import { expect, run, test } from './harness';
import { UNIT_ORDER, unitById } from '../../../config/englishUnits';
import { cardFor, findForbiddenTokens, levelFor } from '../../../config/englishLevels';
import { noteFromUnit } from '../units';
import { allPegsOn, pegLit, trayForStage } from '../notePlay';
import { normalizedTokens } from '../notePrecheck';

const notes = UNIT_ORDER.flatMap((id) => unitById(id).notes.map((_, i) => noteFromUnit(unitById(id), i)));

test('recado da unidade: a frase-guia acende os três pregos, e o quadro vazio nenhum', () => {
  expect(notes.length).toBe(50);
  for (const n of notes) {
    expect(n.mustInclude.length).toBe(3);
    if (!allPegsOn(n.model, n.mustInclude)) throw new Error(`frase-guia não acende tudo: ${n.model}`);
    if (pegLit('', n.mustInclude).some(Boolean)) throw new Error(`quadro vazio acende prego: ${n.model}`);
  }
});

test('recado da unidade: as chaves são palavras da frase-guia, nada de português (23/10)', () => {
  for (const n of notes) {
    const model = new Set(normalizedTokens(n.model));
    for (const info of n.mustInclude) {
      const first = normalizedTokens(info.en[0]);
      if (!first.length || first.some((t) => !model.has(t))) throw new Error(`chave fora da frase: "${info.en[0]}" em ${n.model}`);
    }
  }
  const umbrella = noteFromUnit(unitById('u2'), 1);
  expect(pegLit('There is an umbrella in my bag.', umbrella.mustInclude)).toEqual([true, false, false]);
  expect(pegLit('I have a ball. It is new.', umbrella.mustInclude)).toEqual([false, true, true]);
});

test('recado da unidade: no degrau "escrever" o banco aparece com as palavras da frase', () => {
  for (const n of notes) {
    const tray = trayForStage(1, n.model, n.wordBank);
    if (tray.length < 5) throw new Error(`banco vazio no degrau 1: ${n.model}`);
  }
  const umbrella = noteFromUnit(unitById('u2'), 1);
  const tray = trayForStage(1, umbrella.model, umbrella.wordBank);
  expect(tray.includes('umbrella') && tray.includes('ball') && tray.includes('new')).toBe(true);
  // "I" e nomes não viram minúscula; o começo de frase vira
  expect(tray.includes('I') && !tray.includes('i')).toBe(true);
  expect(tray.includes('there') && !tray.includes('There')).toBe(true);
  const leo = noteFromUnit(unitById('u7'), 1);
  expect(trayForStage(1, leo.model, leo.wordBank).includes('Leo')).toBe(true);
});

test('assunto acima do cartão: o recado dele passa no próprio assunto e não passa sem ele', () => {
  for (const id of UNIT_ORDER) {
    const u = unitById(id);
    if (!u.mark) continue;
    for (const n of u.notes) {
      if (!new RegExp(u.mark, 'i').test(n.model)) throw new Error(`${id}: o modelo não usa o assunto: ${n.model}`);
      const left = findForbiddenTokens(n.model, u.level, u.beyond);
      if (left.length) throw new Error(`${id}: ainda proibido ${left.join()} em ${n.model}`);
    }
    const card = cardFor(levelFor(u.level), u.beyond);
    if (card.promptForbidden.length >= levelFor(u.level).promptForbidden.length) throw new Error(`${id}: o cartão não abriu`);
  }
  expect(findForbiddenTokens('I played soccer.', 2)).toEqual(['played']);
});

void run();
