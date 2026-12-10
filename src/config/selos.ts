// Selos do Ferreiro: uma medalha por assunto de inglês, com o objeto da primeira frase de exemplo do banco (config/englishUnits.ts).
// Placa de seis lados para não se confundir com as medalhas redondas do Inspetor. Arte: design/selos-2026-12/.
const DIR = '/assets/village/selos/';

export const selo = (unit: string): string => `${DIR}${unit}.png`;
export const SELO = {
  /** Encaixe vazio na prancha. */
  vaga: `${DIR}vaga.png`,
  /** A que está sendo forjada. */
  crua: `${DIR}crua.png`,
  /** 6 quadros de 48x44. */
  giro: `${DIR}giro.png`,
  /** 4 quadros de 50x47: vazia, metal, placa torta, placa lisa. */
  bigorna: `${DIR}bigorna.png`,
  forja: `${DIR}forja.webp`,
} as const;
export const SELO_W = 48;
export const SELO_H = 44;
