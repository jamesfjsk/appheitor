// Museu do Achado do Dia: o que chega hoje, o que está em cada sala e quais portas abrem.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ACHADO_ON, BAU_NAME, MUSEUM_W } from '../../../config/achado';
import type { Find, FindPlace } from '../../../data/achados/types';
import { openPlaces, pickFind, roomOf, shelfOf, type MuseumEntry } from '../../achado/museum';
import { expect, run, test } from '../../english/__tests__/harness';

const f = (id: string, place: FindPlace): Find => ({ id, place } as Find);
const FOUR = [f('a', 'sitio'), f('b', 'sitio'), f('c', 'observatorio'), f('d', 'observatorio')];
const e = (find: string, date: string, text = 'placa'): MuseumEntry => ({ find, date, text });
const idOf = (entries: MuseumEntry[], today: string): string | undefined => pickFind(FOUR, entries, today)?.id;

test('no jogo publicado o museu fica ligado (OK do pai, 12/12/2026)', () => {
  expect(ACHADO_ON).toBe(true);
  expect(BAU_NAME).toBe('Museu');
});

test('o lugar muda de um dia para o outro e nada repete antes de ver tudo', () => {
  const past: MuseumEntry[] = [];
  for (let d = 1; d <= 4; d++) {
    const date = `2026-12-0${d}`;
    past.push(e(idOf(past, date) ?? '', date));
  }
  expect(past.map((x) => x.find).join('')).toBe('acbd');
  // visto tudo, volta o mais antigo
  expect(idOf(past, '2026-12-05')).toBe('a');
});

test('os lugares se revezam: lugar novo entra logo, sem esperar acabar os outros (OK do pai, 14/12/2026)', () => {
  const SIX = [f('s1', 'sitio'), f('o1', 'observatorio'), f('s2', 'sitio'), f('o2', 'observatorio'), f('r1', 'ruinas'), f('i1', 'invencoes'), f('m1', 'misturas'), f('g1', 'fogueira')];
  const past: MuseumEntry[] = [];
  for (let d = 1; d <= 8; d++) {
    const date = `2026-12-0${d}`;
    past.push(e(pickFind(SIX, past, date)?.id ?? '', date));
  }
  expect(past.map((x) => x.find).join(' ')).toBe('s1 o1 r1 i1 m1 g1 s2 o2');
  // quem já jogou o sítio e o observatório recebe os lugares novos em seguida
  expect(pickFind(SIX, [e('s1', '2026-12-01'), e('o1', '2026-12-02')], '2026-12-03')?.id).toBe('r1');
});

test('o mesmo dia dá sempre o mesmo achado, antes e depois de jogar', () => {
  const past = [e('a', '2026-12-01')];
  expect(idOf(past, '2026-12-02')).toBe('c');
  expect(idOf([...past, e('c', '2026-12-02')], '2026-12-02')).toBe('c');
  expect(pickFind([], [], '2026-12-02')).toBe(null);
});

test('peça que saiu do jogo não derruba o museu', () => {
  const past = [e('sumiu', '2026-12-01')];
  expect(idOf(past, '2026-12-02')).toBe('a');
  expect(openPlaces(FOUR, past)).toHaveLength(0);
  expect(roomOf(FOUR, past, 'sitio')).toHaveLength(0);
  // e não vai para o nicho do fim do dia: o desenho dela não existe mais
  expect(shelfOf(FOUR, [...past, e('b', '2026-12-03'), e('c', '2026-12-04'), e('b', '2026-12-05')], 'c').join()).toBe('b');
});

test('a sala mostra cada peça uma vez, da mais nova para a mais antiga, com a placa recente', () => {
  const room = roomOf(FOUR, [e('a', '2026-12-01', 'velha'), e('c', '2026-12-02'), e('b', '2026-12-03'), e('a', '2026-12-09', 'nova')], 'sitio');
  expect(room.map((r) => r.find.id).join('')).toBe('ab');
  expect(room[0].entry.text).toBe('nova');
});

test('só abre a porta de onde já veio peça, e as fachadas existem', () => {
  expect(openPlaces(FOUR, [e('c', '2026-12-02'), e('d', '2026-12-04')]).join()).toBe('observatorio');
  for (const n of Object.keys(MUSEUM_W)) {
    for (const p of [`buildings/museu-${n}.png`, `natal/museu-${n}.png`, `natal/museu-${n}-luz.png`]) {
      if (!existsSync(join(process.cwd(), 'public', 'assets', 'village', p))) throw new Error(`falta ${p}`);
    }
  }
});

run();
