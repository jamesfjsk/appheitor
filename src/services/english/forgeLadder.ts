// A escada da Ferraria (§9.11): a barra fica mais difícil quando ele acerta e mais fácil quando ele erra. Módulo puro, com teste.

import type { ForgeContent, ForgeItem, ForgeKind, ForgeSlot, ForgeStep } from '../../types/english';
import { seededShuffle } from './shuffle';

/** 1 escolher entre 2; 2 entre 3; 3 montar; 4 escrever. Dois acertos seguidos sobem, um erro desce. */
export function stepAfter(start: ForgeStep, oks: boolean[]): ForgeStep {
  let step: number = start;
  let run = 0;
  for (const ok of oks) {
    if (!ok) { step = Math.max(1, step - 1); run = 0; } else if (++run === 2) { step = Math.min(4, step + 1); run = 0; }
  }
  return step as ForgeStep;
}

/** A barra do passo. No alto, montar e escrever se alternam; frase que não sabe ser aquela barra vira a mais próxima. */
export function kindFor(slot: ForgeSlot, step: ForgeStep, last?: ForgeKind): ForgeKind {
  if (step === 1) return 'choose';
  if (step === 2) return 'gap';
  const want: ForgeKind[] = step === 3 || last === 'type' ? ['build', 'type'] : ['type', 'build'];
  return want.find((k) => slot[k]) ?? 'gap';
}

/** As barras como ele jogou: `kinds` diz que forma cada frase tomou. Sem escada (plano antigo), as do plano. */
export function playedItems(content: Pick<ForgeContent, 'items' | 'ladder'>, kinds: unknown): ForgeItem[] {
  const list = Array.isArray(kinds) ? (kinds as ForgeKind[]) : [];
  return content.items.map((item, i) => content.ladder?.[i]?.[list[i] as ForgeKind] ?? item);
}

/** Quantas das barras do dia eram de montar ou escrever. */
export const hardCount = (items: ForgeItem[]): number => items.filter((it) => !it.old && it.kind !== 'gap').length;

/** Ordem das peças na mesa. Nunca a da frase: até 10/12/2026 elas vinham prontas, e bastava tocar da esquerda para a direita. */
export function piecesOrder(words: string[], seed: number): number[] {
  const idx = seededShuffle(words.map((_, i) => i), seed);
  if (idx.length > 1 && idx.every((v, i) => v === i)) idx.push(idx.shift() as number);
  return idx;
}
