// ========================================
// Casos do Inspetor da Vila (docs/LABORATORIO.md). Módulo puro: sem Firebase, sem React.
// O pai avalia duas coisas: o tamanho do problema e a força da explicação. A explicação vale mais.
// O gold não sai por caso: junta num envelope que abre no sábado, como um salário.
// ========================================

import {
  BONUS_CAP, CLUE_ORDER, EXPLAIN_GOLD, IMPACT_GOLD, INSPECTOR_RANKS, KIND, LAB_ART, ROUNDS, ROUND_GOLD, SALARY_CASES, SHIPPED_GOLD, SHORTCUT_EXTRA,
  type CaseKind, type ClueId, type InspectorRank, type RankDef, type RepeatId, type RoundDef,
} from '../../config/inspetor';
import { addDays, weekdayOf } from '../../utils/clock';
import { claimKey } from './claims';

/** enviado → pergunta (o pai quer saber mais) → aprovado → entrou; ou guardado (visto, mas não vai mudar). */
export type CaseStatus = 'enviado' | 'pergunta' | 'aprovado' | 'entrou' | 'guardado';
export type Grade = 1 | 2 | 3;

export interface CaseWhere {
  /** Nome do lugar na língua do jogo ("O Túnel"). */
  place: string;
  /** Ponto marcado pela lupa, de 0 a 1. */
  x: number;
  y: number;
  /** Caminho da foto no Storage. */
  shot?: string;
  version: string;
  screen: string;
  /** Erros do sistema vistos antes da foto: ajuda quem for consertar. */
  errors?: string[];
}

export interface CaseReview {
  impact: Grade;
  explain: Grade;
  gold: number;
  /** O extra da ronda, quando este caso foi a ronda da semana. */
  round?: number;
  note?: string;
  at: string;
  /** Sábado em que o envelope com este extra abre. */
  payday: string;
}

export interface VillageCase {
  id: string;
  userId: string;
  kind: CaseKind;
  clues: Partial<Record<ClueId, string>>;
  repeats?: RepeatId;
  where?: CaseWhere;
  /** Ronda da semana, quando nasceu de uma. */
  round?: string;
  status: CaseStatus;
  createdOn: string;
  /** Dia em que ele respondeu, quando foi o pai que abriu o caso. */
  sentOn?: string;
  createdAt: string;
  by: 'child' | 'admin';
  review?: CaseReview;
  /** Conversa curta sobre o caso: o pai pergunta, ele responde. */
  talk?: Array<{ q: string; a?: string }>;
  shipped?: { on: string; note?: string; gold: number; payday: string };
  /** Motivo de guardar sem mudar. */
  kept?: string;
}

export const MIN_CLUE = 8;

export interface CaseDraft {
  kind: CaseKind;
  clues: Partial<Record<ClueId, string>>;
  repeats?: RepeatId;
  round?: string;
}

/** As perguntas do caso: as da missão quando veio da ronda, senão as do tipo. */
export const asksOf = (c: { kind: CaseKind; round?: string }): Partial<Record<ClueId, string>> => ROUNDS.find((r) => r.id === c.round)?.clues ?? KIND[c.kind].ask;
export const cluesOf = (c: { kind: CaseKind; round?: string }): ClueId[] => CLUE_ORDER.filter((k) => asksOf(c)[k]);

const letters = (s: string | undefined): number => (s ?? '').replace(/[^\p{L}\p{N}]/gu, '').length;
/** Uma pista conta quando diz algo: "aaa" e "sei la" não contam. */
export function clueCounts(text: string | undefined): boolean {
  const t = (text ?? '').trim().toLowerCase();
  return letters(t) >= MIN_CLUE && new Set(t.replace(/\s/g, '')).size >= 4 && !/^(nao|não|n) sei( n[aã]o)?\.?$/.test(t);
}

export const draftReady = (d: CaseDraft): boolean => clueCounts(d.clues.viu);

/** Força do caso enquanto ele monta: 1 contou, 2 dá para repetir, 3 explicou a causa ou a solução. */
export function strength(d: Pick<CaseDraft, 'kind' | 'clues' | 'repeats'>): 0 | Grade {
  if (!clueCounts(d.clues.viu)) return 0;
  const has = (c: ClueId): boolean => clueCounts(d.clues[c]);
  const context = has('devia') || has('passos');
  if ((has('porque') || has('conserto')) && context) return 3;
  return context || has('porque') || has('conserto') ? 2 : 1;
}

export function caseGold(kind: CaseKind, impact: Grade, explain: Grade): number {
  return IMPACT_GOLD[impact] + EXPLAIN_GOLD[explain] + (kind === 'atalho' ? SHORTCUT_EXTRA : 0);
}

// ---------- envelope ----------

/** A semana do Inspetor vai de sábado a sexta e leva o nome do sábado em que é paga. */
export function paydayFor(date: string): string {
  const gap = (6 - weekdayOf(date) + 7) % 7;
  return addDays(date, gap === 0 ? 7 : gap);
}

/** Vale o dia em que ele mandou, não o dia em que o pai olhou. */
export const weekOf = (c: Pick<VillageCase, 'createdOn' | 'sentOn'>): string => paydayFor(c.sentOn ?? c.createdOn);
const approved = (c: VillageCase): boolean => Boolean(c.review) && (c.status === 'aprovado' || c.status === 'entrou');
export const approvedIn = (list: readonly VillageCase[], week: string): number => list.filter((c) => approved(c) && weekOf(c) === week).length;

export interface Envelope {
  salary: number;
  bonus: number;
  /** Extra da ronda da semana, fora do teto. */
  round?: number;
  /** Semanas cujo salário já entrou neste envelope. */
  weeks?: string[];
  cases: string[];
  rank: InspectorRank;
}
export type Envelopes = Record<string, Envelope>;

/** Junta o extra de um caso no envelope, até o teto. Devolve quanto coube. */
export function addToEnvelope(all: Envelopes, payday: string, gold: number, caseId: string, rank: InspectorRank): { next: Envelopes; added: number } {
  const env = all[payday] ?? { salary: 0, bonus: 0, cases: [], rank };
  const added = Math.max(0, Math.min(gold, BONUS_CAP - env.bonus));
  return { next: { ...all, [payday]: { ...env, bonus: env.bonus + added, cases: env.cases.includes(caseId) ? env.cases : [...env.cases, caseId] } }, added };
}

export interface Settled { next: Envelopes; payday: string; added: number; round: number; salary: number }
/**
 * O que a aprovação de um caso põe no envelope. `list` já traz o caso aprovado.
 * Vai para o envelope da semana em que ele mandou; se esse já foi aberto, para o próximo sábado: o atraso do pai não tira gold dele.
 */
export function settleCase(all: Envelopes, c: VillageCase, list: readonly VillageCase[], gold: number, rank: InspectorRank, opened: boolean, today: string): Settled {
  const week = weekOf(c);
  const payday = opened ? paydayFor(today) : week;
  const { next, added } = addToEnvelope(all, payday, gold, c.id, rank);
  const round = c.round && c.round === roundOf(c.sentOn ?? c.createdOn).id && !list.some((x) => x.id !== c.id && x.round === c.round && approved(x) && weekOf(x) === week) ? ROUND_GOLD : 0;
  const paid = Object.values(all).some((e) => e.weeks?.includes(week));
  const salary = !paid && approvedIn(list, week) >= SALARY_CASES ? rankDef(rank).salary : 0;
  const env = next[payday]!;
  next[payday] = {
    ...env, salary: env.salary + salary,
    ...(round ? { round: (env.round ?? 0) + round } : {}),
    ...(salary ? { weeks: [...(env.weeks ?? []), week], rank } : {}),
  };
  return { next, payday, added, round, salary };
}

export const envelopeGold = (e: Envelope): number => e.salary + e.bonus + (e.round ?? 0);
/** Todo o gold que um caso já rendeu. */
export const goldOf = (c: VillageCase): number => (c.review?.gold ?? 0) + (c.review?.round ?? 0) + (c.shipped?.gold ?? 0);
export interface GoldPart { id: 'problema' | 'explicacao' | 'atalho' | 'ronda' | 'jogo'; gold: number; grade?: Grade }
/** De onde veio o gold de um caso, linha por linha. `capped`: o limite da semana segurou uma parte. */
export function partsOf(c: VillageCase): { parts: GoldPart[]; total: number; capped: boolean } {
  const r = c.review;
  const parts: GoldPart[] = r ? [
    { id: 'problema', gold: IMPACT_GOLD[r.impact], grade: r.impact },
    { id: 'explicacao', gold: EXPLAIN_GOLD[r.explain], grade: r.explain },
  ] : [];
  if (r && c.kind === 'atalho') parts.push({ id: 'atalho', gold: SHORTCUT_EXTRA });
  if (r?.round) parts.push({ id: 'ronda', gold: r.round });
  if (c.shipped) parts.push({ id: 'jogo', gold: SHIPPED_GOLD });
  const total = goldOf(c);
  return { parts, total, capped: parts.reduce((s, p) => s + p.gold, 0) > total };
}
/** Quanto cada caso pôs no envelope, na ordem em que entrou. A soma é sempre o extra pago, mesmo com o teto ou com um caso apagado. */
export function gainsOf(env: Envelope, cases: readonly VillageCase[]): number[] {
  let left = env.bonus;
  return env.cases.map((id, i) => {
    const gold = i === env.cases.length - 1 ? left : Math.min(left, cases.find((c) => c.id === id)?.review?.gold ?? Math.floor(left / (env.cases.length - i)));
    left -= gold;
    return gold;
  });
}
export const salaryTxId = (uid: string, payday: string): string => `salario_${uid}_${payday}`;

/** Envelopes que já podem abrir, do mais antigo para o mais novo. */
export function readyEnvelopes(all: Envelopes, opened: readonly string[], today: string): string[] {
  return Object.keys(all).filter((d) => d <= today && !opened.includes(d)).sort();
}

// ---------- títulos ----------

export const rankDef = (id: InspectorRank): RankDef => INSPECTOR_RANKS.find((r) => r.id === id) ?? INSPECTOR_RANKS[0]!;

export interface InspectorCount { approved: number; explained: number; shipped: number }

export function countCases(list: VillageCase[]): InspectorCount {
  const ok = list.filter((c) => c.review && (c.status === 'aprovado' || c.status === 'entrou'));
  return { approved: ok.length, explained: ok.filter((c) => c.review!.explain === 3).length, shipped: ok.filter((c) => c.status === 'entrou').length };
}

const reaches = (r: RankDef, n: InspectorCount): boolean => n.approved >= r.need.approved && n.explained >= r.need.explained && n.shipped >= r.need.shipped;

/** O título nunca desce. */
export function inspectorRank(n: InspectorCount, prev: InspectorRank = 'observador'): InspectorRank {
  let at = 0;
  INSPECTOR_RANKS.forEach((r, i) => { if (reaches(r, n)) at = i; });
  return INSPECTOR_RANKS[Math.max(at, INSPECTOR_RANKS.findIndex((r) => r.id === prev))]!.id;
}

export function nextInspectorRank(id: InspectorRank): RankDef | null {
  return INSPECTOR_RANKS[INSPECTOR_RANKS.findIndex((r) => r.id === id) + 1] ?? null;
}

// ---------- ronda ----------

/** A ronda muda toda semana e só repete depois de passar por todas. */
export function roundOf(date: string): RoundDef {
  // 3/1/1970 foi sábado: conta os sábados desde então
  return ROUNDS[Math.round((Date.parse(`${paydayFor(date)}T00:00:00Z`) / 864e5 - 2) / 7) % ROUNDS.length]!;
}

/** Caso guardado pelo pai não fecha a ronda: ele pode procurar outro na mesma semana. */
export const roundDone = (list: VillageCase[], date: string): boolean =>
  list.some((c) => c.round === roundOf(date).id && c.status !== 'guardado' && weekOf(c) === paydayFor(date));

// ---------- o que espera por ele ----------

/** Chaves que a própria criança grava em village.claimed: o que ela já assinou, viu e abriu. */
export const contractKey = claimKey('inspetor', 'contrato');
export const lensKey = claimKey('inspetor', 'lupa');
export const rankSeenKey = (r: InspectorRank): string => claimKey('inspetor', 'titulo', r);
export const envelopeKey = (payday: string): string => claimKey('inspetor', 'envelope', payday);
/** O bilhete da ronda desta semana já está com a lupa dele. */
export const roundKey = (date: string): string => claimKey('inspetor', 'ronda', paydayFor(date));
export const shippedSeenKey = (id: string): string => claimKey('inspetor', 'entrou', id);
export const openedEnvelopes = (claimed: Record<string, string>): string[] =>
  Object.keys(claimed).filter((k) => k.startsWith(envelopeKey(''))).map((k) => k.slice(envelopeKey('').length));

/** O objeto que chama em cima do Laboratório, na Vila: um só, o mais importante agora. */
export function labCall(job: { rank: InspectorRank; envelopes: Envelopes } | null, cases: readonly VillageCase[], claimed: Record<string, string>, today: string): string | null {
  if (!job) return null;
  if (!claimed[contractKey] && !cases.some((c) => c.by === 'child')) return `${LAB_ART}contrato.png`;
  if (readyEnvelopes(job.envelopes, openedEnvelopes(claimed), today).length) return `${LAB_ART}envelope.png`;
  if (cases.some((c) => c.status === 'entrou' && !claimed[shippedSeenKey(c.id)])) return `${LAB_ART}entrou.png`;
  if (job.rank !== 'observador' && !claimed[rankSeenKey(job.rank)]) return rankDef(job.rank).badge;
  return cases.some((c) => c.status === 'pergunta') ? '/assets/ui/hud/btn-conversa.png' : null;
}

// ---------- para quem conserta ----------

/** Os casos aprovados e ainda abertos, em texto, para virar lista de trabalho. */
export function casesToWork(list: VillageCase[]): string {
  return list
    .filter((c) => c.status === 'aprovado')
    .sort((a, b) => (b.review?.impact ?? 0) - (a.review?.impact ?? 0) || (a.createdAt < b.createdAt ? -1 : 1))
    .map((c) => [
      `## ${KIND[c.kind].label} em ${c.where?.place ?? 'lugar não marcado'} (${c.createdOn}, tamanho ${c.review?.impact ?? '?'})`,
      ...cluesOf(c).filter((k) => c.clues[k]).map((k) => `- ${asksOf(c)[k]} ${c.clues[k]}`),
      ...(c.repeats ? [`- Acontece: ${c.repeats}`] : []),
      ...(c.talk ?? []).filter((t) => t.a).map((t) => `- Pai: ${t.q} Ele: ${t.a}`),
      ...(c.review?.note ? [`- Nota do pai: ${c.review.note}`] : []),
      ...(c.where ? [`- Versão ${c.where.version}, tela ${c.where.screen}, ponto ${Math.round(c.where.x * 100)}% x ${Math.round(c.where.y * 100)}%${c.where.shot ? `, foto ${c.where.shot}` : ''}`] : []),
      ...(c.where?.errors?.length ? [`- Erros: ${c.where.errors.join(' | ')}`] : []),
    ].join('\n'))
    .join('\n\n');
}
