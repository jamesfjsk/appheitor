// Temporada de Natal: liga e desliga sozinha pela data de Brasília (1 a 31 de dezembro). Módulo puro.

/** Último dia da festa (inclusive). No dia seguinte a Vila volta ao normal. */
export const NATAL_FIM = '12-31';
const NATAL_INICIO = '12-01';

export function isNatal(date?: string | null): boolean {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const md = date.slice(5);
  return md >= NATAL_INICIO && md <= NATAL_FIM;
}

/** Peças que o Mercado só vende na temporada. O que já foi comprado continua de quem comprou. */
export const NATAL_ITENS: ReadonlySet<string> = new Set(['top_sueter', 'top_noel', 'bottom_noel', 'shoes_noel', 'cape_noel', 'pet_reindeer']);

const BASE = '/assets/village/natal/';
const V = '?v=1';
export const natalArt = (name: string): string => `${BASE}${name}.png${V}`;

/** Construções com versão de Natal (design/natal-2026-12/exportar.cjs). */
const PREDIOS: Record<string, number> = {
  casa: 3, fornalha: 3, bau: 3, museu: 3, cofre: 3, mesa: 3, torre: 3, laboratorio: 4, campinho: 3, mercado: 1, agenda: 1, arena: 1,
};
/** A folha de Natal tem folga em volta por causa da neve: a peça ocupa 300 de 340. */
export const NATAL_FOLGA = 340 / 300;

/** Troca o desenho da construção pelo de Natal; nulo quando não existe. */
export function natalBuilding(src: string): { art: string; luz: string } | null {
  const m = /\/buildings\/([a-z]+)-(\d)\.png/.exec(src);
  if (!m || Number(m[2]) > (PREDIOS[m[1]] || 0) || Number(m[2]) < 1) return null;
  return { art: natalArt(`${m[1]}-${m[2]}`), luz: natalArt(`${m[1]}-${m[2]}-luz`) };
}

/** Enfeites parados no chão da Vila: pé da peça e tamanho. */
export const NATAL_ENFEITES: ReadonlyArray<{ id: string; art: string; x: number; y: number; w: number; h: number }> = [
  { id: 'boneco', art: 'boneco', x: 986, y: 618, w: 54, h: 70 },
  { id: 'presentes-d', art: 'presentes', x: 358, y: 632, w: 55, h: 46 },
  { id: 'presentes-e', art: 'presentes', x: 226, y: 634, w: 55, h: 46 },
  { id: 'treno', art: 'treno', x: 560, y: 630, w: 66, h: 62 },
];

// ── Árvore das missões ────────────────────────────────────────────────────
export const ARVORE = { x: 292, y: 630, w: 108, h: 183 } as const;

export interface ArvoreEnfeite { col: number; x: number; y: number; rgb: [number, number, number]; r: number; luzes?: Array<[number, number]> }
/** Enfeites na ordem em que acendem: de baixo para cima; a estrela é a última e só acende com o dia completo. */
export const ARVORE_ENFEITES: ReadonlyArray<ArvoreEnfeite> = [
  { col: 11, x: 59, y: 129, r: 13, rgb: [255, 200, 90], luzes: [[89, 115], [82, 122], [75, 127], [66, 131], [55, 134], [45, 137], [34, 135], [27, 132]] },
  { col: 7, x: 21, y: 138, r: 15, rgb: [255, 178, 60] },
  { col: 8, x: 81, y: 136, r: 15, rgb: [255, 84, 84] },
  { col: 6, x: 41, y: 127, r: 15, rgb: [206, 110, 255] },
  { col: 5, x: 34, y: 106, r: 15, rgb: [255, 84, 84] },
  { col: 3, x: 23, y: 101, r: 15, rgb: [160, 130, 255] },
  { col: 4, x: 73, y: 99, r: 15, rgb: [255, 178, 60] },
  { col: 10, x: 58, y: 90, r: 13, rgb: [255, 200, 90], luzes: [[81, 77], [76, 81], [69, 86], [61, 91], [52, 96], [42, 98], [29, 96]] },
  { col: 2, x: 39, y: 78, r: 15, rgb: [255, 84, 84] },
  { col: 1, x: 68, y: 62, r: 15, rgb: [96, 156, 255] },
  { col: 9, x: 55, y: 53, r: 13, rgb: [255, 200, 90], luzes: [[69, 45], [65, 50], [58, 55], [50, 57], [42, 57]] },
  { col: 0, x: 56, y: 45, r: 15, rgb: [255, 84, 84] },
  { col: 12, x: 55, y: 17, r: 46, rgb: [255, 214, 90] },
];

/** Quantos enfeites ficam acesos. Cada missão acende pelo menos um; a estrela espera a última. Dia sem missão: tudo aceso. */
export function arvoreAcesos(done: number, due: number): number {
  const total = ARVORE_ENFEITES.length;
  if (due <= 0 || done >= due) return total;
  if (done <= 0) return 0;
  return Math.max(1, Math.min(total - 1, Math.round((done / due) * (total - 1))));
}
