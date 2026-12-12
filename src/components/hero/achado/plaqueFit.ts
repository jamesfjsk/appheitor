import type React from 'react';

/** O que ele escreve pode ter 320 letras: placa cheia, letra menor, e o texto aparece inteiro. */
export const plaqueFit = (text: string): React.CSSProperties => ({ '--placa-k': text.length > 190 ? 0.68 : text.length > 90 ? 0.84 : 1 } as React.CSSProperties);

/**
 * O começo escolhido ("Eu traria, porque ") mais o que ele escreveu. O teclado do tablet põe maiúscula na
 * primeira letra, e no meio da frase ela fica errada: vira minúscula, a não ser que a palavra seja um nome que o
 * próprio achado escreve com maiúscula (Júpiter, Brasil) ou uma sigla.
 */
export function joinPlaque(side: string, text: string, names: string): string {
  if (!side) return text.trim();
  const body = text.trimStart();
  const word = (/^\S+/.exec(body)?.[0] ?? '').replace(/[^\p{L}]/gu, '');
  const sigla = word.length >= 2 && word === word.toUpperCase();
  const keep = !word || sigla || names.split(/[^\p{L}]+/u).includes(word);
  return `${side}${keep ? body : body.charAt(0).toLowerCase() + body.slice(1)}`.trim();
}
