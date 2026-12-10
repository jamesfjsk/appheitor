import { expect, run, test } from '../../english/__tests__/harness';
import { existsSync } from 'node:fs';
import { PET_SHEETS } from '../../../config/petMotion';
import { DOLL_PIECES } from '../../../config/doll';
import { DUO_MOTION } from '../../../config/dollDuo';
import { DUO_STEPS, duoRow, duoTap, duoView, gestureCol, type DuoScene } from '../petDuo';
import { petCuddle, petPose, petSpawn, petStep, PET_LIFE, type PetHero, type PetState } from '../petLife';

const IDS = Object.keys(PET_LIFE);
const TEXEL = 0.94;

/** Deixa o herói parado e anota as cenas que aparecem. */
function idle(id: string, ms: number, o: { open?: (p: { x: number }) => boolean; play?: boolean; reduced?: boolean; each?: (s: PetState, now: number, hero: PetHero) => void } = {}) {
  const hero: PetHero = { x: 640, y: 365, face: 1, walking: false };
  const s = petSpawn(id, hero, 0);
  const seen: string[] = [];
  for (let now = 33; now < ms; now += 33) {
    petStep(s, { now, hero, night: false, reduced: Boolean(o.reduced), texel: TEXEL, play: o.play ?? true, open: o.open, random: () => 0.4 });
    if (s.duo && seen[seen.length - 1] !== s.duo.scene) seen.push(s.duo.scene);
    o.each?.(s, now, hero);
  }
  return { s, hero, seen };
}

test('toda cena usa animação que existe, e todo gesto cai numa coluna da folha', () => {
  const owner: Record<DuoScene, string[]> = { carinho: ['pet_wolf', 'pet_cat', 'pet_reindeer'], cenoura: ['pet_reindeer'], busca: ['pet_wolf'], novelo: ['pet_cat'], enrosca: ['pet_cat'], poleiro: ['pet_parrot'], cabeca: ['pet_parrot'] };
  for (const [scene, steps] of Object.entries(DUO_STEPS)) for (const st of steps) {
    for (const id of owner[scene as DuoScene]) expect(Boolean(PET_SHEETS[id]!.rows[duoRow(st.act)])).toBe(true);
    for (let t = 0; t < 3000; t += 40) expect(gestureCol(st.hero, t) < DUO_MOTION.length).toBe(true);
  }
});

test('toda roupa do boneco tem a folha dos gestos', () => {
  expect(existsSync('public/assets/char/doll/duo/body.png')).toBe(true);
  for (const p of DOLL_PIECES) if (['top', 'bottom', 'shoes'].includes(p.slot)) expect(existsSync(`public/assets/char/doll/duo/${p.id}.png`)).toBe(true);
});

test('parado, cada pet faz as duas cenas dele com o herói, sem pular de lugar', () => {
  for (const id of IDS) {
    let px = 0;
    let alt = 0;
    const { seen } = idle(id, 48000, {
      each: (s, now) => {
        if (px) expect(Math.abs(s.x - px) < 14 && Math.abs(s.alt - alt) < 14).toBe(true);
        px = s.x;
        alt = s.alt;
        const pose = petPose(s, now);
        expect(pose.col >= 0 && pose.row >= 0).toBe(true);
      },
    });
    expect(new Set(seen).size).toBe(2);
  }
});

test('sem chão livre não tem graveto nem novelo', () => {
  expect(idle('pet_wolf', 40000, { open: () => false }).seen.includes('busca')).toBe(false);
  expect(idle('pet_cat', 40000, { open: () => false }).seen.includes('novelo')).toBe(false);
  expect(idle('pet_wolf', 40000, { open: (p) => p.x < 640 + 150 }).seen.includes('busca')).toBe(true);
});

test('conversando ou com movimento reduzido, ninguém começa cena', () => {
  for (const id of IDS) {
    expect(idle(id, 30000, { play: false }).seen.length).toBe(0);
    expect(idle(id, 30000, { reduced: true }).seen.length).toBe(0);
  }
});

test('o toque chama o carinho na hora, e mandar andar acaba com a cena', () => {
  for (const id of IDS) {
    const { s, hero } = idle(id, 1500);
    expect(petCuddle(s, 1500, hero, TEXEL)).toBe(true);
    expect(s.duo?.scene).toBe(duoTap(id));
    expect(petCuddle(s, 1533, hero, TEXEL)).toBe(false);
    let now = 1533;
    for (; now < 3000; now += 33) petStep(s, { now, hero, night: false, reduced: false, texel: TEXEL, play: true });
    expect(Boolean(duoView(s, hero, now, TEXEL))).toBe(true);
    hero.walking = true;
    petStep(s, { now, hero, night: false, reduced: false, texel: TEXEL, play: true });
    expect(s.duo).toBe(null);
    expect(duoView(s, hero, now, TEXEL)).toBe(null);
    for (let k = 0; k < 60; k++) {
      now += 33;
      hero.x += 3;
      petStep(s, { now, hero, night: false, reduced: false, texel: TEXEL, play: true });
    }
    expect(Math.abs(s.x - hero.x) < 90).toBe(true);
    expect(Math.abs(s.alt - PET_LIFE[id]!.alt) < 6).toBe(true);
  }
});

void run();
