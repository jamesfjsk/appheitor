// Revisão da Ferraria: até 2 barras de assuntos antigos no fim, e o brilho das medalhas. Módulo puro, com teste.

import type { BaseDoc, ForgeItem, ForgeOld } from '../../types/english';
import { BARS, MIX, UNIT_ORDER } from '../../config/englishUnits';
import { addDays } from '../../utils/clock';
import { hardCount } from './forgeLadder';
import { currentUnit, good, unitAfterForge, type UnitRecord } from './units';

export type ReviewEntry = NonNullable<BaseDoc['reviewQueue']>[number];
type Units = Record<string, UnitRecord>;
type Book = Pick<BaseDoc, 'unit' | 'units' | 'reviewQueue'>;

/** Cada assunto selado volta de 7 em 7 dias. */
export const WEEK = 7;
/** O que ele ganhou no primeiro dia volta antes, para confirmar. */
export const QUICK_BACK = 3;
export const OLD_BARS = 2;
/** O assunto que passou sem selo ganha a medalha quando acerta a barra de revisão em 3 dias. */
export const LATE_SEAL_HITS = 3;
const MAX_QUEUE = 30;
const NEXT: Record<ReviewEntry['box'], ReviewEntry['box'] | null> = { 1: 3, 3: 7, 7: null };

export type MedalState = 'won' | 'dull' | 'now' | 'todo';
export interface Medal {
  unit: string;
  state: MedalState;
  /** Só na atual: dias bons, de 2. */
  days: number;
}

/** As 20 medalhas, na ordem dos assuntos. Sem brilho = errou na revisão, ou o assunto passou sem selo. */
export function medalsOf(base: Book | null | undefined, today = ''): Medal[] {
  const unit = currentUnit(base, today);
  return UNIT_ORDER.map((id) => {
    const row = base?.units?.[id];
    if (row?.sealedOn) return { unit: id, state: row.dull ? 'dull' : 'won', days: 2 };
    if (id === unit.id) return { unit: id, state: 'now', days: Math.min(2, new Set(unit.forges.filter(good).map((f) => f.date)).size) };
    return { unit: id, state: row?.review ? 'dull' : 'todo', days: 0 };
  });
}

/** Assuntos que pedem revisão hoje: primeiro os sem brilho, depois os que não aparecem há mais tempo. */
export function unitsDue(units: Units | undefined, current: string, today: string): string[] {
  const seen = (id: string): string => units?.[id]?.last ?? units?.[id]?.sealedOn ?? '';
  const faded = (id: string): boolean => Boolean(units?.[id]?.dull || (units?.[id]?.review && !units[id]?.sealedOn));
  return UNIT_ORDER
    .filter((id) => id !== current && units?.[id] && (units[id]?.sealedOn || units[id]?.review))
    .filter((id) => (faded(id) ? seen(id) < today : today >= addDays(seen(id), units?.[id]?.quick && !units[id]?.last ? QUICK_BACK : WEEK)))
    .sort((a, b) => Number(faded(b)) - Number(faded(a)) || seen(a).localeCompare(seen(b)));
}

/** Depois do último assunto: os 6 de hoje. Primeiro os sem brilho, depois os que não aparecem há mais tempo. */
export function mixUnits(units: Units | undefined, today: string): string[] {
  const seen = (id: string): string => units?.[id]?.last ?? units?.[id]?.sealedOn ?? '';
  const faded = (id: string): boolean => Boolean(units?.[id]?.dull || !units?.[id]?.sealedOn) && seen(id) < today;
  return [...UNIT_ORDER].sort((a, b) => Number(faded(b)) - Number(faded(a)) || seen(a).localeCompare(seen(b))).slice(0, BARS);
}

/** O assunto que manda no Recado e na Carta de hoje. Na mistura, o mais esquecido. */
export function studyUnit(base: Book | null | undefined, today: string): string {
  const open = currentUnit(base, today).id;
  return open === MIX ? mixUnits(base?.units, today)[0]! : open;
}

/** Uma barra de medalha e uma que ele errou (volta em 1, 3 e 7 dias). Faltando uma, a outra ocupa a vaga. */
export function oldBarsFor(base: Book | null | undefined, today: string, make: (unit: string) => ForgeItem): ForgeItem[] {
  const open = currentUnit(base, today).id;
  // na mistura, as 6 barras do dia já são de medalha
  const medals = open === MIX ? [] : unitsDue(base?.units, open, today);
  const missed = (base?.reviewQueue ?? []).filter((r) => r.due <= today && r.unit).sort((a, b) => a.due.localeCompare(b.due));
  const out: ForgeItem[] = [];
  const used = new Set<string>();
  const put = (old: ForgeOld, item: ForgeItem): void => {
    if (out.length >= OLD_BARS || used.has(old.unit)) return;
    used.add(old.unit);
    out.push({ ...item, old });
  };
  for (let i = 0; out.length < OLD_BARS && i < Math.max(medals.length, missed.length); i++) {
    const unit = medals[i];
    const row = missed[i];
    if (unit) put({ unit }, make(unit));
    if (row) put({ unit: row.unit as string, key: row.key }, row.item);
  }
  return out;
}

/** O mesmo item, sem a marca de revisão e sem depender da ordem das opções. */
export function itemKey(unit: string, item: ForgeItem): string {
  if (item.kind === 'scramble') return `${unit}|${item.answer}`;
  if (item.kind === 'typed') return `${unit}|${item.sentence}|escreve`;
  return `${unit}|${item.sentence}|${[...item.options].sort().join('/')}`;
}

export interface BarResult {
  unit: string;
  item: ForgeItem;
  /** Certo de primeira. */
  ok: boolean;
}

/** Errou: volta amanhã. Acertou a que voltou: some por mais tempo, até sair da fila. */
export function queueAfter(queue: ReviewEntry[] | undefined, bars: BarResult[], today: string): ReviewEntry[] {
  let next = [...(queue ?? [])];
  for (const { unit, item, ok } of bars) {
    const key = item.old?.key ?? itemKey(unit, item);
    const was = next.find((r) => r.key === key);
    const medalBar = Boolean(item.from || (item.old && !item.old.key));
    // a barra de medalha não entra na fila: a medalha sem brilho já volta no dia seguinte
    if (!was && (ok || medalBar)) continue;
    const box = ok && was ? NEXT[was.box] : 1;
    next = next.filter((r) => r.key !== key);
    if (box) next.push({ key, unit, box, due: addDays(today, box), item: plain(item) });
  }
  return next.slice(-MAX_QUEUE);
}

const plain = (item: ForgeItem): ForgeItem => {
  const copy = { ...item };
  delete copy.old;
  delete copy.from;
  return copy;
};

export interface MedalChange {
  unit: string;
  to: 'won' | 'dull';
}

/** O que as barras antigas fazem com as medalhas. Duas do mesmo assunto: só brilha se acertou as duas. */
export function medalsAfter(units: Units | undefined, bars: BarResult[], today: string): { units: Units; changes: MedalChange[]; sealed: string[] } {
  const next: Units = { ...(units ?? {}) };
  const changes: MedalChange[] = [];
  const sealed: string[] = [];
  const old = bars.filter((b) => b.item.old || b.item.from);
  for (const unit of new Set(old.map((b) => b.unit))) {
    const row = next[unit];
    if (!row || row.last === today) continue;
    const ok = old.filter((b) => b.unit === unit).every((b) => b.ok);
    if (row.sealedOn) {
      const keep: UnitRecord = { ...row, last: today };
      delete keep.dull;
      next[unit] = ok ? keep : { ...keep, dull: true };
      if (ok === Boolean(row.dull)) changes.push({ unit, to: ok ? 'won' : 'dull' });
    } else if (row.review) {
      const hits = (row.hits ?? 0) + (ok ? 1 : 0);
      if (hits >= LATE_SEAL_HITS) {
        next[unit] = { sealedOn: today, last: today };
        sealed.push(unit);
      } else next[unit] = { ...row, last: today, ...(hits ? { hits } : {}) };
    }
  }
  return { units: next, changes, sealed };
}

/** O erro do Recado vira "Qual está certa?". */
export function noteMistakeBar(wrong: string, fix: string): ForgeItem {
  return {
    kind: 'gap',
    sentence: 'Qual está certa?',
    options: [fix, wrong],
    answer: 0,
    rule: 'A frase certa é a do molde.',
  };
}

export interface ForgeClosed {
  unit: NonNullable<BaseDoc['unit']>;
  units: Units;
  reviewQueue: ReviewEntry[];
  /** Selos ganhos agora (quase sempre um só). */
  seals: string[];
  changes: MedalChange[];
}

/**
 * Fecha a Ferraria: as 6 barras do assunto contam para o selo, as antigas mexem no brilho, e as erradas entram na fila.
 * Se o plano foi montado antes de ele trocar de assunto, a Ferraria não conta para o assunto novo.
 */
export function closeForge(base: Book, input: { date: string; unitId?: string; items: ForgeItem[]; perItem: number[]; first: number; max: number }): ForgeClosed {
  const open = currentUnit(base, input.date);
  const from = input.unitId || open.id;
  const bars: BarResult[] = input.items.map((item, i) => ({ unit: item.old?.unit ?? item.from ?? from, item, ok: input.perItem[i] === 1 }));
  const reviewed = medalsAfter(base.units, bars, input.date);
  const step = from === open.id
    ? unitAfterForge({ unit: open, units: reviewed.units }, { date: input.date, first: input.first, max: input.max, hard: hardCount(input.items) })
    : { book: { unit: open, units: reviewed.units }, sealed: false };
  return {
    unit: step.book.unit,
    units: step.book.units,
    reviewQueue: queueAfter(base.reviewQueue, bars, input.date),
    seals: [...(step.sealed && !base.units?.[open.id]?.sealedOn ? [open.id] : []), ...reviewed.sealed],
    changes: reviewed.changes,
  };
}
