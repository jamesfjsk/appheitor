// As barras da Ferraria (§9.3 e §9.11): 6 frases por dia, sem repetir em 6 dias. Sem IA. A escada está em forgeLadder.ts.

import { BARS } from '../../config/englishUnits';
import type { ForgeItem, ForgeSlot } from '../../types/english';
import { deckOf, slotOf } from './forgeBank';
import { mixSeed, seededShuffle, seedFromString } from './shuffle';

/** A ordem de cada criança é fixa no assunto: assim o dia 2 nunca repete o dia 1, sem guardar nada. */
export const deckSeedOf = (uid: string, unit: string): number => seedFromString(`${uid}|${unit}`);

/**
 * As 6 frases do dia. `again`: o pai pediu outra Ferraria no mesmo dia; vêm frases de pelo menos 3 dias à frente.
 */
export function forgeSlotsFor(unit: string, dayInUnit: number, deckSeed: number, seed: number, again = 0): ForgeSlot[] {
  const deck = deckOf(unit, deckSeed);
  const pages = Math.floor(deck.length / BARS);
  const page = (((dayInUnit - 1 + (again ? 3 + (again % 3) : 0)) % pages) + pages) % pages;
  return seededShuffle(deck.slice(page * BARS, page * BARS + BARS), seed).map((f, i) => slotOf(f, mixSeed(seed, i)));
}

/** Depois do último assunto: uma frase de cada assunto pedido, marcada com o assunto dela. */
export function mixSlotsFor(units: string[], dayIndex: number, seed: number): ForgeSlot[] {
  return units.map((unit, i) => {
    const deck = deckOf(unit, seedFromString(unit));
    const slot = slotOf(deck[dayIndex % deck.length]!, mixSeed(seed, i));
    return Object.fromEntries(Object.entries(slot).map(([k, item]) => [k, { ...item, from: unit }])) as unknown as ForgeSlot;
  });
}

/** Barra da medalha: escolher ou escrever, que é onde a regra aparece. Roda com o dia, para não repetir a da semana passada. */
export function oldBarOf(unit: string, day: number, seed: number): ForgeItem {
  const deck = deckOf(unit, seedFromString(unit));
  const slot = slotOf(deck[((day % deck.length) + deck.length) % deck.length]!, seed);
  return (day % 2 === 1 && slot.type) || slot.gap;
}

// ---------- conferência ----------

export function checkForgeItem(item: ForgeItem): string[] {
  const problems: string[] = [];
  if (!item.rule) problems.push('regra');
  if (item.kind === 'gap') {
    if (item.options.length < 2) problems.push('opcoes');
    if (item.answer < 0 || item.answer >= item.options.length) problems.push('resposta');
    if (item.sentence.split('___').length !== 2 && item.sentence !== 'Qual está certa?') problems.push('buraco');
  } else if (item.kind === 'scramble') {
    if (item.words.length < 2 || item.words.length > 5) problems.push('pecas');
    const all = [...item.words, ...(item.decoy ? [item.decoy] : [])].map((w) => w.toLowerCase());
    if (new Set(all).size !== all.length) problems.push('repetida');
    if (item.words.join(' ') !== item.answer) problems.push('ordem');
  } else {
    if (item.accepted.length < 1) problems.push('aceite');
    if (item.sentence.split('___').length !== 2) problems.push('buraco');
  }
  return problems;
}

/** Só uma opção é a certa. As outras são a forma errada da mesma regra. */
export function soleAnswer(item: ForgeItem): boolean {
  if (item.kind === 'gap') return new Set(item.options.map((o) => o.toLowerCase())).size === item.options.length;
  if (item.kind === 'scramble') return new Set(item.words).size === item.words.length;
  return item.accepted.length > 0 && new Set(item.accepted.map((s) => s.toLowerCase())).size === item.accepted.length;
}

export function typedAccepts(item: ForgeItem, said: string): boolean {
  if (item.kind !== 'typed') return false;
  const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
  const got = norm(said);
  return item.accepted.some((form) => norm(form) === got);
}
