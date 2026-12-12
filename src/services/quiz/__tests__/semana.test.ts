// Resumo da semana do pai (functions/src/weekText.ts, Telegram "semana"): o texto sai certo de uma semana
// montada aqui, e o mapa de habilidades do servidor é o mesmo do jogo.
import { SKILL_MAP } from '../../../../functions/src/skillMap';
import { weekText, type WeekDay, type WeekItem } from '../../../../functions/src/weekText';
import { SKILLS } from '../../answers/skills';
import { expect, run, test } from '../../english/__tests__/harness';

test('o servidor conhece as mesmas habilidades, com a mesma matéria e o mesmo nome', () => {
  const missing = Object.keys(SKILLS).filter((k) => SKILL_MAP[k]?.[0] !== SKILLS[k]!.area || SKILL_MAP[k]?.[1] !== SKILLS[k]!.rule);
  const extra = Object.keys(SKILL_MAP).filter((k) => !SKILLS[k]);
  if (missing.length || extra.length) throw new Error(`rode node scripts/skill-map.mjs (diferentes: ${[...missing, ...extra].join(', ')})`);
});

const it = (date: string, skill: string, ok: boolean, extra: Partial<WeekItem> = {}): WeekItem => ({ date, game: 'achado', skill, ok, valid: true, key: 0, ...extra });
const day = (date: string, extra: Partial<WeekDay> = {}): WeekDay => ({ date, achado: true, completed: true, opened: true, ...extra });

test('a semana: dias feitos, matérias, o que melhorou, as placas e os ajustes', () => {
  const items: WeekItem[] = [
    ...Array.from({ length: 10 }, (_, i) => it('2026-12-08', 'mat_falta', i < 9)),
    it('2026-12-09', 'ing_be', false, { trap: 'are é para mais de um' }),
    it('2026-12-09', 'ing_be', false),
    it('2026-12-09', 'ing_there', true),
    it('2026-12-10', 'mat_horas', true),
    it('2026-12-10', 'mat_horas', true, { valid: false, why: 'rapida' }),
    it('2026-12-10', 'esc_dilema', true, { key: -1 }),
  ];
  const before: WeekItem[] = [it('2026-12-02', 'mat_horas', false), it('2026-12-02', 'ing_be', false), it('2026-12-03', 'mat_falta', true)];
  const text = weekText({
    child: 'Heitor', from: '2026-12-06', to: '2026-12-12', items, before,
    days: [
      day('2026-12-08', { name: 'Escaravelho', score: 7, total: 8, reflection: 'eu queria ter um besouro desse para empurrar minha bola' }),
      day('2026-12-09', { name: 'Marte', score: 5, total: 8, resumes: 1, reflection: 'mandava minha bola' }),
      day('2026-12-10', { completed: false }),
    ],
    levels: { matematica: { th: 3.4, sd: 0.4, n: 30 }, ingles: { th: 2.1, sd: 0.9, n: 5 } },
  });
  for (const part of [
    'Semana de Heitor, 06/12 a 12/12',
    'Achado do dia: feito em 2 de 7 dias (1 começado e não terminado).',
    '- 08/12 Escaravelho: 7 de 8 de primeira',
    '- 09/12 Marte: 5 de 8 de primeira, saiu e voltou 1x',
    'Respostas: 15 (Achado 15).',
    'Não contaram: 1 (7%), 1 rápida demais para ter lido.',
    '- Matemática: 10 de 11, 91% (antes 50%) · nível 3,4 de 5',
    '- Inglês: 1 de 3, 33% (antes 0%) · nível 2,1 de 5 (ainda pouco dado)',
    'Errou mais: verbo to be: am, is, are (2x); número que falta (1x).',
    'Melhorou: que horas termina',
    'Continua difícil: verbo to be: am, is, are.',
    'Placas que ele escreveu: 2, em média 7 palavras.',
    '- 09/12: "mandava minha bola"',
    'Matemática está fácil para ele',
    'O dia foi feito em 2 de 7',
  ]) if (!text.includes(part)) throw new Error(`faltou "${part}" em:\n${text}`);
  // o dilema não tem certa: não entra em matéria nenhuma
  expect(text.includes('Escolhas')).toBe(false);
});

test('semana sem nada: diz que não houve resposta', () => {
  const text = weekText({ child: 'Heitor', from: '2026-12-06', to: '2026-12-12', items: [], before: [], days: [] });
  expect(text.includes('Nenhuma resposta registrada nesta semana.')).toBe(true);
  expect(text.includes('Prova do dia: feito em 0 de 7 dias.')).toBe(true);
});

run();
