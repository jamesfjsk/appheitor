// O herói com o pet: ajoelhar e fazer carinho, arremessar e oferecer o braço, de lado. Corpo e roupas têm
// desenho por quadro (assets/char/doll/duo); rosto, cabelo, capa, mochila e picareta são as folhas
// travadas de sempre, só deslocadas. Então é o mesmo herói, com o que ele está usando.
import { DOLL_DIR, DOLL_FOOT_Y, DOLL_H, DOLL_W, dollLookKey, lookLayers, type DollLayerPlan, type DollLook } from '../../../config/doll';
import { DUO_ARM, DUO_MOTION, DUO_ORIGIN, DUO_STAND_FROM } from '../../../config/dollDuo';
import { loadImage, makeCanvas, tintLayer, tuckPants } from './paperDoll';

const DUO_DIR = `${DOLL_DIR}duo/`;
const N = 128;
const COLS = DUO_MOTION.length;
const FOOT = DOLL_FOOT_Y + DUO_ORIGIN[1];
const CX = DOLL_W / 2 + DUO_ORIGIN[0];
/** Altura da barra das capas. */
const BARRA = 12;

export interface DollDuoModel {
  key: string;
  /** Linha 0: olhos abertos; linha 1: piscando. */
  sheet: HTMLCanvasElement;
}

const cache = new Map<string, Promise<DollDuoModel>>();

async function build(look: DollLook, key: string): Promise<DollDuoModel> {
  const plan = lookLayers(look).sort((a, b) => a.z.east - b.z.east);
  const art = new Map<string, HTMLCanvasElement>();
  const load = async (src: string, tint?: 'skin' | 'hair'): Promise<void> => {
    const im = await loadImage(src).catch(() => null);
    if (!im) return;
    const [c, x] = makeCanvas(im.width, im.height);
    if (!x) return;
    x.drawImage(im, 0, 0);
    if (tint) tintLayer(x, tint, look);
    art.set(src, c);
  };
  const duo = (src: string): string => src.replace(DOLL_DIR, DUO_DIR);
  const isTop = (l: DollLayerPlan): boolean => l.src.includes('/top_');
  const isBody = (l: DollLayerPlan): boolean => l.src.endsWith('/body.png');
  // calça e sapato também vêm da folha normal: no arremesso e no braço as pernas são as de quem está parado
  await Promise.all(plan.flatMap((l) => (l.frames ? [load(duo(l.src), l.tint), load(l.src, l.tint)] : [load(l.src, l.tint)])));
  for (const at of [(id: string) => `${DUO_DIR}${id}.png`, (id: string) => `${DOLL_DIR}${id}.png`]) {
    const pants = art.get(at(look.bottom));
    const shoes = art.get(at(look.shoes));
    const body = art.get(at('body'));
    if (pants && shoes && body) tuckPants(pants, shoes, body);
  }

  const [sheet, ctx] = makeCanvas(N * COLS, N * 2);
  if (!ctx) return { key, sheet };
  for (let row = 0; row < 2; row++) for (let col = 0; col < COLS; col++) {
    const [dx, dy] = DUO_MOTION[col]!;
    const X = col * N;
    const Y = row * N;
    const frame = (src: string): void => {
      const c = art.get(src);
      if (c) ctx.drawImage(c, X, 0, N, N, X, Y, N, N);
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y, N, N);
    ctx.clip();
    for (const l of plan) {
      if (l.when === (row ? 'open' : 'blink')) continue;
      const c = art.get(l.src);
      if (!l.frames) {
        // ajoelhado, a barra da capa encosta no chão em vez de passar dele
        const h = Math.min(DOLL_H, DOLL_FOOT_Y + 1 - dy);
        const barra = h < DOLL_H && l.src.includes('/back-cape') ? BARRA : 0;
        const x = X + DUO_ORIGIN[0] + dx;
        const y = Y + DUO_ORIGIN[1] + dy;
        if (c) ctx.drawImage(c, DOLL_W, 0, DOLL_W, h - barra, x, y, DOLL_W, h - barra);
        // o pano dobra no meio: a barra desenhada continua sendo a barra
        if (c && barra) ctx.drawImage(c, DOLL_W, DOLL_FOOT_Y + 1 - barra, DOLL_W, barra, x, y + h - barra, DOLL_W, barra);
      } else if (isBody(l) || isTop(l) || col < DUO_STAND_FROM) frame(duo(l.src));
      else if (c) ctx.drawImage(c, 0, DOLL_H, DOLL_W, DOLL_H, X + DUO_ORIGIN[0], Y + DUO_ORIGIN[1], DOLL_W, DOLL_H);
    }
    const arm = DUO_ARM[col];
    if (arm) {
      // braço para trás: passa por cima da mochila e do cabelo
      ctx.beginPath();
      arm.forEach(([x, y], i) => (i ? ctx.lineTo(X + x, Y + y) : ctx.moveTo(X + x, Y + y)));
      ctx.clip();
      for (const l of plan) if (l.frames && (isBody(l) || isTop(l))) frame(duo(l.src));
    }
    ctx.restore();
  }
  return { key, sheet };
}

export function loadDollDuo(look: DollLook): Promise<DollDuoModel> {
  const key = dollLookKey(look);
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 6) cache.clear();
  const p = build(look, key);
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

/** Desenha um gesto com os pés em (x, y). `flip` olha para a esquerda. */
export function drawDollDuo(ctx: CanvasRenderingContext2D, model: DollDuoModel, col: number, blink: boolean, x: number, y: number, texel: number, flip: boolean): void {
  ctx.save();
  const small = texel * Math.abs(ctx.getTransform().a) < 0.95;
  ctx.imageSmoothingEnabled = small;
  if (small) ctx.imageSmoothingQuality = 'high';
  ctx.translate(x, y - FOOT * texel);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(model.sheet, col * N, blink ? N : 0, N, N, -CX * texel, 0, N * texel, N * texel);
  ctx.restore();
}
