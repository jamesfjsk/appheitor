// Achado do Dia: onde fica cada coisa em cada cenário. Medidas em pixels do desenho (deitado 1536x1024,
// em pé 1024x1536). Arte montada por design/prova-2026-12/exporta.cjs.
import type { FindPlace } from '../data/achados/types';

export const ACHADO_ART = '/assets/village/achado/';
export const objSrc = (id: string): string => `${ACHADO_ART}obj/${id}.png`;
export const pieceSrc = (id: string): string => `${ACHADO_ART}pecas/${id}.webp`;
export const trophySrc = (id: string): string => `${ACHADO_ART}pecas/trofeu-${id}.png`;

/** As seis portas do museu, uma por lugar. */
export type DoorId = FindPlace;

export type SceneId = FindPlace | 'museu' | 'sala';

export interface Layout {
  src: string;
  w: number;
  h: number;
  /** Onde a peça aparece. No observatório, a lente: o fundo tem um furo e a peça fica atrás. */
  hole: { x: number; y: number; w: number; h: number };
  /** Chão perto da peça e chão perto de quem olha. */
  near: number;
  foot: number;
  /** Onde ele espera, onde trabalha e onde o Sábio fica (frações da largura que aparece na tela). */
  hero: number;
  work: number;
  sage: number;
  /** Que parte da altura mostrar quando a tela corta o desenho: 0 = topo, 1 = base. */
  aim: number;
  /** Enquadramento na largura quando a tela corta os lados: 0 mostra a esquerda, 1 a direita (padrão 0,5). */
  pan?: number;
  /** Pixel do boneco em relação ao desenho. */
  doll: number;
  /** O volante (ou registro) que ele gira, desenhado em 4 quadros. */
  wheel?: { x: number; y: number; r: number; src: string };
  /** O que cobre a peça e cai em pedaços (terra, ladrilhos). Medidas da peça = medidas desta imagem. */
  cover?: string;
  /** Ladrilhos do painel: x, y, largura e altura na imagem de `cover`. Um acerto quebra o ladrilho inteiro em blocos. */
  tiles?: ReadonlyArray<readonly [number, number, number, number]>;
  /** O fogo: meio da base das chamas. */
  fire?: { x: number; y: number };
  /** Por onde a névoa sai do tanque. */
  vent?: { x: number; y: number };
  /** Oficina: altura da viga de onde a corda desce. */
  beam?: number;
  /** Onde as outras peças moram: o meio da base de cada nicho, e a altura que cabe. */
  niches?: ReadonlyArray<readonly [number, number]>;
  nicheH?: number;
  /** Linha do desenho em que a placa se apoia, quando há algo embaixo dela. */
  plaque?: number;
}

const NICHES = [[184, 432], [349, 432], [1167, 432], [1332, 432], [184, 664], [349, 664], [1167, 664], [1332, 664]] as const;
const SHELF = [[199, 1262], [410, 1262], [620, 1262], [831, 1262], [199, 1424], [410, 1424], [620, 1424], [831, 1424]] as const;

const LADRILHOS = `${ACHADO_ART}ladrilhos.webp`;
const VALVULA = `${ACHADO_ART}valvula.png`;
/** Os 12 ladrilhos das ruínas, na imagem dos ladrilhos (620x510). */
const TILES = [4, 174, 341].flatMap((y, r) => [[4, 150], [161, 151], [320, 146], [473, 144]].map(([x, w]) => [x!, y, w!, [163, 158, 166][r]!] as const));

const land = { w: 1536, h: 1024, doll: 3.6 };
const tall = { w: 1024, h: 1536, doll: 2.75 };

const MUSEU_L: Layout = { ...land, src: `${ACHADO_ART}museu-l.webp`, hole: { x: 528, y: 190, w: 480, h: 442 }, near: 880, foot: 930, hero: 0.2, work: 0.3, sage: 0.8, aim: 0.5, niches: NICHES };

export const SCENES: Record<SceneId, { land: Layout; tall: Layout }> = {
  sitio: {
    land: { ...land, src: `${ACHADO_ART}sitio-l.webp`, cover: `${ACHADO_ART}terra.webp`, hole: { x: 416, y: 250, w: 706, h: 516 }, near: 838, foot: 905, hero: 0.3, work: 0.33, sage: 0.12, aim: 0.5 },
    tall: { ...tall, src: `${ACHADO_ART}sitio-p.webp`, cover: `${ACHADO_ART}terra.webp`, hole: { x: 194, y: 461, w: 636, h: 461 }, near: 1010, foot: 1040, hero: 0.34, work: 0.3, sage: 0.82, aim: 0.5 },
  },
  observatorio: {
    land: { ...land, src: `${ACHADO_ART}obs-l.webp`, hole: { x: 512, y: 160, w: 512, h: 512 }, near: 835, foot: 900, hero: 0.36, work: 0.715, sage: 0.12, aim: 0.4, wheel: { x: 1244, y: 616, r: 72, src: `${ACHADO_ART}volante.png` } },
    tall: { ...tall, src: `${ACHADO_ART}obs-p.webp`, hole: { x: 232, y: 278, w: 560, h: 560 }, near: 1010, foot: 1050, hero: 0.34, work: 0.6, sage: 0.82, aim: 0.5 },
  },
  ruinas: {
    land: { ...land, src: `${ACHADO_ART}ruinas-l.webp`, cover: LADRILHOS, tiles: TILES, hole: { x: 458, y: 228, w: 620, h: 510 }, near: 842, foot: 905, hero: 0.3, work: 0.33, sage: 0.12, aim: 0.5 },
    tall: { ...tall, src: `${ACHADO_ART}ruinas-p.webp`, cover: LADRILHOS, tiles: TILES, hole: { x: 238, y: 421, w: 547, h: 450 }, near: 1000, foot: 1040, hero: 0.34, work: 0.3, sage: 0.82, aim: 0.5 },
  },
  invencoes: {
    land: { ...land, src: `${ACHADO_ART}invencoes-l.webp`, hole: { x: 470, y: 300, w: 620, h: 405 }, near: 880, foot: 930, hero: 0.26, work: 0.3, sage: 0.12, aim: 0.5, beam: 192 },
    tall: { ...tall, src: `${ACHADO_ART}invencoes-p.webp`, hole: { x: 192, y: 560, w: 640, h: 350 }, near: 1120, foot: 1160, hero: 0.3, work: 0.3, sage: 0.84, aim: 0.5, beam: 216 },
  },
  misturas: {
    land: { ...land, src: `${ACHADO_ART}misturas-l.webp`, hole: { x: 552, y: 178, w: 436, h: 516 }, near: 842, foot: 905, hero: 0.3, work: 0.68, sage: 0.12, aim: 0.45, wheel: { x: 1103, y: 690, r: 36, src: VALVULA }, vent: { x: 770, y: 14 } },
    tall: { ...tall, src: `${ACHADO_ART}misturas-p.webp`, hole: { x: 280, y: 300, w: 448, h: 598 }, near: 1010, foot: 1050, hero: 0.44, work: 0.72, sage: 0.16, aim: 0.5, wheel: { x: 814, y: 866, r: 36, src: VALVULA }, vent: { x: 502, y: 120 } },
  },
  fogueira: {
    land: { ...land, src: `${ACHADO_ART}fogueira-l.webp`, hole: { x: 470, y: 285, w: 610, h: 420 }, near: 838, foot: 900, hero: 0.42, work: 0.22, sage: 0.63, aim: 0.5, fire: { x: 205, y: 702 } },
    tall: { ...tall, src: `${ACHADO_ART}fogueira-p.webp`, hole: { x: 360, y: 340, w: 475, h: 470 }, near: 960, foot: 1010, hero: 0.5, work: 0.3, sage: 0.86, aim: 0.5, pan: 0.38, fire: { x: 208, y: 824 } },
  },
  museu: {
    land: MUSEU_L,
    tall: { ...tall, src: `${ACHADO_ART}museu-p.webp`, hole: { x: 272, y: 420, w: 480, h: 500 }, near: 960, foot: 985, hero: 0.22, work: 0.3, sage: 0.8, aim: 0.5 },
  },
  // a mesma sala, para rever: em pé, a estante fica embaixo
  sala: {
    land: MUSEU_L,
    tall: { ...tall, src: `${ACHADO_ART}sala-p.webp`, hole: { x: 277, y: 200, w: 470, h: 406 }, near: 770, foot: 785, hero: 0.16, work: 0.3, sage: 0.84, aim: 0.5, niches: SHELF, nicheH: 96, plaque: 1088 },
  },
};

/** O vão de uma porta. `sill` é onde o corrimão da sacada começa a tampar. */
export interface Arch { x: number; y: number; w: number; h: number; sill: number }
export interface HallLayout extends Layout {
  arches: Record<DoorId, Arch>;
  /** A caixa do dia: meio, base e largura do quadro. */
  crate: { x: number; y: number; w: number };
  /** O escuro entre os balaústres, para a paisagem não vazar por baixo da porta fechada. */
  gaps: string;
}
const none = { x: 0, y: 0, w: 1, h: 1 };
export const HALL: { land: HallLayout; tall: HallLayout } = {
  land: {
    ...land, src: `${ACHADO_ART}saguao-l.webp`, hole: none, gaps: `${ACHADO_ART}saguao-l-vao.webp`, near: 862, foot: 885, hero: 0.3, work: 0.3, sage: 0.8, aim: 0.62,
    crate: { x: 768, y: 872, w: 330 },
    arches: {
      sitio: { x: 226, y: 238, w: 266, h: 222, sill: 416 }, ruinas: { x: 634, y: 238, w: 266, h: 222, sill: 416 }, observatorio: { x: 1043, y: 238, w: 266, h: 222, sill: 416 },
      invencoes: { x: 238, y: 510, w: 270, h: 200, sill: 712 }, misturas: { x: 630, y: 510, w: 272, h: 200, sill: 712 }, fogueira: { x: 1032, y: 510, w: 266, h: 200, sill: 712 },
    },
  },
  tall: {
    ...tall, src: `${ACHADO_ART}saguao-p.webp`, hole: none, gaps: `${ACHADO_ART}saguao-p-vao.webp`, near: 1385, foot: 1410, hero: 0.2, work: 0.2, sage: 0.84, aim: 0.5,
    crate: { x: 512, y: 1392, w: 300 },
    arches: {
      sitio: { x: 162, y: 316, w: 288, h: 244, sill: 520 }, ruinas: { x: 572, y: 316, w: 288, h: 244, sill: 520 },
      observatorio: { x: 162, y: 604, w: 288, h: 240, sill: 808 }, invencoes: { x: 572, y: 604, w: 288, h: 240, sill: 808 },
      misturas: { x: 168, y: 896, w: 284, h: 228, sill: 1126 }, fogueira: { x: 574, y: 896, w: 280, h: 228, sill: 1126 },
    },
  },
};
export const CRATE = { src: `${ACHADO_ART}caixa.webp`, cell: 512, cols: 4, last: 7 } as const;
export const DOOR = { src: `${ACHADO_ART}porta.webp`, cell: 400, open: 4 } as const;

/** Nome das portas, para quem usa leitor de tela. */
export const DOOR_NAME: Record<DoorId, string> = {
  sitio: 'Sítio de escavação', ruinas: 'Ruínas', observatorio: 'Observatório', invencoes: 'Oficina de invenções', misturas: 'Laboratório de misturas', fogueira: 'Fogueira do Sábio',
};
