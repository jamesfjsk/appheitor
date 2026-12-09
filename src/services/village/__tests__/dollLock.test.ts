// Padrão do boneco (pedido do pai, 09/12/2026): roupa, cabelo ou skin nova NUNCA muda o rosto, o corpo
// nem os cabelos que já existem. Se este teste falhar, a arte nova está errada: não mexer na trava sem o OK dele.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { expect, run, test } from '../../english/__tests__/harness';
import { DOLL_CAPES, DOLL_H, DOLL_PIECES, DOLL_SEX, DOLL_W, HAIR_COLORS, HAIR_STYLES, SKIN_SRC } from '../../../config/doll';
import { DOLL_MOTION } from '../../../config/dollMotion';
import lock from '../../../config/dollLock.json';

const DIR = join(process.cwd(), 'public/assets/char/doll');
const files = lock.files as Record<string, string>;
const pathOf = (f: string) => (f.startsWith('npc/') ? join(DIR, '..', f) : join(DIR, f));

/** Leitor mínimo de PNG (8 bits, RGBA ou paleta), para conferir a arte sem biblioteca. */
function readPng(name: string): { w: number; h: number; px: (x: number, y: number) => [number, number, number, number] } {
  const b = readFileSync(join(DIR, name));
  let w = 0; let h = 0; let type = 0; let plte = Buffer.alloc(0); let trns = Buffer.alloc(0);
  const idat: Buffer[] = [];
  for (let p = 8; p < b.length;) {
    const len = b.readUInt32BE(p); const kind = b.toString('latin1', p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12] !== 0 || (type !== 6 && type !== 3)) throw new Error(`${name}: PNG fora do padrão (8 bits, RGBA ou paleta)`); }
    if (kind === 'PLTE') plte = Buffer.from(d);
    if (kind === 'tRNS') trns = Buffer.from(d);
    if (kind === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 1; const line = w * bpp; const raw = inflateSync(Buffer.concat(idat)); const out = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const a = x >= bpp ? out[y * line + x - bpp] : 0; const up = y ? out[(y - 1) * line + x] : 0; const c = y && x >= bpp ? out[(y - 1) * line + x - bpp] : 0;
      const q = a + up - c; const pa = Math.abs(q - a); const pb = Math.abs(q - up); const pc = Math.abs(q - c);
      const add = f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? up : c) : 0;
      out[y * line + x] = (raw[y * (line + 1) + 1 + x] + add) & 255;
    }
  }
  return {
    w, h,
    px: (x, y) => {
      const i = (y * w + x) * bpp;
      if (type === 6) return [out[i], out[i + 1], out[i + 2], out[i + 3]];
      const k = out[i]; return [plte[k * 3], plte[k * 3 + 1], plte[k * 3 + 2], k < trns.length ? trns[k] : 255];
    },
  };
}

/** Olhos na cabeça parada, por quadro (0 = frente, 1 = lado): [x0, y0, x1, y1]. */
const EYES: Array<Array<[number, number, number, number]>> = [[[46, 44, 51, 49], [57, 44, 62, 49]], [[56, 42, 61, 47]]];
const FACE_BOTTOM = 50;
const allHair = DOLL_SEX.flatMap((s) => HAIR_STYLES[s.id].map((h) => h.id));

test('rosto, corpo e cabelos aprovados continuam iguais', () => {
  const changed = Object.entries(files)
    .filter(([f, sha]) => !existsSync(pathOf(f)) || createHash('sha256').update(readFileSync(pathOf(f))).digest('hex') !== sha)
    .map(([f]) => f);
  expect(changed).toEqual([]);
  for (const f of ['body.png', 'head-menino.png', 'head-menina.png', 'head-menino-blink.png', 'head-menina-blink.png']) expect(Boolean(files[f])).toBe(true);
});

test('cabelo novo só entra aprovado e travado', () => {
  expect(allHair.filter((h) => !files[`hair-${h}.png`])).toEqual([]);
  const loose = readdirSync(DIR).filter((f) => /^(body|head-|hair-)/.test(f) && !files[f]);
  expect(loose).toEqual([]);
});

test('tela, tons de pele, tons do castanho e balanço da cabeça são fixos', () => {
  expect([DOLL_W, DOLL_H]).toEqual([108, 108]);
  expect(SKIN_SRC).toEqual([[252, 193, 99], [231, 130, 36], [217, 112, 23], [185, 101, 22], [156, 65, 5]]);
  expect(HAIR_COLORS.find((c) => c.id === 'castanho')?.ramp).toEqual(['#b9652a', '#8d4b14', '#783a0a', '#62300a', '#4a2406']);
  expect(createHash('sha256').update(JSON.stringify(DOLL_MOTION)).digest('hex').slice(0, 16)).toBe('d2872563fc77303e');
});

test('cabelo não cobre os olhos', () => {
  for (const h of allHair) {
    const I = readPng(`hair-${h}.png`);
    expect([h, I.w, I.h]).toEqual([h, DOLL_W * 3, DOLL_H]);
    let n = 0;
    EYES.forEach((boxes, col) => boxes.forEach(([x0, y0, x1, y1]) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (I.px(x + col * DOLL_W, y)[3]) n++; }));
    expect([h, n]).toEqual([h, 0]);
  }
});

test('roupa, calça, calçado e capa não desenham no rosto', () => {
  for (const p of DOLL_PIECES) {
    const I = readPng(`${p.id}.png`);
    expect([p.id, I.w, I.h]).toEqual([p.id, DOLL_W * 9, DOLL_H * 3]);
    let n = 0;
    for (let row = 0; row < 2; row++) for (let y = 0; y <= FACE_BOTTOM; y++) for (let x = 0; x < DOLL_W; x++) if (I.px(x, y + row * DOLL_H)[3]) n++;
    expect([p.id, n]).toEqual([p.id, 0]);
  }
  for (const c of DOLL_CAPES) {
    const I = readPng(`back-${c}.png`); let n = 0;
    EYES.forEach((boxes, col) => boxes.forEach(([x0, y0, x1, y1]) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (I.px(x + col * DOLL_W, y)[3]) n++; }));
    expect([c, n]).toEqual([c, 0]);
  }
});

void run();
