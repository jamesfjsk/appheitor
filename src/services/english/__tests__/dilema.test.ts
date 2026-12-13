import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, run, test } from './harness';
import { DILEMAS, dilemaById, fumacaSrc, type FumacaId } from '../../../data/dilemas';
import {
  DILEMA_COPY,
  DILEMA_MASH,
  DILEMA_SAME,
  DILEMA_SHORT,
  dilemaContentOf,
  dilemaLastSeen,
  dilemaLocalSay,
  dilemaRepeats,
  dilemaScore,
  localDilemaJudgement,
  pickDilema,
} from '../dilema';
import type { Contract, DailyPlan } from '../../../types/english';

const troco = dilemaContentOf(dilemaById('troco')!);

test('o banco: ids únicos, dois lados curtos, um "e se" para cada lado e pistas dos dois', () => {
  expect(DILEMAS.length >= 12).toBe(true);
  expect(new Set(DILEMAS.map((d) => d.id)).size).toBe(DILEMAS.length);
  for (const d of DILEMAS) {
    expect(d.lados.a.length <= 16 && d.lados.b.length <= 16).toBe(true);
    expect(d.lados.a !== d.lados.b).toBe(true);
    expect(d.conta.length <= 110).toBe(true);
    expect(d.ese.a.startsWith('E se') && d.ese.b.startsWith('E se')).toBe(true);
    expect(d.pistas.a.length > 0 && d.pistas.b.length > 0).toBe(true);
  }
});

test('cada dilema tem os cinco desenhos de fumaça', () => {
  const faltam: string[] = [];
  for (const d of DILEMAS) {
    for (const f of ['conta', 'a', 'b', 'ese-a', 'ese-b'] as FumacaId[]) {
      const file = join(process.cwd(), 'public', fumacaSrc(d.id, f));
      if (!existsSync(file)) faltam.push(fumacaSrc(d.id, f));
    }
  }
  expect(faltam).toEqual([]);
});

test('sorteio: primeiro os que ele nunca viu, sempre o mesmo para a mesma semente', () => {
  const seen = Object.fromEntries(DILEMAS.slice(0, DILEMAS.length - 2).map((d) => [d.id, '2026-12-01']));
  const left = DILEMAS.slice(-2).map((d) => d.id);
  for (let seed = 0; seed < 20; seed++) expect(left.includes(pickDilema(seed, seen).id)).toBe(true);
  expect(pickDilema(7, {}).id).toBe(pickDilema(7, {}).id);
});

test('sorteio: todos já vistos, vem o que saiu há mais tempo; regenerar não devolve o mesmo', () => {
  const seen = Object.fromEntries(DILEMAS.map((d, i) => [d.id, `2026-12-${String(10 + (i % 5)).padStart(2, '0')}`]));
  const oldest = DILEMAS.filter((_, i) => i % 5 === 0).map((d) => d.id);
  expect(oldest.includes(pickDilema(3, seen).id)).toBe(true);
  const first = pickDilema(0, {});
  for (let seed = 0; seed < 20; seed++) expect(pickDilema(seed, {}, first.id).id !== first.id).toBe(true);
});

test('quando cada dilema saiu por último, pelos planos', () => {
  const dil = (id: string): Contract => ({ id: 'c3', type: 'dilema', content: { ...troco, dilemaId: id } } as unknown as Contract);
  const plans = [
    { date: '2026-12-10', contracts: { c3: dil('troco') } },
    { date: '2026-12-11', contracts: { c3: dil('bolo') } },
    { date: '2026-12-12', contracts: { c3: dil('troco') } },
  ] as unknown as Pick<DailyPlan, 'date' | 'contracts'>[];
  expect(dilemaLastSeen(plans)).toEqual({ troco: '2026-12-12', bolo: '2026-12-11' });
});

test('filtro da frase: curta, tecla apertada e cópia não passam; frase de verdade passa', () => {
  expect(dilemaLocalSay('porque sim', troco)).toBe(DILEMA_SHORT);
  expect(dilemaLocalSay('', troco)).toBe(DILEMA_SHORT);
  expect(dilemaLocalSay('asdfasdf qwerqwer zxcvzxcv asdasd', troco)).toBe(DILEMA_MASH);
  expect(dilemaLocalSay('o comerciante te deu uma moeda a mais no troco', troco)).toBe(DILEMA_COPY);
  expect(dilemaLocalSay('porque a moeda e dele e ele trabalhou', troco)).toBe(null);
  expect(dilemaLocalSay('mesmo rico ninguem ve mas eu sei que e errado', troco)).toBe(null);
});

test('repetir a pergunta do Sábio no começo vale; só a pergunta não', () => {
  expect(dilemaLocalSay('e se ele fosse muito rico e ninguém visse eu devolvia porque é dele', troco)).toBe(null);
  expect(dilemaLocalSay('E se ele fosse muito rico e ninguém visse?', troco)).toBe(DILEMA_COPY);
});

test('segunda volta: a primeira frase de novo não passa e, sem IA, não conta', () => {
  const m1 = 'porque a moeda e dele e ele trabalhou';
  expect(dilemaRepeats(m1, m1)).toBe(true);
  expect(dilemaLocalSay(m1, troco, m1)).toBe(DILEMA_SAME);
  expect(dilemaLocalSay('porque a moeda e dele mesmo ele sendo rico', troco, m1)).toBe(null);
  expect(localDilemaJudgement(troco, { lado1: 'a', motivo1: m1, lado2: 'a', motivo2: m1 }).motivo2).toBe(false);
});

test('material: 1 por terminar, +1 por motivo que explica, +1 por pensar no "e se"', () => {
  expect(dilemaScore({ motivo1: true, motivo2: true })).toBe(3);
  expect(dilemaScore({ motivo1: true, motivo2: false })).toBe(2);
  expect(dilemaScore({ motivo1: false, motivo2: false })).toBe(1);
});

test('leitura sem IA: conta os dois motivos e fala do lado entre aspas', () => {
  const keep = localDilemaJudgement(troco, { lado1: 'a', motivo1: 'a moeda e dele', lado2: 'a', motivo2: 'mesmo rico continua sendo dele' });
  expect(keep.motivo1 && keep.motivo2 && !keep.ia).toBe(true);
  expect(keep.fala).toContain('“devolver”');
  const turn = localDilemaJudgement(troco, { lado1: 'a', motivo1: 'x', lado2: 'b', motivo2: 'y' });
  expect(turn.fala).toContain('“ficar”');
});

void run();
