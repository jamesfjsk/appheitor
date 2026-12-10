import { expect, run, test } from '../../english/__tests__/harness';
import { START, applyAnswers, checkAnswers, comfort, emptyLevels, guessingAlert, learn, readFloorMs, sure, type AnswerItem, type LevelState } from '../../answers/answers';
import { quizAnswers } from '../../answers/fromQuiz';
import { SKILLS, quizSkill, skillOfRule } from '../../answers/skills';
import { TUNNEL_MOLDS } from '../tunnelMath';
import { TUNNEL_SEEDS, difficultyFor, learned, mulberry, newDeck, nextQuestion } from '../tunnelQuestions';

const item = (p: Partial<AnswerItem>): AnswerItem => ({ skill: 'mat_troco', d: 3, q: 'Quanto volta de troco nesta compra da feira?', opts: ['1', '2', '3'], key: 0, pick: 0, ok: true, ms: 6000, ...p });

test('toda regra do Túnel tem um código no mapa, na área certa', () => {
  const rules = [...TUNNEL_SEEDS, ...TUNNEL_MOLDS].map((s) => [s.subject, s.rule] as const);
  const bad = rules.filter(([subject, rule]) => SKILLS[skillOfRule(rule) ?? '']?.area !== subject);
  expect([...new Set(bad.map((b) => b[1]))]).toEqual([]);
  expect(new Set(Object.values(SKILLS).map((s) => s.rule)).size).toBe(Object.keys(SKILLS).length);
});

test('rápida demais para ler não vale; com calma, vale', () => {
  const [a, b] = checkAnswers([item({ ms: 900 }), item({ ms: 4000 })]);
  expect([a!.valid, a!.why, b!.valid]).toEqual([false, 'rapida', true]);
  expect(readFloorMs('7 x 8')).toBe(700);
});

test('sessão inteira na mesma posição não vale e acende o aviso', () => {
  const same = checkAnswers(Array.from({ length: 8 }, (_, i) => item({ pick: 0, key: i % 3, ok: i % 3 === 0 })));
  expect(same.every((x) => !x.valid && x.why === 'mesma-posicao')).toBe(true);
  expect(guessingAlert(same)).toBe(true);
  // prova antiga, com a certa quase sempre na primeira: marcar a primeira não prova nada contra ele
  const old = checkAnswers(Array.from({ length: 8 }, (_, i) => item({ pick: 0, key: i === 7 ? 1 : 0, ok: i !== 7 })));
  expect(old.every((x) => x.valid)).toBe(true);
  const mixed = checkAnswers(Array.from({ length: 9 }, (_, i) => item({ pick: i % 3, key: i % 3 })));
  expect(mixed.every((x) => x.valid)).toBe(true);
  expect(guessingAlert(mixed)).toBe(false);
});

test('o nível sobe com acerto, desce com erro e acerto por chute pesa menos', () => {
  const up = learn(START, item({ d: 3 }), '2026-12-10');
  const down = learn(START, item({ d: 3, ok: false }), '2026-12-10');
  expect(up.th > START.th && down.th < START.th && up.sd < START.sd).toBe(true);
  const easy = [learn(START, item({ d: 1 }), ''), learn(START, item({ d: 1, ok: false }), '')];
  expect(START.th - easy[1]!.th > easy[0]!.th - START.th).toBe(true);
  const two = learn(START, item({ d: 3, left: 2 }), '2026-12-10');
  expect(two.th < up.th).toBe(true);
});

test('um mês parado devolve a dúvida', () => {
  let s: LevelState = START;
  for (let i = 0; i < 30; i++) s = learn(s, item({ ok: i % 4 !== 0 }), '2026-12-01');
  expect(sure(s)).toBe(true);
  const back = learn(s, item({}), '2027-03-01');
  expect(back.sd > s.sd).toBe(true);
});

test('só entra no nível o que vale, tem certa e é conhecido', () => {
  const l = applyAnswers(emptyLevels(), [
    { ...item({}), valid: false, why: 'rapida' }, { ...item({ key: -1 }), valid: true }, { ...item({ skill: 'nada' }), valid: true }, { ...item({}), valid: true },
  ], '2026-12-10');
  expect(l.areas.matematica!.n).toBe(1);
  expect(Object.keys(l.skills)).toEqual(['mat_troco']);
});

test('prova: habilidade pelo molde do dia, ordem da tela e dilema sem certa', () => {
  expect(quizSkill({ skill: 'MAT.OP2' }, 7)!.skill).toBe('mat_troco');
  expect(quizSkill({ skill: 'MAT.OP2', scenario: 'futebol' }, 7)!.skill).toBe('mat_prova');
  const rows = quizAnswers('2026-12-10', [
    { question: 'Conta', options: ['a', 'b', 'c', 'd'], answer: 'b', skill: 'MAT.OP2' },
    { question: 'Dilema', options: ['x', 'y'], answer: 'x', kind: 'dilemma', skill: 'LIC.DILEMA' },
    { question: 'Sem resposta', options: ['x', 'y'], answer: 'x', skill: 'CIE.CAUSA' },
  ], ['d', 'y'], [{ msToAnswer: 5000.4, msReadingExplain: 1 }], [{ second: 'b' }]);
  expect(rows.length).toBe(2);
  expect([rows[0]!.key, rows[0]!.pick, rows[0]!.ok, rows[0]!.second, rows[0]!.ms]).toEqual([1, 3, false, true, 5000]);
  expect([rows[1]!.key, rows[1]!.skill]).toEqual([-1, 'esc_dilema']);
});

test('Túnel: duas crianças diferentes recebem perguntas diferentes, e as duas acertam perto de 3 em 4', () => {
  const rng = mulberry(99);
  const play = (real: number): { d: number; hit: number } => {
    let dSum = 0;
    let ok = 0;
    let n = 0;
    for (let k = 0; k < 30; k++) {
      const deck = newDeck(k + 1);
      for (let i = 0; i < 80; i++) {
        const q = nextQuestion(deck, 1, false);
        const c = 1 / q.options.length;
        const right = rng() < c + (0.95 - c) / (1 + Math.exp(-1.7 * (real - q.d)));
        learned(deck, q, right, q.options.length, '2026-12-10');
        if (i < 40) continue;
        n++;
        dSum += q.d;
        if (right) ok++;
      }
    }
    return { d: dSum / n, hit: ok / n };
  };
  const young = play(2.2);
  const old = play(4.4);
  expect(old.d - young.d > 1.2).toBe(true);
  expect(young.hit > 0.65 && young.hit < 0.88).toBe(true);
  expect(old.hit > 0.65 && old.hit < 0.88).toBe(true);
});

test('sem nível conhecido, começa no meio do caminho e o chefe puxa mais', () => {
  expect(difficultyFor(undefined, 1, false, 0.9)).toBe(2);
  expect(comfort(undefined)).toBe(2);
  expect(difficultyFor({ th: 4.8, sd: 0.3, n: 40, at: '' }, 6, true, 0.9)).toBe(5);
  expect(difficultyFor({ th: 1, sd: 0.3, n: 40, at: '' }, 1, false, 0.9)).toBe(1);
});

void run();
