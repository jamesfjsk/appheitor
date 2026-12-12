import type React from 'react';

/** O que ele escreve pode ter 320 letras: placa cheia, letra menor, e o texto aparece inteiro. */
export const plaqueFit = (text: string): React.CSSProperties => ({ '--placa-k': text.length > 190 ? 0.68 : text.length > 90 ? 0.84 : 1 } as React.CSSProperties);
