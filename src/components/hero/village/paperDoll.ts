// Desenho do boneco em camadas, 4 direções (config/doll.ts): monta o visual inteiro numa folha só.
// Corpo e roupas têm desenho por quadro; cabeça, cabelo, mochila, capa e picareta são rígidos e
// seguem a cabeça (DOLL_MOTION). O oeste é o leste espelhado por quem desenha.
import {
  DOLL_DIR,
  DOLL_DIRS,
  DOLL_H,
  DOLL_HIP_Y,
  DOLL_SKINS,
  DOLL_W,
  HAIR_COLORS,
  SKIN_SRC,
  dollLookKey,
  lookLayers,
  type DollDir,
  type DollLayerPlan,
  type DollLook,
  type Ramp,
} from '../../../config/doll';
import { DOLL_MOTION } from '../../../config/dollMotion';

const W = DOLL_W;
const H = DOLL_H;

export const WALK_FRAMES = 8;
/** Colunas da folha: 0 parado, 1 respirando, 2 piscando, 3..10 andando. Linhas: frente, lado, costas. */
export const COL_REST = 0;
export const COL_BREATH = 1;
export const COL_BLINK = 2;
export const COL_WALK = 3;
const COLS = COL_WALK + WALK_FRAMES;

/** A arte do cabelo é gravada nos tons do castanho. */
const HAIR_SRC = (HAIR_COLORS.find((h) => h.id === 'castanho') || HAIR_COLORS[1]).ramp.map(hexRgb);

const imgCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = imgCache.get(src);
  if (hit) return hit;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => {
      imgCache.delete(src);
      reject(new Error(src));
    };
    el.src = src;
  });
  imgCache.set(src, p);
  return p;
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

function hexRgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Troca tom por tom (a arte vem com pele e cabelo em 5 tons exatos; contorno, olho e enfeite não mudam). */
function swapTones(d: Uint8ClampedArray, from: ReadonlyArray<readonly [number, number, number]>, to: ReadonlyArray<readonly [number, number, number]>) {
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const k = from.findIndex((s) => s[0] === d[i] && s[1] === d[i + 1] && s[2] === d[i + 2]);
    if (k >= 0) [d[i], d[i + 1], d[i + 2]] = to[k];
  }
}

const rampOf = (list: Array<{ id: string; ramp: Ramp | null }>, id: string) => list.find((x) => x.id === id)?.ramp?.map(hexRgb) ?? null;

/** Pinta a pele ou o cabelo da folha com a cor escolhida. */
export function tintLayer(x: CanvasRenderingContext2D, tint: 'skin' | 'hair', look: DollLook) {
  const to = tint === 'hair' ? rampOf(HAIR_COLORS, look.hairColor) : rampOf(DOLL_SKINS, look.skin);
  if (!to) return;
  const data = x.getImageData(0, 0, x.canvas.width, x.canvas.height);
  swapTones(data.data, tint === 'hair' ? HAIR_SRC : SKIN_SRC, to);
  x.putImageData(data, 0, 0);
}

/** Calça para dentro da bota: some a barra que sobra dos lados do calçado (onde não há perna por baixo). */
export function tuckPants(pants: HTMLCanvasElement, shoes: HTMLCanvasElement, body: HTMLCanvasElement) {
  const px = pants.getContext('2d');
  const p = px?.getImageData(0, 0, pants.width, pants.height);
  const s = shoes.getContext('2d')?.getImageData(0, 0, pants.width, pants.height).data;
  const b = body.getContext('2d')?.getImageData(0, 0, pants.width, pants.height).data;
  if (!px || !p || !s || !b) return;
  const w = pants.width;
  for (let y = 0; y < pants.height; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4 + 3;
    if (!p.data[i] || s[i] || b[i]) continue;
    for (let k = -4; k <= 4; k++) {
      if (x + k >= 0 && x + k < w && s[i + k * 4]) {
        p.data[i] = 0;
        break;
      }
    }
  }
  px.putImageData(p, 0, 0);
}

export interface DollModel {
  key: string;
  /** COLS x 3 quadros de DOLL_W x DOLL_H. */
  sheet: HTMLCanvasElement;
}

const modelCache = new Map<string, Promise<DollModel>>();
const MODEL_CACHE_MAX = 48;

async function build(look: DollLook, key: string): Promise<DollModel> {
  const plan = lookLayers(look);
  const art = new Map<string, HTMLCanvasElement>();
  await Promise.all(
    plan.map(async (l) => {
      const im = await loadImage(l.src).catch(() => null);
      if (!im) return;
      const [c, x] = makeCanvas(im.width, im.height);
      if (!x) return;
      x.drawImage(im, 0, 0);
      if (l.tint) tintLayer(x, l.tint, look);
      art.set(l.src, c);
    })
  );
  const worn = (id: string) => art.get(`${DOLL_DIR}${id}.png`);
  const pants = worn(look.bottom);
  const shoes = worn(look.shoes);
  const body = worn('body');
  if (pants && shoes && body) tuckPants(pants, shoes, body);

  const [sheet, ctx] = makeCanvas(W * COLS, H * DOLL_DIRS.length);
  if (!ctx) return { key, sheet };

  /** frame: 0 parado, 1..8 andando. */
  const draw = (dir: DollDir, row: number, frame: number, col: number, blink: boolean) => {
    const [dx, dy] = DOLL_MOTION[dir][frame];
    ctx.save();
    ctx.beginPath();
    ctx.rect(col * W, row * H, W, H);
    ctx.clip();
    const sorted = plan
      .filter((l) => (l.when === 'blink' ? blink : l.when === 'open' ? !blink : true))
      .sort((a, b) => a.z[dir] - b.z[dir]);
    for (const l of sorted as DollLayerPlan[]) {
      const c = art.get(l.src);
      if (!c) continue;
      if (l.frames) ctx.drawImage(c, frame * W, row * H, W, H, col * W, row * H, W, H);
      else ctx.drawImage(c, row * W, 0, W, H, col * W + dx, row * H + dy, W, H);
    }
    ctx.restore();
  };

  DOLL_DIRS.forEach((dir, row) => {
    draw(dir, row, 0, COL_REST, false);
    draw(dir, row, 0, COL_BLINK, true);
    for (let f = 0; f < WALK_FRAMES; f++) draw(dir, row, f + 1, COL_WALK + f, false);
    // respirar: do quadril para cima desce 1 px; as pernas não se mexem
    ctx.drawImage(sheet, 0, row * H, W, H, COL_BREATH * W, row * H, W, H);
    ctx.clearRect(COL_BREATH * W, row * H, W, DOLL_HIP_Y);
    ctx.drawImage(sheet, 0, row * H, W, DOLL_HIP_Y, COL_BREATH * W, row * H + 1, W, DOLL_HIP_Y);
  });
  return { key, sheet };
}

/** Carrega e monta o visual (com cache por visual). */
export function loadDoll(look: DollLook): Promise<DollModel> {
  const key = dollLookKey(look);
  const hit = modelCache.get(key);
  if (hit) return hit;
  const p = build(look, key);
  modelCache.set(key, p);
  if (modelCache.size > MODEL_CACHE_MAX) {
    const oldest = modelCache.keys().next().value;
    if (oldest !== undefined) modelCache.delete(oldest);
  }
  p.catch(() => modelCache.delete(key));
  return p;
}

/** Coluna do quadro parado: respira devagar e pisca a cada ~3,5 s. */
export function idleDollCol(now: number, reducedMotion: boolean): number {
  if (reducedMotion) return COL_REST;
  if (now % 3500 < 160) return COL_BLINK;
  return Math.floor(now / 700) % 2 ? COL_BREATH : COL_REST;
}

export function walkDollCol(step: number): number {
  return COL_WALK + (((Math.floor(step) % WALK_FRAMES) + WALK_FRAMES) % WALK_FRAMES);
}

/** Desenha um quadro com os pés em (x, y). `flip` espelha (oeste). */
export function drawDoll(
  ctx: CanvasRenderingContext2D,
  model: DollModel,
  dir: DollDir,
  col: number,
  x: number,
  y: number,
  texel: number,
  footY: number,
  flip = false
) {
  const row = DOLL_DIRS.indexOf(dir);
  ctx.save();
  // reduzindo, suaviza (senão some pixel do rosto); ampliando, pixel limpo
  const small = texel * Math.abs(ctx.getTransform().a) < 0.95;
  ctx.imageSmoothingEnabled = small;
  if (small) ctx.imageSmoothingQuality = 'high';
  ctx.translate(x, y - footY * texel);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(model.sheet, col * W, row * H, W, H, (-W / 2) * texel, 0, W * texel, H * texel);
  ctx.restore();
}
