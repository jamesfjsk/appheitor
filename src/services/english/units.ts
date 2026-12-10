// Estado da unidade (§9.2). Sem o campo, a primeira Ferraria começa na U1.

import { BARS, HARD_FOR_QUICK, MIX, nextUnitId, UNIT_ORDER, type EnglishUnit } from '../../config/englishUnits';
import type { ForgeStep, NoteContent } from '../../types/english';

export interface ForgeMark {
  date: string;
  first: number;
  max: number;
}

export interface ActiveUnit {
  id: string;
  startedOn: string;
  forges: ForgeMark[];
}

export interface UnitRecord {
  sealedOn?: string;
  review?: true;
  /** Errou na revisão: a medalha perde o brilho até ele acertar. */
  dull?: true;
  /** Dia da última revisão. */
  last?: string;
  /** Acertos na revisão de um assunto que passou sem selo. */
  hits?: number;
  /** Ganhou no primeiro dia, com tudo certo: a primeira revisão vem em 3 dias, e o assunto seguinte começa mais alto. */
  quick?: true;
}

export interface UnitBook {
  unit: ActiveUnit;
  units: Record<string, UnitRecord>;
}

export function currentUnit(base: { unit?: ActiveUnit | null; units?: Record<string, UnitRecord> } | null | undefined, today = ''): ActiveUnit {
  const unit = base?.unit;
  if (unit?.id === MIX) return { id: MIX, startedOn: unit.startedOn || today, forges: unit.forges ?? [] };
  if (unit && UNIT_ORDER.includes(unit.id as (typeof UNIT_ORDER)[number])) {
    // quando o banco só tinha 10 assuntos, o último ficava aberto para sempre mesmo depois da medalha
    let id: string = unit.id;
    while (id !== MIX && (base?.units?.[id]?.sealedOn || base?.units?.[id]?.review)) id = nextUnitId(id);
    if (id !== unit.id) return { id, startedOn: today, forges: [] };
    return { id, startedOn: unit.startedOn || today, forges: unit.forges ?? [] };
  }
  return { id: 'u1', startedOn: today, forges: [] };
}

export function good(mark: ForgeMark): boolean {
  return mark.max >= 6 && mark.first >= 5;
}

/**
 * Dia dentro da unidade: 1 até ele fazer a primeira Ferraria dela, mesmo que falte uns dias.
 * Antes o dia do selo anterior já contava como dia 1, e o cartão da lição nunca abria (achado em 10/12/2026).
 */
export function dayInUnit(unit: ActiveUnit, today: string): number {
  return 1 + new Set(unit.forges.map((f) => f.date).filter((d) => !today || d < today)).size;
}

/** Onde a escada começa hoje. Quem ganhou o assunto anterior no primeiro dia começa montando; quem foi mal ontem, escolhendo entre 2. */
export function startStep(base: { unit?: ActiveUnit | null; units?: Record<string, UnitRecord> } | null | undefined, today: string): ForgeStep {
  const unit = currentUnit(base, today);
  if (unit.id === MIX) return 3;
  const last = unit.forges.filter((f) => f.date < today).slice(-1)[0];
  if (last) return last.first <= 2 ? 1 : 2;
  const before = UNIT_ORDER[UNIT_ORDER.indexOf(unit.id as (typeof UNIT_ORDER)[number]) - 1];
  return before && base?.units?.[before]?.quick ? 3 : 2;
}

/** A lição abre sozinha no primeiro dia do assunto e depois de um dia ruim. */
export function lessonFirst(unit: ActiveUnit, today: string): boolean {
  const last = unit.forges.filter((f) => f.date < today).slice(-1)[0];
  return unit.id !== MIX && (!last || last.first <= 2);
}

export interface ForgeClose {
  book: UnitBook;
  sealed: boolean;
  review: boolean;
}

/**
 * 2 Ferrarias com pelo menos 5 de 6, em dias diferentes, selam.
 * Tudo certo no primeiro dia, com pelo menos 4 barras de montar ou escrever, sela na hora: ele já sabia.
 * 6 Ferrarias sem selo deixam a unidade para rever e a próxima começa.
 */
export function unitAfterForge(book: UnitBook, input: { date: string; first: number; max: number; hard?: number }): ForgeClose {
  const forges = book.unit.forges.filter((f) => f.date !== input.date);
  forges.push({ date: input.date, first: input.first, max: input.max });
  forges.sort((a, b) => a.date.localeCompare(b.date));
  const goodDays = new Set(forges.filter(good).map((f) => f.date));
  const units = { ...book.units };
  // a mistura não termina: guarda só os últimos dias
  if (book.unit.id === MIX) return { sealed: false, review: false, book: { units, unit: { ...book.unit, forges: forges.slice(-3) } } };
  const quick = forges.length === 1 && input.max >= BARS && input.first >= input.max && (input.hard ?? 0) >= HARD_FOR_QUICK;
  if (quick || goodDays.size >= 2) {
    units[book.unit.id] = { sealedOn: input.date, ...(quick ? { quick: true } : {}) };
    const id = nextUnitId(book.unit.id);
    return {
      sealed: true,
      review: false,
      book: { units, unit: { id, startedOn: input.date, forges: [] } },
    };
  }
  if (forges.length >= 6) {
    units[book.unit.id] = { review: true };
    const id = nextUnitId(book.unit.id);
    return {
      sealed: false,
      review: true,
      book: { units, unit: { id, startedOn: input.date, forges: [] } },
    };
  }
  return {
    sealed: false,
    review: false,
    book: { units, unit: { ...book.unit, forges } },
  };
}

/** Palavra conhecida: vista em 3 contratos. As mais vistas vêm primeiro. */
export function knownLemmas(vocab: Record<string, { seen: number }> | null | undefined): string[] {
  return Object.entries(vocab ?? {})
    .filter(([, row]) => row.seen >= 3)
    .sort((a, b) => b[1].seen - a[1].seen || a[0].localeCompare(b[0]))
    .map(([lemma]) => lemma);
}

export function noteFromUnit(unit: EnglishUnit, which: number): NoteContent {
  const mold = unit.notes[which % unit.notes.length]!;
  const words = mold.model.replace(/[.,!?]/g, ' ').split(/\s+/).filter(Boolean);
  return {
    brief: mold.brief,
    // Os pregos acendem pelas palavras em inglês de cada ideia (antes vinham as palavras em português e nunca acendiam)
    mustInclude: mold.ideas.map((pt, i) => ({ pt, en: mold.keys[i] })),
    templates: [mold.mold],
    // No degrau "escrever" o quadro só mostra o banco: sem ele o Recado aparecia vazio (23/10/2026)
    wordBank: [...new Set(words)],
    model: mold.model,
    hint: '',
  };
}
