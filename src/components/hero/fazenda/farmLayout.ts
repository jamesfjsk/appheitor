// Onde cada coisa da clareira fica, no mundo de 1280 x 640 (a arte é 2560 x 1280), e a câmera para cada tela.
// Puro: sem React.

export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }

export const WORLD_W = 1280;
export const WORLD_H = 640;
export const ASSET = '/assets/village/fazenda/';

// canteiros da arte (metade das coordenadas da arte de 2560): três fileiras de quatro
const ROWS_Y = [[385, 550], [580, 750], [775, 955]];
const COLS_X = [
  [[810, 1035], [1095, 1315], [1380, 1600], [1665, 1890]],
  [[790, 1030], [1090, 1315], [1380, 1610], [1675, 1905]],
  [[765, 1010], [1080, 1315], [1380, 1615], [1685, 1915]],
];
const GRID: Box[][] = ROWS_Y.map(([y0, y1], r) => COLS_X[r]!.map(([x0, x1]) => ({ x: x0! / 2, y: y0! / 2, w: (x1! - x0!) / 2, h: (y1! - y0!) / 2 })));

/** Ordem em que os canteiros abrem: a fileira da frente (perto do portão) primeiro, depois a do meio, depois a do fundo. */
export const PLOTS: Box[] = [...GRID[2]!, ...GRID[1]!, ...GRID[0]!];

/** Meio do canteiro e a linha onde a planta pisa. */
export const plotFoot = (i: number): Pt => {
  const p = PLOTS[i]!;
  return { x: p.x + p.w / 2, y: p.y + p.h * 0.9 };
};

/** Onde o herói para ao lado do canteiro: na passarela da direita, olhando para a planta (oeste). */
export const plotStand = (i: number): Pt => {
  const p = PLOTS[i]!;
  return { x: p.x + p.w + 17, y: p.y + p.h - 4 };
};

/** Portão: onde o Comerciante fica. Ele chega pela trilha de baixo. */
export const GATE: Pt = { x: 625, y: 552 };
export const GATE_OUT: Pt = { x: 625, y: 700 };
/** Caixote do Comerciante (pé), cesto ao lado e o lugar do herói. */
export const CRATE: Pt = { x: 866, y: 604 };
export const CRATE_W = 72;
export const BASKET: Pt = { x: 980, y: 612 };
export const HOME: Pt = { x: 944, y: 610 };

/** Passarelas: as horizontais entre as fileiras e a faixa de grama da frente. */
const LANES = [283, 381, 492];

/** Caminho pelas passarelas: desce/sobe até a passarela, anda nela e vai até o ponto. Nunca corta canteiro. */
export function route(a: Pt, b: Pt): Pt[] {
  if (Math.abs(a.x - b.x) < 2) return [b];
  const lane = LANES.reduce((best, y) => (Math.abs(a.y - y) + Math.abs(b.y - y) < Math.abs(a.y - best) + Math.abs(b.y - best) ? y : best), LANES[0]!);
  const out: Pt[] = [];
  if (Math.abs(a.y - lane) > 1) out.push({ x: a.x, y: lane });
  out.push({ x: b.x, y: lane });
  if (Math.abs(b.y - lane) > 1) out.push(b);
  return out;
}

export interface Camera {
  W: number; H: number;
  /** Escala do mundo e onde o canto do mundo cai na tela. */
  s: number; tx: number; ty: number;
  kind: 'larga' | 'baixa' | 'alta';
}

/** O que precisa caber: os doze canteiros, o portão e o caixote. */
const ROI = { x0: 360, x1: 1000, y0: 150, y1: 640 };

/** No celular em pé a câmera mostra uma fatia da clareira deste tamanho (portão, caixote e três colunas) e anda de lado. */
const TALL_VIEW = 400;
/** Até onde a câmera em pé anda: do primeiro canteiro ao cesto. */
const PAN = { x0: 350, x1: 1020 };
/** Onde a câmera em pé fica parada quando ninguém a moveu: o portão, o caixote e o cesto à vista. */
export const PAN_HOME = 800;

/** Centro da câmera em pé, dentro do limite (a fatia nunca mostra fora da clareira útil). */
export function panClamp(W: number, H: number, x: number): number {
  const s = Math.min(W / TALL_VIEW, H / (ROI.y1 - ROI.y0));
  const half = W / s / 2;
  return Math.min(Math.max(x, PAN.x0 + half), PAN.x1 - half);
}

/**
 * Câmera: cobre a tela com a clareira sempre que dá. No celular em pé mostra uma fatia maior da clareira
 * (centro em panX, que segue o herói e o dedo), em vez de encolher tudo até caber.
 */
export function cameraFor(W: number, H: number, panX: number | null = null): Camera {
  if (W < H) {
    const s = Math.min(W / TALL_VIEW, H / (ROI.y1 - ROI.y0));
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
