// ========================================
// Regras e constantes do app (um lugar só)
// ========================================

/** Missões concluídas no dia necessárias para liberar a loja de recompensas */
export const REDEEM_MIN_TASKS = 5;

/** Valores padrão de uma missão quando não informados */
export const TASK_DEFAULT_XP = 10;
export const TASK_DEFAULT_GOLD = 5;

/** Data de nascimento da criança (aniversário e idade são calculados daqui) */
export const CHILD_BIRTH_DATE = { year: 2016, month: 9, day: 18 };

/** "MM-DD" do aniversário, para comparação com a data de hoje */
export const CHILD_BIRTHDAY_MMDD = `${String(CHILD_BIRTH_DATE.month).padStart(2, '0')}-${String(CHILD_BIRTH_DATE.day).padStart(2, '0')}`;

/** Idade que a criança completa (ou completou) no ano informado */
export function childAgeInYear(year: number): number {
  return year - CHILD_BIRTH_DATE.year;
}

/** Idade atual, considerando se o aniversário deste ano já passou */
export function childAgeToday(today: Date = new Date()): number {
  const hadBirthday =
    today.getMonth() + 1 > CHILD_BIRTH_DATE.month ||
    (today.getMonth() + 1 === CHILD_BIRTH_DATE.month && today.getDate() >= CHILD_BIRTH_DATE.day);
  return childAgeInYear(today.getFullYear()) - (hadBirthday ? 0 : 1);
}

/** Quiz do dia: quantidade de perguntas */
export const DAILY_QUIZ_QUESTIONS = 8;

/**
 * Teto de nível (curva em `levelSystem.ts`). Era 40 por temporada; o Heitor chegou ao 40 no dia 73
 * (29/11/2026), quase 2x mais rápido que o desenho de 15/09. Desde 08/12/2026: 100, com curva mais longa.
 */
export const LEVEL_CAP = 100;
/** Semanas de uma temporada Miner Missions */
export const SEASON_WEEKS = 13;

/** Fechamento do dia (penalidade por missão perdida e bônus por dia completo): padrões */
export const DAILY_RULES_DEFAULTS = {
  enabled: true,
  penaltyPerMissedTask: 1,
  allDoneBonus: 0,
  /** quantos dias para trás o fechamento pode alcançar se o app ficar fechado */
  maxLookbackDays: 7,
};

/** Foto da criança usada no login, cabeçalho e celebrações */
export const CHILD_PHOTO_URL =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThmdGPdw5KIVi5gQ-UWFdptTPziXMRjk6phx4Noy3Toh9Nu_nbnP-YZGe9sdfP0jrVakc&usqp=CAU';

/** Família única nesta fase; coleções novas da Etapa 2 gravem este id */
export const FAMILY_ID = 'heitor';
