// Onde cada coisa da fazenda fica, no mundo de 1280 x 800 (a arte campos.webp é 2560 x 1600), a grade de andar e a câmera.
// Puro: sem React.

import { buildWalkMap, findPath, keepReachable, type Rect, type WalkMap } from './farmWalk';

export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }

export const WORLD_W = 1280;
export const WORLD_H = 800;
export const ASSET = '/assets/village/fazenda/';

// Fazenda "dois campos" (pai, 17/12/2026): arte campos.webp de 2560 x 1600, o mundo é a metade.
// As medidas abaixo são da prévia de 2560 x 1280; a arte final ganhou TOP px de céu em cima (e grama embaixo).
const TOP = 200;
// Dois campos de 4 x 3 canteiros pequenos, um de cada lado do caminho que sobe do portão.
const COLS_L = [[721, 828], [858, 962], [991, 1093], [1123, 1224]];
const COLS_R = [[1343, 1448], [1476, 1579], [1607, 1709], [1740, 1845]];
const ROWS_Y = [[447, 550], [597, 700], [753, 859]];
const box = ([x0, x1]: number[], [y0, y1]: number[]): Box => ({ x: x0! / 2, y: (y0! + TOP) / 2, w: (x1! - x0!) / 2, h: (y1! - y0!) / 2 });
const GRID: Box[] = ROWS_Y.flatMap((row) => [...COLS_L, ...COLS_R].map((col) => box(col, row)));

/** Portão: onde o Comerciante fica. Ele chega pela trilha de baixo. */
export const GATE: Pt = { x: 627, y: 656 };
export const GATE_OUT: Pt = { x: 627, y: 830 };

/**
 * Ordem em que os canteiros abrem: os da frente, colados no caminho do portão, primeiro; depois para os lados e para o fundo.
 * (O índice do canteiro no banco é a posição nesta lista: quem já abriu canteiros continua com o mesmo número deles.)
 */
export const PLOTS: Box[] = [...GRID].sort((p, q) => {
  const d = (b: Box): number => Math.abs(b.x + b.w / 2 - GATE.x) + (580 - (b.y + b.h / 2)) * 1.35;
  return d(p) - d(q);
});

/** Meio do canteiro e a linha onde a planta pisa. */
export const plotFoot = (i: number): Pt => {
  const p = PLOTS[i]!;
  return { x: p.x + p.w / 2, y: p.y + p.h * 0.86 };
};

/** Onde o herói para ao lado do canteiro: na passarela da direita, olhando para a planta (oeste). */
export const plotStand = (i: number): Pt => {
  const p = PLOTS[i]!;
  return { x: p.x + p.w + 9, y: p.y + p.h - 6 };
};

/** Caixote do Comerciante (pé), cesto ao lado e o lugar do herói (na grama, em frente ao caixote). */
export const CRATE: Pt = { x: 863, y: 668 };
export const CRATE_W = 64;
export const BASKET: Pt = { x: 918, y: 648 };
export const HOME: Pt = { x: 872, y: 592 };

/** Tamanho das coisas da terra (planta, praga, gota) em relação à fazenda antiga de canteiros grandes. */
export const PLOT_K = 0.66;

// ---------- onde se anda ----------
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0: x0 / 2, y0: (y0 + TOP) / 2, x1: x1 / 2, y1: (y1 + TOP) / 2 });
/** Chão: dentro da cerca e a trilha que sai pelo portão (medidas da arte). */
const FLOORS: Rect[] = [R(140, 356, 2430, 1080), R(1190, 1000, 1320, 1400)];
/** Parede: prédios, cercas de dentro, lago, poço, espantalho, postes do portão e o caixote (medidas da arte). */
const WALLS: Rect[] = [
  R(310, 190, 600, 450), // galpão de ferramentas
  R(595, 320, 700, 432), // lenha
  R(110, 380, 595, 668), // galinheiro e o cercado
  R(185, 680, 370, 905), // poço
  R(505, 820, 625, 885), // pé do espantalho
  R(160, 920, 585, 1095), // lago
  R(1900, 190, 2440, 632), // curral e celeiro
  R(2070, 615, 2405, 1000), // estufa
  R(1840, 870, 2005, 1015), // casinha do cachorro
  R(1490, 1010, 1800, 1140), // poste de amarrar e caixote
  R(1005, 940, 1100, 1145), // poste do portão (esquerda)
  R(1415, 940, 1495, 1145), // poste do portão (direita)
  R(700, 420, 1240, 880), // campo da esquerda (as passarelas de dentro abrem abaixo)
  R(1325, 420, 1860, 880), // campo da direita
];
/** Passarelas de tábua entre os canteiros: o herói anda nelas para chegar a cada canteiro. */
const LANES_IN: Rect[] = [
  ...[[828, 858], [962, 991], [1093, 1123], [1224, 1250], [1448, 1476], [1579, 1607], [1709, 1740], [1845, 1870]].map(([x0, x1]) => R(x0!, 430, x1!, 880)),
  ...[[550, 597], [700, 753]].flatMap(([y0, y1]) => [R(700, y0!, 1250, y1!), R(1320, y0!, 1870, y1!)]),
];

/** A grade de andar: chão menos parede, mais as passarelas de dentro dos campos. */
export const WALK: WalkMap = (() => {
  const m = buildWalkMap(WORLD_W, WORLD_H, FLOORS, WALLS, 8);
  const lanes = buildWalkMap(WORLD_W, WORLD_H, LANES_IN, [], 0);
  for (let k = 0; k < m.free.length; k++) if (lanes.free[k]) m.free[k] = 1;
  return keepReachable(m, HOME);
})();

/** Caminho do herói até o ponto, contornando o que é parede. */
export const route = (a: Pt, b: Pt): Pt[] => findPath(WALK, a, b);

export interface Camera {
  W: number; H: number;
  /** Escala do mundo e onde o canto do mundo cai na tela. */
  s: number; tx: number; ty: number;
  kind: 'larga' | 'baixa' | 'alta';
}

/** O que precisa caber: a cerca inteira (os dois campos, o galinheiro, o curral), o portão e o caixote. */
const ROI = { x0: 50, x1: 1230, y0: 250, y1: 740 };

/** No celular em pé a câmera mostra uma fatia da clareira deste tamanho (portão, caixote e três colunas) e anda de lado. */
const TALL_VIEW = 420;
/** Até onde a câmera em pé anda: do primeiro canteiro ao cesto. */
const PAN = { x0: 40, x1: 1240 };
/** Onde a câmera em pé fica parada quando ninguém a moveu: o portão, o caixote e o cesto à vista. */
export const PAN_HOME = 760;

/** Centro da câmera em pé, dentro do limite (a fatia nunca mostra fora da clareira útil). */
/** Escala em pé: a fatia de TALL_VIEW de largura, mas sempre enchendo a altura da tela (sem faixa vazia embaixo). */
const tallScale = (W: number, H: number): number => Math.max(Math.min(W / TALL_VIEW, H / (ROI.y1 - ROI.y0)), H / WORLD_H);

export function panClamp(W: number, H: number, x: number): number {
  const s = tallScale(W, H);
  const half = W / s / 2;
  return Math.min(Math.max(x, PAN.x0 + half), PAN.x1 - half);
}

/**
 * Câmera: cobre a tela com a clareira sempre que dá. No celular em pé mostra uma fatia maior da clareira
 * (centro em panX, que segue o herói e o dedo), em vez de encolher tudo até caber.
 */
export function cameraFor(W: number, H: number, panX: number | null = null): Camera {
  if (W < H) {
    const s = tallScale(W, H);
    const cx = panClamp(W, H, panX ?? PAN_HOME);
    const ty = WORLD_H * s < H ? Math.round((H - WORLD_H * s) * 0.62) : Math.min(0, Math.max(H - WORLD_H * s, H / 2 - ((ROI.y0 + ROI.y1) / 2) * s));
    return { W, H, s, tx: W / 2 - cx * s, ty, kind: 'alta' };
  }
  const cover = Math.max(W / WORLD_W, H / WORLD_H);
  const s = Math.min(cover, W / (ROI.x1 - ROI.x0), H / (ROI.y1 - ROI.y0));
  const cx = (ROI.x0 + ROI.x1) / 2, cy = (ROI.y0 + ROI.y1) / 2;
  const place = (view: number, world: number, c: number): number => {
    if (world * s <= view) return (view - world * s) / 2;
    return Math.min(0, Math.max(view - world * s, view / 2 - c * s));
  };
  let ty = place(H, WORLD_H, cy);
  // sobra em pé: o mundo desce um pouco (o céu de cima é maior que o chão de baixo)
  if (WORLD_H * s < H) ty = Math.round((H - WORLD_H * s) * 0.62);
  return { W, H, s, tx: place(W, WORLD_W, cx), ty, kind: W < H ? 'alta' : H < 520 ? 'baixa' : 'larga' };
}

/** Do mundo para a tela. */
export const toScreen = (c: Camera, p: Pt): Pt => ({ x: c.tx + p.x * c.s, y: c.ty + p.y * c.s });
