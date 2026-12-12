// ========================================
// Registro único de resposta (docs/NIVEL_POR_CRIANCA.md §2 e §4). Todo jogo grava a mesma linha e
// só conta para o nível a resposta que foi mesmo pensada. Módulo puro: sem Firebase, sem React.
// ========================================

import { SKILLS, type SkillArea } from './skills';

export type AnswerGame = 'tunel' | 'prova' | 'mina' | 'laboratorio' | 'achado';
/** Por que a resposta não vale como prova de que ele sabe. */
export type InvalidWhy = 'rapida' | 'mesma-posicao' | 'ajuda';

export interface AnswerItem {
  /** Código de SKILLS. */
  skill: string;
  /** Dificuldade de 1 a 5. */
  d: number;
  q: string;
  /** Opções na ordem em que apareceram. */
  opts: string[];
  /** Posição da certa; -1 quando não há certa (dilema, opinião). */
  key: number;
  /** Primeira escolha dele. */
  pick: number;
  ok: boolean;
  /** Da pergunta na tela até o toque. */
  ms: number;
  /** Opções que sobraram depois de uma ajuda (lanterna). */
  left?: number;
  /** Acertou só na segunda tentativa. */
  second?: boolean;
  /** A armadilha em que caiu, quando o jogo sabe dizer. */
  trap?: string;
  /** De onde veio a pergunta, quando o jogo guarda o conteúdo (Achado: achado#passo:origem@versão). */
  ref?: string;
}

export interface CheckedItem extends AnswerItem {
  valid: boolean;
  why?: InvalidWhy;
}

/** Ninguém lê mais rápido que isto: 7 palavras por segundo (um adulto lê de 3 a 5). */
export const READ_WORDS_PER_SEC = 7;
export const MIN_ANSWER_MS = 700;

export const readFloorMs = (text: string): number => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(MIN_ANSWER_MS, Math.round((words / READ_WORDS_PER_SEC) * 1000));
};

/** Marca o que não vale: rápido demais para ler, ou a sessão inteira na mesma posição. */
export function checkAnswers(items: AnswerItem[]): CheckedItem[] {
  const scored = items.filter((x) => x.key >= 0 && x.pick >= 0);
  const count = new Map<number, number>();
  for (const x of scored) count.set(x.pick, (count.get(x.pick) ?? 0) + 1);
  const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  // 85% ou mais no mesmo lugar, em 6 ou mais respostas, é toque sem ler. Só dá para dizer isso quando as
  // certas estão espalhadas: nas provas de antes de 08/12/2026 a certa quase sempre era a primeira.
  const rightThere = top ? scored.filter((x) => x.key === top[0]).length / scored.length : 1;
  const stuck = top && scored.length >= 6 && top[1] / scored.length >= 0.85 && rightThere < 0.6 ? top[0] : -1;
  return items.map((x) => {
    if (x.ms > 0 && x.ms < readFloorMs(x.q)) return { ...x, valid: false, why: 'rapida' as const };
    if (stuck >= 0 && x.pick === stuck) return { ...x, valid: false, why: 'mesma-posicao' as const };
    return { ...x, valid: true };
  });
}

/** Metade ou mais sem ler, em pelo menos 5 respostas: o pai precisa saber. */
export function guessingAlert(items: CheckedItem[]): boolean {
  const scored = items.filter((x) => x.key >= 0);
  return scored.length >= 5 && scored.filter((x) => !x.valid).length * 2 >= scored.length;
}

// ---------- nível ----------

/** O que sabemos de uma área ou habilidade: nível estimado (1 a 5), incerteza e quantas respostas valeram. */
export interface LevelState {
  th: number;
  sd: number;
  n: number;
  /** Dia da última resposta que valeu (AAAA-MM-DD). */
  at: string;
}

export interface Levels {
  v: 1;
  areas: Partial<Record<SkillArea, LevelState>>;
  skills: Record<string, LevelState>;
}

export const START: LevelState = { th: 2.5, sd: 1.2, n: 0, at: '' };
export const emptyLevels = (): Levels => ({ v: 1, areas: {}, skills: {} });

const SLOPE = 1.7;
const SLIP = 0.05;
const GRID = Array.from({ length: 56 }, (_, i) => 0.25 + i * 0.1);

/** Chance de acertar uma pergunta de dificuldade `d` com `n` opções (inclui o chute e a distração). */
export function chance(th: number, d: number, n: number): number {
  const c = 1 / Math.max(2, n);
  return c + (1 - SLIP - c) / (1 + Math.exp(-SLOPE * (th - d)));
}

const daysBetween = (a: string, b: string): number => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : 0);

/** Sem prática a certeza cai: em um mês parado, a incerteza volta a crescer. */
export function aged(s: LevelState, today: string): LevelState {
  const days = daysBetween(s.at, today);
  return days ? { ...s, sd: Math.min(START.sd, Math.sqrt(s.sd * s.sd + days * 0.006)) } : s;
}

/** Uma resposta que vale muda o nível na medida da surpresa. */
export function learn(state: LevelState, x: Pick<AnswerItem, 'd' | 'ok' | 'opts' | 'left'>, today: string): LevelState {
  const s = aged(state, today);
  const n = x.left ?? x.opts.length;
  let sum = 0;
  let mean = 0;
  const w = GRID.map((t) => {
    const p = chance(t, x.d, n);
    const v = Math.exp(-((t - s.th) ** 2) / (2 * s.sd * s.sd)) * (x.ok ? p : 1 - p);
    sum += v;
    mean += v * t;
    return v;
  });
  mean /= sum;
  const variance = w.reduce((a, v, i) => a + v * (GRID[i]! - mean) ** 2, 0) / sum;
  // um piso de incerteza: ele aprende enquanto joga, então o nível nunca congela
  return { th: Math.round(mean * 1000) / 1000, sd: Math.round(Math.max(0.22, Math.sqrt(variance)) * 1000) / 1000, n: s.n + 1, at: today };
}

/** Junta uma sessão inteira. Só entram respostas que valem, têm certa e são de habilidade conhecida. */
export function applyAnswers(levels: Levels, items: CheckedItem[], today: string): Levels {
  const out: Levels = { v: 1, areas: { ...levels.areas }, skills: { ...levels.skills } };
  for (const x of items) {
    const skill = SKILLS[x.skill];
    if (!x.valid || x.key < 0 || !skill) continue;
    const area = learn(out.areas[skill.area] ?? START, x, today);
    out.areas[skill.area] = area;
    // habilidade nova parte do nível da área, com mais dúvida
    out.skills[x.skill] = learn(out.skills[x.skill] ?? { ...START, th: area.th, sd: 1 }, x, today);
  }
  return out;
}

/** Dá para confiar no número? Com menos que isto, o painel diz que ainda há poucos dados. */
export const sure = (s: LevelState | undefined): boolean => Boolean(s && s.n >= 12 && s.sd <= 0.6);

/** Dificuldade em que ele acerta perto de 3 em cada 4: nem fácil demais, nem exagerado. */
export const comfort = (s: LevelState | undefined): number => (s ?? START).th - 0.5;
