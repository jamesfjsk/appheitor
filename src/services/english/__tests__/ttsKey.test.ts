import { expect, run, test } from './harness';
import { ELEVEN_PROFILE, elevenKey, roleOf, speedTagOf } from '../ttsKey';
import * as server from '../../../../functions/src/eleven';

test('app e função montam a mesma chave da dublagem (senão o cache nunca acerta)', () => {
  expect(ELEVEN_PROFILE).toBe(server.ELEVEN_PROFILE);
  for (const speed of [0.75, 0.9, 1.05]) {
    expect(speedTagOf(speed)).toBe(server.speedTagOf(speed));
    for (const lang of ['en', 'pt'] as const) {
      for (const raw of [undefined, 'sabio', 'comerciante', 'narradora'] as const) {
        const role = roleOf(raw, lang);
        expect(role).toBe(server.roleOf(raw, lang));
        expect(elevenKey(role, speed, 'Oi, tudo bem?')).toBe(server.elevenCacheKey(server.roleOf(raw, lang), server.speedTagOf(speed), 'Oi, tudo bem?'));
      }
    }
  }
});

test('papéis: inglês é sempre en; português sem papel é a narradora', () => {
  expect(roleOf('sabio', 'en')).toBe('en');
  expect(roleOf(undefined, 'pt')).toBe('narradora');
  expect(roleOf('comerciante', 'pt')).toBe('comerciante');
  for (const r of server.VOICE_ROLES) expect(typeof server.ELEVEN_VOICES[r]).toBe('string');
});

test('ritmo nativo, sem esticar o áudio; sem crédito para por 30 min', () => {
  expect(server.elevenSpeedOf('slow', 'en')).toBe(0.8);
  expect(server.elevenSpeedOf('base', 'en')).toBe(0.95);
  expect(server.elevenSpeedOf('talk', 'sabio')).toBe(1);
  expect(server.blockMsFor(401, '{"detail":{"status":"quota_exceeded"}}')).toBe(30 * 60_000);
  expect(server.blockMsFor(429, 'too many')).toBe(60_000);
  expect(server.blockMsFor(500, 'oops')).toBe(0);
  const t0 = 1_000_000;
  expect(server.elevenBlocked(t0)).toBe(false);
  server.blockEleven(60_000, t0);
  expect(server.elevenBlocked(t0 + 1000)).toBe(true);
  expect(server.elevenBlocked(t0 + 61_000)).toBe(false);
});

void run();
