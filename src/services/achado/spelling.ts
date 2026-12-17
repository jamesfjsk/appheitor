// ========================================
// A palavra da placa se conserta (aprovado pelo pai em 16/12/2026). O Sábio lê a placa e aponta até 2 palavras
// escritas errado; a letra errada cai e ele escolhe a certa entre 3, ouvindo a palavra. Acertou: a letra encaixa
// e aparece a família (deixa, deixar, deixaria), para levar a regra e não só a palavra.
// Módulo puro: sem React, sem Firebase.
// ========================================

import type { AnswerItem } from '../answers/answers';

/** O que o Sábio devolve: a palavra como ele escreveu, a certa e a família dela. */
export interface SpellFix {
  de: string;
  para: string;
  familia: string[];
}

/** Uma palavra pronta para a cena: o pedaço errado sai e fica a lacuna entre `head` e `tail`. */
export interface SpellGap {
  de: string;
  para: string;
  head: string;
  tail: string;
  /** O que ele escreveu no lugar (pode ser vazio: faltou letra). */
  wrong: string;
  right: string;
  /** As 3 placas, já embaralhadas. */
  opts: string[];
  /** Outras palavras da família, com a mesma letra. Pode vir vazio. */
  familia: string[];
}

/** O que ele fez em cada palavra. */
export interface SpellTry {
  gap: SpellGap;
  /** Primeira placa que tocou. */
  pick: string;
  ok: boolean;
  /** Acertou depois de errar. */
  second: boolean;
  ms: number;
}

export const MAX_FIXES = 2;

const LETTERS = /^[a-zà-ÿ]+$/i;
const strip = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Letras que se confundem: as placas erradas saem da mesma turma da certa. */
const GROUPS: string[][] = [
  ['s', 'ss', 'c', 'ç', 'z', 'x', 'ch', 'sc', 'xc'],
  ['o', 'u'],
  ['e', 'i'],
  ['l', 'u', 'r'],
  ['r', 'rr'],
  ['g', 'j', 'gu'],
  ['m', 'n'],
  ['qu', 'c', 'k'],
  ['lh', 'li', 'l'],
  ['nh', 'ni', 'n'],
  ['h', 'ch', 'lh', 'nh'],
];
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const FILL = ['s', 'z', 'r', 'l', 'm', 'n', 'c', 't'];

/** Embaralha com semente: a mesma placa, as mesmas posições. */
function shuffle<T>(xs: T[], seed: number): T[] {
  const out = [...xs];
  let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** As duas placas erradas: da turma da certa, nunca a dele (ela caiu) nem a certa. */
function decoys(right: string, wrong: string): string[] {
  const r = right.toLowerCase();
  const w = wrong.toLowerCase();
  const pool: string[] = [];
  for (const g of GROUPS) if (g.includes(r)) for (const x of g) if (x !== r && x !== w && !pool.includes(x)) pool.push(x);
  const extra = /^[aeiou]+$/.test(r) ? VOWELS : FILL;
  for (const x of extra) if (pool.length < 2 && x !== r && x !== w && !pool.includes(x)) pool.push(x);
  return pool.slice(0, 2);
}

/**
 * A lacuna: o que sobra igual no começo e no fim, e o pedaço que muda. Quando falta letra (o pedaço dele é
 * vazio), a lacuna pega uma letra a mais, para sempre haver o que encaixar. Pedaço maior que 3 letras não é
 * troca de letra: não vira cena.
 */
export function gapOf(fix: SpellFix, seed = 1): SpellGap | null {
  // minúscula: uma placa com maiúscula entregaria a certa ("Ch" no começo da frase); applyFixes devolve a maiúscula
  const a = fix.de.normalize('NFC').toLowerCase();
  const b = fix.para.normalize('NFC').toLowerCase();
  // compara sem acento: acento não vira cena, e a lacuna fica só na letra trocada ("tranzito": s ou z)
  const al = strip(a).toLowerCase();
  const bl = strip(b).toLowerCase();
  if (!LETTERS.test(a) || !LETTERS.test(b) || al === bl || al.length !== a.length || bl.length !== b.length) return null;
  let i = 0;
  while (i < al.length && i < bl.length && al[i] === bl[i]) i++;
  let j = 0;
  while (j < al.length - i && j < bl.length - i && al[al.length - 1 - j] === bl[bl.length - 1 - j]) j++;
  if (i + j >= bl.length && i > 0) i--; // faltou letra só no começo do pedaço: a lacuna pega a anterior
  else if (i + j >= bl.length && j > 0) j--;
  // letra dobrada: a lacuna pega a vizinha igual, para a escolha ser "ss ou s" e não "s a mais" (pasou: pa_ou)
  const rep = (seg: string, c: string | undefined): boolean => !!c && seg.length > 0 && [...seg].every((x) => x === c);
  while (i > 0 && (rep(bl.slice(i, bl.length - j), bl[i - 1]) || rep(al.slice(i, al.length - j), al[i - 1]))) i--;
  const right = b.slice(i, b.length - j);
  const wrong = a.slice(i, a.length - j);
  if (!right || right.length > 3 || wrong.length > 4) return null;
  const two = decoys(right, wrong);
  if (two.length < 2) return null;
  const head = b.slice(0, i);
  const tail = b.slice(b.length - j);
  const lower = right.toLowerCase();
  const familia = fix.familia
    .map((w) => w.trim())
    .filter((w) => LETTERS.test(w) && w.length <= 14 && w.toLowerCase() !== b.toLowerCase() && w.toLowerCase().includes(lower))
    .filter((w, k, all) => all.findIndex((x) => x.toLowerCase() === w.toLowerCase()) === k)
    .slice(0, 2);
  return { de: a, para: b, head, tail, wrong, right, opts: shuffle([right, ...two], seed + a.length), familia };
}

/** Onde a letra certa fica na palavra da família, para pintar: no mesmo lugar, se a palavra começa igual. */
export function markIn(word: string, gap: Pick<SpellGap, 'head' | 'right'>): [string, string, string] {
  const w = word.toLowerCase();
  const r = gap.right.toLowerCase();
  const at = w.startsWith(gap.head.toLowerCase()) && w.slice(gap.head.length).startsWith(r) ? gap.head.length : w.indexOf(r);
  if (at < 0) return [word, '', ''];
  return [word.slice(0, at), word.slice(at, at + r.length), word.slice(at + r.length)];
}

const wordRe = (w: string): RegExp => new RegExp(`(^|[^a-zà-ÿ])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^a-zà-ÿ])`, 'gi');

/**
 * O que o Sábio mandou, conferido: só palavra que está mesmo no texto dele, de letras, que muda pouco, e no
 * máximo 2. Nomes (que o achado escreve com maiúscula) ficam como ele escreveu.
 */
export function parseFixes(raw: unknown, text: string, names: readonly string[] = []): SpellFix[] {
  if (!Array.isArray(raw)) return [];
  const out: SpellFix[] = [];
  const keep = new Set(names.map((n) => n.toLowerCase()));
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const o = r as { de?: unknown; para?: unknown; familia?: unknown };
    const de = typeof o.de === 'string' ? o.de.trim() : '';
    const para = typeof o.para === 'string' ? o.para.trim() : '';
    if (!LETTERS.test(de) || !LETTERS.test(para) || de.toLowerCase() === para.toLowerCase()) continue;
    if (Math.abs(de.length - para.length) > 3 || keep.has(de.toLowerCase())) continue;
    if (!wordRe(de).test(text)) continue;
    if (out.some((x) => x.de.toLowerCase() === de.toLowerCase())) continue;
    const familia = Array.isArray(o.familia) ? o.familia.filter((x): x is string => typeof x === 'string') : [];
    out.push({ de, para, familia });
    if (out.length === MAX_FIXES) break;
  }
  return out;
}

/** As que viram cena (as que têm lacuna boa), na ordem em que aparecem no texto. */
export function gapsOf(fixes: readonly SpellFix[], text: string, seed = 1): SpellGap[] {
  const at = (w: string): number => text.toLowerCase().search(wordRe(w.toLowerCase()));
  return fixes.flatMap((f, i) => gapOf(f, seed + i) ?? []).sort((x, y) => at(x.de) - at(y.de));
}

/** O texto com as palavras consertadas. A primeira letra maiúscula dele continua maiúscula. */
export function applyFixes(text: string, gaps: readonly Pick<SpellGap, 'de' | 'para'>[]): string {
  let out = text;
  for (const g of gaps) {
    out = out.replace(wordRe(g.de), (_m, pre: string, w: string) => {
      const up = w[0] !== w[0]!.toLowerCase();
      return pre + (up ? g.para[0]!.toUpperCase() + g.para.slice(1) : g.para);
    });
  }
  return out;
}

/** Com uma placa no lugar da lacuna: "deissaria". */
export const withPiece = (g: Pick<SpellGap, 'head' | 'tail'>, piece: string): string => `${g.head}${piece}${g.tail}`;

/** Cada palavra conta para o nível de português, em "como se escreve". Não entra no placar nem no ouro do dia. */
export function spellItems(tries: readonly SpellTry[]): AnswerItem[] {
  return tries.map((t) => ({
    skill: 'por_escreve',
    d: 2,
    q: `Como se escreve: ${t.gap.head}_${t.gap.tail}`,
    opts: t.gap.opts,
    key: t.gap.opts.indexOf(t.gap.right),
    pick: t.gap.opts.indexOf(t.pick),
    ok: t.ok,
    ms: Math.round(t.ms),
    ...(t.second ? { second: true } : {}),
    ...(t.ok ? {} : { trap: `Escreveu "${t.gap.de}"; com ${t.pick} fica "${withPiece(t.gap, t.pick)}".` }),
  }));
}
