// Arte do Túnel (design/tunel-2026-12): folhas dos bichos e cenário de cada zona.
// Bichos: 8 colunas x 4 linhas (andar, atacar, apanhar, cair), olhando para a esquerda.
import type { BossId, MobId, TunnelZone } from '../services/village/tunnel';

export const TUNNEL_DIR = '/assets/village/tunnel/';

export type MobAct = 'move' | 'attack' | 'hurt' | 'die';
export const MOB_ROW: Record<MobAct, number> = { move: 0, attack: 1, hurt: 2, die: 3 };

export interface MobArt {
  cell: number;
  /** Linha do pé e meio do corpo dentro do quadro. */
  foot: number;
  cx: number;
  /** Topo e largura do corpo parado (barra de vida e distância do golpe). */
  top: number;
  w: number;
  frames: [number, number, number, number];
  /** Voa: quantos pixels acima do chão. */
  fly?: number;
}

export const MOB_ART: Record<MobId | BossId, MobArt> = {
  bat: { cell: 112, foot: 99, cx: 61, top: 44, w: 48, frames: [8, 7, 4, 5], fly: 22 },
  spider: { cell: 112, foot: 97, cx: 62, top: 52, w: 45, frames: [8, 7, 4, 5] },
  golem: { cell: 128, foot: 116, cx: 71, top: 43, w: 58, frames: [8, 7, 4, 6] },
  slime: { cell: 112, foot: 94, cx: 58, top: 59, w: 46, frames: [8, 7, 4, 4] },
  cogumelo: { cell: 112, foot: 96, cx: 59, top: 51, w: 47, frames: [6, 6, 4, 3] },
  tatu: { cell: 112, foot: 92, cx: 61, top: 55, w: 60, frames: [6, 7, 4, 4] },
  mole: { cell: 176, foot: 160, cx: 88, top: 51, w: 104, frames: [8, 7, 4, 4] },
  rainha: { cell: 176, foot: 153, cx: 87, top: 53, w: 117, frames: [8, 6, 4, 5] },
  lava: { cell: 176, foot: 159, cx: 87, top: 46, w: 121, frames: [6, 7, 4, 5] },
  morcegao: { cell: 176, foot: 161, cx: 87, top: 45, w: 104, frames: [8, 7, 4, 4] },
  dragao: { cell: 176, foot: 158, cx: 85, top: 49, w: 103, frames: [6, 6, 4, 5] },
};

export const mobSrc = (id: MobId | BossId): string => `${TUNNEL_DIR}mob-${id}.png`;

export interface ZoneArt {
  src: string;
  /** Linha do chão no desenho de 512 x 288. */
  foot: number;
  /** Luz que pisca e poeira do ar. */
  glow: string;
  dust: string;
}

/** Onde a cena se passa: uma zona do túnel ou o acampamento na boca dele (entrada e fim). */
export type TunnelPlace = { id: TunnelZone['id'] | 'camp' };
export const CAMP: TunnelPlace = { id: 'camp' };
/** No desenho do acampamento: meio da porta da mina e da fogueira. */
export const CAMP_DOOR = 449;
export const CAMP_FIRE: [number, number] = [131, 222];

export const ZONE_ART: Record<TunnelPlace['id'], ZoneArt> = {
  camp: { src: `${TUNNEL_DIR}zonas/camp.webp`, foot: 240, glow: '255,150,70', dust: '#ffd9a0' },
  mina: { src: `${TUNNEL_DIR}zonas/mina.webp`, foot: 254, glow: '255,170,80', dust: '#d9b27a' },
  cristal: { src: `${TUNNEL_DIR}zonas/cristal.webp`, foot: 256, glow: '230,110,255', dust: '#8ff0ff' },
  lava: { src: `${TUNNEL_DIR}zonas/lava.webp`, foot: 268, glow: '255,110,40', dust: '#ff9a3a' },
  caverna: { src: `${TUNNEL_DIR}zonas/caverna.webp`, foot: 260, glow: '110,200,255', dust: '#a8e8ff' },
  toca: { src: `${TUNNEL_DIR}zonas/toca.webp`, foot: 226, glow: '90,255,190', dust: '#8fffd0' },
};

/** Tira de efeito: n quadros lado a lado; (ax, ay) é o ponto que encosta no lugar pedido. */
export interface FxStrip { src: string; n: number; w: number; h: number; ax: number; ay: number }
const fx = (name: string, n: number, w: number, h: number, ax: number, ay: number): FxStrip => ({ src: `${TUNNEL_DIR}fx/${name}`, n, w, h, ax, ay });
/** Montados por design/tunel-2026-12/montar-fx.cjs. */
export const FX = {
  corte: fx('corte.png', 6, 132, 132, 66, 66),
  impacto: fx('impacto.png', 6, 150, 150, 75, 75),
  bau: fx('bau.png', 6, 130, 100, 60, 98),
  racha: fx('racha.png', 3, 100, 64, 50, 64),
  /** Montados por design/tunel-2026-12/montar-hud.cjs. */
  vagao: { src: `${TUNNEL_DIR}hud/vagao.png`, n: 1, w: 120, h: 83, ax: 60, ay: 83 } as FxStrip,
  trilho: { src: `${TUNNEL_DIR}hud/trilho.png`, n: 1, w: 28, h: 14, ax: 0, ay: 0 } as FxStrip,
  poco: fx('poco.webp', 1, 480, 720, 0, 0),
} as const;
