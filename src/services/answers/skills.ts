// ========================================
// Mapa de habilidades (docs/NIVEL_POR_CRIANCA.md §3): um código fixo por habilidade, igual em todos
// os jogos. O nome pode mudar; o código não, senão a história da criança se perde. Módulo puro.
// ========================================

export type SkillArea = 'matematica' | 'logica' | 'ingles' | 'portugues' | 'mundo' | 'leitura' | 'sistemas' | 'escolhas';

export interface Skill {
  area: SkillArea;
  /** Nome da regra no jogo. */
  rule: string;
  /** Habilidade da BNCC mais próxima, quando há correspondência direta. */
  bncc?: string;
}

const S = (area: SkillArea, rule: string, bncc?: string): Skill => ({ area, rule, ...(bncc ? { bncc } : {}) });

export const SKILLS: Record<string, Skill> = {
  mat_falta: S('matematica', 'número que falta', 'EF05MA11'),
  mat_duas_contas: S('matematica', 'duas contas', 'EF05MA08'),
  mat_ordem: S('matematica', 'a vezes vem primeiro'),
  mat_troco: S('matematica', 'troco', 'EF04MA25'),
  mat_metade: S('matematica', 'metade e dobro'),
  mat_sobra: S('matematica', 'dividir com sobra', 'EF05MA08'),
  mat_fracao_de: S('matematica', 'fração de uma quantidade'),
  mat_horas: S('matematica', 'que horas termina', 'EF05MA19'),
  mat_area: S('matematica', 'cerca e área', 'EF05MA20'),
  mat_fracao_maior: S('matematica', 'qual fração é maior', 'EF05MA05'),
  mat_fracao_igual: S('matematica', 'fração igual', 'EF05MA04'),
  mat_cada: S('matematica', 'quanto custa cada', 'EF05MA12'),
  mat_decimal: S('matematica', 'números com vírgula', 'EF05MA02'),
  mat_soma_decimal: S('matematica', 'somar com vírgula', 'EF05MA07'),
  mat_porcento: S('matematica', 'porcentagem', 'EF05MA06'),
  mat_desconto: S('matematica', 'desconto'),
  mat_media: S('matematica', 'média'),
  mat_prova: S('matematica', 'problema de duas etapas', 'EF05MA08'),
  log_pula: S('logica', 'sequência que pula'),
  log_dobra: S('logica', 'sequência que dobra'),
  log_desce: S('logica', 'sequência que desce'),
  log_dois_pulos: S('logica', 'sequência com dois pulos'),
  log_cresce: S('logica', 'sequência em que o pulo cresce'),
  log_intruso: S('logica', 'o intruso'),
  log_ordem: S('logica', 'pôr em ordem'),
  log_fila: S('logica', 'fila de quatro'),
  log_balanca: S('logica', 'balança', 'EF05MA10'),
  log_dias: S('logica', 'dias da semana'),
  log_se_entao: S('logica', 'se… então'),
  log_mentira: S('logica', 'verdade ou mentira'),
  ing_be: S('ingles', 'verbo to be: am, is, are'),
  ing_agora: S('ingles', 'agora: is + -ing'),
  ing_a_an: S('ingles', 'a ou an'),
  ing_plural: S('ingles', 'mais de um: plural'),
  ing_onde: S('ingles', 'onde está: in, on, under'),
  ing_have: S('ingles', 'ter: have ou has'),
  ing_idade: S('ingles', 'idade em inglês'),
  ing_todo_dia: S('ingles', 'todo dia: he plays'),
  ing_wh: S('ingles', 'palavras de pergunta'),
  ing_do: S('ingles', 'do ou does'),
  ing_can: S('ingles', 'can + verbo puro'),
  ing_there: S('ingles', 'tem: there is, there are'),
  ing_contrario: S('ingles', 'contrários em inglês'),
  ing_ontem: S('ingles', 'ontem: passado'),
  ing_comparar: S('ingles', 'comparar: bigger than'),
  ing_many: S('ingles', 'many ou much'),
  ing_like: S('ingles', 'gostar: like'),
  por_mas: S('portugues', 'mas ou mais'),
  por_escreve: S('portugues', 'como se escreve'),
  por_porque: S('portugues', 'por que ou porque'),
  por_concorda: S('portugues', 'combinar o verbo'),
  por_ram: S('portugues', '-ram ou -rão'),
  por_acento: S('portugues', 'acento muda a palavra'),
  por_ao: S('portugues', 'plural de -ão'),
  por_sentido: S('portugues', 'o que a palavra quer dizer'),
  por_entrelinhas: S('portugues', 'ler nas entrelinhas'),
  por_ha: S('portugues', 'há ou a'),
  mun_ciencias: S('mundo', 'ciências: por que acontece'),
  mun_geografia: S('mundo', 'geografia: ler o mundo'),
  mun_historia: S('mundo', 'história: antes e depois'),
  sis_preve: S('sistemas', 'prever o que um aparelho vai fazer'),
  lei_ideia: S('leitura', 'entender uma ideia nova'),
  lei_aplica: S('leitura', 'usar a ideia num caso'),
  esc_dilema: S('escolhas', 'dilema do dia'),
};

const BY_RULE = new Map(Object.entries(SKILLS).map(([code, s]) => [s.rule, code]));
export const skillOfRule = (rule: string): string | null => BY_RULE.get(rule) ?? null;

/** Molde do dia da prova (dailyPrompt.ts): a mesma ordem dos moldes M1 a M7 e I1 a I7. */
const MATH_DAY = ['mat_troco', 'mat_fracao_de', 'mat_horas', 'mat_sobra', 'mat_desconto', 'mat_cada', 'mat_area'];
const ENGLISH_DAY = ['ing_be', 'ing_be', 'ing_there', 'ing_do', 'ing_have', 'ing_have', 'ing_there'];

/** Habilidade e dificuldade de uma pergunta da prova do dia. */
export function quizSkill(q: { skill?: string; kind?: string; scenario?: string; subject?: string }, day: number): { skill: string; d: number } | null {
  const s = q.skill ?? '';
  if (q.kind === 'dilemma' || s === 'LIC.DILEMA') return { skill: 'esc_dilema', d: 3 };
  if (q.kind === 'review') return s === 'MAT.OP2' ? { skill: 'mat_prova', d: 3 } : byCode(s);
  if (s === 'MAT.OP2') return q.scenario === 'futebol' ? { skill: 'mat_prova', d: 3 } : { skill: MATH_DAY[day % 7] as string, d: day % 7 === 4 ? 4 : 3 };
  if (s === 'ING.N1.BE') return { skill: ENGLISH_DAY[day % 7] as string, d: 2 };
  return byCode(s);
}

function byCode(s: string): { skill: string; d: number } | null {
  if (s === 'CIE.CAUSA') return { skill: 'mun_ciencias', d: 3 };
  if (s === 'HIS.FATO') return { skill: 'mun_historia', d: 3 };
  if (s === 'GEO.FATO') return { skill: 'mun_geografia', d: 3 };
  if (s === 'ING.N1.BE') return { skill: 'ing_be', d: 2 };
  if (s === 'ING.N1.PREP') return { skill: 'ing_onde', d: 2 };
  if (s === 'ING.N1.LIKE') return { skill: 'ing_like', d: 2 };
  if (s === 'LIC.IDEIA') return { skill: 'lei_ideia', d: 2 };
  if (s === 'LIC.APLICA') return { skill: 'lei_aplica', d: 3 };
  return null;
}
