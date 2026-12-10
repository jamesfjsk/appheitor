import { expect, run, test } from '../../english/__tests__/harness';
import { BONUS_CAP, CLUE_ORDER, INSPECTOR_RANKS, KINDS, ROUNDS, ROUND_GOLD } from '../../../config/inspetor';
import { addDays } from '../../../utils/clock';
import {
  approvedIn, asksOf, settleCase, weekOf, type Envelopes,
  contractKey, envelopeKey, labCall, rankSeenKey, shippedSeenKey,
  addToEnvelope, caseGold, casesToWork, clueCounts, cluesOf, countCases, draftReady, envelopeGold, gainsOf, inspectorRank, nextInspectorRank, partsOf, paydayFor,
  readyEnvelopes, roundDone, roundOf, strength, type Grade, type VillageCase,
} from '../cases';

const vc = (p: Partial<VillageCase> = {}): VillageCase => ({
  id: 'c', userId: 'u', kind: 'quebrou', clues: { viu: 'A porta não abre' }, status: 'enviado', createdOn: '2026-12-10', createdAt: '2026-12-10T10:00:00Z', by: 'child', ...p,
});
const ok = (explain: Grade, status: VillageCase['status'] = 'aprovado'): VillageCase => vc({ status, review: { impact: 2, explain, gold: 5, at: '', payday: '2026-12-12' } });

test('a explicação vale mais que o tamanho, e contar um atalho paga extra', () => {
  expect(caseGold('quebrou', 1, 3) > caseGold('quebrou', 3, 1)).toBe(true);
  expect([caseGold('quebrou', 1, 1), caseGold('quebrou', 3, 3), caseGold('atalho', 3, 3)]).toEqual([2, 8, 10]);
});

test('pista vazia, repetida ou "não sei" não conta', () => {
  expect(['', 'aaaaaaaaaaaa', 'não sei', 'ok', 'A porta não abre'].map(clueCounts)).toEqual([false, false, false, false, true]);
  expect(draftReady({ kind: 'ideia', clues: { porque: 'Porque ficaria mais legal' } })).toBe(false);
});

test('a força cresce: contou, mostrou, explicou', () => {
  const viu = 'O vagão some da tela'; const passos = 'Entrei na mina e voltei'; const porque = 'A tela não recarrega o vagão';
  expect(strength({ kind: 'quebrou', clues: {} })).toBe(0);
  expect(strength({ kind: 'quebrou', clues: { viu } })).toBe(1);
  expect(strength({ kind: 'quebrou', clues: { viu, passos } })).toBe(2);
  expect(strength({ kind: 'quebrou', clues: { viu, passos, porque } })).toBe(3);
});

test('todo tipo tem a primeira pista, chega à força máxima e usa pistas conhecidas', () => {
  for (const k of KINDS) {
    const clues = Object.fromEntries(cluesOf({ kind: k.id }).map((c) => [c, 'Uma pista bem explicada']));
    expect([cluesOf({ kind: k.id })[0], strength({ kind: k.id, clues })]).toEqual(['viu', 3]);
    expect(Object.keys(k.ask).every((c) => (CLUE_ORDER as string[]).includes(c))).toBe(true);
  }
});

test('o envelope abre no sábado; o trabalho aprovado no sábado vai para o próximo', () => {
  expect([paydayFor('2026-12-10'), paydayFor('2026-12-11'), paydayFor('2026-12-12'), paydayFor('2026-12-13')]).toEqual(['2026-12-12', '2026-12-12', '2026-12-19', '2026-12-19']);
});

test('toda ronda tem perguntas próprias, a primeira pista e caminho até a força máxima', () => {
  for (const r of ROUNDS) {
    const c = { kind: r.kind, round: r.id };
    const clues = Object.fromEntries(cluesOf(c).map((k) => [k, 'Uma pista bem explicada']));
    expect([asksOf(c) === r.clues, cluesOf(c)[0], strength({ kind: r.kind, clues })]).toEqual([true, 'viu', 3]);
  }
});

const sent = (id: string, createdOn: string, p: Partial<VillageCase> = {}): VillageCase => ({ ...ok(3), id, createdOn, ...p });
/** Aprova na ordem, como o pai faria. */
const approveIn = (list: VillageCase[], today: string, opened: string[] = [], from: Envelopes = {}, before: VillageCase[] = []) => {
  let all = from; const seen = [...before];
  const last = list.map((c) => { seen.push(c); const s = settleCase(all, c, seen, 8, 'observador', opened.includes(weekOf(c)), today); all = s.next; return s; });
  return { all, seen, last: last[last.length - 1]! };
};

test('salário só com dois casos aprovados na semana, uma vez; o extra respeita o teto', () => {
  const one = approveIn([sent('a', '2026-12-08')], '2026-12-10');
  expect([one.all['2026-12-12']!.salary, envelopeGold(one.all['2026-12-12']!)]).toEqual([0, 8]);
  const three = approveIn([sent('a', '2026-12-08'), sent('b', '2026-12-09'), sent('c', '2026-12-09')], '2026-12-10');
  const env = three.all['2026-12-12']!;
  expect([env.salary, env.bonus, env.cases.length, envelopeGold(env), approvedIn(three.seen, '2026-12-12')]).toEqual([5, BONUS_CAP, 3, BONUS_CAP + 5, 3]);
  expect(addToEnvelope(three.all, '2026-12-12', 8, 'd', 'observador').added).toBe(0);
  expect([readyEnvelopes(three.all, [], '2026-12-11'), readyEnvelopes(three.all, [], '2026-12-14'), readyEnvelopes(three.all, ['2026-12-12'], '2026-12-14')]).toEqual([[], ['2026-12-12'], []]);
  // dois casos de semanas diferentes não somam
  const split = approveIn([sent('a', '2026-12-11'), sent('b', '2026-12-12')], '2026-12-13').all;
  expect([split['2026-12-12']!.salary, split['2026-12-19']!.salary]).toEqual([0, 0]);
});

test('vale o dia em que ele mandou: o atraso do pai não tira o salário', () => {
  const late = approveIn([sent('a', '2026-12-10'), sent('b', '2026-12-11')], '2026-12-15');
  expect([Object.keys(late.all), late.all['2026-12-12']!.salary]).toEqual([['2026-12-12'], 5]);
  // o envelope daquela semana já foi aberto com um caso só: o resto vai para o próximo sábado
  const first = approveIn([sent('a', '2026-12-10')], '2026-12-11');
  const rest = approveIn([sent('b', '2026-12-11')], '2026-12-15', ['2026-12-12'], first.all, first.seen);
  expect([rest.last.payday, rest.all['2026-12-19']!.salary, rest.all['2026-12-12']!.salary]).toEqual(['2026-12-19', 5, 0]);
  // e a semana seguinte ainda ganha o salário dela
  const next = approveIn([sent('c', '2026-12-14'), sent('d', '2026-12-15')], '2026-12-16', ['2026-12-12'], rest.all, rest.seen);
  expect(next.all['2026-12-19']!.salary).toBe(10);
  expect(weekOf({ createdOn: '2026-12-02', sentOn: '2026-12-08' })).toBe('2026-12-12');
});

test('a ronda soma uma vez por semana, fora do teto, e só a ronda da semana dela', () => {
  const round = roundOf('2026-12-10').id;
  const r = approveIn([sent('a', '2026-12-08', { round }), sent('b', '2026-12-09', { round }), sent('c', '2026-12-09')], '2026-12-10').all['2026-12-12']!;
  expect([r.round, r.bonus, envelopeGold(r)]).toEqual([ROUND_GOLD, BONUS_CAP, 5 + BONUS_CAP + ROUND_GOLD]);
  const other = ROUNDS.find((x) => x.id !== round)!.id;
  expect(approveIn([sent('a', '2026-12-08', { round: other })], '2026-12-10').last.round).toBe(0);
});

test('títulos sobem por qualidade, nunca por quantidade de casos rasos, e não descem', () => {
  const shallow = Array.from({ length: 40 }, () => ok(1));
  expect(inspectorRank(countCases(shallow))).toBe('observador');
  expect(inspectorRank(countCases([ok(1), ok(1), ok(2), ok(3)]))).toBe('inspetor');
  expect(inspectorRank({ approved: 0, explained: 0, shipped: 0 }, 'chefe')).toBe('chefe');
  expect(INSPECTOR_RANKS.every((r, i, a) => !i || r.salary > a[i - 1]!.salary)).toBe(true);
  expect([nextInspectorRank('observador')!.id, nextInspectorRank('mestre')]).toEqual(['inspetor', null]);
  expect(countCases([vc(), ok(3), ok(3, 'entrou'), ok(3, 'guardado')])).toEqual({ approved: 2, explained: 2, shipped: 1 });
});

test('a ronda muda toda semana, passa por todas e só conta na semana dela', () => {
  const ids = Array.from({ length: ROUNDS.length }, (_, i) => roundOf(addDays('2027-01-04', i * 7)).id);
  expect(new Set(ids).size).toBe(ROUNDS.length);
  const done = vc({ round: roundOf('2026-12-10').id });
  expect([roundDone([done], '2026-12-11'), roundDone([done], '2026-12-18'), roundDone([{ ...done, status: 'guardado' }], '2026-12-11')]).toEqual([true, false, false]);
  expect(roundOf('2026-12-12').id === roundOf('2026-12-18').id && roundOf('2026-12-18').id !== roundOf('2026-12-19').id).toBe(true);
});

test('a lista de trabalho traz só os aprovados abertos, o maior primeiro', () => {
  const small = { ...ok(1), clues: { viu: 'Detalhe pequeno aqui' }, review: { ...ok(1).review!, impact: 1 as Grade } };
  const text = casesToWork([small, vc(), ok(3, 'entrou'), { ...ok(3), clues: { viu: 'Problema grande aqui' } }]);
  expect(text.split('## ').length - 1).toBe(2);
  expect(text.indexOf('Problema grande') < text.indexOf('Detalhe pequeno')).toBe(true);
});

test('as linhas do pagamento somam sempre o extra, com teto, ordem e caso apagado', () => {
  const paid = (id: string, gold: number): VillageCase => vc({ id, status: 'aprovado', review: { impact: 2, explain: 2, gold, at: '', payday: '2026-12-12' } });
  const env = (bonus: number, ids: string[]) => ({ salary: 5, bonus, cases: ids, rank: 'observador' as const });
  expect(gainsOf(env(11, ['a', 'b']), [paid('a', 4), paid('b', 7)])).toEqual([4, 7]);
  expect(gainsOf(env(20, ['a', 'b', 'c']), [paid('a', 8), paid('b', 8), paid('c', 8)])).toEqual([8, 8, 4]);
  expect(gainsOf(env(9, ['a', 'sumiu', 'b']), [paid('a', 3), paid('b', 3)])).toEqual([3, 3, 3]);
  expect(gainsOf(env(0, []), [])).toEqual([]);
});

test('a conta do caso mostra de onde veio cada gold e avisa quando o limite segurou', () => {
  const r = { impact: 2 as Grade, explain: 1 as Grade, gold: 3, round: 1, at: '', payday: '2026-12-12' };
  const lines = (c: VillageCase) => { const b = partsOf(c); return [b.parts.map((p) => p.gold), b.total, b.capped]; };
  expect(lines(vc({ kind: 'repetitivo', review: r }))).toEqual([[2, 1, 1], 4, false]);
  expect(lines(vc({ kind: 'atalho', review: { ...r, gold: 5 }, shipped: { on: '', gold: 5, payday: '2026-12-12' } }))).toEqual([[2, 1, 2, 1, 5], 11, false]);
  expect(lines(vc({ review: { ...r, gold: 1, round: 0 } }))).toEqual([[2, 1], 1, true]);
});

test('em cima do Laboratório chama uma coisa só: contrato, envelope, ideia no jogo, título e pergunta', () => {
  const job = { rank: 'inspetor' as const, envelopes: { '2026-12-05': { salary: 5, bonus: 0, cases: [], rank: 'observador' as const } } };
  const list = [vc({ id: 'p', by: 'admin', status: 'pergunta' }), vc({ id: 'e', by: 'admin', status: 'entrou' })];
  const seen: Record<string, string> = {};
  const now = () => labCall(job, list, seen, '2026-12-10')?.split('/').pop();
  expect(labCall(null, list, seen, '2026-12-10')).toBe(null);
  const order = [now()];
  for (const k of [contractKey, envelopeKey('2026-12-05'), shippedSeenKey('e'), rankSeenKey('inspetor')]) { seen[k] = '1'; order.push(now()); }
  expect(order).toEqual(['contrato.png', 'envelope.png', 'entrou.png', 'titulo-2.png', 'btn-conversa.png']);
  expect(labCall(job, [], seen, '2026-12-10')).toBe(null);
});

run();
