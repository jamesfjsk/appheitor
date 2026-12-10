// A palavra da frase que decide a resposta. Quando ele erra, é ela que acende na barra: "apple" pede an, "three" pede -s.
import type { ForgeItem } from '../../types/english';

export interface BarToken {
  t: string;
  gap: boolean;
  /** Cola na anterior, sem espaço (ponto e interrogação). */
  glue: boolean;
}

export const PAIR = 'Qual está certa?';
export const isPair = (item: ForgeItem): boolean => item.kind === 'gap' && item.sentence === PAIR;

export function barTokens(sentence: string): BarToken[] {
  return sentence.split(/\s+/).filter(Boolean).flatMap((word) => {
    const gap = word.startsWith('___');
    const end = /[.?!,]+$/.exec(word)?.[0] ?? '';
    // a interrogação sai da palavra porque, em some/any, é ela que decide
    if (gap || end === '?') return [{ t: gap ? '' : word.slice(0, word.length - end.length), gap, glue: false }, ...(end ? [{ t: end, gap: false, glue: true }] : [])];
    return [{ t: word, gap: false, glue: false }];
  });
}

/** Posições que acendem. Vale para escolher e escrever; a frase montada ensina de outro jeito (o que está certo fica preso). */
export function clueOf(unit: string, item: ForgeItem): number[] {
  if (item.kind === 'scramble' || isPair(item)) return [];
  if (item.clue?.length) return item.clue;
  const row = barTokens(item.sentence);
  const at = row.findIndex((w) => w.gap);
  if (at < 0) return [];
  const words = row.map((w, i) => ({ ...w, i })).filter((w) => !w.gap && (!w.glue || w.t === '?'));
  const before = words.filter((w) => w.i < at), after = words.filter((w) => w.i > at);
  const prev = before.slice(-1), next = after.slice(0, 1);
  const is = (w: { t: string }[], ...t: string[]): boolean => t.includes(w[0]?.t.toLowerCase() ?? '');
  const pick = ((): { i: number }[] => {
    switch (unit) {
      case 'u1': case 'u7': return before;
      case 'u2': return next;
      case 'u3': return next.length ? next : prev;
      case 'u4': return after.slice(0, 2);
      case 'u5': return item.kind === 'typed' ? [...prev, ...next] : prev;
      case 'u6': return is(prev, 'can') ? prev : [...before, ...next];
      case 'u8': return is(prev, "doesn't", "don't") ? prev : before;
      case 'u9': {
        const mark = words.filter((w) => w.t === '?' || w.t.toLowerCase() === "don't");
        return mark.length ? mark : prev;
      }
      case 'u10': return is(prev, 'because') ? prev : after;
      default: return prev;
    }
  })();
  return pick.map((w) => w.i);
}

/** O que muda de uma frase errada para a certa: o começo e o fim iguais, e o pedaço do meio de cada uma. */
export function diffOf(wrong: string, right: string): { head: string; bad: string; good: string; tail: string } {
  const a = wrong.split(' '), b = right.split(' ');
  let i = 0, j = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const mid = (w: string[]): string => w.slice(i, w.length - j).join(' ');
  return { head: a.slice(0, i).join(' '), bad: mid(a), good: mid(b), tail: j ? a.slice(-j).join(' ') : '' };
}
