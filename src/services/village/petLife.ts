// A vida do pet: ele não é um enfeite colado no herói. Segue o rastro dele, vira para onde ele mesmo
// anda, chega ao lado, brinca, dorme e responde ao carinho. Só lógica; o desenho está em petDraw.ts.
// Os quadros de cada animação estão em config/petMotion.ts (gerado). Regras em docs/PETS.md.
import { petActLen, petActMs, petRow } from './petClock';
import { duoRow, duoStart, duoStep, duoTap, type Duo } from './petDuo';

export { petActMs } from './petClock';

export type PetDir = 'south' | 'east' | 'north';
type Pt = { x: number; y: number };

interface PetTraits {
  /** Linhas do movimento: corre-* ou voa-*. */
  move: 'corre' | 'voa';
  /** Pixels de cena por quadro da corrida (o pé não escorrega). O papagaio bate asa no relógio. */
  stride: number;
  /** Altura do voo, em pixels de cena. */
  alt: number;
  /** Distância ao lado do herói quando para. */
  side: number;
  /** ms por quadro parado: o rabo do lobo é rápido, o do gato é preguiçoso. */
  idleMs: number;
  /** Brincadeiras de quando está parado. */
  fun: string[];
}

export const PET_LIFE: Record<string, PetTraits> = {
  pet_wolf: { move: 'corre', stride: 11, alt: 0, side: 48, idleMs: 110, fun: ['rabo', 'uiva', 'cava'] },
  pet_cat: { move: 'corre', stride: 9, alt: 0, side: 44, idleMs: 190, fun: ['lava', 'bote', 'espreguica'] },
  pet_parrot: { move: 'voa', stride: 0, alt: 30, side: 40, idleMs: 170, fun: ['danca', 'penas', 'canta'] },
  pet_reindeer: { move: 'corre', stride: 10, alt: 0, side: 48, idleMs: 140, fun: ['salta', 'neve', 'gira'] },
};

/** Animações desenhadas de lado: para o outro lado, espelha. */
const SIDE = new Set(['uiva', 'rabo', 'cava', 'espreguica', 'bote', 'canta', 'carinho', 'pega', 'entrega', 'espera', 'tapa', 'espia', 'salta', 'neve', 'gira', 'come']);
/** Repetem enquanto o passo da cena durar. */
const LOOP = new Set(['carinho', 'entrega', 'espera']);

export const PET_FLAP_MS = 70;
/** Quanto o pet fica atrás do herói na trilha. */
export const PET_GAP = 44;
const MAX_SPEED = 230;
const MIN_SPEED = 46;
const FIRST_FUN_MS = 2200;
const FUN_EVERY_MS = 4200;
/** Parado de dia por este tempo, ele cochila. De noite, depois de uma brincadeira. */
export const PET_SLEEP_DAY_MS = 50000;
export const PET_SLEEP_NIGHT_MS = 12000;
const WAKE_MS = 45;

export interface PetState {
  id: string;
  x: number;
  y: number;
  /** Altura acima do chão (voo). */
  alt: number;
  dir: PetDir;
  face: 1 | -1;
  act: string;
  actAt: number;
  /** Toca a animação de trás para a frente (pousar, acordar). */
  rev: boolean;
  /** Distância andada: escolhe o quadro da corrida. */
  run: number;
  trail: Pt[];
  restAt: number;
  funAt: number;
  funs: number;
  lastFun: string;
  touchAt: number;
  last: number;
  heroWalked: boolean;
  turnAt: number;
  /** Altura em que começou a pousar. */
  from: number;
  /** Cena com o herói (petDuo.ts). */
  duo: Duo | null;
  duos: number;
  /** Depois do carinho ele fica mais perto. */
  near: number;
}

export interface PetHero {
  x: number;
  y: number;
  face: 1 | -1;
  walking: boolean;
}

export function petSpawn(id: string, hero: PetHero, now: number): PetState {
  const side = PET_LIFE[id]?.side ?? 44;
  return {
    id, x: hero.x + hero.face * side, y: hero.y + 2, alt: 0, dir: 'south', face: hero.face === 1 ? -1 : 1, act: 'parado', actAt: now, rev: false,
    run: 0, trail: [{ x: hero.x, y: hero.y }], restAt: now, funAt: now + FIRST_FUN_MS, funs: 0, lastFun: '', touchAt: -1e9, last: now, heroWalked: false, turnAt: now,
    from: 0, duo: null, duos: 0, near: 0,
  };
}

const rowOf = petRow;
const lengthOf = petActLen;

function start(s: PetState, act: string, now: number, rev = false) {
  s.act = act;
  s.actAt = now;
  s.rev = rev;
  if (rev) s.from = s.alt;
}

/** Ponto da trilha a `gap` pixels do herói; null enquanto ele ainda não se afastou tanto. */
export function trailPoint(trail: Pt[], gap: number): Pt | null {
  let left = gap;
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i]!;
    const b = trail[i - 1]!;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d >= left) {
      const u = d ? left / d : 0;
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    }
    left -= d;
  }
  return null;
}

const resting = (act: string) => act === 'deita' || act === 'dorme';

/** Toque no pet: com o herói parado, os dois fazem a cena do carinho. Devolve false se não dá agora. */
export function petCuddle(s: PetState, now: number, hero: PetHero, texel: number): boolean {
  if (s.duo || hero.walking || s.alt > 0 || s.act.startsWith(PET_LIFE[s.id]?.move ?? '-') || Math.abs(s.x - hero.x) > 90 * texel) return false;
  s.restAt = now;
  return duoStart(s, duoTap(s.id), { now, hero, texel });
}

/** Carinho de longe: acorda, pula de alegria (ou só mostra os corações, se estiver ocupado). */
export function petTouch(s: PetState, now: number) {
  s.touchAt = now;
  s.restAt = now;
  s.funAt = now + lengthOf(s.id, 'feliz') + FUN_EVERY_MS;
  if (s.act === 'parado' || resting(s.act) || PET_LIFE[s.id]?.fun.includes(s.act)) {
    s.dir = 'south';
    start(s, 'feliz', now);
  }
}

export interface PetInput {
  now: number;
  hero: PetHero;
  night: boolean;
  /** Há neve no chão: sem ela, a rena não brinca na neve. */
  snow?: boolean;
  reduced: boolean;
  /** O pet pode parar aqui? (água, borda da cena) */
  canStand?: (p: Pt) => boolean;
  /** Chão livre, sem casa nem água: para o graveto e o novelo. */
  open?: (p: Pt) => boolean;
  /** Pixels de cena por pixel do boneco. */
  texel?: number;
  /** O herói está livre para brincar? (não está conversando) */
  play?: boolean;
  random?: () => number;
}

function restSpot(s: PetState, hero: PetHero, canStand?: (p: Pt) => boolean): Pt {
  const side = s.near || (PET_LIFE[s.id]?.side ?? 44);
  const near = Math.abs(s.x - hero.x) > 6 ? Math.sign(s.x - hero.x) : -hero.face;
  const a = { x: hero.x + near * side, y: hero.y + 2 };
  const b = { x: hero.x - near * side, y: hero.y + 2 };
  return !canStand || canStand(a) || !canStand(b) ? a : b;
}

/** Um passo do pet. Altera o estado. */
export function petStep(s: PetState, input: PetInput): void {
  const { now, hero } = input;
  const life = PET_LIFE[s.id];
  if (!life) return;
  const random = input.random ?? Math.random;
  const dt = Math.min(0.08, Math.max(0, (now - s.last) / 1000));
  s.last = now;

  const head = s.trail[s.trail.length - 1];
  const jump = head ? Math.hypot(hero.x - head.x, hero.y - head.y) : 0;
  if (!head || jump >= 2) s.trail.push({ x: hero.x, y: hero.y });
  if (s.trail.length > 240) s.trail.splice(0, s.trail.length - 240);
  if (hero.walking && !s.heroWalked) s.trail = [{ x: hero.x, y: hero.y }];
  s.heroWalked = hero.walking;

  if (s.duo) {
    if (!hero.walking && !input.reduced) {
      duoStep(s, { now, hero, texel: input.texel ?? 1, open: input.open }, dt);
      if (!s.duo) {
        const gap = Math.abs(s.x - hero.x);
        s.near = gap > 26 && gap < 60 ? gap : 0;
        settle(s, now, hero);
        s.funAt = now + FUN_EVERY_MS;
      }
      return;
    }
    // a criança mandou andar: a brincadeira acaba na hora
    s.duo = null;
    s.rev = false;
    start(s, s.alt > 4 ? `${life.move}-east` : 'parado', now);
  }
  if (hero.walking) s.near = 0;

  const goal = hero.walking ? trailPoint(s.trail, PET_GAP) : restSpot(s, hero, input.canStand);
  const dx = goal ? goal.x - s.x : 0;
  const dy = goal ? goal.y - s.y : 0;
  const dist = Math.hypot(dx, dy);
  const moving = s.act.startsWith(life.move);
  const wantMove = Boolean(goal) && dist > (moving ? 1.5 : hero.walking ? 4 : 10);
  const age = now - s.actAt;

  if (input.reduced) {
    if (wantMove) {
      const v = Math.min(dist, Math.max(MIN_SPEED, Math.min(MAX_SPEED, dist * 6)) * dt);
      s.x += (dx / dist) * v;
      s.y += (dy / dist) * v;
    }
    s.alt = 0;
    s.dir = 'south';
    if (s.act !== 'parado') start(s, 'parado', now);
    return;
  }

  // o herói saiu: quem dormia acorda, quem voa já levanta voo
  const wake = resting(s.act) && !s.rev && (hero.walking || wantMove);
  if (wake) {
    const at = s.act === 'dorme' ? lengthOf(s.id, 'deita') : Math.min(age, lengthOf(s.id, 'deita'));
    start(s, 'deita', now - (1 - at / lengthOf(s.id, 'deita')) * (rowOf(s.id, 'deita')?.[1] ?? 1) * WAKE_MS, true);
    return;
  }
  if (s.act === 'deita' && s.rev) {
    if (age < (rowOf(s.id, 'deita')?.[1] ?? 1) * WAKE_MS) return;
    start(s, 'parado', now);
  }

  if (life.alt && !moving && (wantMove || hero.walking) && !(s.act.startsWith('decola') && !s.rev)) {
    s.dir = turnTo(dx, dy, s.dir);
    if (Math.abs(dx) > 4) s.face = dx < 0 ? -1 : 1;
    start(s, `decola-${s.dir}`, now);
    return;
  }
  if (s.act.startsWith('decola')) {
    const len = lengthOf(s.id, s.act);
    const k = Math.min(1, age / len);
    s.alt = s.rev ? s.from * (1 - k) : life.alt * k;
    if (k < 1) return;
    if (s.rev) settle(s, now, hero);
    else start(s, `${life.move}-${s.dir}`, now);
    return;
  }

  if (wantMove && s.act !== 'feliz') {
    const v = Math.min(dist, Math.max(MIN_SPEED, Math.min(MAX_SPEED, dist * 6)) * dt);
    s.x += (dx / dist) * v;
    s.y += (dy / dist) * v;
    s.run += v;
    if (life.alt) s.alt += (life.alt - s.alt) * Math.min(1, dt * 5);
    const dir = turnTo(dx, dy, s.dir);
    if (!moving) {
      s.dir = dir;
      s.turnAt = now;
      s.run = 0;
      if (Math.abs(dx) > 2) s.face = dx < 0 ? -1 : 1;
      start(s, `${life.move}-${dir}`, now);
    } else {
      if (Math.abs(dx) > 2) s.face = dx < 0 ? -1 : 1;
      if (dir !== s.dir && now - s.turnAt > 130) {
        s.dir = dir;
        s.turnAt = now;
        s.act = `${life.move}-${dir}`;
      }
    }
    return;
  }

  if (moving) {
    // ainda na trilha: espera o herói se afastar, no lugar
    if (hero.walking && dist < 4 && !life.alt) return;
    if (hero.walking) return;
    if (life.alt) start(s, `decola-${s.dir}`, now, true);
    else settle(s, now, hero);
    return;
  }

  if (s.act === 'deita') {
    if (age >= lengthOf(s.id, 'deita')) start(s, 'dorme', now);
    return;
  }
  if (s.act === 'dorme') return;
  if (s.act !== 'parado') {
    if (age < lengthOf(s.id, s.act)) return;
    start(s, 'parado', now);
    s.dir = 'south';
    s.funAt = now + FUN_EVERY_MS * (0.7 + random() * 0.8);
    return;
  }
  if (hero.walking) return;
  if (now - s.restAt > (input.night ? PET_SLEEP_NIGHT_MS : PET_SLEEP_DAY_MS)) {
    start(s, 'deita', now);
    return;
  }
  if (now >= s.funAt) {
    // uma brincadeira sozinho, uma com o herói
    if (s.funs % 2 === 1 && input.play && duoStart(s, null, { now, hero, texel: input.texel ?? 1, open: input.open })) {
      s.funs += 1;
      return;
    }
    const pool = life.fun.filter((f) => f !== s.lastFun && (f !== 'neve' || input.snow));
    const fun = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]!;
    s.lastFun = fun;
    s.funs += 1;
    // brinca virado para o herói
    s.face = hero.x < s.x ? -1 : 1;
    start(s, fun, now);
  }
}

/** Mesma regra do herói: subindo mostra as costas, descendo a frente, o resto de lado. */
function turnTo(dx: number, dy: number, dir: PetDir): PetDir {
  if (Math.hypot(dx, dy) < 2) return dir;
  return Math.abs(dy) > Math.abs(dx) * 0.9 ? (dy < 0 ? 'north' : 'south') : 'east';
}

function settle(s: PetState, now: number, hero: PetHero) {
  s.alt = 0;
  s.dir = 'south';
  s.face = hero.x < s.x ? -1 : 1;
  s.restAt = now;
  s.funAt = now + FIRST_FUN_MS;
  start(s, 'parado', now);
}

export interface PetPose {
  row: number;
  col: number;
  flip: boolean;
}

/** Qual quadro da folha desenhar agora. */
export function petPose(s: PetState, now: number, reduced = false): PetPose {
  const life = PET_LIFE[s.id];
  const [row, n] = rowOf(s.id, duoRow(s.act)) ?? [0, 1];
  if (reduced || !life) return { row: rowOf(s.id, 'parado')?.[0] ?? 0, col: 0, flip: false };
  const age = Math.max(0, now - s.actAt);
  const flip = s.face < 0 && (SIDE.has(s.act) || s.act.endsWith('-east'));
  let col: number;
  if (s.act === 'espia') col = 0;
  else if (LOOP.has(s.act)) col = Math.floor(age / petActMs(s.act)) % n;
  else if (s.act.startsWith('corre') || s.act.startsWith('traz')) col = Math.floor(s.run / life.stride) % n;
  else if (s.act.startsWith('voa')) col = Math.floor(now / PET_FLAP_MS) % n;
  else if (s.act === 'parado') col = Math.floor(age / life.idleMs) % n;
  else if (s.act === 'dorme') col = Math.floor(age / petActMs('dorme')) % n;
  else {
    col = Math.min(n - 1, Math.floor(age / (s.act === 'deita' && s.rev ? WAKE_MS : petActMs(s.act))));
    if (s.rev) col = n - 1 - col;
  }
  return { row, col, flip };
}

/** Vitrine (loja e editor): mostra a festa e as brincadeiras, uma depois da outra. */
export function petShow(id: string, t: number): { act: string; age: number } {
  const life = PET_LIFE[id];
  if (!life) return { act: 'parado', age: t };
  const rest = (rowOf(id, 'parado')?.[1] ?? 1) * life.idleMs * Math.ceil(1500 / ((rowOf(id, 'parado')?.[1] ?? 1) * life.idleMs));
  const acts = ['feliz', ...life.fun].flatMap((a) => [[a, lengthOf(id, a)], ['parado', rest]] as Array<[string, number]>);
  let left = t % acts.reduce((sum, [, ms]) => sum + ms, 0);
  for (const [act, ms] of acts) {
    if (left < ms) return { act, age: left };
    left -= ms;
  }
  return { act: 'parado', age: 0 };
}
