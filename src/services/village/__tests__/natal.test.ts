import { expect, run, test } from '../../english/__tests__/harness';
import { existsSync } from 'node:fs';
import { ARVORE_ENFEITES, arvoreAcesos, isNatal, natalArt, natalBuilding, NATAL_ENFEITES, NATAL_ITENS } from '../../../config/natal';
import { COSMETIC_BY_ID } from '../../../config/village';
import { DOLL_PIECES, ownsPiece } from '../../../config/doll';
import { canBuy, isForSale } from '../shop';
import { petSpawn, petStep } from '../petLife';
import { NATAL_THEME, VILLAGE_THEME, villageTheme } from '../bgm';

const noDisco = (url: string) => existsSync(`public${url.split('?')[0]}`);
const RICO = { materials: { madeira: 999, pedra: 999, ferro: 999, redstone: 999 }, rare: { diamante: 99, esmeralda: 99 } };
const FORA = ['2026-11-30', '2027-01-01', '2027-06-15'];

test('a festa vai de 1 a 31 de dezembro e some sozinha', () => {
  for (const d of ['2026-12-01', '2026-12-25', '2026-12-31', '2027-12-10']) expect(isNatal(d)).toBe(true);
  for (const d of [...FORA, '', null, undefined, 'amanhã']) expect(isNatal(d)).toBe(false);
});

test('a música troca com a data e o arquivo existe', () => {
  expect(villageTheme('2026-12-31')).toBe(NATAL_THEME);
  expect(villageTheme('2027-01-01')).toBe(VILLAGE_THEME);
  expect(noDisco(NATAL_THEME)).toBe(true);
});

test('peça de Natal só vende na temporada', () => {
  expect(NATAL_ITENS.size).toBe(6);
  for (const id of NATAL_ITENS) {
    expect(Boolean(COSMETIC_BY_ID[id])).toBe(true);
    expect(canBuy({ owned: [] }, RICO, id, 1, '2026-12-31').reason).toBe('ok');
    for (const d of FORA) {
      expect(isForSale(id, d)).toBe(false);
      expect(canBuy({ owned: [] }, RICO, id, 50, d).reason).toBe('not_for_sale');
    }
  }
});

test('o que foi comprado continua de quem comprou', () => {
  for (const id of NATAL_ITENS) {
    expect(ownsPiece([id], id)).toBe(true);
    expect(canBuy({ owned: [id] }, RICO, id, 50, '2027-06-15').reason).toBe('owned');
  }
});

test('a temporada não mexe no resto da loja', () => {
  for (const id of Object.keys(COSMETIC_BY_ID)) if (!NATAL_ITENS.has(id)) expect(isForSale(id, '2026-12-10')).toBe(isForSale(id, '2027-06-15'));
});

test('toda arte de Natal existe no disco', () => {
  for (const e of NATAL_ENFEITES) expect(noDisco(natalArt(e.art))).toBe(true);
  for (const nome of ['casa', 'fornalha', 'bau', 'cofre', 'mesa', 'torre', 'laboratorio', 'campinho', 'mercado', 'agenda', 'arena']) for (const n of [1, 2, 3, 4]) {
    const p = natalBuilding(`/assets/village/buildings/${nome}-${n}.png?v=3`);
    if (p) for (const u of [p.art, p.luz]) if (!noDisco(u)) throw new Error(`falta ${u}`);
  }
  expect(natalBuilding('/assets/village/buildings/inventada-1.png')).toBe(null);
  // roupa veste em tudo: andando, no golpe do Túnel e brincando com o pet
  for (const id of ['top_sueter', 'top_noel', 'bottom_noel', 'shoes_noel']) {
    expect(Boolean(DOLL_PIECES.find((p) => p.id === id))).toBe(true);
    for (const pasta of ['', 'icon-', 'act/', 'duo/']) {
      const f = `/assets/char/doll/${pasta}${id}.png`;
      if (!noDisco(f)) throw new Error(`falta ${f}`);
    }
  }
  for (const f of ['back-cape_noel', 'icon-cape_noel']) expect(noDisco(`/assets/char/doll/${f}.png`)).toBe(true);
});

test('a rena só brinca na neve quando há neve', () => {
  const vistos = (snow: boolean) => {
    const hero = { x: 640, y: 365, face: 1 as const, walking: false };
    const s = petSpawn('pet_reindeer', hero, 0);
    const out = new Set<string>();
    let n = 0;
    for (let now = 33; now < 120000; now += 33) {
      petStep(s, { now, hero, night: false, snow, reduced: false, texel: 0.94, play: false, random: () => ((n += 1) % 10) / 10 });
      if (now % 20000 < 33) s.restAt = now;
      out.add(s.act);
    }
    return out;
  };
  expect(vistos(true).has('neve')).toBe(true);
  expect(vistos(false).has('neve')).toBe(false);
  expect(vistos(false).has('salta')).toBe(true);
});

test('cada missão acende a árvore e a estrela só vem com o dia completo', () => {
  const total = ARVORE_ENFEITES.length;
  for (let due = 1; due <= 20; due++) {
    expect(arvoreAcesos(0, due)).toBe(0);
    let antes = 0;
    for (let done = 1; done <= due; done++) {
      const n = arvoreAcesos(done, due);
      if (due < total && n <= antes) throw new Error(`${done}/${due} não acendeu nada`);
      if (n < antes) throw new Error(`${done}/${due} apagou`);
      if (done < due && n >= total) throw new Error(`estrela cedo demais em ${done}/${due}`);
      antes = n;
    }
    expect(antes).toBe(total);
  }
  expect(arvoreAcesos(0, 0)).toBe(total);
});

void run();
