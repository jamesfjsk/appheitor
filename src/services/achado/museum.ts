// ========================================
// Museu do Achado do Dia: qual peça chega hoje e o que já está guardado. Módulo puro.
// ========================================

import type { Find, FindPlace } from '../../data/achados/types';

/** Uma peça que ele trouxe, com a placa que escreveu. */
export interface MuseumEntry {
  find: string;
  /** Dia da Vila (AAAA-MM-DD). */
  date: string;
  text: string;
  /** Que visita a este achado foi (0 = a primeira). */
  visit?: number;
}

/**
 * O achado de hoje. Primeiro os que ele nunca viu, do lugar que faz mais tempo que não aparece (os lugares se
 * revezam, e o de ontem nunca repete enquanto houver outro); vistos todos, volta o que faz mais tempo.
 * Mesmo dia e mesmo museu, sempre o mesmo achado.
 */
export function pickFind(finds: readonly Find[], entries: readonly MuseumEntry[], today: string): Find | null {
  const done = entries.find((e) => e.date === today);
  if (done) return finds.find((f) => f.id === done.find) ?? null;
  const past = entries.filter((e) => e.date < today).sort((a, b) => a.date.localeCompare(b.date));
  const last = new Map(past.map((e) => [e.find, e.date]));
  // a última vez que cada lugar apareceu ('' = nunca)
  const placeOf = new Map(finds.map((f) => [f.id, f.place]));
  const seenPlace = new Map<string, string>();
  for (const e of past) { const p = placeOf.get(e.find); if (p) seenPlace.set(p, e.date); }
  const rank = (f: Find): [string, string, number] => [last.get(f.id) ?? '', seenPlace.get(f.place) ?? '', finds.indexOf(f)];
  return [...finds].sort((a, b) => {
    const [da, pa, ia] = rank(a);
    const [db, pb, ib] = rank(b);
    return da.localeCompare(db) || pa.localeCompare(pb) || ia - ib;
  })[0] ?? null;
}

/**
 * A visita de hoje: a que ele jogou menos vezes antes de hoje (empate: a de número menor). Assim uma visita
 * escrita depois entra na próxima volta, em vez de esperar o ciclo dar a volta.
 */
export function nextVisit(find: Find, entries: readonly MuseumEntry[], today: string): number {
  const plays = Array.from({ length: visitsOf(find) }, () => 0);
  for (const e of entries) if (e.find === find.id && e.date < today) plays[(e.visit ?? 0) % plays.length]! += 1;
  return plays.indexOf(Math.min(...plays));
}

/**
 * O achado como ele chega nesta visita (0 = a primeira). As visitas seguintes trocam o mistério, as
 * perguntas e a placa e guardam a arte; depois da última, o ciclo recomeça. Sem a lista `visits`, para o
 * registro (`revOf`) o achado continua o mesmo texto de sempre.
 */
export function visitOf(find: Find, n: number): Find {
  const { visits, ...first } = find;
  const all = visits ?? [];
  const i = n % (all.length + 1);
  if (i === 0) return first;
  const v = all[i - 1]!;
  return { ...first, mystery: v.mystery, reveal: v.reveal, beats: v.beats, spots: v.spots ?? first.spots, plaque: v.plaque };
}

/** Quantas visitas diferentes o achado tem (a primeira conta). */
export const visitsOf = (find: Find): number => (find.visits?.length ?? 0) + 1;

/** O ângulo da visita, para o pai: a primeira não tem nome. */
export function angleOf(find: Find, n: number): string | undefined {
  const i = n % visitsOf(find);
  return i === 0 ? undefined : find.visits![i - 1]!.angle;
}

/** As peças de um lugar, da mais nova para a mais antiga, uma vez cada (vale a placa mais recente). */
export function roomOf(finds: readonly Find[], entries: readonly MuseumEntry[], place: FindPlace): Array<{ find: Find; entry: MuseumEntry }> {
  const out = new Map<string, { find: Find; entry: MuseumEntry }>();
  for (const entry of [...entries].sort((a, b) => b.date.localeCompare(a.date))) {
    const find = finds.find((f) => f.id === entry.find);
    if (find?.place === place && !out.has(find.id)) out.set(find.id, { find, entry });
  }
  return [...out.values()];
}

/** O que aparece nos nichos no fim do dia: uma de cada, a mais nova primeiro, sem a de hoje nem peça que saiu do jogo. */
export function shelfOf(finds: readonly Find[], entries: readonly MuseumEntry[], today: string): string[] {
  const ids = [...entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => e.find);
  return [...new Set(ids)].filter((id) => id !== today && finds.some((f) => f.id === id));
}

/** Lugares que já têm peça: são as portas abertas do saguão. */
export function openPlaces(finds: readonly Find[], entries: readonly MuseumEntry[]): FindPlace[] {
  return [...new Set(entries.flatMap((e) => finds.find((f) => f.id === e.find)?.place ?? []))];
}
