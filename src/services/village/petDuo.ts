// Herói e pet brincando juntos, quando o herói está parado. Cada cena é uma lista de passos: o gesto do
// herói, a animação do pet e o objeto (graveto, novelo). Só lógica; o desenho está em petDraw.ts e
// dollDuo.ts. As distâncias são em pixels do boneco, medidas do pé do herói para o lado do pet.
import { petActLen } from './petClock';
import type { PetDir, PetHero, PetState } from './petLife';

/** Colunas da folha de gestos (config/dollDuo.ts): carinho 0-7, arremesso 8-12, braço 13-17. */
export type Gesture = 'frente' | 'lado' | 'segue' | 'agacha' | 'afaga' | 'rola' | 'firme' | 'levanta' | 'arma' | 'lanca' | 'braco' | 'solta' | 'baixa';

const SEQ: Partial<Record<Gesture, { cols: number[]; ms: number; loop?: boolean }>> = {
  agacha: { cols: [0, 1], ms: 120 },
  afaga: { cols: [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], ms: 85, loop: true },
  rola: { cols: [7, 6, 4, 2, 1], ms: 60 },
  firme: { cols: [1], ms: 100 },
  levanta: { cols: [0, -1], ms: 130 },
  arma: { cols: [8, 9], ms: 260 },
  lanca: { cols: [10, 10, 10, 11, 12, -1], ms: 100 },
  braco: { cols: [13, 14], ms: 120 },
  solta: { cols: [15, 16, 17], ms: 100 },
  baixa: { cols: [13, -1], ms: 130 },
};

/** Coluna do gesto agora; -1 = em pé, de lado. */
export function gestureCol(g: Gesture, t: number): number {
  const s = SEQ[g];
  if (!s) return -1;
  const i = Math.floor(Math.max(0, t) / s.ms);
  return s.cols[s.loop ? i % s.cols.length : Math.min(i, s.cols.length - 1)]!;
}

export type DuoPropKind = 'graveto' | 'novelo' | 'cenoura';
export interface DuoProp {
  kind: DuoPropKind;
  /** Distância do herói (para o lado do pet) e altura do chão. */
  u: number;
  h: number;
  /** Giro: escolhe o desenho (na cenoura, quantas mordidas). */
  turn: number;
}

interface Step {
  hero: Gesture;
  /** Animação do pet. */
  act: string;
  /** Para onde o pet olha: -1 para o herói, 1 para longe. */
  look?: 1 | -1;
  /** Duração. Sem ela, uma volta da animação; com `go`, até chegar. */
  ms?: number;
  /** Corre até esta distância do herói. */
  go?: number;
  speed?: number;
  /** Voa até a distância e a altura. */
  fly?: { u: number; alt: number };
  /** Dá a volta no herói. */
  lap?: { rx: number; ry: number; alt: number; turns: number };
  heart?: number;
  prop?: (t: number, far: number) => DuoProp | null;
}

export type DuoScene = 'carinho' | 'busca' | 'novelo' | 'enrosca' | 'poleiro' | 'cabeca' | 'cenoura';

export interface Duo {
  scene: DuoScene;
  step: number;
  at: number;
  /** Lado do pet: para onde o herói olha. */
  face: 1 | -1;
  /** Onde cai o graveto, ou onde o gato espera o novelo. */
  far: number;
  /** Onde o pet estava quando o passo começou. */
  from: { u: number; alt: number };
}

const PET_U = 36;
const HAND = { u: 24, h: 27 };
/** Altura do braço estendido e do topo da cabeça do boneco. */
export const ARM_H = 49;
export const HEAD_H = 74;
/** A rena come de frente para a mão, então fica um passo mais longe que no carinho. */
const EAT_U = 59;
const FAR = 170;
const FAR_MIN = 118;
const CAT_U = 96;

const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const hop = (k: number, top: number) => Math.max(0, 4 * k * (1 - k)) * top;

const stickHand = (u: number, h: number) => (): DuoProp => ({ kind: 'graveto', u, h, turn: 1 });
const stickFly = (t: number, far: number): DuoProp => {
  const k = Math.min(1, t / 600);
  return { kind: 'graveto', u: lerp(32, far, k), h: lerp(46, 3, k * k) + hop(k, 38), turn: k < 1 ? Math.floor(t / 55) : 0 };
};
const ball = (u: number, h = 0, turn = u): DuoProp => ({ kind: 'novelo', u, h, turn: Math.floor(turn / 5) });

const carrot = (u: number, h: number, bites = 0) => (): DuoProp => ({ kind: 'cenoura', u, h, turn: bites });
/** Morde quando abre a boca (terceiro quadro). */
const bite = (before: number): Step => ({ hero: 'firme', act: 'come', heart: 700, prop: (t) => (t < 300 ? carrot(HAND.u, HAND.h, before)() : before < 1 ? carrot(HAND.u, HAND.h, before + 1)() : null) });

const throwRound = (last: boolean): Step[] => [
  { hero: 'arma', act: 'espera', ms: 850, prop: (t) => (t < 260 ? stickHand(-21, 28)() : stickHand(-30, 52)()) },
  { hero: 'lanca', act: 'corre-east', look: 1, go: -31, speed: 165, prop: stickFly },
  { hero: 'lado', act: 'pega', look: 1, prop: (t, far) => (t < 85 ? { kind: 'graveto', u: far, h: 3, turn: 0 } : null) },
  { hero: 'lado', act: 'traz-east', go: 50, speed: 175 },
  { hero: 'agacha', act: 'entrega', ms: 900 },
  last
    ? { hero: 'levanta', act: 'feliz', heart: 60, prop: (t) => (t < 560 ? stickHand(20, 40)() : null) }
    : { hero: 'levanta', act: 'espera', ms: 420, prop: stickHand(20, 40) },
];

const rollRound = (first: boolean, last: boolean): Step[] => [
  { hero: first ? 'agacha' : 'firme', act: 'espia', ms: 420, prop: () => ball(HAND.u + 4, 2) },
  { hero: 'rola', act: 'espia', ms: 620, prop: (t, far) => ball(lerp(HAND.u + 4, far - 22, t / 600)) },
  last
    ? { hero: 'firme', act: 'bote', prop: (t, far) => (t < 950 ? ball(far - 22) : ball(lerp(far - 22, HAND.u + 4, (t - 950) / 620), hop(Math.min(1, (t - 950) / 260), 12))) }
    : { hero: 'firme', act: 'tapa', prop: (t, far) => (t < 300 ? ball(far - 22) : t < 680 ? ball(far - 22 + hop((t - 300) / 380, 3), hop((t - 300) / 380, 16), t) : ball(lerp(far - 22, HAND.u + 4, (t - 680) / 480))) },
];

const PETTING: Step[] = [
  { hero: 'agacha', act: 'corre-east', go: PET_U, speed: 70 },
  { hero: 'afaga', act: 'carinho', heart: 450 },
  { hero: 'afaga', act: 'carinho', heart: 300 },
];

export const DUO_STEPS: Record<DuoScene, Step[]> = {
  carinho: [...PETTING, { hero: 'levanta', act: 'feliz' }],
  busca: [...throwRound(false), ...throwRound(true)],
  novelo: [
    { hero: 'lado', act: 'corre-east', look: 1, go: 0, speed: 120 },
    ...rollRound(true, false),
    ...rollRound(false, false),
    ...rollRound(false, true),
    { hero: 'levanta', act: 'corre-east', go: 44, speed: 110, prop: (t) => (t < 130 ? ball(20, 26) : null) },
  ],
  enrosca: [{ hero: 'frente', act: 'corre-east', ms: 4200, lap: { rx: 30, ry: 9, alt: 0, turns: 2 } }, ...PETTING, { hero: 'levanta', act: 'parado', ms: 400 }],
  cenoura: [
    { hero: 'braco', act: 'espera', ms: 1100, prop: (t) => (t < 120 ? carrot(15, 27) : carrot(25, 41))() },
    { hero: 'agacha', act: 'corre-east', go: EAT_U, speed: 70, prop: (t) => (t < 120 ? carrot(13, 28) : carrot(HAND.u, HAND.h))() },
    bite(0),
    bite(1),
    { hero: 'levanta', act: 'feliz' },
  ],
  poleiro: [
    { hero: 'braco', act: 'decola-east', ms: 620, fly: { u: 30, alt: ARM_H } },
    { hero: 'braco', act: 'danca', heart: 500 },
    { hero: 'braco', act: 'canta' },
    { hero: 'solta', act: 'voa-east', ms: 2300, lap: { rx: 66, ry: 20, alt: 66, turns: 1 } },
    { hero: 'segue', act: 'decola-east', ms: 480, fly: { u: 40, alt: 0 } },
  ],
  cabeca: [
    { hero: 'frente', act: 'voa-east', ms: 760, fly: { u: 0, alt: HEAD_H } },
    { hero: 'frente', act: 'danca' },
    { hero: 'frente', act: 'penas', heart: 200 },
    { hero: 'frente', act: 'voa-east', look: 1, ms: 620, fly: { u: 40, alt: 0 } },
  ],
};

const SCENES: Record<string, { tap: DuoScene; play: DuoScene[] }> = {
  pet_wolf: { tap: 'carinho', play: ['busca', 'carinho'] },
  pet_cat: { tap: 'carinho', play: ['novelo', 'enrosca'] },
  pet_parrot: { tap: 'poleiro', play: ['poleiro', 'cabeca'] },
  pet_reindeer: { tap: 'carinho', play: ['cenoura', 'carinho'] },
};

/** O gato espiando é o primeiro quadro do tapa: parado, de lado, olhando o novelo. */
export const duoRow = (act: string) => (act === 'espia' ? 'tapa' : act);

/** Tem chão livre até lá? */
function clear(hero: PetHero, face: number, far: number, texel: number, open?: (p: { x: number; y: number }) => boolean) {
  if (!open) return true;
  for (let u = 50; u <= far + 10; u += 20) if (!open({ x: hero.x + face * u * texel, y: hero.y })) return false;
  return true;
}

interface DuoInput {
  now: number;
  hero: PetHero;
  texel: number;
  open?: (p: { x: number; y: number }) => boolean;
}

/** Começa uma cena. Devolve false quando nenhuma cabe ali. */
export function duoStart(s: PetState, scene: DuoScene | null, i: DuoInput): boolean {
  const set = SCENES[s.id];
  if (!set) return false;
  const face: 1 | -1 = s.x < i.hero.x ? -1 : 1;
  let pick = scene;
  let far = FAR;
  const tries = scene ? [scene] : [set.play[s.duos % set.play.length]!, set.play[(s.duos + 1) % set.play.length]!];
  for (const t of tries) {
    pick = t;
    if (t === 'novelo') far = CAT_U;
    if (t !== 'busca' && t !== 'novelo') break;
    if (t === 'busca') while (far > FAR_MIN && !clear(i.hero, face, far, i.texel, i.open)) far -= 13;
    if (clear(i.hero, face, far, i.texel, i.open)) break;
    pick = null;
  }
  if (!pick) return false;
  s.duos += 1;
  s.duo = { scene: pick, step: -1, at: i.now, face, far, from: { u: 0, alt: 0 } };
  nextStep(s, i);
  return true;
}

export const duoTap = (id: string): DuoScene => SCENES[id]?.tap ?? 'carinho';

function nextStep(s: PetState, i: DuoInput) {
  const d = s.duo!;
  d.step += 1;
  d.at = i.now;
  d.from = { u: ((s.x - i.hero.x) * d.face) / i.texel, alt: s.alt / i.texel };
  const step = DUO_STEPS[d.scene][d.step];
  if (!step) {
    s.duo = null;
    return;
  }
  if (step.act !== s.act) {
    s.run = 0;
    s.act = step.act;
  }
  s.actAt = i.now;
  s.rev = step.act.startsWith('decola') && step.fly?.alt === 0;
  s.dir = /-east$/.test(step.act) ? 'east' : 'south';
  s.face = ((step.look ?? -1) * d.face) as 1 | -1;
  if (step.heart !== undefined) s.touchAt = i.now + step.heart;
}

/** Um passo da cena. O pet fica um pouco atrás do herói para a mão aparecer por cima dele. */
export function duoStep(s: PetState, i: DuoInput, dt: number): void {
  const d = s.duo;
  if (!d) return;
  const step = DUO_STEPS[d.scene][d.step]!;
  const t = i.now - d.at;
  const put = (u: number) => {
    s.x = i.hero.x + d.face * u * i.texel;
  };
  const back = i.hero.y - 1;
  if (step.lap) {
    const k = Math.min(1, t / step.ms!);
    // entra e sai da volta sem pulo
    const ease = Math.min(1, t / 350);
    const a = k * Math.PI * 2 * step.lap.turns;
    const u = lerp(d.from.u, step.lap.rx * Math.cos(a), ease);
    const y = i.hero.y + 1 + step.lap.ry * Math.sin(a) * ease * i.texel;
    const x = i.hero.x + d.face * u * i.texel;
    const dx = x - s.x;
    s.run += Math.hypot(dx, y - s.y);
    if (Math.abs(dx) > 0.2) s.face = dx < 0 ? -1 : 1;
    const vy = step.lap.ry * Math.cos(a);
    const vx = step.lap.rx * Math.sin(a);
    const dir: PetDir = Math.abs(vy) > Math.abs(vx) * 1.6 ? (vy < 0 ? 'north' : 'south') : 'east';
    s.dir = dir;
    s.act = step.act.replace('east', dir);
    s.x = x;
    s.y = y;
    s.alt = lerp(d.from.alt, step.lap.alt, t / 500) * i.texel;
    if (k >= 1) nextStep(s, i);
    return;
  }
  if (s.y !== back && !step.fly) s.y += Math.sign(back - s.y) * Math.min(Math.abs(back - s.y), 40 * dt);
  if (step.fly) {
    const k = Math.min(1, t / step.ms!);
    const e = k * k * (3 - 2 * k);
    put(lerp(d.from.u, step.fly.u, e));
    s.alt = lerp(d.from.alt, step.fly.alt, Math.min(1, e * 1.15)) * i.texel;
    // na frente do herói: o bicho pousa por cima do braço e da cabeça
    s.y += (i.hero.y + 2 - s.y) * Math.min(1, dt * 12);
    if (k >= 1) nextStep(s, i);
    return;
  }
  if (step.go !== undefined) {
    // negativo ou zero: contado a partir do alvo da cena
    const goal = step.go <= 0 ? d.far + step.go : step.go;
    const u = ((s.x - i.hero.x) * d.face) / i.texel;
    const move = Math.min(Math.abs(goal - u), (step.speed ?? 120) * dt);
    // só um passinho para abrir espaço: recua sem dar as costas, com os quadros ao contrário
    const recua = step.hero === 'agacha' && goal > u;
    s.run = recua ? Math.max(0, (s.run || 1e4) - move) : s.run + move;
    put(u + Math.sign(goal - u) * move);
    if (!recua) s.face = (Math.abs(goal - u) > 1 ? Math.sign(goal - u) * d.face : s.face) as 1 | -1;
    if (Math.abs(goal - u) <= move + 0.01 && t > 260) {
      if (step.prop && step.act === 'corre-east' && step.hero === 'lanca' && t < 640) return;
      nextStep(s, i);
    }
    return;
  }
  if (t >= (step.ms ?? petActLen(s.id, step.act))) nextStep(s, i);
}

export interface DuoView {
  hero: Gesture;
  /** Coluna da folha de gestos; -1 = em pé. */
  col: number;
  face: 1 | -1;
  prop: (DuoProp & { x: number }) | null;
}

/** O que o herói faz agora (null = ele cuida da vida dele). */
export function duoView(s: PetState, hero: PetHero, now: number, texel: number): DuoView | null {
  const d = s.duo;
  const step = d ? DUO_STEPS[d.scene][d.step] : undefined;
  if (!d || !step) return null;
  const t = now - d.at;
  const prev = DUO_STEPS[d.scene][d.step - 1];
  // já estava no gesto: não recomeça
  const held = prev?.hero === step.hero && step.hero !== 'afaga' ? 1e6 : t;
  const prop = step.prop?.(t, d.far) ?? null;
  const face = step.hero === 'segue' || (step.hero === 'solta' && t > 500) ? (s.x < hero.x ? -1 : 1) : d.face;
  const col = step.hero === 'solta' && t > 700 ? -1 : gestureCol(step.hero, held);
  return { hero: step.hero, col, face, prop: prop ? { ...prop, x: hero.x + d.face * prop.u * texel } : null };
}
