import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BuildingId } from '../../../types/english';
import { buildingSprite, crackedLabel, houseSprite, NPC_SHEET, LOT_SCENE_LABEL, NPC_LABEL, SCENE_PROPS, kidName, previewBuildingLevel, visibleCracks, type SceneProp } from '../../../config/village';
import type { NpcId, VillageDoc, VillageSceneEvent } from '../../../types/village';
import type { ChestLockId, ChestMapLook } from '../../../services/village/chest';
import { BAU_CADEADOS, BAU_FECHADO, BAU_VAZIO, BAU_W } from '../../../config/bau';
import { AMPULHETA } from '../../../config/arte';
import { npcTarget, lookFacing, npcWalk, npcRoutine, heroClickPlan, heroGroundPlan, heroWalkAlong, heroShouldOpen, arrivePulse, inVillageWater, nearestWalkPoint, DEFAULT_WALK_GRAPH, HERO_ARRIVE_HOLD_MS, HERO_WALK_PX_PER_FRAME, type WalkGraph } from '../../../services/village/npcBehavior';
import { buildingLevelSum, villageGrowthStage } from '../../../services/village/season';
import { isNightHour } from '../../../utils/clock';
import { ACHADO_ON, DAY_CALL, DAY_NAME, MUSEUM_STAND, MUSEUM_W } from '../../../config/achado';
import { quizBlocksDest } from '../../../services/village/quizGate';
import { DOLL_BODY_H, DOLL_FOOT_Y, dollLookKey, resolveLook, type DollDir } from '../../../config/doll';
import { NPC_BODY_H, NPC_CELL, NPC_FOOT_Y, npcPose } from '../../../services/village/npcPose';
import { drawDoll, idleDollCol, loadDoll, walkDollCol, type DollModel } from './paperDoll';
import { drawDuoProp, drawPet, paintNariz } from './petDraw';
import { drawDollDuo, loadDollDuo, type DollDuoModel } from './dollDuo';
import { petVoice } from './petSfx';
import { PET_SHEETS } from '../../../config/petMotion';
import { petCuddle, petSpawn, petStep, petTouch, type PetState } from '../../../services/village/petLife';
import { duoView } from '../../../services/village/petDuo';
import { useSound } from '../../../contexts/SoundContext';
import { saveBootHero } from '../../common/bootHero';
import { dismissBoot } from '../../common/bootOverlay';
import { paintLotRuins, paintRuinedSprite } from './drawDamage';
import { ARVORE, arvoreAcesos, isNatal, natalArt, natalBuilding, NATAL_ENFEITES, NATAL_FOLGA } from '../../../config/natal';
import { arvoreInicio, arvorePasso, drawArvore, drawArvoreLuz, drawLuz, paintArvoreBrilho, paintNatalLuzes, paintNeve, somArvore, somEnfeite, type ArvoreState } from './natalDraw';
import {
  defaultFireflies,
  paintCampFlame,
  paintClosedSign,
  paintGateLock,
  paintEmber,
  paintFireflies,
  paintGlow,
  paintHover,
  paintHoverLabel,
  paintHourSky,
  paintSkyLife,
  paintWind,
  paintPixelHeart,
  paintPixelPanel,
  paintPixelTail,
  paintPuff,
  paintWater,
  pickHit,
  paintEmptyLot,
  skipLotSprite,
  paintChestGlint,
  chestLidBob,
  DEFAULT_GROWTH,
  type GrowthMark,
  type HoverKind,
} from './drawAmbient';

const BACKDROP = '/assets/village/scene/backdrop-day.png?v=arena13';
/** O mesmo fundo sem a torre de madeira (scripts/build-backdrop-torre.cjs). */
const BACKDROP_TORRE = '/assets/village/scene/backdrop-day-torre.png?v=1';
const MOON = '/assets/english/ui/moon.webp';
const ANCHORS_URL = '/assets/village/scene/anchors.json?v=bau2';
const SKY_H = 86;
/** Quanto tempo a ampulheta do baú já aberto fica em cima dele. */
const CHEST_PING_MS = 1800;

function fenceSouthSrc(level: number): string {
  const n = level >= 3 ? 3 : level >= 2 ? 2 : 1;
  return `/assets/village/scene/wall/cerca-south-${n}.png?v=cerh3`;
}

type Lot = { id: string; x: number; y: number; w: number; h: number; destW?: number; landmark?: boolean; door?: { x: number; y: number } };
type WallPiece = {
  kind: 'south' | 'ne' | 'nw' | 'corner';
  x: number; y: number; w: number; h: number;
  torch?: boolean;
  flip?: boolean;
};
type Actor = { x: number; y: number; h: number; door?: { x: number; y: number } };
type Light = { id: string; x: number; y: number; r: number };
type Speech = { npc: string; text: string };

export type SceneAnchors = {
  size: { w: number; h: number };
  spriteScale: number;
  lots: Lot[];
  wall?: WallPiece[];
  character: Actor;
  npcs: Record<string, Actor>;
  npcSpots?: Record<string, Record<string, { x: number; y: number; door?: { x: number; y: number } } | null>>;
  hotspots?: Record<string, {
    x: number; y: number; w: number; h: number;
    type?: string; label?: string; sprite?: string; minFullDays?: number;
    door?: { x: number; y: number };
  }>;
  lights: Light[];
  water: { x: number; y: number; w: number; h: number };
  smokeOffset: { dx: number; dy: number };
  house?: Lot;
  props?: SceneProp[];
  growth?: Array<{ stage: number; minLevels: number; src?: string; marks?: GrowthMark[] }>;
  walk?: WalkGraph;
};

const FALLBACK: SceneAnchors = {
  size: { w: 1280, h: 640 },
  spriteScale: 1,
  lots: [
    { id: 'fornalha', x: 147, y: 198, w: 102, h: 78, door: { x: 214, y: 310 } },
    { id: 'bau', x: 144, y: 348, w: 105, h: 78, door: { x: 196, y: 440 } },
    { id: 'cerca', x: 600, y: 528, w: 80, h: 48, door: { x: 640, y: 448 } },
    { id: 'torre', x: 1064, y: 48, w: 90, h: 112, door: { x: 1054, y: 188 } },
    { id: 'mesa', x: 723, y: 234, w: 90, h: 63, door: { x: 770, y: 338 } },
    { id: 'cofre', x: 472, y: 422, w: 104, h: 80, door: { x: 524, y: 512 } },
    { id: 'agenda', x: 584, y: 412, w: 112, h: 92, door: { x: 640, y: 516 } },
    { id: 'mercado', x: 708, y: 414, w: 112, h: 90, door: { x: 764, y: 516 } },
    { id: 'arena', x: 929, y: 318, w: 186, h: 146, destW: 148, landmark: true, door: { x: 1016, y: 498 } },
  ],
  character: { x: 640, y: 365, h: 80 },
  npcs: {
    sabio: { x: 848, y: 268, h: 74, door: { x: 848, y: 320 } },
    comerciante: { x: 838, y: 468, h: 74, door: { x: 838, y: 500 } },
    ferreiro: { x: 78, y: 250, h: 74, door: { x: 124, y: 262 } },
    olheiro: { x: 1114, y: 79, h: 74, door: { x: 1110, y: 168 } },
  },
  lights: [
    { id: 'mina', x: 640, y: 96, r: 52 },
    { id: 'fogueira', x: 1020, y: 210, r: 54 },
    { id: 'poste-l', x: 382, y: 430, r: 40 },
    { id: 'poste-r', x: 876, y: 442, r: 40 },
  ],
  water: { x: 1125, y: 345, w: 145, h: 125 },
  smokeOffset: { dx: 51, dy: 8 },
  house: { id: 'casa', x: 938, y: 110, w: 96, h: 74, door: { x: 986, y: 204 } },
  props: SCENE_PROPS,
  npcSpots: {
    comerciante: {
      morning: { x: 1172, y: 486, door: { x: 1126, y: 496 } },
      afternoon: { x: 984, y: 228, door: { x: 940, y: 240 } },
      night: null,
    },
    sabio: {
      day: { x: 620, y: 240, door: { x: 574, y: 250 } },
      night: { x: 1094, y: 234, door: { x: 1056, y: 256 } },
    },
  },
  hotspots: {
    mine: { x: 545, y: 32, w: 210, h: 138, type: 'district', label: 'Mina', door: { x: 650, y: 198 } },
    reserva: { x: 468, y: 234, w: 90, h: 63, type: 'future', label: 'Em breve', door: { x: 640, y: 255 } },
    chest_streak: {
      x: 253, y: 348, w: 48, h: 48, type: 'chest_streak', label: 'Baú das tochas',
      sprite: '/assets/village/items/chest_streak.png', minFullDays: 7, door: { x: 196, y: 440 },
    },
    chest: {
      x: 513, y: 278, w: 70, h: 74, type: 'chest', label: 'Baú do Dia',
      sprite: BAU_FECHADO, door: { x: 548, y: 380 },
    },
  },
  wall: [
    { kind: 'south', x: 400, y: 500, w: 480, h: 72 },
  ],
  growth: DEFAULT_GROWTH,
  walk: DEFAULT_WALK_GRAPH,
};

/** A entrada da Fazenda: trilha, placa e carrinho de abóboras, abaixo do lago (prévia aprovada, momento 1). */
const FARM_SPOT: NonNullable<SceneAnchors['hotspots']> = {
  farm: { x: 1040, y: 468, w: 240, h: 121, type: 'farm', label: 'Fazenda', sprite: '/assets/village/fazenda/entrada.png', door: { x: 1126, y: 496 } },
};

type Hotspot = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  sprite?: HTMLImageElement | null;
  pixel?: boolean;
  hover?: HoverKind;
  door?: { x: number; y: number };
};
type Smoke = { x: number; y: number; r: number; a: number; vy: number; vx?: number };
type Layer = {
  id: string;
  y: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  hit?: Hotspot;
  /** só a silhueta (sem sombra) e as luzes acesas: usados na noite de Natal */
  corpo?: (ctx: CanvasRenderingContext2D) => void;
  luz?: (ctx: CanvasRenderingContext2D, a: number, b: number) => void;
};

const cache = new Map<string, HTMLImageElement>();
const failed = new Set<string>();

function img(src: string, onReady?: () => void): HTMLImageElement | null {
  if (failed.has(src)) return null;
  const hit = cache.get(src);
  if (hit) return hit.complete && hit.naturalWidth > 0 ? hit : null;
  const el = new Image();
  el.onload = () => onReady?.();
  el.onerror = () => failed.add(src);
  el.src = src;
  cache.set(src, el);
  return el.complete && el.naturalWidth > 0 ? el : null;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 5);
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  npc: { x: number; y: number; h: number },
  sceneW: number,
  sceneH: number,
  appear: number,
  header?: { name: string; hearts: number },
) {
  ctx.font = '14px Fredoka, system-ui, sans-serif';
  const lines = wrap(ctx, text, 220);
  const textW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 48);
  const padX = 14;
  const lineH = 20;
  const headH = header ? 22 : 0;
  const bw = Math.min(268, Math.max(120, Math.ceil(textW + padX * 2)));
  const bh = 12 + lines.length * lineH + headH;
  const tail = 12;
  const margin = 8;
  const headX = npc.x;
  const headY = npc.y - npc.h * 0.88;

  let side: 'bottom' | 'left' | 'right' = 'bottom';
  let bx = headX - bw / 2;
  let by = headY - bh - tail - 8;

  if (by < margin) {
    by = Math.max(margin, Math.min(sceneH - bh - margin, headY - bh / 2));
    const spriteHalf = npc.h * 0.5;
    if (headX > sceneW * 0.55) {
      side = 'right';
      bx = headX - spriteHalf - tail - 4 - bw;
    } else {
      side = 'left';
      bx = headX + spriteHalf + tail + 4;
    }
  }

  bx = Math.round(Math.min(sceneW - bw - margin, Math.max(margin, bx)));
  by = Math.round(Math.min(sceneH - bh - margin, Math.max(margin, by)));

  const pivotX = side === 'bottom' ? Math.min(bx + bw - 22, Math.max(bx + 22, Math.round(headX))) : side === 'right' ? bx + bw : bx;
  const pivotY = side === 'bottom' ? by + bh : Math.min(by + bh - 18, Math.max(by + 18, Math.round(headY)));

  ctx.save();
  ctx.globalAlpha = Math.max(0.4, appear);
  ctx.translate(0, Math.round((1 - appear) * 6));

  paintPixelPanel(ctx, bx, by, bw, bh, 'paper');
  paintPixelTail(ctx, pivotX, pivotY, side, '#f4ead8');

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (header) {
    ctx.fillStyle = '#8d5728';
    ctx.fillRect(bx + 2, by + 2, bw - 4, 20);
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(bx + 3, by + 2, bw - 6, 2);
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '12px Fredoka, system-ui, sans-serif';
    ctx.fillText(header.name, bx + padX, by + 16);
    for (let i = 0; i < 5; i++) {
      paintPixelHeart(ctx, bx + padX + 92 + i * 16, by + 6, i < header.hearts);
    }
    ctx.font = '14px Fredoka, system-ui, sans-serif';
  }
  ctx.fillStyle = '#1f1a17';
  lines.forEach((ln, i) => ctx.fillText(ln, bx + padX, by + 22 + headH + i * lineH));
  ctx.restore();
}

function groundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spriteW: number,
  night: boolean,
) {
  const rx = spriteW * 0.13;
  ctx.save();
  ctx.translate(cx + 3, cy + 1);
  ctx.scale(1, 0.22);
  ctx.globalCompositeOperation = 'multiply';
  const core = night ? 0.22 : 0.12;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(40, 28, 16, ${core})`);
  g.addColorStop(0.5, `rgba(40, 28, 16, ${core * 0.25})`);
  g.addColorStop(1, 'rgba(40, 28, 16, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function spriteBox(
  lot: { id?: string; x: number; y: number; w: number; h: number; destW?: number },
  empty: boolean,
  kind: 'lot' | 'campinho' | 'house' = 'lot',
): { destW: number; destH: number; dx: number; dy: number } {
  if (kind === 'campinho') {
    const destW = empty ? 88 : 120;
    return {
      destW,
      destH: destW,
      dx: lot.x + lot.w / 2 - destW / 2,
      dy: lot.y + lot.h / 2 - destW / 2,
    };
  }
  if (lot.destW) {
    const destW = empty ? Math.round(lot.destW * 0.55) : lot.destW;
    return {
      destW,
      destH: destW,
      dx: lot.x + lot.w / 2 - destW / 2,
      dy: lot.y + lot.h - destW + 6,
    };
  }
  if (kind === 'house') {
    const destW = 104;
    return {
      destW,
      destH: destW,
      dx: lot.x + lot.w / 2 - destW / 2,
      dy: lot.y + lot.h - destW,
    };
  }
  if (lot.id === 'agenda' || lot.id === 'mercado') {
    const destW = empty ? 72 : 100;
    return {
      destW,
      destH: destW,
      dx: lot.x + lot.w / 2 - destW / 2,
      dy: lot.y + lot.h - destW,
    };
  }
  if (lot.id === 'torre') {
    const destW = empty ? 72 : 104;
    const destH = empty ? 72 : 104;
    return {
      destW,
      destH,
      dx: lot.x + lot.w / 2 - destW / 2,
      dy: empty ? lot.y + lot.h / 2 - destW / 2 : lot.y - 8,
    };
  }
  if (lot.id === 'cerca') {
    if (empty) {
      const destW = 48;
      return {
        destW,
        destH: destW,
        dx: lot.x + lot.w / 2 - destW / 2,
        dy: lot.y + lot.h / 2 - destW / 2,
      };
    }
    const destW = lot.w;
    const destH = lot.h;
    return {
      destW,
      destH,
      dx: lot.x,
      dy: lot.y,
    };
  }
  const destW = empty
    ? Math.min(76, Math.max(64, lot.w - 14))
    : Math.min(112, Math.max(92, lot.w + 6));
  return {
    destW,
    destH: destW,
    dx: lot.x + lot.w / 2 - destW / 2,
    dy: empty ? lot.y + lot.h / 2 - destW / 2 : lot.y + lot.h - destW,
  };
}

/** A arte de Natal tem folga em volta para a neve: cresce a caixa sem mudar o tamanho da construção. */
function natalBox<T extends { destW: number; destH: number; dx: number; dy: number }>(box: T): T {
  const w = box.destW * NATAL_FOLGA;
  const h = box.destH * NATAL_FOLGA;
  return { ...box, destW: w, destH: h, dx: box.dx - (w - box.destW) / 2, dy: box.dy - (h - box.destH) / 2 };
}

/** Boca da chaminé da Fornalha, no sprite sentado no lote (não no canto do pad). */
function forgeChimney(lot: { x: number; y: number; w: number; h: number }, level: number): { x: number; y: number } {
  const box = spriteBox(lot, level <= 0, 'lot');
  const fx = level >= 3 ? 0.41 : level >= 2 ? 0.33 : 0.35;
  const fy = level >= 2 ? 0.12 : 0.14;
  return { x: box.dx + box.destW * fx, y: box.dy + box.destH * fy };
}

function graySprite(source: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = false;
    octx.filter = 'grayscale(1) brightness(0.6)';
    octx.drawImage(source, 0, 0, w, h);
  }
  return off;
}

function nightOf(hour: number) {
  return isNightHour(hour);
}

const FIND_CRATE = '/assets/village/achado/caixa-vila.png';

/** A caixa do achado na porta do Museu: de tempos em tempos algo se mexe lá dentro e ela dá um pulinho. */
function paintFindCrate(c: CanvasRenderingContext2D, crate: HTMLImageElement, cx: number, foot: number, night: boolean, now: number) {
  const t = now % 2600;
  const hop = now && t < 420 ? Math.round(Math.abs(Math.sin((t / 210) * Math.PI)) * 3) : 0;
  const x = Math.round(cx - crate.naturalWidth / 2);
  c.save();
  c.globalAlpha = 0.28;
  c.fillStyle = '#000';
  c.beginPath();
  c.ellipse(Math.round(cx), foot - 1, crate.naturalWidth / 2, 3, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  paintGlow(c, cx, foot - 12, 24, [255, 200, 90], (night ? 0.4 : 0.22) + (now ? Math.sin(now / 420) * 0.06 : 0));
  c.drawImage(crate, x, foot - crate.naturalHeight - hop);
}

function gateName(id: string, gated: boolean, fallback: string) {
  // o Museu é onde o achado do dia espera: nunca aparece trancado
  if (ACHADO_ON && id === 'build:bau') return fallback;
  return gated && quizBlocksDest(id) ? DAY_CALL : fallback;
}

function isSkyPixel(r: number, g: number, b: number, y: number) {
  if (y > 122) return false;
  if (b > 180 && g > 120 && r < 170 && b > r + 40) return true;
  if (b > 200 && g > 160 && r < 210 && b >= g) return true;
  if (r > 175 && g > 185 && b > 200 && Math.abs(r - g) < 45 && Math.abs(g - b) < 55) return true;
  return false;
}

function skyWeight(r: number, g: number, b: number, y: number) {
  if (y > 122) return 0;
  if (isSkyPixel(r, g, b, y)) return 1;
  if (y < 108 && b > 128 && b >= g - 4 && b > r + 6 && g > 78 && r < 210) {
    const how = Math.min(1, (b - r) / 85);
    if (how > 0.22 && !(g > b + 18)) return how * 0.9;
  }
  return 0;
}

/** No fundo de Natal a neve também é branca: só é nuvem o que está no alto e longe dos picos e dos pinheiros. */
const NATAL_MORROS: ReadonlyArray<[number, number]> = [[505, 728]];
const NATAL_PICOS: ReadonlyArray<[number, number]> = [[327, -4], [885, 4]];
const ehNuvem = (x: number, y: number) => y < 37
  && !NATAL_MORROS.some(([a, z]) => x >= a && x <= z)
  && !NATAL_PICOS.some(([px, py]) => Math.abs(x - px) < (y - py) * 1.1 + 3);
function natalSkyWeight(r: number, g: number, b: number, x: number, y: number) {
  if (y > 122) return 0;
  if (b > 180 && b > r + 40 && b > g + 8) return 1;
  if (Math.min(r, g, b) > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 75) return ehNuvem(x, y) ? 1 : 0;
  return b > r + 70 && b > g + 20 && b > 150 ? 0.8 : 0;
}

type NightStar = { x: number; y: number; s: number; p: number };
type NightBake = { canvas: HTMLCanvasElement; stars: NightStar[] };

const nightBake = new Map<string, NightBake>();
let nightShade: HTMLCanvasElement | null = null;

function bakeNight(source: HTMLImageElement, natal = false): NightBake {
  const key = `${source.src}|n4`;
  const hit = nightBake.get(key);
  if (hit) return hit;
  const w = source.naturalWidth || source.width;
  const h = source.naturalHeight || source.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) {
    const empty = { canvas, stars: [] as NightStar[] };
    nightBake.set(key, empty);
    return empty;
  }
  c.drawImage(source, 0, 0);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  const wt = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      wt[y * w + x] = natal ? natalSkyWeight(d[i], d[i + 1], d[i + 2], x, y) : skyWeight(d[i], d[i + 1], d[i + 2], y);
    }
  }
  const dil = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (wt[p] >= 0.95) continue;
      const n = Math.max(wt[p - 1], wt[p + 1], wt[p - w], wt[p + w]);
      if (n < 0.55) continue;
      const i = p * 4;
      const g = d[i + 1];
      const b = d[i + 2];
      if (g > b + 22) continue;
      dil[p] = n * 0.72;
    }
  }
  const sky: number[] = [];
  for (let y = 0; y < h; y++) {
    const t = Math.min(1, y / 108);
    const sr = 8 + t * 14;
    const sg = 14 + t * 20;
    const sb = 48 + t * 38;
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const wSky = Math.max(wt[p], dil[p]);
      const i = p * 4;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      if (wSky > 0.04) {
        const cloud = r > 200 && g > 200 && b > 200 ? 1 : 0;
        d[i] = Math.round(r * (1 - wSky) + (sr + cloud * 32) * wSky);
        d[i + 1] = Math.round(g * (1 - wSky) + (sg + cloud * 26) * wSky);
        d[i + 2] = Math.round(b * (1 - wSky) + (sb + cloud * 18) * wSky);
        if (wSky > 0.7 && (x + y * 3) % 11 === 0) sky.push(x, y);
      } else if (y < 138) {
        d[i] = Math.round(r * 0.7 + 6);
        d[i + 1] = Math.round(g * 0.72 + 10);
        d[i + 2] = Math.min(255, Math.round(b * 0.88 + 26));
      }
    }
  }
  c.putImageData(img, 0, 0);
  const stars: NightStar[] = [];
  const pairs = Math.floor(sky.length / 2);
  for (let i = 0; i < 96 && pairs > 0; i++) {
    const idx = ((i * 37 + 11) % pairs) * 2;
    stars.push({
      x: sky[idx],
      y: sky[idx + 1],
      s: i % 12 === 0 ? 2 : 1,
      p: i * 0.73,
    });
  }
  const baked = { canvas, stars };
  nightBake.set(key, baked);
  return baked;
}

function paintNightSky(
  ctx: CanvasRenderingContext2D,
  stars: NightStar[],
  elapsed: number,
  reduced: boolean,
  moon: HTMLImageElement | null,
  mx = 236,
  my = 14,
) {
  ctx.save();
  stars.forEach((st) => {
    const tw = reduced ? 0.8 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 1.7 + st.p));
    ctx.globalAlpha = tw;
    ctx.fillStyle = st.s > 1 ? '#fff4c4' : '#e4ecff';
    ctx.fillRect(st.x, st.y, st.s, st.s);
  });
  ctx.globalAlpha = 1;
  // o halo some aos poucos, sem borda de disco
  const halo = ctx.createRadialGradient(mx + 20, my + 20, 10, mx + 20, my + 20, 46);
  halo.addColorStop(0, 'rgba(186, 206, 255, 0.34)');
  halo.addColorStop(0.45, 'rgba(186, 206, 255, 0.14)');
  halo.addColorStop(1, 'rgba(186, 206, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 26, my - 26, 92, 92);
  if (moon) ctx.drawImage(moon, mx, my, 40, 40);
  else {
    ctx.fillStyle = '#efe9c6';
    ctx.beginPath();
    ctx.arc(mx + 20, my + 20, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

type Lamp = {
  x: number;
  y: number;
  r: number;
  rgb: [number, number, number];
  base: number;
  flicker: number;
};

function nightLamps(
  anchors: SceneAnchors,
  buildings: Record<BuildingId, number>,
  extraLamps: Array<{ x: number; y: number }> = [],
): Lamp[] {
  const lamps: Lamp[] = [];
  anchors.lights.forEach((l) => {
    if (l.id === 'mina') lamps.push({ x: l.x, y: l.y, r: 52, rgb: [255, 214, 150], base: 0.36, flicker: 0.03 });
    if (l.id === 'fogueira') lamps.push({ x: l.x, y: l.y, r: 54, rgb: [255, 150, 70], base: 0.62, flicker: 0.14 });
    if (l.id.startsWith('poste')) lamps.push({ x: l.x, y: l.y, r: 38, rgb: [255, 196, 92], base: 0.52, flicker: 0.05 });
  });
  const house = anchors.house;
  if (house) {
    lamps.push({
      x: house.x + house.w * 0.55,
      y: house.y + house.h * 0.38,
      r: 48,
      rgb: [255, 196, 90],
      base: 0.42,
      flicker: 0.04,
    });
  }
  const furnace = anchors.lots.find((l) => l.id === 'fornalha');
  if (furnace && (buildings.fornalha || 0) >= 1) {
    lamps.push({
      x: furnace.x + furnace.w * 0.52,
      y: furnace.y + furnace.h * 0.55,
      r: 46,
      rgb: [255, 140, 60],
      base: 0.55,
      flicker: 0.12,
    });
  }
  extraLamps.forEach((m) => {
    lamps.push({ x: m.x, y: m.y - 20, r: 30, rgb: [255, 196, 92], base: 0.46, flicker: 0.07 });
  });
  return lamps;
}

function paintLamp(ctx: CanvasRenderingContext2D, lamp: Lamp, elapsed: number, reduced: boolean) {
  const wave = reduced ? 1 : 1 + lamp.flicker * Math.sin(elapsed * 5.2 + lamp.x * 0.02);
  const a = lamp.base * wave;
  const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.r);
  g.addColorStop(0, `rgba(${lamp.rgb[0]},${lamp.rgb[1]},${lamp.rgb[2]},${Math.min(0.55, a)})`);
  g.addColorStop(0.22, `rgba(${lamp.rgb[0]},${lamp.rgb[1]},${lamp.rgb[2]},${a * 0.22})`);
  g.addColorStop(0.6, `rgba(${lamp.rgb[0]},${lamp.rgb[1]},${lamp.rgb[2]},${a * 0.07})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, lamp.r, 0, Math.PI * 2);
  ctx.fill();
}

function paintNightLighting(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  lamps: Lamp[],
  elapsed: number,
  reduced: boolean,
  veilK = 1,
) {
  if (!nightShade) nightShade = document.createElement('canvas');
  if (nightShade.width !== W || nightShade.height !== H) {
    nightShade.width = W;
    nightShade.height = H;
  }
  const d = nightShade.getContext('2d');
  if (!d) return;
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, W, H);
  const veil = d.createLinearGradient(0, 56, 0, H);
  veil.addColorStop(0, 'rgba(8, 12, 32, 0)');
  veil.addColorStop(0.12, `rgba(10, 16, 40, ${0.38 * veilK})`);
  veil.addColorStop(0.32, `rgba(8, 14, 36, ${0.58 * veilK})`);
  veil.addColorStop(1, `rgba(6, 10, 28, ${0.7 * veilK})`);
  d.fillStyle = veil;
  d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = 'destination-out';
  lamps.forEach((lamp) => {
    const wave = reduced ? 1 : 1 + lamp.flicker * Math.sin(elapsed * 5.2 + lamp.x * 0.02);
    const rad = lamp.r * 1.45;
    const g = d.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, rad);
    g.addColorStop(0, `rgba(0,0,0,${0.88 * wave})`);
    g.addColorStop(0.4, `rgba(0,0,0,${0.5 * wave})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.beginPath();
    d.arc(lamp.x, lamp.y, rad, 0, Math.PI * 2);
    d.fill();
  });
  d.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightShade, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  lamps.forEach((lamp) => paintLamp(ctx, lamp, elapsed, reduced));
  ctx.restore();
}

function skyPair(hour: number): [string, string] {
  if (hour >= 6 && hour < 10) return ['#9fd3ff', '#e8f4ff'];
  if (hour >= 10 && hour < 16) return ['#79bdf2', '#cfe9ff'];
  if (hour >= 16 && hour < 18) return ['#f5a463', '#ffd9a3'];
  return ['#0e1a3a', '#243a6b'];
}

function paintSky(
  ctx: CanvasRenderingContext2D,
  W: number,
  night: boolean,
  hour: number,
  elapsed: number,
  reduced: boolean,
  moon: HTMLImageElement | null,
) {
  const [top, bot] = skyPair(hour);
  const g = ctx.createLinearGradient(0, 0, 0, SKY_H);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SKY_H);
  if (night) {
    ctx.fillStyle = '#f4f0c8';
    for (let i = 0; i < 30; i++) {
      const x = ((i * 97) % (W - 24)) + 12;
      const y = ((i * 53) % (SKY_H - 28)) + 8;
      const tw = reduced ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    if (moon) ctx.drawImage(moon, W - 88, 12, 48, 48);
  } else if (!reduced) {
    ctx.fillStyle = 'rgba(255, 220, 90, 0.95)';
    ctx.beginPath();
    ctx.arc(W - 70, 42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 230, 140, 0.18)';
    ctx.beginPath();
    ctx.arc(W - 70, 42, 28, 0, Math.PI * 2);
    ctx.fill();
  }
}

type SkyField = { w: number; h: number; wgt: Float32Array };
const skyFields = new Map<string, SkyField>();

function bakeSkyField(source: HTMLImageElement): SkyField {
  const key = `${source.src}|sky1`;
  const hit = skyFields.get(key);
  if (hit) return hit;
  const w = source.naturalWidth || source.width;
  const h = source.naturalHeight || source.height;
  const field: SkyField = { w, h, wgt: new Float32Array(w * h) };
  const c = document.createElement('canvas').getContext('2d');
  if (!c || !w) {
    skyFields.set(key, field);
    return field;
  }
  const canvas = c.canvas;
  canvas.width = w;
  canvas.height = h;
  c.drawImage(source, 0, 0);
  const d = c.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      field.wgt[y * w + x] = skyWeight(d[i], d[i + 1], d[i + 2], y);
    }
  }
  skyFields.set(key, field);
  return field;
}

function skyAt(field: SkyField | null, x: number, y: number): boolean {
  if (!field) return y < 118;
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= field.w || iy >= field.h) return false;
  return field.wgt[iy * field.w + ix] > 0.45;
}

interface Props {
  village: VillageDoc;
  buildings: Record<BuildingId, number>;
  hour: number;
  gated: boolean;
  reducedMotion: boolean;
  speech: Speech | null;
  onClickSpot: (id: string) => void;
  onDismissSpeech: () => void;
  /** Cartão aberto: bloqueia clique novo; o passo até a porta continua. */
  frozen?: boolean;
  houseSmoke?: boolean;
  buildFx?: { id: BuildingId; at: number } | null;
  repairFx?: { ids: string[]; at: number } | null;
  className?: string;
  date?: string;
  event?: VillageSceneEvent | null;
  chestLook?: ChestMapLook;
  /** Cadeados do Baú do Dia: cheio e já visto quebrar some do baú; cheio e não visto treme. */
  chestLocks?: Array<{ id: ChestLockId; full: boolean; seen: boolean }>;
  /** Carreira começada: o Laboratório ocupa o lote reserva, com o nível do título (1 a 4). 0 = lote vazio. */
  labLevel?: number;
  /** Objeto que chama em cima do Laboratório: contrato, envelope, pergunta do pai. */
  labCall?: string | null;
  /** Toque no Baú do Dia já aberto (performance.now): o baú range e a ampulheta avisa que volta amanhã. */
  chestPing?: number | null;
  /** Missões do dia, para a árvore de Natal. Nulo enquanto carrega. */
  missoes?: { done: number; due: number } | null;
  /** O achado de hoje ainda espera: a caixa dele fica na porta do Museu. */
  findWaiting?: boolean;
  /** Fazenda ligada: a trilha com placa e carrinho no canto de baixo, à direita (16/12/2026). */
  farmSpot?: boolean;
}

const VillageScene: React.FC<Props> = ({
  village, buildings, hour, gated, reducedMotion, speech, onClickSpot, onDismissSpeech, frozen = false, houseSmoke = false, buildFx = null, repairFx = null, className = '', date, event = null, chestLook = 'wait', chestLocks = [], labLevel = 0, labCall = null, chestPing = null, missoes = null, findWaiting = false, farmSpot = false,
}) => {
  const natal = isNatal(date);
  const farmSpotRef = useRef(farmSpot);
  farmSpotRef.current = farmSpot;
  // os cadeados mudam sem refazer a cena: o quadro lê o valor mais novo
  const chestLocksRef = useRef(chestLocks);
  chestLocksRef.current = chestLocks;
  const arvore = useRef<ArvoreState | null>(null);
  const missoesDone = missoes?.done ?? -1;
  const missoesDue = missoes?.due ?? -1;
  const ref = useRef<HTMLCanvasElement>(null);
  const spots = useRef<Hotspot[]>([]);
  const hover = useRef<Hotspot | undefined>(undefined);
  const smoke = useRef<Smoke[]>([]);
  const chimney = useRef<Smoke[]>([]);
  const embers = useRef<Smoke[]>([]);
  const dust = useRef<Smoke[]>([]);
  const rubble = useRef<Smoke[]>([]);
  const lastBuildAt = useRef(0);
  const lastRepairAt = useRef(0);
  const crackShakeUntil = useRef(0);
  const flies = useRef(defaultFireflies());
  const t0 = useRef(performance.now());
  const last = useRef(0);
  const speechAt = useRef(0);
  const [cursor, setCursor] = useState('default');
  const [anchors, setAnchors] = useState<SceneAnchors>(FALLBACK);
  const [tick, setTick] = useState(0);
  const dollModel = useRef<DollModel | null>(null);
  const sceneReady = useRef(false);
  const bootDone = useRef(false);
  /** visual do boneco já assado nas folhas (null = ainda carregando) */
  const dollLoading = useRef<string | null>(null);
  const npcClickAt = useRef(0);
  const npcClickId = useRef('');
  const npcLast = useRef<Record<string, { x: number; y: number; t: number }>>({});
  const heroPos = useRef<{ x: number; y: number } | null>(null);
  const petState = useRef<PetState | null>(null);
  const petEventAt = useRef(0);
  const petTap = useRef(0);
  const duoModel = useRef<DollDuoModel | null>(null);
  const duoLoading = useRef<string | null>(null);
  const { isSoundEnabled } = useSound();
  const heroTrip = useRef<{
    points: Array<{ x: number; y: number }>;
    to: { x: number; y: number };
    start: number;
    duration: number;
    spotId: string;
    shakeId: string | null;
    fired: boolean;
  } | null>(null);
  const onClickSpotRef = useRef(onClickSpot);
  onClickSpotRef.current = onClickSpot;

  useEffect(() => {
    let alive = true;
    fetch(ANCHORS_URL)
      .then((r) => r.json())
      .then((j: SceneAnchors) => {
        if (alive && j?.size?.w) {
          setAnchors({
            ...FALLBACK,
            ...j,
            props: j.props?.length ? j.props : FALLBACK.props,
            walk: j.walk?.nodes ? j.walk : FALLBACK.walk,
          });
        }
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!speech) return;
    speechAt.current = performance.now();
    const t = window.setTimeout(onDismissSpeech, 6000);
    return () => window.clearTimeout(t);
  }, [speech, onDismissSpeech]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let alive = true;
    let visible = true;
    const bump = () => setTick((n) => n + 1);

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting !== false;
    });
    io.observe(canvas);

    const W = anchors.size.w;
    const H = anchors.size.h;

    const draw = (now: number) => {
      if (!alive) return;
      // "Reduzir movimento" (Firefox segue a opção do Windows) tira balanço e tremor, mas o andar do Heitor
      // e as falas continuam animados: sem isso o laço parava e o boneco "teletransportava" (18/09).
      const wait = reducedMotion && !heroTrip.current ? 1000 / 8 : 1000 / 30;
      if (now - last.current < wait && last.current !== 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const frameStart = performance.now();
      last.current = now;
      void date;
      const hidden = document.hidden || !visible;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // A caixa do canvas pode não ter a proporção da cena (CSS `object-fit: contain` desde o P2, 18/09):
      // a pintura ocupa o retângulo "contido" e o mouse é mapeado pelo mesmo retângulo (sceneXY).
      const boxW = canvas.clientWidth || W;
      const boxH = canvas.clientHeight || Math.round(boxW * (H / W));
      const fit = Math.min(boxW / W, boxH / H);
      const cssW = Math.max(1, Math.round(W * fit));
      const cssH = Math.max(1, Math.round(H * fit));
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr * (cssW / W), 0, 0, dpr * (cssH / H), 0, 0);
      ctx.imageSmoothingEnabled = false;

      const night = nightOf(hour);
      const elapsed = (now - t0.current) / 1000;
      const heroHome = anchors.character;
      if (!heroPos.current) heroPos.current = { x: heroHome.x, y: heroHome.y };
      const trip = heroTrip.current;
      let hx = heroPos.current.x;
      let hy = heroPos.current.y;
      let walking = false;
      let walkFace: 1 | -1 | null = null;
      let movedT = 1;
      let walkAlong = 0;
      let walkDir: DollDir = 'south';
      if (trip) {
        const moved = heroWalkAlong(trip.points, now - trip.start, trip.duration);
        hx = moved.x;
        hy = moved.y;
        walking = moved.walking;
        walkFace = moved.face;
        movedT = moved.t;
        walkAlong = moved.along;
        walkDir = moved.dir;
        heroPos.current = { x: hx, y: hy };
      }
      const pulseOf = (id: string) => {
        if (!trip || trip.shakeId !== id) return { shakeX: 0, scale: 1 };
        return arrivePulse(trip.duration - (now - trip.start));
      };
      // O lugar abre quando ele chega (18/09): nada de abrir no meio do caminho. Segurança só se a viagem travar.
      if (trip && !trip.fired && trip.spotId && heroShouldOpen(now - trip.start, Number.POSITIVE_INFINITY)) {
        trip.fired = true;
        onClickSpotRef.current(trip.spotId);
      }
      if (trip && movedT >= 1) {
        const hold = trip.duration <= 200 ? 0 : HERO_ARRIVE_HOLD_MS;
        if (now - trip.start >= trip.duration + hold) {
          if (!trip.fired && trip.spotId) {
            trip.fired = true;
            onClickSpotRef.current(trip.spotId);
          }
          if (heroTrip.current === trip) heroTrip.current = null;
        }
      }

      // fundo e herói prontos: a abertura pode sair (a chegada começa no quadro seguinte, já desenhado)
      if (!bootDone.current && dollModel.current && sceneReady.current) {
        bootDone.current = true;
        dismissBoot();
      }

      ctx.clearRect(0, 0, W, H);

      const moon = img(MOON, bump);
      const cracks = visibleCracks(village.cracks);
      // O Olheiro mora na torre de madeira pintada no fundo. Com a Torre de pedra, o fundo
      // vem sem ela (as duas apareciam juntas) e ele desce para a porta (prints do pai, 08/12/2026).
      const torreUp = previewBuildingLevel('torre', buildings.torre || 0) >= 1 || cracks.includes('torre');
      const ground = img(natal ? natalArt(torreUp ? 'fundo-torre' : 'fundo') : torreUp ? BACKDROP_TORRE : BACKDROP, bump);
      const nightGround = night && ground ? bakeNight(ground, natal) : null;
      if (ground) sceneReady.current = true;

      if (!ground) {
        paintSky(ctx, W, night, hour, elapsed, reducedMotion, moon);
      } else if (!night) {
        paintSky(ctx, W, false, hour, elapsed, reducedMotion, moon);
      }

      if (nightGround) {
        ctx.drawImage(nightGround.canvas, 0, 0, W, H);
      } else if (ground) {
        ctx.drawImage(ground, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#5b9b3a';
        ctx.fillRect(0, 0, W, H);
      }

      if (!night) {
        const field = ground ? bakeSkyField(ground) : null;
        paintSkyLife(ctx, W, elapsed, false, reducedMotion, (x, y) => skyAt(field, x, y));
      }

      const sum = buildingLevelSum(buildings as Record<string, number>);
      const stage = villageGrowthStage(sum);
      (anchors.growth || DEFAULT_GROWTH).forEach((g) => {
        if (g.stage > stage || g.minLevels > sum) return;
        if (!g.src) return;
        const layer = img(g.src, bump);
        if (layer) ctx.drawImage(layer, 0, 0, W, H);
      });
      const layers: Layer[] = [];

      anchors.lots.forEach((lot) => {
        const bid = lot.id as BuildingId;
        const level = previewBuildingLevel(bid, buildings[bid] || 0);
        const cracked = cracks.includes(lot.id);
        const reserved = Boolean(lot.landmark);
        const visualLevel = reserved ? Math.max(1, level) : (cracked ? Math.max(1, level) : level);
        const empty = level === 0 && !cracked && !reserved;
        const src = buildingSprite(bid, visualLevel);
        const festa = natal && !empty ? natalBuilding(src) : null;
        const sprite = img(festa ? festa.art : src, bump);
        const museum = ACHADO_ON && lot.id === 'bau';
        const luzes = festa && night && !cracked && (!gated || museum) ? img(festa.luz, bump) : null;
        const kind = lot.id === 'campinho' ? 'campinho' : 'lot';
        const plain = spriteBox(museum && !empty ? { ...lot, destW: MUSEUM_W[Math.min(3, visualLevel)] } : lot, empty, kind);
        const { destW, destH, dx, dy } = festa ? natalBox(plain) : plain;
        const name = cracked ? crackedLabel(lot.id) : LOT_SCENE_LABEL[lot.id];
        const skipSprite = skipLotSprite(lot.id, empty);
        const fenceBuilt = lot.id === 'cerca' && !empty;
        const lotId = `build:${lot.id}`;
        const hit: Hotspot = skipSprite || empty
          ? { id: lotId, x: lot.x, y: lot.y, w: lot.w, h: lot.h, label: gateName(lotId, gated, name), hover: 'spot', door: lot.door }
          : {
            id: lotId,
            x: dx,
            y: dy,
            w: destW,
            h: destH,
            label: gateName(lotId, gated, name),
            sprite,
            // a caixa na frente também abre: sem o teste de pixel enquanto ela espera
            pixel: Boolean(sprite) && !(museum && findWaiting),
            hover: 'building',
            door: lot.door,
          };
        layers.push({
          id: hit.id,
          // Torre pronta ordena pela base do sprite (antes pelo topo do lote, e o Olheiro aparecia "em cima" dela).
          y: lot.id === 'torre' && !empty ? plain.dy + plain.destH : lot.y + lot.h + (empty && lot.id !== 'cerca' && lot.id !== 'torre' ? 12 : 0),
          hit: fenceBuilt ? undefined : hit,
          corpo: sprite && !skipSprite && !empty ? (c) => c.drawImage(sprite, dx, dy, destW, destH) : undefined,
          luz: luzes ? (c, a, b) => drawLuz(c, luzes, dx, dy, destW, destH, a, b) : undefined,
          draw: (c) => {
            let dw = destW;
            let dh = destH;
            let ox = dx;
            let oy = dy;
            if (buildFx && buildFx.id === bid && !reducedMotion) {
              const t = Math.min(1, Math.max(0, (now - buildFx.at) / 200));
              const pop = 0.8 + 0.2 * t;
              dw = destW * pop;
              dh = destH * pop;
              ox = dx + (destW - dw) / 2;
              oy = dy + destH - dh;
            }
            const repairing = Boolean(repairFx?.ids.includes(lot.id));
            const heal = repairing ? (reducedMotion ? 1 : Math.min(1, Math.max(0, (now - (repairFx?.at ?? now)) / 380))) : 0;
            const pulse = pulseOf(lot.id);
            if (pulse.scale !== 1) {
              dw *= pulse.scale;
              dh *= pulse.scale;
              ox = dx + (destW - dw) / 2;
              oy = dy + destH - dh;
            }
            const shaking = cracked && !repairing && !reducedMotion && now < crackShakeUntil.current;
            const shakeX = (shaking ? Math.sin(now / 38) * 2 : 0) + pulse.shakeX;
            const gateLot = gated && !reserved && !museum && quizBlocksDest(lotId);
            if (empty && lot.id !== 'torre') {
              paintEmptyLot(c, lot.x + pulse.shakeX, lot.y, lot.w, lot.h, night, lot.id === 'mesa' ? '#e8b923' : '#7ecb4a');
            } else if (cracked && heal < 1) {
              if (lot.id === 'torre') paintLotRuins(c, ox, oy, dw, dh, shakeX, 1 - heal);
              if (sprite) paintRuinedSprite(c, sprite, ox, oy, dw, dh, lot.id, shakeX, 1 - heal);
              else paintLotRuins(c, ox, oy, dw, dh, shakeX, 1 - heal);
              if (heal > 0 && sprite) {
                c.save();
                c.globalAlpha = heal;
                c.drawImage(gateLot ? graySprite(sprite, Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh))) : sprite, ox, oy, dw, dh);
                c.restore();
              }
            } else if (sprite && !skipSprite && !empty) {
              const drawn = gateLot ? graySprite(sprite, Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh))) : sprite;
              c.drawImage(drawn, ox + shakeX, oy, dw, dh);
              if (lot.id === 'torre' && night && !cracked) {
                paintGlow(c, ox + dw / 2 + shakeX, oy + Math.round(dh * 0.12), 18, [255, 170, 55], 0.34);
              }
            }
            if (gateLot && lot.id !== 'cerca') {
              const onPad = empty || skipSprite;
              paintGateLock(c, onPad ? lot.x + lot.w / 2 : ox + dw / 2, onPad ? lot.y + 8 : oy + 2);
            }
            if (museum && findWaiting) {
              const crate = img(FIND_CRATE, bump);
              if (crate) paintFindCrate(c, crate, lot.x + lot.w / 2 + (empty ? 0 : Math.round(destW * 0.26)), lot.y + lot.h + (empty ? -4 : 12), night, reducedMotion ? 0 : now);
            }
          },
        });
      });

      const fenceLv = buildings.cerca || 0;
      const fenceDown = cracks.includes('cerca');
      if (fenceLv >= 1 || fenceDown) {
        const southN = Math.min(3, Math.max(1, fenceLv));
        const south = img(natal ? natalArt(`cerca-south-${southN}`) : fenceSouthSrc(southN), bump);
        const southLuz = natal && night && !fenceDown ? img(natalArt(`cerca-south-${southN}-luz`), bump) : null;
        const fenceName = fenceDown ? crackedLabel('cerca') : 'Cerca';
        (anchors.wall || []).forEach((piece, i) => {
          const sprite = south;
          const sw = sprite ? (sprite.naturalWidth || piece.w) : piece.w;
          const sh = sprite ? (sprite.naturalHeight || piece.h) : piece.h;
          const dx = piece.x - (natal ? 8 : 0);
          const dy = piece.y + piece.h - sh;
          const hit: Hotspot = {
            id: 'build:cerca',
            x: dx,
            y: dy,
            w: sw,
            h: sh,
            label: fenceName,
            sprite,
            pixel: Boolean(sprite),
            hover: 'fence',
          };
          layers.push({
            id: `wall:${i}`,
            y: dy + sh,
            hit,
            corpo: sprite ? (c) => c.drawImage(sprite, dx, dy) : undefined,
            luz: southLuz ? (c, a, b) => drawLuz(c, southLuz, dx, dy, sw, sh, a, b) : undefined,
            draw: (c) => {
              if (!sprite) return;
              const pulse = pulseOf('cerca');
              const ox = dx + pulse.shakeX;
              groundShadow(c, dx + sw / 2, dy + sh - 2, sw, night);
              if (fenceDown) paintRuinedSprite(c, sprite, ox, dy, sw, sh, 'cerca', 0);
              else c.drawImage(sprite, ox, dy);
              if (!fenceDown && fenceLv >= 3 && night) {
                paintGlow(c, ox + sw * 0.445, dy + 14, 16, [255, 150, 50], 0.3);
                paintGlow(c, ox + sw * 0.555, dy + 14, 16, [255, 150, 50], 0.3);
              }
            },
          });
        });
      }

      if (event?.kind === 'build' && event.lot && !reducedMotion) {
        const lot = anchors.lots.find((l) => l.id === event.lot);
        const age = now - event.at;
        if (lot && age < 1200) {
          layers.push({
            id: 'fx:build',
            y: lot.y + lot.h,
            draw: (c) => {
              const t = age / 1200;
              const cx = lot.x + lot.w / 2;
              const cy = lot.y + lot.h * 0.35;
              paintGlow(c, cx, cy, 28, [255, 210, 90], (1 - t) * 0.45);
              for (let i = 0; i < 16; i++) {
                const px = cx + Math.sin(i * 1.7 + age / 80) * (14 + t * 28);
                const py = cy - t * 36 - (i % 3) * 6;
                c.fillStyle = i % 2 ? `rgba(255,210,80,${1 - t})` : `rgba(210,170,110,${1 - t})`;
                c.fillRect(px, py, i % 3 === 0 ? 4 : 3, i % 3 === 0 ? 4 : 3);
              }
            },
          });
        }
      }

      // o balão do baú já aberto vai por cima de tudo (luzes, neve, nome do lugar), como a fala dos moradores
      const chestPingDraw: Array<(c: CanvasRenderingContext2D) => void> = [];
      Object.entries({ ...(anchors.hotspots || {}), ...(farmSpotRef.current ? FARM_SPOT : {}) }).forEach(([id, box]) => {
        const kind = box.type || id;
        if (kind === 'chest_streak' && ((village.fullDays || 0) < (box.minFullDays ?? 7) || chestLook === 'ruin')) return;
        const daily = kind === 'chest' || id === 'chest';
        const chestSrc = daily
          ? (chestLook === 'open' ? BAU_VAZIO : BAU_FECHADO)
          : box.sprite;
        const lab = id === 'reserva' && labLevel > 0;
        const label = daily ? 'Baú do Dia' : lab ? 'Laboratório' : (box.label || (id === 'mine' ? 'Mina' : id));
        if (lab) {
          const labSrc = `/assets/village/buildings/laboratorio-${Math.min(4, Math.max(1, labLevel))}.png`;
          const labFesta = natal ? natalBuilding(labSrc) : null;
          const labSprite = img(labFesta ? labFesta.art : labSrc, bump);
          const labLuz = labFesta && night ? img(labFesta.luz, bump) : null;
          const labPlain = spriteBox({ ...box, id: 'mercado' }, false);
          const { destW, destH, dx, dy } = labFesta ? natalBox(labPlain) : labPlain;
          layers.push({
            id,
            y: box.y + box.h,
            hit: {
              id, x: dx, y: dy, w: destW, h: destH, label: gateName(id, gated, label),
              sprite: labSprite || undefined, pixel: Boolean(labSprite), hover: 'building', door: box.door,
            },
            corpo: labSprite ? (c) => c.drawImage(labSprite, dx, dy, destW, destH) : undefined,
            luz: labLuz ? (c, a, b) => drawLuz(c, labLuz, dx, dy, destW, destH, a, b) : undefined,
            draw: (c) => {
              if (!labSprite) return;
              const pulse = pulseOf(id);
              c.drawImage(labSprite, dx + pulse.shakeX, dy, destW, destH);
            },
          });
          const callSprite = labCall ? img(labCall, bump) : null;
          if (callSprite) {
            layers.push({
              id: 'lab-call',
              y: 9999, // por cima de quem passa na frente
              draw: (c) => {
                // quica como as placas do Laboratório: quatro alturas, sem esticar
                const hop = reducedMotion ? 0 : [0, 3, 6, 3][Math.floor(elapsed / 170) % 4]!;
                const h = 58;
                const w = Math.round((h * callSprite.naturalWidth) / callSprite.naturalHeight);
                const cx = Math.round(dx + destW / 2);
                const top = Math.round(dy - h + 8 - hop);
                paintGlow(c, cx, top + h / 2, 52, [255, 216, 61], 0.8);
                c.drawImage(callSprite, Math.round(cx - w / 2), top, w, h);
              },
            });
          }
          return;
        }
        const spotSprite = chestSrc ? img(chestSrc, bump) : null;
        const bob = daily && chestLook === 'ready' ? chestLidBob(elapsed, reducedMotion) : 0;
        const hit: Hotspot = {
          id,
          x: box.x,
          y: box.y + bob,
          w: box.w,
          h: box.h,
          label: gateName(id, gated, label),
          sprite: spotSprite || undefined,
          pixel: Boolean(spotSprite),
          hover: id === 'mine' ? 'spot' : (spotSprite ? 'building' : 'spot'),
          door: box.door,
        };
        layers.push({
          id,
          y: box.y + box.h,
          hit,
          corpo: spotSprite ? (c) => c.drawImage(spotSprite, box.x, box.y + bob, box.w, box.h) : undefined,
          draw: (c) => {
            const pulse = pulseOf(id);
            // baú já aberto tocado de novo: range, um tremido curto de 2 px para cada lado
            const pingT = daily && chestPing != null ? now - chestPing : -1;
            const range = pingT >= 0 && pingT < 360 && !reducedMotion ? [0, -2, 0, 2, 0, -1][Math.floor(pingT / 60)] ?? 0 : 0;
            const ox = box.x + pulse.shakeX + range;
            const oy = box.y + bob;
            if (chestSrc) {
              const sprite = img(chestSrc, bump);
              if (sprite) {
                // o baú novo já tem os 3 cadeados no desenho: cinza e cadeado extra só sem Armazém ou em ruína
                const lockIt = daily && (chestLook === 'locked' || chestLook === 'ruin');
                const drawn = lockIt
                  ? graySprite(sprite, Math.max(1, Math.round(box.w)), Math.max(1, Math.round(box.h)))
                  : sprite;
                c.drawImage(drawn, ox, oy, box.w, box.h);
                if (lockIt) paintGateLock(c, ox + box.w / 2, oy + Math.round(box.h * 0.12));
                // os 3 cadeados (pai, 11/12/2026): somem depois que ela viu quebrar; cheio e não visto, treme chamando
                if (daily && !lockIt && chestLook !== 'open') {
                  const k = box.w / BAU_W;
                  for (const cad of BAU_CADEADOS) {
                    const st = chestLocksRef.current.find((l) => l.id === cad.id);
                    if (st?.full && st.seen) continue;
                    const lock = img(cad.inteiro, bump);
                    if (!lock) continue;
                    const calling = Boolean(st?.full) && !reducedMotion;
                    const hop = calling ? [0, -1, 0, 1][Math.floor(elapsed / 110) % 4]! : 0;
                    if (calling) paintGlow(c, ox + cad.x * k, oy + (cad.y + cad.h / 2) * k, 10, [255, 216, 61], 0.7);
                    c.drawImage(lock, Math.round(ox + (cad.x - cad.w / 2) * k + hop), Math.round(oy + cad.y * k), cad.w * k, cad.h * k);
                  }
                }
              }
            } else if (kind === 'future') {
              paintEmptyLot(c, ox, box.y, box.w, box.h, night, '#7ecb4a');
            }
            if (id === 'mine' && gated && quizBlocksDest(id)) {
              paintClosedSign(c, box.x + box.w / 2, box.y + Math.round(box.h * 0.78), DAY_NAME);
            }
          },
        });
        const pingAge = daily && chestPing != null ? now - chestPing : -1;
        const sand = pingAge >= 0 && pingAge < CHEST_PING_MS ? img(AMPULHETA, bump) : null;
        if (sand) {
          chestPingDraw.push((c) => {
            // o balão de fala do jogo, saindo do baú: ampulheta e "amanhã". Sobe em 3 degraus e some
            // no fim; com movimento reduzido só aparece e some
            const rise = reducedMotion ? 1 : Math.min(1, Math.floor(pingAge / 60) / 3);
            const fade = Math.min(1, (CHEST_PING_MS - pingAge) / 300);
            const sh = 30;
            const sw = Math.round((sh * sand.naturalWidth) / sand.naturalHeight);
            c.save();
            c.font = '15px Fredoka, system-ui, sans-serif';
            const tw = Math.ceil(c.measureText('amanhã').width);
            const bw = 10 + sw + 6 + tw + 12;
            const bh = sh + 10;
            const cx = Math.round(box.x + box.w / 2);
            const bx = Math.round(cx - bw / 2);
            const by = Math.round(box.y - bh - 12 + (1 - rise) * 12);
            c.globalAlpha = fade;
            paintPixelPanel(c, bx, by, bw, bh, 'paper');
            paintPixelTail(c, cx, by + bh, 'bottom', '#f4ead8');
            const sx = bx + 10;
            const sy = by + 5;
            c.drawImage(sand, sx, sy, sw, sh);
            c.fillStyle = '#5c3a1c';
            c.textAlign = 'left';
            c.textBaseline = 'middle';
            c.fillText('amanhã', sx + sw + 6, by + bh / 2 + 1);
            c.restore();
          });
        }
      });

      const houseLot = anchors.house;
      let chimneyX = 0;
      let chimneyY = 0;
      if (houseLot) {
        const houseSrc = houseSprite(village.season);
        const houseFesta = natal ? natalBuilding(houseSrc) : null;
        const sprite = img(houseFesta ? houseFesta.art : houseSrc, bump);
        const houseLuz = houseFesta && night ? img(houseFesta.luz, bump) : null;
        const housePlain = spriteBox(houseLot, false, 'house');
        const { destW, destH, dx, dy } = houseFesta ? natalBox(housePlain) : housePlain;
        chimneyX = housePlain.dx + housePlain.destW * 0.32;
        chimneyY = housePlain.dy + housePlain.destH * 0.26;
        const hit: Hotspot = {
          id: 'house',
          x: dx,
          y: dy,
          w: destW,
          h: destH,
          label: 'Casa',
          sprite,
          pixel: Boolean(sprite),
          hover: 'building',
          door: houseLot.door,
        };
        layers.push({
          id: 'house',
          y: houseLot.y + houseLot.h,
          hit,
          corpo: sprite ? (c) => c.drawImage(sprite, dx, dy, destW, destH) : undefined,
          luz: houseLuz ? (c, a, b) => drawLuz(c, houseLuz, dx, dy, destW, destH, a, b) : undefined,
          draw: (c) => {
            if (!sprite) return;
            const pulse = pulseOf('house');
            const dw = destW * pulse.scale;
            const dh = destH * pulse.scale;
            const ox = dx + (destW - dw) / 2 + pulse.shakeX;
            const oy = dy + destH - dh;
            groundShadow(c, houseLot.x + houseLot.w / 2, houseLot.y + houseLot.h - 6, destW * 1.1, night);
            c.drawImage(sprite, ox, oy, dw, dh);
          },
        });
      }

      // Boneco em camadas (09/12/2026): visual montado por config/doll.ts, quadros feitos por paperDoll.ts.
      const look = resolveLook(village.character, village.gear);
      const dollKey = dollLookKey(look);
      if (dollModel.current?.key !== dollKey && dollLoading.current !== dollKey) {
        dollLoading.current = dollKey;
        void loadDoll(look).then((model) => {
          if (dollLoading.current !== dollKey) return;
          dollModel.current = model;
          saveBootHero(dollKey, model.sheet);
          bump();
        }).catch(() => {
          if (dollLoading.current === dollKey) dollLoading.current = null;
        });
      }
      // 15% maior que a marca da cena: é o personagem principal, e o rosto precisa aparecer
      const charH = heroHome.h * 1.15;
      const charW = charH;
      // o herói antigo ocupava ~77% da altura do quadro de 64
      const texel = (charH * 0.766) / DOLL_BODY_H;
      let extraBob = 0;
      if (event && !reducedMotion) {
        const age = now - event.at;
        if (event.kind === 'task_done' && age < 540) extraBob = (Math.floor(age / 180) % 2) * -4;
        if (event.kind === 'level_up' && age < 800) extraBob = -Math.abs(Math.sin(age / 90)) * 10;
      }
      const charBob = extraBob;
      const useWalk = walking && !reducedMotion;
      const dollCol = useWalk ? walkDollCol(walkAlong / HERO_WALK_PX_PER_FRAME) : idleDollCol(now, reducedMotion);
      const charHit: Hotspot = {
        id: 'character',
        x: hx - charW / 2,
        y: hy - charH + charBob,
        w: charW,
        h: charH,
        label: kidName(village.characterName),
        hover: 'npc',
      };
      layers.push({
        id: 'character',
        y: hy,
        hit: charHit,
        draw: (c) => {
          groundShadow(c, hx, hy - 2, charW * 0.8, night);
          drawHero(c);
        },
        corpo: (c) => drawHero(c),
      });
      const drawHero = (c: CanvasRenderingContext2D) => {
          const model = dollModel.current;
          const duo = !walking && petState.current?.duo ? duoView(petState.current, { x: hx, y: hy, face: 1, walking }, now, texel) : null;
          if (model && duo && duo.hero !== 'frente') {
            // brincando com o pet: olha para ele, ajoelha, arremessa, oferece o braço
            const moves = duoModel.current?.key === dollKey ? duoModel.current : null;
            if (duo.col >= 0 && moves) drawDollDuo(c, moves, duo.col, now % 3500 < 160, hx, hy - 1, texel, duo.face < 0);
            else drawDoll(c, model, 'east', dollCol, hx, hy - 1, texel, DOLL_FOOT_Y, duo.face < 0);
          } else if (model) {
            const face = walkFace ?? (hover.current ? lookFacing(hx, hover.current.x + hover.current.w / 2) : 1);
            // andando vira para onde vai; parado fica de frente
            const dir: DollDir = useWalk ? walkDir : 'south';
            drawDoll(c, model, dir, dollCol, hx, hy - 1 + charBob, texel, DOLL_FOOT_Y, dir === 'east' && face < 0);
            if (event?.kind === 'level_up' && !reducedMotion) {
              const age = now - event.at;
              if (age < 900) {
                for (let i = 0; i < 6; i++) {
                  const ang = (age / 120) + i * 1.05;
                  c.fillStyle = 'rgba(255,220,80,0.85)';
                  c.fillRect(hx + Math.cos(ang) * 22, hy - charH - 8 + Math.sin(ang) * 10, 3, 3);
                }
              }
            }
          }
      };

      // O pet tem vida própria (services/village/petLife.ts): segue o rastro, chega ao lado, brinca e dorme.
      const petId = village.character.pet;
      const petSheet = petId && PET_SHEETS[petId] ? img(PET_SHEETS[petId].src, bump) : null;
      if (petId && petSheet) {
        const hero = { x: hx, y: hy, face: walkFace ?? petState.current?.face ?? 1, walking };
        if (petState.current?.id !== petId) petState.current = petSpawn(petId, hero, now);
        const pet = petState.current;
        // os gestos do herói com o pet só são montados quando existe pet
        if (duoModel.current?.key !== dollKey && duoLoading.current !== dollKey) {
          duoLoading.current = dollKey;
          void loadDollDuo(look).then((m) => {
            if (duoLoading.current === dollKey) duoModel.current = m;
          }).catch(() => {
            if (duoLoading.current === dollKey) duoLoading.current = null;
          });
        }
        if (petTap.current) {
          // toque no pet: se os dois estão parados, o herói vai fazer carinho
          const at = petTap.current;
          petTap.current = 0;
          if (reducedMotion || duoModel.current?.key !== dollKey || !petCuddle(pet, now, hero, texel)) petTouch(pet, at);
        }
        petStep(pet, {
          now,
          hero,
          night,
          snow: natal,
          reduced: reducedMotion,
          texel,
          play: !speech && !frozen && duoModel.current?.key === dollKey,
          canStand: (p) => p.x > 30 && p.x < W - 30 && !inVillageWater(p, anchors.water),
          open: (p) => p.x > 30 && p.x < W - 30 && !inVillageWater(p, anchors.water) && nearestWalkPoint(p, anchors.walk || DEFAULT_WALK_GRAPH).dist < 46,
        });
        // comemora junto quando a missão termina ou o nível sobe
        if (event && event.at !== petEventAt.current && (event.kind === 'task_done' || event.kind === 'level_up')) {
          petEventAt.current = event.at;
          if (now - event.at < 1500 && !reducedMotion) petTouch(pet, now);
        }
        const size = PET_SHEETS[petId];
        const petHit: Hotspot = {
          id: 'pet',
          x: pet.x - 17 * texel,
          y: pet.y - pet.alt - size.foot * 0.82 * texel,
          w: 34 * texel,
          h: size.foot * 0.82 * texel + 2,
          // sem placa de nome: cobria os corações, e dá para ver quem é
          label: '',
          hover: 'npc',
        };
        layers.push({
          id: 'pet',
          y: pet.y,
          hit: petHit,
          corpo: (c) => drawPet(c, petSheet, pet, now, texel, reducedMotion),
          draw: (c) => {
            groundShadow(c, pet.x, pet.y - 2, (pet.alt > 4 ? 44 : 66) * texel, night);
            drawPet(c, petSheet, pet, now, texel, reducedMotion);
          },
        });
        const toy = duoView(pet, hero, now, texel);
        if (toy?.prop) {
          const { prop } = toy;
          layers.push({
            id: 'pet-toy',
            y: hy + 3,
            draw: (c) => {
              if (prop.h < 40) groundShadow(c, prop.x, hy - 1, 20 * texel, night);
              drawDuoProp(c, prop, prop.x, hy - 1, texel, hx + toy.face * 24 * texel, toy.face);
            },
          });
        }
        canvas.dataset.duo = pet.duo ? `${pet.duo.scene}:${pet.duo.step}` : '';
        canvas.dataset.pet = `${Math.round(pet.x)},${Math.round(pet.y)},${pet.act}`;
      }

      const npcLive: Record<string, { x: number; y: number; h: number }> = {};
      const walkingNow: string[] = [];
      Object.entries(anchors.npcs).forEach(([npc, a], i) => {
        if (!a) return;
        const home = npc === 'olheiro' && torreUp && a.door ? { x: a.door.x, y: a.door.y } : { x: a.x, y: a.y };
        const target = npcTarget(npc as NpcId, hour, anchors.npcSpots, home);
        const prev = npcLast.current[npc] || { x: target.x, y: target.y, t: now };
        const dt = Math.min(0.08, Math.max(0, (now - prev.t) / 1000));
        const walked = npcWalk(prev, { x: target.x, y: target.y }, dt, reducedMotion);
        npcLast.current[npc] = { x: walked.x, y: walked.y, t: now };
        const pos = { ...target, x: walked.x, y: walked.y };
        npcLive[npc] = { x: pos.x, y: pos.y, h: a.h };
        if (pos.hidden) {
          if (pos.sign) {
            const board = { x: home.x - 40, y: home.y - 52, w: 80, h: 36 };
            const hit: Hotspot = { id: `npc:${npc}`, x: board.x, y: board.y, w: board.w, h: board.h, label: pos.sign, hover: 'spot' };
            layers.push({
              id: hit.id,
              y: home.y,
              hit,
              draw: (c) => {
                const box = paintClosedSign(c, home.x, home.y - 18, pos.sign || '');
                hit.x = box.x;
                hit.y = box.y;
                hit.w = box.w;
                hit.h = box.h;
              },
            });
          }
          return;
        }
        const sheet = img(NPC_SHEET[npc], bump);
        const walking = walked.walking;
        if (walking) walkingNow.push(npc);
        const pose = npcPose({
          npc,
          now,
          dx: target.x - prev.x,
          dy: target.y - prev.y,
          walking,
          sitting: pos.sitting && !walking,
          sinceTouch: npcClickId.current === npc ? now - npcClickAt.current : Infinity,
          reduced: reducedMotion,
          seed: i + 1,
        });
        // altura e largura da área de toque; o desenho sai sempre na proporção original
        const npcTexel = a.h / 64;
        const nW = a.h * 0.72;
        const nH = NPC_BODY_H * npcTexel * (pos.sitting && !walking ? 0.95 : 1);
        const nx = pos.x;
        const routine = npcRoutine(npc as NpcId, hour);
        const spot = anchors.npcSpots?.[npc]?.[routine.spot];
        // o herói para ao lado, nunca em cima (tampava o rosto de quem fala)
        const near = spot?.door || a.door;
        const door = near && Math.abs(near.x - pos.x) >= 36 ? near : { x: pos.x - 46, y: Math.min(pos.y + 10, 518) };
        const npcTop = pos.y - nH;
        const hit: Hotspot = {
          id: `npc:${npc}`,
          x: nx - nW / 2,
          y: npcTop,
          w: nW,
          h: nH,
          label: NPC_LABEL[npc] || npc,
          hover: 'npc',
          door,
        };
        const drawNpc = (c: CanvasRenderingContext2D) => {
            if (!sheet) return;
            c.save();
            c.translate(nx, pos.y - NPC_FOOT_Y * npcTexel);
            if (pose.flip) c.scale(-1, 1);
            c.drawImage(sheet, pose.col * NPC_CELL, pose.row * NPC_CELL, NPC_CELL, NPC_CELL, (-NPC_CELL / 2) * npcTexel, 0, NPC_CELL * npcTexel, NPC_CELL * npcTexel);
            c.restore();
        };
        layers.push({
          id: hit.id,
          y: pos.y,
          hit,
          corpo: drawNpc,
          draw: (c) => {
            groundShadow(c, nx, pos.y - 2, nW, night);
            drawNpc(c);
            if (!sheet) return;
            if (walking && !reducedMotion) {
              paintPuff(c, {
                x: nx - (pose.row === 4 ? (pose.flip ? -7 : 7) : 0),
                y: pos.y - (walked.step ? 1 : 3),
                r: walked.step ? 3 : 2,
                a: 0.42,
                vy: 0,
              }, 'dust');
            }
          },
        });
      });
      canvas.dataset.npcWalk = walkingNow.join(',');
      canvas.dataset.hero = `${Math.round(hx)},${Math.round(hy)}`;
      canvas.dataset.walking = walking ? '1' : '0';

      const props = anchors.props?.length ? anchors.props : SCENE_PROPS;
      props.forEach((prop) => {
        const sprite = img(prop.sprite, bump);
        const badge = prop.badge ? img(prop.badge, bump) : null;
        const hit: Hotspot = {
          id: prop.id,
          x: prop.x,
          y: prop.y,
          w: prop.w,
          h: prop.h,
          label: prop.label,
          sprite,
          pixel: Boolean(sprite),
          hover: 'building',
          door: prop.door,
        };
        layers.push({
          id: prop.id,
          y: prop.y + prop.h,
          hit,
          corpo: sprite ? (c) => c.drawImage(sprite, prop.x, prop.y, prop.w, prop.h) : undefined,
          draw: (c) => {
            const pulse = pulseOf(prop.id);
            groundShadow(c, prop.x + prop.w / 2, prop.y + prop.h - 4, prop.w * 1.15, night);
            if (sprite) c.drawImage(sprite, prop.x + pulse.shakeX, prop.y, prop.w * pulse.scale, prop.h * pulse.scale);
            if (badge) {
              const bw = Math.round(prop.w * 0.42);
              c.drawImage(badge, prop.x + prop.w / 2 - bw / 2 + pulse.shakeX, prop.y + prop.h * 0.22, bw, bw);
            }
          },
        });
      });

      if (natal) {
        NATAL_ENFEITES.forEach((e) => {
          const sprite = img(natalArt(e.art), bump);
          if (!sprite) return;
          const paint = (c: CanvasRenderingContext2D) => c.drawImage(sprite, Math.round(e.x - e.w / 2), e.y - e.h);
          layers.push({ id: `natal:${e.id}`, y: e.y, corpo: paint, draw: (c) => { groundShadow(c, e.x, e.y - 3, e.w * 2.4, night); paint(c); } });
        });
        // a árvore acende com as missões do dia; sem a tela livre ela espera, para a criança ver acendendo
        const dia = date || '';
        const alvo = missoesDue < 0 ? (arvore.current?.acesos ?? 0) : arvoreAcesos(missoesDone, missoesDue);
        if (missoesDue >= 0 || arvore.current) {
          if (arvore.current?.dia !== dia) arvore.current = arvoreInicio(dia, alvo);
          const novo = arvorePasso(arvore.current, alvo, now, !frozen && !hidden && elapsed > 1.2, reducedMotion);
          if (novo) somEnfeite(isSoundEnabled, arvore.current.acesos);
          canvas.dataset.arvore = `${arvore.current.acesos}/${alvo}`;
        }
        const st = arvore.current || { dia, acesos: 0, at: -1e9, toque: -1e9 };
        const tree = img(natalArt('arvore'), bump);
        const treeLuz = img(natalArt('arvore-luz'), bump);
        if (tree) {
          const box = { x: ARVORE.x - ARVORE.w / 2, y: ARVORE.y - ARVORE.h, w: ARVORE.w, h: ARVORE.h };
          layers.push({
            id: 'natal:arvore',
            y: ARVORE.y,
            hit: { id: 'natal:arvore', ...box, label: missoesDue > 0 ? `Árvore das missões: ${missoesDone} de ${missoesDue}` : 'Árvore das missões', sprite: tree, pixel: true, hover: 'building' },
            corpo: (c) => c.drawImage(tree, box.x, box.y),
            luz: treeLuz ? (c) => drawArvoreLuz(c, treeLuz, st, now, reducedMotion) : undefined,
            draw: (c) => {
              groundShadow(c, ARVORE.x, ARVORE.y - 5, ARVORE.w * 1.9, night);
              drawArvore(c, tree, treeLuz, st, now, reducedMotion);
              if (!night) paintArvoreBrilho(c, st, now, false, reducedMotion);
            },
          });
        }
      }

      layers.sort((a, b) => a.y - b.y);
      layers.forEach((layer) => layer.draw(ctx));
      const picked = layers.flatMap((layer) => (layer.hit ? [layer.hit] : []));
      const petSpot = picked.find((h) => h.id === 'pet');
      spots.current = [
        // no celular o bicho é pequeno: a folga em volta só vale onde não há outra coisa para tocar
        ...(petSpot ? [{ ...petSpot, x: petSpot.x - 16, y: petSpot.y - 14, w: petSpot.w + 32, h: petSpot.h + 24 }] : []),
        ...picked.filter((h) => h.hover !== 'npc' && h.id !== 'chest' && h.id !== 'character' && h.id !== 'pet'),
        ...picked.filter((h) => h.id === 'character'),
        ...(petSpot ? [petSpot] : []),
        ...picked.filter((h) => h.id === 'chest'),
        ...picked.filter((h) => h.hover === 'npc' && h.id !== 'character' && h.id !== 'pet'),
      ];

      if (cracks.length) {
        if (crackShakeUntil.current === 0) crackShakeUntil.current = now + 480;
      } else if (!repairFx) {
        crackShakeUntil.current = 0;
      }

      if (repairFx && lastRepairAt.current !== repairFx.at) {
        lastRepairAt.current = repairFx.at;
        repairFx.ids.forEach((rid) => {
          const fxLot = anchors.lots.find((l) => l.id === rid);
          if (!fxLot || reducedMotion) return;
          for (let i = 0; i < 10; i++) {
            rubble.current.push({
              x: fxLot.x + fxLot.w * (0.25 + Math.random() * 0.5),
              y: fxLot.y + fxLot.h * (0.4 + Math.random() * 0.4),
              r: 2 + Math.random() * 3,
              a: 0.55,
              vy: 10 + Math.random() * 20,
              vx: (Math.random() - 0.5) * 24,
            });
          }
        });
      }

      if (!reducedMotion) {
        cracks.forEach((cid) => {
          const lot = anchors.lots.find((l) => l.id === cid);
          if (!lot) return;
          if (rubble.current.length < 22 && Math.random() < 0.12) {
            rubble.current.push({
              x: lot.x + lot.w * (0.3 + Math.random() * 0.4),
              y: lot.y + lot.h * 0.35,
              r: 1.4 + Math.random() * 1.8,
              a: 0.4,
              vy: 6 + Math.random() * 10,
              vx: (Math.random() - 0.5) * 8,
            });
          }
        });
      }

      const furnace = anchors.lots.find((l) => l.id === 'fornalha');
      const furnaceLv = buildings.fornalha || 0;
      const forgeLit = Boolean(furnace && furnaceLv >= 1 && !cracks.includes('fornalha'));
      let forgeMouth = { x: 0, y: 0 };
      if (forgeLit && furnace) {
        forgeMouth = forgeChimney(furnace, furnaceLv);
        if (!reducedMotion) {
          if (smoke.current.length < 14 && Math.random() < 0.18) {
            smoke.current.push({
              x: forgeMouth.x + (Math.random() - 0.5) * 6,
              y: forgeMouth.y,
              r: 2.2 + Math.random() * 1.4,
              a: 0.48,
              vy: 14 + Math.random() * 10,
            });
          }
          smoke.current = smoke.current.filter((p) => p.a > 0.04);
          smoke.current.forEach((p) => {
            p.y -= p.vy / 30;
            p.x += Math.sin((elapsed + p.y) * 0.7) * 0.12;
            p.r += 0.08;
            p.a -= 0.008;
          });
        }
      } else {
        smoke.current = [];
      }

      if (buildFx && lastBuildAt.current !== buildFx.at) {
        lastBuildAt.current = buildFx.at;
        smoke.current = [];
        const fxLot = anchors.lots.find((l) => l.id === buildFx.id);
        rubble.current = fxLot
          ? Array.from({ length: reducedMotion ? 0 : 12 }, () => ({
            x: fxLot.x + fxLot.w * (0.25 + Math.random() * 0.5),
            y: fxLot.y + fxLot.h * (0.45 + Math.random() * 0.4),
            r: 2 + Math.random() * 3.2,
            a: 0.58,
            vy: 10 + Math.random() * 22,
            vx: (Math.random() - 0.5) * 28,
          }))
          : [];
      }
      if (buildFx && !reducedMotion) {
        const fxLot = anchors.lots.find((l) => l.id === buildFx.id);
        const age = (now - buildFx.at) / 1000;
        if (fxLot && age < 0.85 && rubble.current.length < 18 && Math.random() < 0.4) {
          rubble.current.push({
            x: fxLot.x + fxLot.w * (0.3 + Math.random() * 0.4),
            y: fxLot.y + fxLot.h * 0.7,
            r: 2 + Math.random() * 2.5,
            a: 0.45,
            vy: 8 + Math.random() * 16,
            vx: (Math.random() - 0.5) * 20,
          });
        }
        rubble.current = rubble.current.filter((p) => p.a > 0.04);
        rubble.current.forEach((p) => {
          p.x += (p.vx || 0) / 30;
          p.y -= p.vy / 30;
          p.r += 0.1;
          p.a -= 0.016;
        });
      } else if (!buildFx) {
        rubble.current = [];
      }

      if (houseLot && houseSmoke) {
        if (reducedMotion) {
          paintPuff(ctx, { x: chimneyX, y: chimneyY - 8, r: 4, a: 0.38, vy: 0 }, 'smoke');
        } else {
          if (chimney.current.length < 10 && Math.random() < 0.16) {
            chimney.current.push({
              x: chimneyX + (Math.random() - 0.5) * 6,
              y: chimneyY,
              r: 2.4,
              a: 0.48,
              vy: 14 + Math.random() * 8,
            });
          }
          chimney.current = chimney.current.filter((p) => p.a > 0.04);
          chimney.current.forEach((p) => {
            p.y -= p.vy / 30;
            p.x += 0.28 + Math.sin((elapsed + p.y) * 0.9) * 0.18;
            p.r += 0.05;
            p.a -= 0.007;
            paintPuff(ctx, p, 'smoke');
          });
        }
      } else {
        chimney.current = [];
      }

      const water = anchors.water;
      if (water) paintWater(ctx, water, elapsed, night, reducedMotion);

      const camp = anchors.lights.find((l) => l.id === 'fogueira');
      if (camp) {
        const flicker = reducedMotion ? 0.22 : 0.18 + 0.1 * Math.sin(elapsed * 7.5);
        paintGlow(ctx, camp.x, camp.y - 6, 42, [255, 140, 40], flicker);
        paintCampFlame(ctx, camp.x, camp.y - 8, elapsed, reducedMotion);
        if (!reducedMotion) {
          if (embers.current.length < 14 && Math.random() < 0.22) {
            embers.current.push({
              x: camp.x + (Math.random() - 0.5) * 14,
              y: camp.y - 4,
              r: 1.4,
              a: 0.75,
              vy: 16 + Math.random() * 16,
            });
          }
          embers.current = embers.current.filter((p) => p.a > 0.05);
          embers.current.forEach((p) => {
            p.y -= p.vy / 30;
            p.x += Math.sin((elapsed + p.y) * 1.4) * 0.4;
            p.a -= 0.012;
            paintEmber(ctx, p);
          });
        }
      }

      const mineHole = anchors.hotspots?.mine;
      if (mineHole && !reducedMotion) {
        if (dust.current.length < 8 && Math.random() < 0.08) {
          dust.current.push({
            x: mineHole.x + mineHole.w * 0.45 + (Math.random() - 0.5) * 24,
            y: mineHole.y + mineHole.h * 0.7,
            r: 2.2,
            a: 0.28,
            vy: 8,
          });
        }
        dust.current = dust.current.filter((p) => p.a > 0.04);
        dust.current.forEach((p) => {
          p.y -= p.vy / 30;
          p.x += 0.3;
          p.r += 0.04;
          p.a -= 0.006;
          paintPuff(ctx, p, 'dust');
        });
      }

      if (!night) paintHourSky(ctx, W, H, hour);
      if (!natal) paintWind(ctx, W, H, elapsed, night, reducedMotion);

      if (night) {
        const lamps = nightLamps(anchors, buildings);
        if (natal) {
          // luz quente em volta de cada construção enfeitada e da árvore acesa
          layers.forEach((l) => {
            if (!l.luz || !l.hit) return;
            if (l.id === 'natal:arvore') {
              const k = (arvore.current?.acesos ?? 0) / 13;
              if (k > 0) lamps.push({ x: ARVORE.x, y: ARVORE.y - 70, r: 60 + 40 * k, rgb: [255, 200, 120], base: 0.2 + 0.16 * k, flicker: 0.02 });
            } else if (l.id.startsWith('wall')) {
              for (let i = 0; i < 5; i++) lamps.push({ x: l.hit.x + l.hit.w * (0.1 + i * 0.2), y: l.hit.y + l.hit.h * 0.55, r: 44, rgb: [255, 190, 110], base: 0.14, flicker: 0.02 });
            } else lamps.push({ x: l.hit.x + l.hit.w / 2, y: l.hit.y + l.hit.h * 0.56, r: l.hit.w * 0.58, rgb: [255, 190, 110], base: 0.24, flicker: 0.02 });
          });
        }
        paintNightLighting(ctx, W, H, lamps, elapsed, reducedMotion, natal ? 0.8 : 1);
        if (natal) {
          paintNatalLuzes(ctx, layers, img(natalArt('fundo-luz'), bump), W, H, elapsed, reducedMotion);
          if (arvore.current) paintArvoreBrilho(ctx, arvore.current, now, true, reducedMotion);
        }
        if (petSheet && petState.current?.id === petId) paintNariz(ctx, petState.current, now, texel, reducedMotion);
        if (nightGround) paintNightSky(ctx, nightGround.stars, elapsed, reducedMotion, moon, ...(natal ? [104, 4] as const : []));
        if (!reducedMotion && !natal) paintFireflies(ctx, flies.current, elapsed);
      }
      if (natal) paintNeve(ctx, W, H, elapsed, night, reducedMotion);

      if (forgeLit) {
        const pulse = reducedMotion ? 0.22 : 0.18 + 0.12 * Math.sin(elapsed * 6.4);
        paintGlow(ctx, forgeMouth.x, forgeMouth.y + 18, 26, [255, 120, 40], pulse);
        if (reducedMotion) {
          paintPuff(ctx, { x: forgeMouth.x, y: forgeMouth.y - 6, r: 4, a: 0.4, vy: 0 }, 'smoke');
        } else {
          smoke.current.forEach((p) => paintPuff(ctx, p, 'smoke'));
        }
      }
      if (chestLook === 'ready') {
        const box = anchors.hotspots?.chest;
        if (box) {
          const lidY = box.y + box.h * 0.38 + chestLidBob(elapsed, reducedMotion);
          paintChestGlint(ctx, box.x + box.w / 2, lidY, elapsed, reducedMotion);
        }
      }
      rubble.current.forEach((p) => paintPuff(ctx, p, 'rubble'));

      const over = hover.current;
      // no pet, o losango do cursor taparia a brincadeira
      if (over && over.id !== 'pet') {
        const mark = paintHover(ctx, over, night, elapsed, reducedMotion);
        const talking = Boolean(speech && over.id === `npc:${speech.npc}`);
        if (over.label && !talking) paintHoverLabel(ctx, over.label, mark.x, mark.y);
      }

      chestPingDraw.forEach((d) => d(ctx));

      if (speech) {
        const npc = npcLive[speech.npc] || anchors.npcs[speech.npc];
        if (npc) {
          const appear = reducedMotion ? 1 : Math.min(1, (now - speechAt.current) / 160);
          const hearts = village.npcs[speech.npc as NpcId]?.tier ?? 0;
          drawSpeechBubble(ctx, speech.text, npc, W, H, appear, {
            name: NPC_LABEL[speech.npc] || speech.npc,
            hearts,
          });
        }
      }

      canvas.dataset.frameMs = String(Math.round(performance.now() - frameStart));
      canvas.dataset.breeze = String(Math.round(elapsed * 10));
      if (!hidden) raf = requestAnimationFrame(draw);
    };

    last.current = 0;
    draw(performance.now());
    const onVis = () => { if (!document.hidden) { last.current = 0; draw(performance.now()); } };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
    };
  }, [village, buildings, hour, gated, reducedMotion, anchors, speech, tick, houseSmoke, buildFx, repairFx, event, date, chestLook, chestPing, labLevel, labCall, frozen, natal, missoesDone, missoesDue, findWaiting, isSoundEnabled]);

  const sceneXY = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = ref.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    // mesmo retângulo "contido" que o desenho usa (object-fit: contain): sem isso o clique
    // cai deslocado quando a caixa do canvas não tem a proporção da cena (18/09)
    const fit = Math.min(rect.width / anchors.size.w, rect.height / anchors.size.h);
    const dw = anchors.size.w * fit;
    const dh = anchors.size.h * fit;
    const ox = rect.left + (rect.width - dw) / 2;
    const oy = rect.top + (rect.height - dh) / 2;
    return {
      x: (e.clientX - ox) / fit,
      y: (e.clientY - oy) / fit,
    };
  };

  const walkGraph = useMemo(() => {
    const base = anchors.walk || DEFAULT_WALK_GRAPH;
    // no Museu ele para ao lado da entrada: na volta, o prédio continua inteiro para tocar de novo
    return ACHADO_ON ? { ...base, nodes: { ...base.nodes, warehouse: MUSEUM_STAND } } : base;
  }, [anchors.walk]);

  const startHeroWalk = (
    plan: { to: { x: number; y: number }; points: Array<{ x: number; y: number }>; durationMs: number; shakeId: string | null; immediate: boolean },
    spotId: string,
  ) => {
    if (plan.immediate) {
      heroPos.current = plan.to;
      heroTrip.current = null;
      if (spotId) onClickSpot(spotId);
      setTick((n) => n + 1);
      return;
    }
    heroTrip.current = {
      points: plan.points,
      to: plan.to,
      start: performance.now(),
      duration: plan.durationMs,
      spotId,
      shakeId: plan.shakeId,
      fired: false,
    };
    setTick((n) => n + 1);
  };

  return (
    <canvas
      ref={ref}
      className={`mn-scene w-full ${className}`.trim()}
      data-growth-stage={villageGrowthStage(buildingLevelSum(buildings))}
      style={{ aspectRatio: `${anchors.size.w} / ${anchors.size.h}`, cursor, imageRendering: 'pixelated' }}
      onClick={(e) => {
        if (frozen) return;
        const xy = sceneXY(e);
        if (!xy) return;
        const hit = pickHit(spots.current, xy.x, xy.y);
        if (hit?.id === 'pet' && petState.current) {
          // carinho: ele responde e o herói não sai andando
          petTap.current = performance.now();
          petVoice(isSoundEnabled, petState.current.id);
          return;
        }
        if (hit?.id === 'natal:arvore' && arvore.current) {
          // a árvore responde na hora: guizos, e o próximo enfeite pisca
          arvore.current.toque = performance.now();
          somArvore(isSoundEnabled);
          return;
        }
        if (hit) {
          if (hit.id.startsWith('npc:')) {
            npcClickId.current = hit.id.slice(4);
            npcClickAt.current = performance.now();
          }
          const from = heroPos.current || { x: anchors.character.x, y: anchors.character.y };
          const plan = heroClickPlan(hit.id, from, hit, anchors.size, reducedMotion, walkGraph, hit.door);
          startHeroWalk(plan, hit.id);
          return;
        }
        const from = heroPos.current || { x: anchors.character.x, y: anchors.character.y };
        const plan = heroGroundPlan(from, xy, walkGraph, reducedMotion, anchors.water, anchors.size);
        if (!plan) {
          if (speech) onDismissSpeech();
          return;
        }
        startHeroWalk(plan, '');
      }}
      onMouseMove={(e) => {
        const xy = sceneXY(e);
        if (!xy) return;
        const next = pickHit(spots.current, xy.x, xy.y);
        hover.current = next;
        const cur = next ? 'pointer' : 'default';
        if (cur !== cursor) setCursor(cur);
      }}
      onMouseLeave={() => {
        hover.current = undefined;
        setCursor('default');
      }}
      role="img"
      aria-label="Vila"
    />
  );
};

export default VillageScene;
