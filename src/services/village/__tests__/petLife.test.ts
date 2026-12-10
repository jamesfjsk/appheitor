import { expect, run, test } from '../../english/__tests__/harness';
import { existsSync } from 'node:fs';
import { PET_SHEETS } from '../../../config/petMotion';
import { PET_SPRITE } from '../../../config/village';
import { heroWalkAlong, heroWalkDurationMs, pathLength, type Pt } from '../npcBehavior';
import { PET_GAP, PET_LIFE, PET_SLEEP_DAY_MS, PET_SLEEP_NIGHT_MS, petPose, petShow, petSpawn, petStep, petTouch, type PetState } from '../petLife';

const IDS = Object.keys(PET_LIFE);
const HOME: Pt = { x: 640, y: 365 };
const ROUTE: Pt[] = [HOME, { x: 640, y: 255 }, { x: 900, y: 255 }, { x: 900, y: 400 }];

/** Roda a cena a 30 quadros por segundo. */
function play(id: string, points: Pt[], afterMs: number, each?: (s: PetState, now: number, walking: boolean) => void, night = false) {
  const hero = { ...HOME, face: 1 as 1 | -1, walking: false };
  const s = petSpawn(id, hero, 0);
  const ms = points.length > 1 ? heroWalkDurationMs(pathLength(points), false) : 0;
  for (let now = 33; now < ms + afterMs; now += 33) {
    if (ms) {
      const w = heroWalkAlong(points, now, ms);
      Object.assign(hero, { x: w.x, y: w.y, face: w.face, walking: w.walking });
    }
    petStep(s, { now, hero, night, reduced: false, random: () => 0.4 });
    each?.(s, now, hero.walking);
  }
  return { s, hero, end: ms + afterMs };
}

test('todo pet da loja tem folha, vida e as linhas que o comportamento pede', () => {
  expect(IDS.slice().sort()).toEqual(Object.keys(PET_SPRITE).sort());
  for (const id of IDS) {
    const { rows, src } = PET_SHEETS[id]!;
    const life = PET_LIFE[id]!;
    expect(existsSync(`public${src.split('?')[0]}`)).toBe(true);
    const need = ['parado', 'feliz', 'deita', 'dorme', ...life.fun, ...['south', 'east', 'north'].map((d) => `${life.move}-${d}`), ...(life.alt ? ['south', 'east', 'north'].map((d) => `decola-${d}`) : [])];
    for (const r of need) expect(Boolean(rows[r])).toBe(true);
    expect(life.fun.length).toBe(3);
  }
});

test('segue o rastro, fica para trás enquanto anda e chega ao lado do herói', () => {
  for (const id of IDS) {
    const { s, hero } = play(id, ROUTE, 1800);
    expect(Math.abs(s.x - hero.x) <= PET_LIFE[id]!.side + 11 && Math.abs(s.x - hero.x) >= PET_LIFE[id]!.side - 11).toBe(true);
    expect(Math.abs(s.y - hero.y) <= 12).toBe(true);
    expect(s.alt).toBe(0);
    expect(s.act.startsWith(PET_LIFE[id]!.move)).toBe(false);
  }
});

test('nunca some de perto nem pula: o passo por quadro é contínuo', () => {
  for (const id of IDS) {
    let px = NaN;
    let py = NaN;
    play(id, ROUTE, 1500, (p) => {
      if (!Number.isNaN(px)) expect(Math.hypot(p.x - px, p.y - py) <= 8).toBe(true);
      px = p.x;
      py = p.y;
    });
  }
  expect(PET_GAP > 30).toBe(true);
});

test('vira para onde ele anda: sobe de costas, vai de lado, desce de frente', () => {
  for (const id of IDS) {
    const seen: string[] = [];
    play(id, ROUTE, 0, (p) => {
      if (p.act.startsWith(PET_LIFE[id]!.move) && seen[seen.length - 1] !== p.dir) seen.push(p.dir);
    });
    expect(seen.join('>').endsWith('north>east>south')).toBe(true);
  }
});

test('o papagaio levanta voo, voa e pousa', () => {
  let top = 0;
  const acts = new Set<string>();
  const { s } = play('pet_parrot', ROUTE, 1800, (p) => {
    top = Math.max(top, p.alt);
    acts.add(p.act.split('-')[0]! + (p.rev ? '-volta' : ''));
  });
  expect(top).toBe(PET_LIFE.pet_parrot!.alt);
  expect(acts.has('decola') && acts.has('voa') && acts.has('decola-volta')).toBe(true);
  expect(s.alt).toBe(0);
});

test('parado, faz as três brincadeiras dele sem repetir a mesma em seguida', () => {
  for (const id of IDS) {
    const funs: string[] = [];
    let prev = '';
    play(id, [HOME], PET_SLEEP_DAY_MS - 1000, (p) => {
      if (p.act !== prev && PET_LIFE[id]!.fun.includes(p.act)) funs.push(p.act);
      prev = p.act;
    });
    expect(funs.length >= 4).toBe(true);
    funs.forEach((f, i) => expect(i === 0 || f !== funs[i - 1]).toBe(true));
  }
});

test('de noite dorme, e acorda quando o herói sai', () => {
  const { s, hero, end } = play('pet_cat', [HOME], PET_SLEEP_NIGHT_MS + 6000, undefined, true);
  expect(s.act).toBe('dorme');
  hero.walking = true;
  const acts = new Set<string>();
  for (let i = 0; i < 70; i++) {
    hero.x += 4;
    petStep(s, { now: end + i * 33, hero, night: true, reduced: false });
    acts.add(s.act);
  }
  expect(acts.has('deita') && acts.has('corre-east')).toBe(true);
});

test('carinho interrompe a brincadeira e acorda, mas não para a corrida', () => {
  const s = petSpawn('pet_wolf', { ...HOME, face: 1, walking: false }, 0);
  for (const act of ['parado', 'uiva', 'dorme']) {
    s.act = act;
    petTouch(s, 100);
    expect(s.act).toBe('feliz');
  }
  s.act = 'corre-east';
  petTouch(s, 200);
  expect(s.act).toBe('corre-east');
  expect(s.touchAt).toBe(200);
});

test('o quadro escolhido existe sempre na folha', () => {
  for (const id of IDS) {
    play(id, ROUTE, 30000, (p, now) => {
      const pose = petPose(p, now);
      const row = Object.values(PET_SHEETS[id]!.rows).find(([r]) => r === pose.row)!;
      expect(pose.col >= 0 && pose.col < row[1]).toBe(true);
    });
    for (let t = 0; t < 30000; t += 97) expect(Boolean(PET_SHEETS[id]!.rows[petShow(id, t).act])).toBe(true);
  }
});

test('movimento reduzido: acompanha sem animar', () => {
  const s = petSpawn('pet_parrot', { ...HOME, face: 1, walking: false }, 0);
  for (let i = 1; i < 60; i++) petStep(s, { now: i * 33, hero: { x: 800, y: 365, face: 1, walking: false }, night: false, reduced: true });
  expect(s.act).toBe('parado');
  expect(s.alt).toBe(0);
  expect(Math.abs(s.x - 800) < 60).toBe(true);
  expect(petPose(s, 999, true).col).toBe(0);
});

void run();
