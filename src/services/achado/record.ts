// ========================================
// O dia do Achado no banco: dailyQuizzes/{uid}_{data}, o mesmo documento da prova, com `kind: 'achado'`.
// Assim o fechamento do dia, a sequência e o resumo do pai continuam vendo o dia feito. O documento
// guarda o que ele recebeu (para voltar igual depois de recarregar), cada resposta e a placa.
// Módulo puro: sem Firebase, sem React.
// ========================================

import type { Find, FindAsk } from '../../data/achados/types';
import { spellItems, type SpellTry } from './spelling';
import type { AnswerItem } from '../answers/answers';
import type { MuseumEntry } from './museum';
import type { FindPay, Reply, Step } from './session';

type From = Step['from'];

/**
 * Uma pergunta do dia como ficou para ele. Do achado basta a versão (`v`); a do Túnel vai inteira, em
 * texto, porque o banco do Túnel sorteia de novo. Texto também porque o Firestore não aceita lista dentro de lista.
 */
export interface PlanStep {
  from: From;
  v?: number;
  ask?: string;
  options: string[];
}

export interface AchadoDay {
  kind: 'achado';
  v: 1;
  userId: string;
  date: string;
  find: string;
  /** Nome da peça, para o resumo do pai (o servidor não tem o conteúdo). */
  name?: string;
  /** Que visita a este achado (0 = a primeira) e o ângulo dela. Ao voltar no mesmo dia, vale esta. */
  visit?: number;
  angle?: string;
  /** Versão do conteúdo do achado no dia: se o texto for corrigido depois, o resumo sabe. */
  rev: string;
  plan: PlanStep[];
  /** As perguntas em uma linha cada, para o pai ler sem abrir o jogo. */
  steps: Array<{ q: string; skill: string; d: number; from: From }>;
  /** Etiqueta que ele escolheu no mistério. */
  guess?: number;
  /** Uma por pergunta vencida, na ordem. */
  items: AnswerItem[];
  /** Errou a pergunta em que parou: ao voltar, ela já não vale como primeira. */
  miss?: { at: number; reply: string; ms: number };
  resumes?: number;
  completed: boolean;
  status: 'ready' | 'completed';
  score?: number;
  totalQuestions?: number;
  xpEarned?: number;
  goldEarned?: number;
  /** A placa. Mesmo nome da prova: o pai já lê `reflection`. */
  reflection?: string;
  reflectionWords?: number;
  plaqueAsk?: string;
  /** A placa como ele escreveu, quando o Sábio pediu retoque em alguma palavra (`reflection` fica consertada). */
  reflectionOrig?: string;
  /** As palavras da placa: a que ele escreveu, a certa e se acertou a letra de primeira. */
  spelling?: Array<{ de: string; para: string; ok: boolean; second?: boolean }>;
  seconds?: number;
  /** O que o dia feito solta na Vila (afterDayDone) já rodou: um fim interrompido termina na próxima vez. */
  afterDone?: boolean;
}

/** O que ele terminou: tudo o que a tela sabe no fim. */
export interface DayResult {
  items: AnswerItem[];
  guess: number;
  text: string;
  seconds: number;
  pays: FindPay[];
  spell?: { tries: SpellTry[]; orig: string };
}

/** FNV-1a do conteúdo inteiro do achado, em 7 letras. */
export function revOf(find: Find): string {
  const s = JSON.stringify(find);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(7, '0');
}

export const replyText = (r: Reply): string => (Array.isArray(r) ? JSON.stringify(r) : String(r));

export function replyOf(ask: FindAsk, s: string): Reply {
  if (ask.k === 'rodas') return Number(s);
  if (ask.k === 'ordem') {
    try {
      const v: unknown = JSON.parse(s);
      return Array.isArray(v) ? v.map(String) : [];
    } catch {
      return [];
    }
  }
  return s;
}

const summary = (ask: FindAsk, from: From): AchadoDay['steps'][number] => ({ q: ask.k === 'lacuna' ? ask.text : ask.ask, skill: ask.skill, d: ask.d, from });
/** As perguntas em uma linha cada (o painel do pai lê estas). */
export const stepsSummary = (steps: Step[]): AchadoDay['steps'] => steps.map((s) => summary(s.ask, s.from));

export function planOf(find: Find, steps: Step[]): PlanStep[] {
  return steps.map((s, i) => {
    const beat = find.beats[i];
    const v = Array.isArray(beat?.ask) ? beat.ask.indexOf(s.ask) : -1;
    return v >= 0 ? { from: s.from, v, options: s.options } : { from: s.from, ask: JSON.stringify(s.ask), options: s.options };
  });
}

const sameSet = (a: string[], b: string[]): boolean => a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');

/**
 * Remonta o dia guardado. Pergunta que mudou depois (conteúdo corrigido) ou que não dá para ler sai do
 * dia novo (`fresh`), na mesma posição: o dia nunca trava por causa de uma correção.
 */
export function stepsFromPlan(find: Find, plan: PlanStep[], fresh: Step[]): Step[] {
  return fresh.map((f, i) => {
    const p = plan[i];
    const beat = find.beats[i];
    if (!p || !beat) return f;
    let ask: FindAsk | undefined;
    if (typeof p.v === 'number' && Array.isArray(beat.ask)) ask = beat.ask[p.v];
    else if (typeof p.ask === 'string') {
      try {
        ask = JSON.parse(p.ask) as FindAsk;
      } catch {
        ask = undefined;
      }
    }
    if (!ask) return f;
    const right = ask.k === 'escolha' ? ask.right.text : ask.k === 'lacuna' ? ask.right : null;
    const want = ask.k === 'rodas' ? [] : ask.k === 'ordem' ? ask.items.map((x) => x.text) : [right!, ...ask.wrong.map((w) => w.text)];
    if (!sameSet(p.options, want)) return f;
    return { ask, fact: beat.fact, options: p.options, from: p.from };
  });
}

export function newDay(userId: string, date: string, find: Find, steps: Step[], visit = 0, angle?: string): AchadoDay {
  return {
    kind: 'achado', v: 1, userId, date, find: find.id, name: find.name, rev: revOf(find),
    ...(visit ? { visit } : {}), ...(angle ? { angle } : {}),
    plan: planOf(find, steps),
    steps: stepsSummary(steps),
    items: [], completed: false, status: 'ready',
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x);

/** Lê o que veio do banco ou do aparelho. Documento da prova antiga não é Achado. */
export function readDay(raw: unknown): AchadoDay | null {
  if (!isObj(raw) || raw.kind !== 'achado' || typeof raw.find !== 'string' || typeof raw.date !== 'string') return null;
  const plan = Array.isArray(raw.plan) ? raw.plan.filter(isObj).map((p): PlanStep => ({
    from: p.from === 'volta' || p.from === 'sonda' ? p.from : 'achado',
    ...(typeof p.v === 'number' ? { v: p.v } : {}),
    ...(typeof p.ask === 'string' ? { ask: p.ask } : {}),
    options: Array.isArray(p.options) ? p.options.map(String) : [],
  })) : [];
  const miss = isObj(raw.miss) && typeof raw.miss.at === 'number' && typeof raw.miss.reply === 'string'
    ? { at: raw.miss.at, reply: raw.miss.reply, ms: Number(raw.miss.ms) || 0 } : undefined;
  const num = (k: string): number | undefined => (typeof raw[k] === 'number' ? raw[k] as number : undefined);
  const str = (k: string): string | undefined => (typeof raw[k] === 'string' ? raw[k] as string : undefined);
  const completed = raw.completed === true;
  return {
    kind: 'achado', v: 1,
    userId: String(raw.userId ?? ''), date: raw.date, find: raw.find, rev: String(raw.rev ?? ''),
    plan,
    steps: Array.isArray(raw.steps) ? raw.steps.filter(isObj).map((s) => ({ q: String(s.q ?? ''), skill: String(s.skill ?? ''), d: Number(s.d) || 0, from: (s.from === 'volta' || s.from === 'sonda' ? s.from : 'achado') as From })) : [],
    items: Array.isArray(raw.items) ? raw.items.filter(isObj) as unknown as AnswerItem[] : [],
    completed, status: completed ? 'completed' : 'ready',
    ...(typeof raw.guess === 'number' ? { guess: raw.guess } : {}),
    ...(str('name') !== undefined ? { name: str('name') } : {}),
    ...(num('visit') ? { visit: num('visit') } : {}),
    ...(str('angle') ? { angle: str('angle') } : {}),
    ...(miss ? { miss } : {}),
    ...(num('resumes') !== undefined ? { resumes: num('resumes') } : {}),
    ...(num('score') !== undefined ? { score: num('score') } : {}),
    ...(num('totalQuestions') !== undefined ? { totalQuestions: num('totalQuestions') } : {}),
    ...(num('xpEarned') !== undefined ? { xpEarned: num('xpEarned') } : {}),
    ...(num('goldEarned') !== undefined ? { goldEarned: num('goldEarned') } : {}),
    ...(str('reflection') !== undefined ? { reflection: str('reflection') } : {}),
    ...(num('reflectionWords') !== undefined ? { reflectionWords: num('reflectionWords') } : {}),
    ...(str('plaqueAsk') !== undefined ? { plaqueAsk: str('plaqueAsk') } : {}),
    ...(num('seconds') !== undefined ? { seconds: num('seconds') } : {}),
    ...(raw.afterDone === true ? { afterDone: true } : {}),
  };
}

/** De onde ele volta: a próxima pergunta, ou a placa quando as oito já saíram. */
export interface Resume {
  at: number;
  guess: number;
  items: AnswerItem[];
  /** Primeira resposta da pergunta em que parou, se ele já tinha errado ali. */
  miss?: { reply: string; ms: number };
  /** Segundos jogados até a última gravação: o tempo do dia soma as idas. */
  seconds: number;
}

export function resumeOf(day: AchadoDay | null, total: number): Resume | null {
  if (!day || day.completed || day.guess === undefined) return null;
  const at = Math.min(day.items.length, total);
  return { at, guess: day.guess, items: day.items, seconds: day.seconds ?? 0, ...(day.miss && day.miss.at === at ? { miss: { reply: day.miss.reply, ms: day.miss.ms } } : {}) };
}

/** As peças do museu: os dias de Achado que ele terminou. */
export function entriesOf(days: readonly AchadoDay[]): MuseumEntry[] {
  return days.filter((d) => d.completed).map((d) => ({ find: d.find, date: d.date, text: d.reflection ?? '', ...(d.visit ? { visit: d.visit } : {}) }));
}

const wordCount = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;

/** O fim do dia, nos campos que a prova já usava (score, xpEarned, goldEarned, reflection). */
export function finishPatch(day: AchadoDay, r: DayResult, plaqueAsk: string): Partial<AchadoDay> {
  const gold = r.pays.reduce((a, p) => a + p.gold, 0);
  const xp = r.pays.reduce((a, p) => a + p.xp, 0);
  return {
    completed: true, status: 'completed',
    items: r.items, guess: r.guess,
    score: r.items.filter((x) => x.ok).length,
    totalQuestions: day.plan.length || r.items.length,
    xpEarned: xp, goldEarned: gold,
    reflection: r.text, reflectionWords: wordCount(r.text), plaqueAsk,
    ...(r.spell?.tries.length ? {
      reflectionOrig: r.spell.orig,
      spelling: r.spell.tries.map((t) => ({ de: t.gap.de, para: t.gap.para, ok: t.ok, ...(t.second ? { second: true } : {}) })),
    } : {}),
    seconds: r.seconds,
  };
}

/**
 * As respostas para o registro único, cada uma dizendo de onde veio: achado[+visita]#passo:origem@versão. As
 * palavras da placa vão junto (achado#placa:escrita), para o nível de "como se escreve"; não entram no placar.
 */
export function logItems(day: Pick<AchadoDay, 'find' | 'rev' | 'plan' | 'visit'>, items: AnswerItem[], spell: readonly SpellTry[] = []): AnswerItem[] {
  const at = `${day.find}${day.visit ? `+${day.visit}` : ''}`;
  return [
    ...items.map((x, i) => ({ ...x, ref: `${at}#${i}:${day.plan[i]?.from ?? 'achado'}@${day.rev}` })),
    ...spellItems(spell).map((x) => ({ ...x, ref: `${at}#placa:escrita@${day.rev}` })),
  ];
}
