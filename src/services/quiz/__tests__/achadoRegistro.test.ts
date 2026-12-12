// Registro do Achado do Dia: o dia gravado volta igual, a resposta não ganha segunda chance ao recarregar
// e o fim vai para o banco nos campos que a prova já usava (docs/ACHADO_DO_DIA.md, "Registro").
import { FINDS } from '../../../data/achados';
import type { Find } from '../../../data/achados/types';
import { entriesOf, finishPatch, logItems, newDay, readDay, replyOf, replyText, resumeOf, revOf, stepsFromPlan, type AchadoDay } from '../../achado/record';
import { answerItem, buildDay, isRight, payOf, type Reply, type Step } from '../../achado/session';
import { applyAnswers, checkAnswers, emptyLevels, type Levels } from '../../answers/answers';
import { expect, run, test } from '../../english/__tests__/harness';

const FIND = FINDS[0]!;
const HIGH: Levels = { ...emptyLevels(), areas: { matematica: { th: 4.6, sd: 0.3, n: 40, at: '2026-12-01' }, ingles: { th: 4.6, sd: 0.3, n: 40, at: '2026-12-01' } } };
/** O banco devolve só JSON: nada de referência, nada de undefined. */
const viaBank = (d: AchadoDay): AchadoDay => readDay(JSON.parse(JSON.stringify(d)))!;
const rightOf = (s: Step): Reply => (s.ask.k === 'escolha' ? s.ask.right.text : s.ask.k === 'lacuna' ? s.ask.right : s.ask.k === 'rodas' ? s.ask.value : s.ask.items.map((x) => x.text));
const wrongOf = (s: Step): Reply => (s.ask.k === 'escolha' || s.ask.k === 'lacuna' ? s.ask.wrong[0]!.text : s.ask.k === 'rodas' ? s.ask.value + 1 : [...s.ask.items.map((x) => x.text)].reverse());

function nested(x: unknown, path = 'dia'): string[] {
  if (Array.isArray(x)) return x.flatMap((v, i) => (Array.isArray(v) ? [`${path}[${i}]`] : nested(v, `${path}[${i}]`)));
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => nested(v, `${path}.${k}`));
  return [];
}

test('o dia gravado volta igual, mesmo que o nível dele mude no meio', () => {
  let changed = 0;
  for (const find of FINDS) {
    const steps = buildDay(find, 7, {});
    const day = viaBank(newDay('u1', '2026-12-12', find, steps));
    const later = buildDay(find, 7, { levels: HIGH, weak: ['mat_falta'] });
    changed += later.filter((s, i) => JSON.stringify(s.ask) !== JSON.stringify(steps[i]!.ask)).length;
    const back = stepsFromPlan(find, day.plan, later);
    expect(back).toHaveLength(8);
    back.forEach((s, i) => {
      expect(JSON.stringify(s.ask)).toBe(JSON.stringify(steps[i]!.ask));
      expect(s.options).toEqual(steps[i]!.options);
      expect(s.from).toBe(steps[i]!.from);
      expect(s.fact).toBe(steps[i]!.fact);
    });
  }
  // o teste só vale se o dia novo fosse mesmo outro
  expect(changed > FINDS.length).toBe(true);
});

test('o Firestore aceita o dia: nenhuma lista dentro de lista, nada indefinido', () => {
  for (const find of FINDS) {
    const steps = buildDay(find, 11, { levels: HIGH });
    const day = newDay('u1', '2026-12-12', find, steps);
    const items = steps.map((s) => answerItem(s, rightOf(s), 4000, false));
    const done = { ...day, ...finishPatch(day, { items, guess: 0, text: 'eu acho que ele era muito grande mesmo', seconds: 300, pays: payOf(items, 2, 6) }, find.plaque.ask) };
    expect(nested(done)).toEqual([]);
    expect(JSON.stringify(done).includes('undefined')).toBe(false);
  }
});

test('conteúdo corrigido depois: só a pergunta que mudou vem do dia novo', () => {
  const steps = buildDay(FIND, 3, {});
  const day = viaBank(newDay('u1', '2026-12-12', FIND, steps));
  const i = steps.findIndex((s) => s.from === 'achado' && s.ask.k === 'escolha');
  const fixed: Find = JSON.parse(JSON.stringify(FIND)) as Find;
  const beat = fixed.beats[i]!;
  if (Array.isArray(beat.ask)) for (const a of beat.ask) if (a.k === 'escolha') a.wrong[0]!.text = 'Uma opção reescrita';
  const fresh = buildDay(fixed, 3, {});
  const back = stepsFromPlan(fixed, day.plan, fresh);
  expect(back[i]).toBe(fresh[i]);
  back.forEach((s, k) => { if (k !== i) expect(JSON.stringify(s.ask)).toBe(JSON.stringify(steps[k]!.ask)); });
  expect(revOf(fixed) === revOf(FIND)).toBe(false);
  expect(revOf(JSON.parse(JSON.stringify(FIND)) as Find)).toBe(revOf(FIND));
});

test('voltar de uma recarregada: na próxima pergunta, e o erro de antes continua valendo', () => {
  const steps = buildDay(FIND, 5, {});
  const day = newDay('u1', '2026-12-12', FIND, steps);
  expect(resumeOf(day, 8)).toBe(null);
  const items = steps.slice(0, 3).map((s) => answerItem(s, rightOf(s), 3000, false));
  const mid = viaBank({ ...day, guess: 2, items, miss: { at: 3, reply: replyText(wrongOf(steps[3]!)), ms: 2500 } });
  const r = resumeOf(mid, 8)!;
  expect(r.at).toBe(3);
  expect(r.guess).toBe(2);
  expect(r.items).toHaveLength(3);
  // a primeira resposta da pergunta 3 foi errada: voltar não dá outra primeira tentativa
  const first = replyOf(steps[3]!.ask, r.miss!.reply);
  expect(isRight(steps[3]!.ask, first)).toBe(false);
  expect(answerItem(steps[3]!, first, r.miss!.ms, true).ok).toBe(false);
  // o erro de uma pergunta já vencida não volta
  expect(resumeOf({ ...mid, miss: { at: 2, reply: 'x', ms: 1 } }, 8)!.miss).toBe(undefined);
  // as oito já saíram: volta para a placa
  expect(resumeOf({ ...mid, items: steps.map((s) => answerItem(s, rightOf(s), 3000, false)) }, 8)!.at).toBe(8);
  expect(resumeOf({ ...mid, completed: true, status: 'completed' }, 8)).toBe(null);
});

test('cada tipo de resposta volta do banco do jeito que saiu', () => {
  for (const s of buildDay(FIND, 9, {})) {
    for (const r of [rightOf(s), wrongOf(s)]) expect(replyOf(s.ask, replyText(r))).toEqual(r);
  }
});

test('o fim usa os campos da prova, e o registro diz de onde veio cada resposta', () => {
  const steps = buildDay(FIND, 13, {});
  const day = newDay('u1', '2026-12-12', FIND, steps);
  const items = steps.map((s, i) => answerItem(s, i < 6 ? rightOf(s) : wrongOf(s), 5000, i >= 6));
  const p = finishPatch(day, { items, guess: 1, text: 'eu queria ver ele andar de verdade', seconds: 410, pays: payOf(items, 2, 6) }, FIND.plaque.ask);
  expect(p.completed).toBe(true);
  expect(p.score).toBe(6);
  expect(p.totalQuestions).toBe(8);
  expect(p.goldEarned).toBe(12);
  expect(p.xpEarned).toBe(6 * 6 + 2 * 3);
  expect(p.reflection).toBe('eu queria ver ele andar de verdade');
  expect(p.reflectionWords).toBe(7);
  const log = logItems(day, items);
  log.forEach((x, i) => expect(x.ref).toBe(`${FIND.id}#${i}:${steps[i]!.from}@${day.rev}`));
  const levels = applyAnswers(emptyLevels(), checkAnswers(log), '2026-12-12');
  expect(Object.keys(levels.skills).length > 0).toBe(true);
});

test('o museu mostra só os dias terminados, e a prova antiga não é Achado', () => {
  const day = newDay('u1', '2026-12-11', FIND, buildDay(FIND, 1, {}));
  const done: AchadoDay = { ...day, date: '2026-12-10', completed: true, status: 'completed', reflection: 'era enorme' };
  expect(entriesOf([day, done])).toEqual([{ find: FIND.id, date: '2026-12-10', text: 'era enorme' }]);
  expect(readDay({ userId: 'u1', date: '2026-12-10', completed: true, questions: [], score: 6 })).toBe(null);
  expect(readDay(null)).toBe(null);
});

run();
