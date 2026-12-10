// Desenho do pet e do que acontece em volta dele: coração no carinho, sono, nota de música e a
// borboleta que o gato tenta pegar. Tudo no tamanho de pixel do boneco.
import { PET_SHEETS } from '../../../config/petMotion';
import { petActMs, petPose, petShow, PET_LIFE, type PetState } from '../../../services/village/petLife';
import { RENA_NARIZ } from '../../../config/renaNariz';
import { paintGlow } from './drawAmbient';
import type { DuoProp } from '../../../services/village/petDuo';

type Ctx = CanvasRenderingContext2D;
type Stamp = { rows: string[]; tones: Record<string, string> };

const HEART: Stamp = { tones: { k: '#3a0a12', r: '#e8364a', w: '#ffd0d4' }, rows: ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'] };
const NOTE: Stamp = { tones: { k: '#2a1a08', y: '#ffd83d' }, rows: ['..kkkk', '..kyyk', '..kkkk', '..k...', '.kk...', 'kyk...', '.k....'] };
const ZED: Stamp = { tones: { k: '#141c34', w: '#f4f8ff' }, rows: ['wwwwww.', 'kkkwwk.', '..wwk..', '.wwk...', 'wwk....', 'wwwwww.', '.kkkkkk'] };
const ZED_S: Stamp = { tones: ZED.tones, rows: ['wwww.', 'kkwk.', '.wk..', 'wwww.', '.kkkk'] };
const FLY: Stamp[] = [
  { tones: { k: '#12244a', b: '#4aa8ff', c: '#bfe6ff' }, rows: ['kk...kk', 'kbk.kbk', 'kcbkbck', '.kbkbk.', '..kkk..'] },
  { tones: { k: '#12244a', b: '#4aa8ff', c: '#bfe6ff' }, rows: ['..k.k..', '.kbkbk.', '.kckck.', '.kbkbk.', '..kkk..'] },
];

function stamp(ctx: Ctx, s: Stamp, x: number, y: number, texel: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const w = s.rows[0]!.length;
  s.rows.forEach((row, j) => {
    for (let i = 0; i < w; i++) {
      const tone = s.tones[row[i]!];
      if (!tone) continue;
      ctx.fillStyle = tone;
      // sobra de meio pixel: sem fresta entre os quadradinhos
      ctx.fillRect(x + (i - w / 2) * texel, y + (j - s.rows.length) * texel, texel + 0.3, texel + 0.3);
    }
  });
  ctx.restore();
}

function cell(ctx: Ctx, sheet: CanvasImageSource, id: string, row: number, col: number, flip: boolean, x: number, y: number, texel: number) {
  const m = PET_SHEETS[id]!;
  ctx.save();
  const small = texel * Math.abs(ctx.getTransform().a) < 0.95;
  ctx.imageSmoothingEnabled = small;
  if (small) ctx.imageSmoothingQuality = 'high';
  ctx.translate(x, y - (m.foot + 1) * texel);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sheet, col * m.w, row * m.h, m.w, m.h, (-m.w / 2) * texel, 0, m.w * texel, m.h * texel);
  ctx.restore();
}

/** O que aparece em volta do bicho durante a animação. */
function around(ctx: Ctx, id: string, act: string, age: number, face: number, x: number, y: number, texel: number) {
  const t = texel;
  const top = PET_SHEETS[id]!.foot * 0.8;
  if (act === 'dorme') {
    for (let i = 0; i < 2; i++) {
      const k = ((age + i * 1500) % 3000) / 3000;
      stamp(ctx, k < 0.4 ? ZED_S : ZED, x + (16 + k * 9 + Math.sin(k * 7) * 2) * t, y - (top * 0.55 + k * 22) * t, t, k < 0.8 ? 1 : (1 - k) * 5);
    }
  } else if (act === 'canta' || act === 'danca') {
    const len = PET_SHEETS[id]!.rows[act]![1] * petActMs(act);
    for (let i = 0; i < 3; i++) {
      const k = (age - 250 - i * 380) / 900;
      if (k < 0 || k > 1 || age > len) continue;
      const side = act === 'canta' ? face : i % 2 ? 1 : -1;
      stamp(ctx, NOTE, x + side * (18 + k * 12) * t, y - (top * 0.7 + k * 24) * t, t, k < 0.75 ? 1 : (1 - k) * 4);
    }
  } else if (act === 'bote') {
    // ela passa na frente dele, ele se abaixa e pula, ela escapa para cima
    const f = age / petActMs('bote');
    const out = Math.max(0, f - 8.5);
    const bx = 30 + Math.sin(f * 0.9) * 3 + out * 3.4;
    const by = 16 + Math.sin(f * 1.7) * 2.5 + (f > 6 ? (f - 6) * 3.2 : 0) + out * 3;
    stamp(ctx, FLY[Math.floor(age / 90) % 2]!, x + face * bx * t, y - by * t, t, f > 14 ? Math.max(0, 17 - f) / 3 : 1);
  }
}

function hearts(ctx: Ctx, age: number, x: number, y: number, texel: number) {
  if (age < 0 || age > 1500) return;
  [[-12, 0], [10, 160], [0, 340]].forEach(([dx, late]) => {
    const k = (age - late!) / 1100;
    if (k < 0 || k > 1) return;
    stamp(ctx, HEART, x + (dx! + Math.sin(k * 6 + dx!) * 2) * texel, y - k * 24 * texel, texel, k < 0.75 ? 1 : (1 - k) * 4);
  });
}

/** Pet da Vila, com os pés em (s.x, s.y). */
export function drawPet(ctx: Ctx, sheet: CanvasImageSource, s: PetState, now: number, texel: number, reduced: boolean) {
  const pose = petPose(s, now, reduced);
  const bob = s.act.startsWith('voa') ? Math.sin(now / 260) * 2 : 0;
  const y = s.y - s.alt + bob;
  cell(ctx, sheet, s.id, pose.row, pose.col, pose.flip, s.x, y, texel);
  if (!reduced && !(s.duo && s.act === 'bote')) around(ctx, s.id, s.act, now - s.actAt, s.face, s.x, y, texel);
  hearts(ctx, now - s.touchAt, s.x, y - PET_SHEETS[s.id]!.foot * 0.75 * texel, texel);
}

/** De noite o focinho da rena acende (desenhado por cima do escuro). */
export function paintNariz(ctx: Ctx, s: PetState, now: number, texel: number, reduced: boolean) {
  if (s.id !== 'pet_reindeer') return;
  const pose = petPose(s, now, reduced);
  const act = Object.keys(PET_SHEETS[s.id]!.rows).find((k) => PET_SHEETS[s.id]!.rows[k]![0] === pose.row);
  const p = act ? RENA_NARIZ[act]?.[pose.col] : null;
  if (!p) return;
  const m = PET_SHEETS[s.id]!;
  const x = s.x + (p[0] + 0.5 - m.w / 2) * (pose.flip ? -1 : 1) * texel;
  const y = s.y - s.alt - (m.foot + 0.5 - p[1]) * texel;
  const wave = reduced ? 1 : 0.86 + 0.14 * Math.sin(now / 420);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  paintGlow(ctx, x, y, 22 * texel, [255, 60, 50], 0.42 * wave);
  ctx.restore();
  ctx.fillStyle = '#ff3a30';
  ctx.fillRect(x - 1.5 * texel, y - 1.5 * texel, 3 * texel, 3 * texel);
  ctx.fillStyle = '#ffd2c4';
  ctx.fillRect(x - 1.5 * texel, y - 1.5 * texel, texel, texel);
}

/** Cenoura na mão, com a ponta para a rena: inteira e mordida. */
const CARROT_TONES = { k: '#2a1206', g: '#4fae3a', G: '#2f7a28', o: '#ff8a1f', O: '#d9620c', y: '#ffb45a' };
const CARROT: Stamp[] = [
  { tones: CARROT_TONES, rows: ['.kk..kkkk.....', 'kggkkyyoykkk..', '.kgGkoooooooyk', 'kggkkOoOooOkk.', '.kk..kkkkkk...'] },
  { tones: CARROT_TONES, rows: ['.kk..kkk......', 'kggkkyyok.....', '.kgGkooook....', 'kggkkOoOk.....', '.kk..kkk......'] },
];

/** Graveto girando: quatro desenhos, um por direção. */
const STICK: Array<[number, number]> = [[10, 2], [8, 8], [1, 10], [8, -8]];
const WOOL = ['#4a0d1c', '#a81f3c', '#e8466a', '#ff9db2'];

function dot(ctx: Ctx, x: number, y: number, texel: number, tone: string) {
  ctx.fillStyle = tone;
  ctx.fillRect(x * texel, y * texel, texel + 0.3, texel + 0.3);
}

/** Objeto da brincadeira, com o chão em (x, y). `hand`: de onde sai o fio do novelo. */
export function drawDuoProp(ctx: Ctx, p: DuoProp, x: number, y: number, texel: number, hand: number, face: 1 | -1 = 1) {
  ctx.save();
  ctx.translate(x, y - p.h * texel);
  if (p.kind === 'cenoura') {
    if (face < 0) ctx.scale(-1, 1);
    stamp(ctx, CARROT[Math.min(1, p.turn)]!, 5 * texel, 3 * texel, texel);
    ctx.restore();
    return;
  }
  if (p.kind === 'graveto') {
    const [ax, ay] = STICK[((p.turn % 4) + 4) % 4]!;
    const n = Math.max(Math.abs(ax), Math.abs(ay));
    const at = (i: number): [number, number] => [Math.round((ax * i) / n), -Math.round((ay * i) / n)];
    const wide = Math.abs(ax) > Math.abs(ay);
    const pts = Array.from({ length: n * 2 + 1 }, (_, i) => at(i - n));
    for (const [i, j] of pts) for (const k of [-1, 0, 1, 2]) dot(ctx, i + (wide ? 0 : k), j + (wide ? k : 0), texel, '#140c08');
    for (const [i, j] of pts.slice(1, -1)) {
      dot(ctx, i, j, texel, (i + j) % 5 === 0 ? '#d69c5c' : '#b0703a');
      dot(ctx, i + (wide ? 0 : 1), j + (wide ? 1 : 0), texel, '#7a4824');
    }
  } else {
    // fio solto do herói até o novelo
    if (p.h < 14) {
      const far = (hand - x) / texel;
      const steps = Math.abs(Math.round(far));
      for (let i = 5; i < steps; i++) dot(ctx, Math.sign(far) * i, p.h - 1 - Math.round(Math.sin(i * 0.35) * 0.9), texel, i % 4 ? WOOL[1]! : WOOL[2]!);
    }
    for (let j = -10; j <= 0; j++) for (let i = -5; i <= 5; i++) {
      const r = Math.hypot(i, j + 5);
      if (r > 5.4) continue;
      const line = (((i * (p.turn % 2 ? 1 : -1) + j + p.turn * 2) % 4) + 4) % 4;
      dot(ctx, i, j, texel, r > 4.4 ? WOOL[0]! : line === 0 ? WOOL[1]! : line === 2 && i + j < -4 ? WOOL[3]! : WOOL[2]!);
    }
  }
  ctx.restore();
}

/** Pet da vitrine: festa e brincadeiras em sequência. De costas, fica no quadro parado. */
export function drawPetShow(ctx: Ctx, sheet: CanvasImageSource, id: string, t: number, x: number, y: number, reduced: boolean, back: boolean) {
  const m = PET_SHEETS[id];
  if (!m) return;
  if (back) {
    cell(ctx, sheet, id, (m.rows['corre-north'] ?? m.rows['decola-north'])![0], 0, false, x, y, 1);
    return;
  }
  const { act, age } = reduced ? { act: 'parado', age: 0 } : petShow(id, t);
  const [row, n] = m.rows[act]!;
  const ms = act === 'parado' ? PET_LIFE[id]!.idleMs : petActMs(act);
  const col = act === 'parado' ? Math.floor(age / ms) % n : Math.min(n - 1, Math.floor(age / ms));
  // de lado, olha para o herói (que está à esquerda)
  const flip = ['uiva', 'rabo', 'cava', 'espreguica', 'bote', 'canta', 'salta', 'neve', 'gira'].includes(act);
  cell(ctx, sheet, id, row, col, flip, x, y, 1);
  if (!reduced) around(ctx, id, act, age, -1, x, y, 1);
}
