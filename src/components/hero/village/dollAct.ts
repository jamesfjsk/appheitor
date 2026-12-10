// O golpe do boneco (Túnel): guarda, erguer, bater, apanhar e ajoelhar, de lado. Corpo, roupas e
// picareta têm desenho por quadro (assets/char/doll/act); rosto, cabelo, capa e mochila são as folhas
// travadas de sempre, só deslocadas. Então é o mesmo herói, com o que ele está usando.
import { DOLL_DIR, DOLL_FOOT_Y, DOLL_H, DOLL_W, dollLookKey, lookLayers, type DollLook } from '../../../config/doll';
import { ACT_ARM, ACT_MOTION, ACT_ORIGIN } from '../../../config/dollAct';
import { loadImage, makeCanvas, tintLayer, tuckPants } from './paperDoll';

const ACT_DIR = `${DOLL_DIR}act/`;
const N = 128;
const COLS = ACT_MOTION.length;
const FOOT = DOLL_FOOT_Y + ACT_ORIGIN[1];
const CX = DOLL_W / 2 + ACT_ORIGIN[0];
/** Linha do quadril, para respirar em guarda sem mexer as pernas. */
const HIP = FOOT - 22;

export const ACT_READY = 0;
export const ACT_BREATH = COLS;
/** Erguer, alto, bate, segura, volta. */
export const ACT_STRIKE = [1, 2, 2, 3, 4, 4, 5] as const;
/** Coluna em que a picareta encosta no bicho. */
export const ACT_HIT_COL = 3;
export const ACT_HURT = [6, 7, 7, 6] as const;
export const ACT_KNEEL = 8;
export const ACT_RAISED = 2;

export interface DollActModel {
  key: string;
  sheet: HTMLCanvasElement;
}

const cache = new Map<string, Promise<DollActModel>>();

async function build(look: DollLook, key: string): Promise<DollActModel> {
  const plan = lookLayers(look).filter((l) => l.when !== 'blink' && !l.src.includes('/pick-'));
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
  const actSrc = (src: string): string => src.replace(DOLL_DIR, ACT_DIR);
  const pickSrc = `${ACT_DIR}pick-${Math.max(0, look.pick)}.png`;
  const armSrc = `${ACT_DIR}arm.png`;
  const topSrc = `${ACT_DIR}${look.top}.png`;
  await Promise.all([...plan.map((l) => load(l.frames ? actSrc(l.src) : l.src, l.tint)), load(pickSrc), load(armSrc, 'skin')]);
  const pants = art.get(`${ACT_DIR}${look.bottom}.png`);
  const shoes = art.get(`${ACT_DIR}${look.shoes}.png`);
  const body = art.get(`${ACT_DIR}body.png`);
  if (pants && shoes && body) tuckPants(pants, shoes, body);

  const [sheet, ctx] = makeCanvas(N * (COLS + 1), N);
  if (!ctx) return { key, sheet };
  const order = [...plan].sort((a, b) => a.z.east - b.z.east);
  for (let col = 0; col < COLS; col++) {
    const [dx, dy] = ACT_MOTION[col]!;
    const frame = (src: string): void => {
      const c = art.get(src);
      if (c) ctx.drawImage(c, col * N, 0, N, N, col * N, 0, N, N);
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(col * N, 0, N, N);
    ctx.clip();
    for (const l of order) {
      if (l.frames) frame(actSrc(l.src));
      else {
        const c = art.get(l.src);
        if (c) ctx.drawImage(c, DOLL_W, 0, DOLL_W, DOLL_H, col * N + ACT_ORIGIN[0] + dx, ACT_ORIGIN[1] + dy, DOLL_W, DOLL_H);
      }
    }
    if (col === ACT_ARM.col) {
      // braços erguidos passam na frente do rosto, com a manga junto
      frame(armSrc);
      ctx.save();
      ctx.beginPath();
      ACT_ARM.poly.forEach(([x, y], i) => (i ? ctx.lineTo(col * N + x, y) : ctx.moveTo(col * N + x, y)));
      ctx.clip();
      frame(topSrc);
      ctx.restore();
    }
    frame(pickSrc);
    ctx.restore();
  }
  // respirar em guarda: do quadril para cima desce 1 px
  ctx.drawImage(sheet, 0, 0, N, N, COLS * N, 0, N, N);
  ctx.clearRect(COLS * N, 0, N, HIP);
  ctx.drawImage(sheet, 0, 0, N, HIP, COLS * N, 1, N, HIP);
  return { key, sheet };
}

export function loadDollAct(look: DollLook): Promise<DollActModel> {
  const key = dollLookKey(look);
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 6) cache.clear();
  const p = build(look, key);
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

/** Desenha um quadro do golpe com os pés em (x, y), olhando para a direita. */
export function drawDollAct(ctx: CanvasRenderingContext2D, model: DollActModel, col: number, x: number, y: number): void {
  ctx.drawImage(model.sheet, col * N, 0, N, N, Math.round(x) - CX, Math.round(y) - FOOT, N, N);
}
