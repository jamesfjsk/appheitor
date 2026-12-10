// O banco de frases da Ferraria. Uma frase escrita à mão vira até 4 barras: escolher entre 2, entre 3, montar e escrever.
// O formato das linhas está em src/data/forge/frases1.ts. Sem IA. Módulo puro, com teste.

import { FRASES_1 } from '../../data/forge/frases1';
import { FRASES_2 } from '../../data/forge/frases2';
import type { ForgeItem, ForgeSlot } from '../../types/english';
import { barTokens } from './clue';
import { createRng, mixSeed, seededShuffle } from './shuffle';

export interface Frase {
  rule: string;
  /** Frase com ___ no lugar da palavra que decide. */
  gapped: string;
  full: string;
  pt: string;
  /** A certa é sempre a primeira. */
  options: string[];
  /** Peças na ordem da frase; `at` é a da palavra que decide. */
  pieces: string[];
  at: number;
  /** Palavras que acendem no erro, quando a linha marca com ^. Sem marca, quem escolhe é clue.ts. */
  clue: number[];
  canBuild: boolean;
  /** O que a barra de escrever pede. null: esta frase não tem barra de escrever. */
  ask: string | null;
}

const TARGET = /^\[(.+)\]([.?!,]*)$/;
const plain = (s: string): string => s.replace(/\^/g, '');

function parseLine(line: string, rule: string): Frase {
  const [left = '', pt = '', ask = ''] = line.split(' # ').map((s) => s.trim());
  const canBuild = !left.startsWith('! ');
  const raw = left.replace(/^! /, '').split(' / ').map((s) => s.trim());
  const at = raw.findIndex((p) => TARGET.test(p));
  if (at < 0 || raw.filter((p) => TARGET.test(p)).length !== 1) throw new Error(`Ferraria: frase sem uma palavra que decide: ${line}`);
  const [, inside, end] = TARGET.exec(raw[at]!)!;
  const options = inside!.split('|');
  const marked = raw.map((p, i) => (i === at ? `___${end}` : p)).join(' ');
  const clue = barTokens(marked).flatMap((w, i, all) => (w.t.startsWith('^') || (w.glue && all[i - 1]?.t.endsWith('^')) ? [i] : []));
  const pieces = raw.map((p, i) => (i === at ? `${options[0]}${end}` : plain(p)));
  const gapped = plain(marked);
  return { rule, gapped, full: gapped.replace('___', options[0]!), pt, options, pieces, at, clue, canBuild, ask: ask || null };
}

function parse(text: string): Frase[] {
  let rule = '';
  const out: Frase[] = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('= ')) rule = line.slice(2);
    else out.push(parseLine(line, rule));
  }
  return out;
}

const SOURCE: Record<string, string> = { ...FRASES_1, ...FRASES_2 };
const cache = new Map<string, Frase[]>();

export function frasesOf(unit: string): Frase[] {
  const id = SOURCE[unit] ? unit : 'u1';
  let list = cache.get(id);
  if (!list) cache.set(id, (list = parse(SOURCE[id]!)));
  return list;
}

/** O que também vale quando ele escreve. */
const ALSO: Record<string, string[]> = {
  "can't": ['cant', 'cannot', 'can not'],
  "don't": ['dont', 'do not'],
  "doesn't": ['doesnt', 'does not'],
  "didn't": ['didnt', 'did not'],
};

function gapItem(f: Frase, count: number, seed: number): ForgeItem {
  const take = f.options.slice(0, count);
  const order = seededShuffle(take.map((_, i) => i), mixSeed(seed, f.gapped + count));
  return { kind: 'gap', sentence: f.gapped, options: order.map((i) => take[i]!), answer: order.indexOf(0), rule: f.rule, pt: f.pt, ...(f.clue.length ? { clue: f.clue } : {}) };
}

/** As barras que esta frase sabe ser. Na de montar entra uma peça errada junto: sem ela, bastava pôr em ordem. */
export function slotOf(f: Frase, seed: number): ForgeSlot {
  const end = /[.?!,]*$/.exec(f.pieces[f.at]!)![0];
  return {
    choose: gapItem(f, 2, seed),
    gap: gapItem(f, 3, seed + 1),
    ...(f.canBuild
      ? { build: { kind: 'scramble' as const, words: f.pieces, decoy: `${f.options[1]}${end}`, answer: f.full, rule: f.rule, pt: f.pt } }
      : {}),
    ...(f.ask
      ? {
          type: {
            kind: 'typed' as const, prompt: f.ask === '*' ? f.gapped : `${f.gapped} (${f.ask})`, sentence: f.gapped,
            accepted: [f.options[0]!, ...(ALSO[f.options[0]!.toLowerCase()] ?? [])], rule: f.rule, pt: f.pt, ...(f.clue.length ? { clue: f.clue } : {}),
          },
        }
      : {}),
  };
}

/** As frases do assunto embaralhadas, com cada regra espalhada por igual: todo dia tem um pouco de cada. */
export function deckOf(unit: string, seed: number): Frase[] {
  const groups = new Map<string, Frase[]>();
  for (const f of frasesOf(unit)) {
    const key = `${f.rule}|${f.options[0]!.toLowerCase()}`;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  // quem tem uma palavra certa por frase (plural, verbos) é um grupo só, o da regra
  const byRule = new Map<string, Frase[]>();
  for (const f of frasesOf(unit)) byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
  const lots = [...groups.values()].every((g) => g.length >= 3) ? groups : byRule;
  const rng = createRng(mixSeed(seed, unit));
  return [...lots.values()]
    .flatMap((lot) => seededShuffle(lot, rng).map((f, i) => ({ f, at: (i + rng()) / lot.length })))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.f);
}
