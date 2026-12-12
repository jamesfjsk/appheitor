// ========================================
// Quiz Diário: persistência em dailyQuizzes/{userId}_{date}
// O mesmo documento guarda a prova gerada e, depois, o resultado.
// ========================================

import { arrayUnion, collection, deleteField, doc, getDoc, getDocs, increment, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch } from 'firebase/firestore';
import { db } from '../config/firebase';
import { DailyQuiz, DailyQuizQuestion, DailyQuizSanitize, DailyQuizTheme } from '../types';
import { generateDailyQuiz } from './aiDailyQuiz';
import { DAILY_QUIZ_QUESTIONS } from '../config/rules';
import { DEFAULT_ECONOMY, DEFAULT_MODULES } from '../config/village';
import { getSettings } from './settingsService';
import type { EconomySettings, ModuleSettings } from '../types/village';
import { addDays } from '../utils/clock';
import { bumpChallenge } from './challengesService';
import { nextQuizStreak } from './village/stats';
import { perfectQuiz } from './quiz/provaRules';
import { answersStash, attemptsForBank, completeQuizWrite, progressStash, readAttempts, type QuizAbout, type QuizTiming } from './quiz/closeQuiz';
import type { BankAttempt } from './quiz/bankWrite';
import { generationBlock, guardHost, refuseMessage } from './generationGuard';
import { readPublishedVersion, requestVersionReload } from './appUpdate';
import { getAppVersion } from './observability';
import { quizBankDocs } from './quiz/bankWrite';
import { arrangeQuizOptions } from './quiz/optionOrder';
import { reviewCandidates, type BankRow } from './quiz/reviewFill';
import { avoidQuestionsFromRecent, type DedupeNeedle } from './quiz/dedupe';
import { challengeLine, type ChallengeItem } from './quiz/challengeLine';
import { pickTheme, rotationProfileFrom, type ThemeHistoryEntry } from './quiz/rotation';
import { letterLevelOf } from './english/letterLevel';
import { studyUnit } from './english/review';
import type { BaseDoc } from '../types/english';
import { unitById } from '../config/englishUnits';
import { readDay } from './achado/record';

export type { QuizAbout, QuizTiming };
export { payThenComplete, answersStash, shouldOpenReflection, completeQuizWrite } from './quiz/closeQuiz';

export const dailyQuizId = (userId: string, date: string) => `${userId}_${date}`;

function readSanitize(raw: unknown): DailyQuizSanitize | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const row = raw as {
    kept?: unknown;
    dropped?: unknown;
    perQuestion?: unknown;
    review?: unknown;
    batchLog?: unknown;
    fromOffline?: unknown;
    reviewFellBack?: unknown;
    duvidas?: unknown;
  };
  const dropped =
    row.dropped && typeof row.dropped === 'object'
      ? (row.dropped as Record<string, number>)
      : {};
  const perQuestion = Array.isArray(row.perQuestion)
    ? row.perQuestion.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const i = Number((item as { i?: unknown }).i);
        const codes = (item as { codes?: unknown }).codes;
        if (!Number.isInteger(i) || !Array.isArray(codes)) return [];
        return [{ i, codes: codes.filter((c): c is string => typeof c === 'string') }];
      })
    : undefined;
  const review = Array.isArray(row.review)
    ? row.review.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const n = Number((item as { n?: unknown }).n);
        const ok = (item as { ok?: unknown }).ok;
        if (!Number.isInteger(n) || typeof ok !== 'boolean') return [];
        const motivo = (item as { motivo?: unknown }).motivo;
        return [{ n, ok, motivo: typeof motivo === 'string' ? motivo : '' }];
      })
    : undefined;
  const batchLog = Array.isArray(row.batchLog) ? row.batchLog.filter((x): x is string => typeof x === 'string') : undefined;
  const duvidas = Array.isArray(row.duvidas)
    ? row.duvidas.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const n = Number((item as { n?: unknown }).n);
        const question = (item as { question?: unknown }).question;
        if (!Number.isInteger(n) || typeof question !== 'string') return [];
        const motivo = (item as { motivo?: unknown }).motivo;
        return [{ n, question, motivo: typeof motivo === 'string' ? motivo : '' }];
      })
    : undefined;
  return {
    kept: Number(row.kept) || 0,
    dropped,
    ...(perQuestion ? { perQuestion } : {}),
    ...(review && review.length ? { review } : {}),
    ...(batchLog && batchLog.length ? { batchLog } : {}),
    ...(typeof row.fromOffline === 'number' ? { fromOffline: row.fromOffline } : {}),
    ...(row.reviewFellBack === true ? { reviewFellBack: true } : {}),
    ...(duvidas ? { duvidas } : {}),
    ...(Array.isArray((raw as { rejected?: unknown }).rejected)
      ? {
          rejected: ((raw as { rejected: unknown[] }).rejected).flatMap((item) => {
            if (!item || typeof item !== 'object') return [];
            const n = Number((item as { n?: unknown }).n);
            const reasons = (item as { reasons?: unknown }).reasons;
            if (!Number.isInteger(n) || !Array.isArray(reasons)) return [];
            return [{ n, reasons: reasons.filter((c): c is string => typeof c === 'string') }];
          }),
        }
      : {}),
  };
}

function readTimings(raw: unknown): QuizTiming[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw.map((item) => {
    if (!item || typeof item !== 'object') return { msToAnswer: 0, msReadingExplain: 0 };
    const msToAnswer = Number((item as { msToAnswer?: unknown }).msToAnswer);
    const msReadingExplain = Number((item as { msReadingExplain?: unknown }).msReadingExplain);
    return {
      msToAnswer: Number.isFinite(msToAnswer) && msToAnswer > 0 ? msToAnswer : 0,
      msReadingExplain: Number.isFinite(msReadingExplain) && msReadingExplain > 0 ? msReadingExplain : 0,
    };
  });
}

function readTheme(raw: DailyQuizTheme | undefined): DailyQuizTheme {
  const theme = raw ?? { id: '', category: '', title: '', lesson: '', whyItMatters: '' };
  const { angleIndex, depth, ...rest } = theme;
  return {
    ...rest,
    ...(angleIndex === 0 || angleIndex === 1 || angleIndex === 2 ? { angleIndex } : {}),
    ...(depth === 1 || depth === 2 || depth === 3 ? { depth } : {}),
  };
}

export { addDays };

export type StoredDailyQuiz = DailyQuiz & {
  attempts?: BankAttempt[];
  generatedVersion?: string;
  /** Quantas vezes a prova voltou de uma recarregada, e em que pergunta. */
  resumes?: number;
  resumeLog?: { at: string; question: number }[];
};

async function generationVersion(userId: string): Promise<string> {
  const running = getAppVersion();
  const latest = await readPublishedVersion();
  const dev = Boolean(import.meta.env.DEV);
  const block = generationBlock({ running, latest, dev, uid: userId, hostname: guardHost() });
  if (block) {
    console.warn('prova: esta aba não gera', { running, latest, dev, uid: userId, block });
    if (block === 'version') requestVersionReload(latest, running);
    throw new Error(refuseMessage(block));
  }
  return running;
}

function fromDoc(id: string, data: Record<string, unknown>): StoredDailyQuiz | null {
  // A certa vinha quase sempre na A (a IA escreve primeiro): a ordem da tela é sorteada e equilibrada pela id
  const questions = arrangeQuizOptions(Array.isArray(data.questions) ? (data.questions as DailyQuizQuestion[]) : [], id);
  const theme = data.theme as DailyQuizTheme | undefined;
  const attempts = readAttempts(data.attempts);
  const achado = readDay(data);
  // documentos antigos (só resultado, sem prova) também são aceitos
  return {
    ...(achado ? { achado } : {}),
    id,
    userId: String(data.userId ?? ''),
    date: String(data.date ?? ''),
    status: data.completed === true ? 'completed' : 'ready',
    theme: readTheme(theme),
    questions,
    reflectionPrompt: typeof data.reflectionPrompt === 'string' ? data.reflectionPrompt : '',
    source: data.source === 'offline' ? 'offline' : 'ai',
    generatedAt: (data.generatedAt as Timestamp | undefined)?.toDate?.() ?? new Date(0),
    completed: data.completed === true,
    awaitingReflection: data.awaitingReflection === true && data.completed !== true,
    score: typeof data.score === 'number' ? data.score : undefined,
    totalQuestions: typeof data.totalQuestions === 'number' ? data.totalQuestions : undefined,
    xpEarned: typeof data.xpEarned === 'number' ? data.xpEarned : undefined,
    goldEarned: typeof data.goldEarned === 'number' ? data.goldEarned : undefined,
    answers: Array.isArray(data.answers) ? (data.answers as string[]) : undefined,
    reflection: typeof data.reflection === 'string' ? data.reflection : undefined,
    reflectionWords: typeof data.reflectionWords === 'number' ? data.reflectionWords : undefined,
    reflectionThemeHits: typeof data.reflectionThemeHits === 'number' ? data.reflectionThemeHits : undefined,
    reflectionNote: typeof data.reflectionNote === 'string' ? data.reflectionNote : undefined,
    timings: readTimings(data.timings),
    ...(attempts ? { attempts } : {}),
    ...(typeof data.generatedVersion === 'string' ? { generatedVersion: data.generatedVersion } : {}),
    ...(typeof data.resumes === 'number' ? { resumes: data.resumes } : {}),
    ...(Array.isArray(data.resumeLog)
      ? {
        resumeLog: (data.resumeLog as unknown[]).flatMap((row) => {
          const r = row as { at?: unknown; question?: unknown };
          return typeof r?.at === 'string' && typeof r?.question === 'number' ? [{ at: r.at, question: r.question }] : [];
        }),
      }
      : {}),
    completedAt: (data.completedAt as Timestamp | undefined)?.toDate?.(),
    sanitize: readSanitize(data.sanitize),
    ...(data.raw && typeof data.raw === 'object' ? { raw: data.raw } : {}),
  };
}

export async function getDailyQuiz(userId: string, date: string): Promise<StoredDailyQuiz | null> {
  const snap = await getDoc(doc(db, 'dailyQuizzes', dailyQuizId(userId, date)));
  return snap.exists() ? fromDoc(snap.id, snap.data()) : null;
}

export function subscribeDailyQuiz(userId: string, date: string, onChange: (quiz: StoredDailyQuiz | null) => void, onError?: (e: Error) => void): () => void {
  return onSnapshot(
    doc(db, 'dailyQuizzes', dailyQuizId(userId, date)),
    (snap) => onChange(snap.exists() ? fromDoc(snap.id, snap.data()) : null),
    (e) => onError?.(e)
  );
}

/** Últimos N dias (inclui hoje), do mais recente para o mais antigo. Sem índice: busca por id. */
export async function getRecentDailyQuizzes(userId: string, today: string, days = 30): Promise<StoredDailyQuiz[]> {
  const dates = Array.from({ length: days }, (_, i) => addDays(today, -i));
  const snaps = await Promise.all(dates.map((d) => getDoc(doc(db, 'dailyQuizzes', dailyQuizId(userId, d)))));
  return snaps.filter((s) => s.exists()).map((s) => fromDoc(s.id, s.data() as Record<string, unknown>)!);
}

const inFlight = new Map<string, Promise<StoredDailyQuiz>>();

/**
 * Garante que a prova do dia exista: se já foi gerada, devolve; senão gera e grava.
 * Chamadas simultâneas na mesma aba compartilham a mesma geração.
 */
export async function ensureDailyQuiz(userId: string, date: string, today: string, count = DAILY_QUIZ_QUESTIONS): Promise<StoredDailyQuiz> {
  const key = dailyQuizId(userId, date);
  const existing = await getDailyQuiz(userId, date);
  // dia de Achado do Dia: a prova nunca é gerada por cima (uma versão antiga do jogo aberta em outro aparelho)
  if (existing?.achado) return existing;
  if (existing && existing.questions.length > 0) return existing;
  if (existing?.completed) return existing; // registro antigo só de resultado: não regenerar

  const running = inFlight.get(key);
  if (running) return running;

  const task = (async () => {
    try {
      const version = await generationVersion(userId);
      return await buildAndSave(userId, date, today, count, version);
    } catch (e) {
      if (existing) return existing;
      throw e;
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, task);
  return task;
}

/** Descarta a prova (não concluída) e gera outra. */
export async function regenerateDailyQuiz(userId: string, date: string, today: string, count = DAILY_QUIZ_QUESTIONS): Promise<StoredDailyQuiz> {
  const existing = await getDailyQuiz(userId, date);
  if (existing?.completed) throw new Error('Prova já concluída, não dá para regenerar.');
  if (existing?.achado) throw new Error('Este dia é Achado do Dia: não há prova para gerar.');
  const version = await generationVersion(userId);
  return buildAndSave(userId, date, today, count, version);
}

/** quizBank dele dos últimos 180 dias: as linhas inteiras (para a revisão) e as agulhas (para o corte de repetida). */
async function loadQuizBank(userId: string, today: string): Promise<{ rows: BankRow[]; needles: DedupeNeedle[] }> {
  const since = addDays(today, -180);
  try {
    const snap = await getDocs(query(
      collection(db, 'quizBank'),
      where('userId', '==', userId),
      where('date', '>=', since),
      orderBy('date', 'desc'),
    ));
    const rows = snap.docs.map((d) => d.data() as BankRow);
    const needles = rows.map((data) => ({
      date: String(data.date ?? ''),
      subject: String(data.subject ?? ''),
      question: String(data.question ?? ''),
      ...(typeof data.hash === 'string' ? { hash: data.hash } : {}),
      ...(typeof (data as { n?: unknown }).n === 'number' ? { n: (data as { n: number }).n } : {}),
    }));
    return { rows, needles };
  } catch (e) {
    console.warn('quizBank leitura', e);
    return { rows: [], needles: [] };
  }
}

async function loadChallengeItems(userId: string, today: string): Promise<ChallengeItem[]> {
  const since = addDays(today, -14);
  try {
    const snap = await getDocs(query(
      collection(db, 'quizBank'),
      where('userId', '==', userId),
      where('date', '>=', since),
      orderBy('date', 'desc'),
    ));
    return snap.docs.map((d) => {
      const data = d.data();
      const ms = Number(data.msToAnswer);
      return {
        date: String(data.date ?? ''),
        correct: data.correct === true,
        ...(typeof data.kind === 'string' ? { kind: data.kind } : {}),
        ...(Number.isFinite(ms) && ms > 0 ? { msToAnswer: ms } : {}),
      };
    });
  } catch (e) {
    console.warn('quizBank desafio', e);
    return [];
  }
}

async function buildAndSave(userId: string, date: string, today: string, count: number, version: string): Promise<StoredDailyQuiz> {
  if (!version) throw new Error('A prova espera a versão nova. Recarregue a página.');
  const recent = await getRecentDailyQuizzes(userId, today, 90);
  const history: ThemeHistoryEntry[] = recent
    .filter((q) => q.date !== date && q.theme.id)
    .map((q) => ({
      date: q.date,
      themeId: q.theme.id,
      category: q.theme.category,
      ...(q.theme.angleIndex === 0 || q.theme.angleIndex === 1 || q.theme.angleIndex === 2
        ? { angle: q.theme.angleIndex }
        : {}),
    }));
  let profile = rotationProfileFrom(undefined);
  try {
    const learning = await getDoc(doc(db, 'learning', userId));
    profile = rotationProfileFrom(learning.data()?.profile);
  } catch (e) {
    console.warn('perfil da prova', e);
  }
  const pick = pickTheme(date, history, profile);
  const avoid = avoidQuestionsFromRecent(
    recent.map((q) => ({ date: q.date, questions: q.questions.map((x) => x.question) })),
    60,
  );
  const modules = await getSettings('modules', DEFAULT_MODULES as unknown as Record<string, unknown>) as unknown as ModuleSettings;
  const { rows: bankRows, needles: bank } = await loadQuizBank(userId, today);
  const review = reviewCandidates(bankRows, today, avoid);
  const challenge = challengeLine(await loadChallengeItems(userId, today), today) ?? undefined;
  const baseSnap = await getDoc(doc(db, 'englishBase', userId));
  const rawBase = baseSnap.exists()
    ? (baseSnap.data() as { level?: number; letterLevel?: 1 | 2 | 3; unit?: { id?: string }; units?: BaseDoc['units'] })
    : {};
  const panelLevel = rawBase.level === 1 || rawBase.level === 2 || rawBase.level === 3 ? rawBase.level : 1;
  const letter = rawBase.letterLevel === 1 || rawBase.letterLevel === 2 || rawBase.letterLevel === 3
    ? { letterLevel: rawBase.letterLevel }
    : null;
  const unit = unitById(studyUnit(
    { unit: rawBase.unit?.id ? { id: rawBase.unit.id, startedOn: date, forges: [] } : undefined, units: rawBase.units },
    date,
  ));
  const generated = await generateDailyQuiz({
    seed: pick.theme,
    count,
    avoidQuestions: avoid,
    date,
    forceOffline: modules.aiGeneration === false,
    angle: pick.angle,
    depth: pick.depth,
    bank,
    review,
    ...(challenge ? { challenge } : {}),
    englishLevel: letterLevelOf(letter, panelLevel),
    // a prova ainda não aceita passado nem -ing: nesses assuntos ela segue o nível, sem a regra do dia
    englishUnit: unit.beyond ? undefined : `${unit.name}: ${unit.lesson}`,
  });
  const theme: DailyQuizTheme = {
    ...generated.theme,
    id: pick.theme.id,
    category: pick.theme.category,
    angle: pick.angle,
    angleIndex: pick.angleIndex,
    depth: pick.depth,
  };

  const ref = doc(db, 'dailyQuizzes', dailyQuizId(userId, date));
  await setDoc(ref, {
    userId,
    date,
    status: 'ready',
    completed: false,
    theme,
    questions: generated.questions,
    reflectionPrompt: generated.reflectionPrompt,
    source: generated.source,
    ...(generated.sanitize ? { sanitize: generated.sanitize } : {}),
    ...(generated.raw ? { raw: generated.raw } : {}),
    answers: deleteField(),
    timings: deleteField(),
    score: deleteField(),
    totalQuestions: deleteField(),
    awaitingReflection: deleteField(),
    reflection: deleteField(),
    reflectionWords: deleteField(),
    reflectionNote: deleteField(),
    generatedVersion: version,
    generatedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });

  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const w = window as unknown as { __generatedVersions?: Record<string, string> };
    w.__generatedVersions = { ...(w.__generatedVersions ?? {}), [date]: version };
    console.info('prova generatedVersion', date, version);
  }

  return {
    id: ref.id,
    userId,
    date,
    status: 'ready',
    theme,
    // mesma ordem que o fromDoc vai mostrar depois de recarregar (semente = id do doc)
    questions: arrangeQuizOptions(generated.questions, ref.id),
    reflectionPrompt: generated.reflectionPrompt,
    source: generated.source,
    sanitize: generated.sanitize,
    ...(generated.raw ? { raw: generated.raw } : {}),
    generatedVersion: version,
    generatedAt: new Date(),
    completed: false,
  };
}

/** 8ª pergunta: guarda as respostas sem fechar nem pagar (M2). */
export async function stashQuizAnswers(
  userId: string,
  date: string,
  answers: string[],
  score: number,
  totalQuestions: number,
  timings?: QuizTiming[],
  attempts?: BankAttempt[],
): Promise<void> {
  await setDoc(doc(db, 'dailyQuizzes', dailyQuizId(userId, date)), {
    userId,
    date,
    ...answersStash(answers, score, totalQuestions, timings, attempts),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

/** A prova voltou de uma recarregada: o pai vê no painel quantas vezes e em que pergunta. */
export async function markQuizResume(userId: string, date: string, question: number): Promise<void> {
  await setDoc(doc(db, 'dailyQuizzes', dailyQuizId(userId, date)), {
    userId,
    date,
    resumes: increment(1),
    resumeLog: arrayUnion({ at: new Date().toISOString(), question }),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

/** Cada escolha vai para o doc na hora: recarregar a página não refaz a pergunta. */
export async function stashQuizProgress(
  userId: string,
  date: string,
  answers: string[],
  timings?: QuizTiming[],
  attempts?: BankAttempt[],
): Promise<void> {
  await setDoc(doc(db, 'dailyQuizzes', dailyQuizId(userId, date)), {
    userId,
    date,
    ...progressStash(answers, timings, attempts),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function completeDailyQuiz(userId: string, date: string, result: {
  score: number;
  totalQuestions: number;
  xpEarned: number;
  goldEarned: number;
  answers: string[];
  reflection: string;
  reflectionNote?: string;
  about: QuizAbout;
  timings?: QuizTiming[];
  attempts?: { second?: string; nudge?: 'trap' | 'strategy'; audioPlayed?: boolean }[];
  launchedOn?: string | null;
  reflectionMs?: number;
  waiveTheme?: boolean;
}): Promise<void> {
  const ref = doc(db, 'dailyQuizzes', dailyQuizId(userId, date));
  const snap = await getDoc(ref);
  const existing = snap.exists() ? snap.data() : undefined;
  const plan = completeQuizWrite(existing, { ...result, today: date });
  if (plan.kind === 'skip') return;
  if (plan.kind === 'reject') throw new Error(plan.reason);
  const questions = Array.isArray(existing?.questions) ? existing.questions as DailyQuizQuestion[] : [];
  const theme = (existing?.theme ?? {}) as DailyQuizTheme;
  const timings = result.timings?.length ? result.timings : readTimings(existing?.timings);
  const attempts = attemptsForBank(result.attempts, readAttempts(existing?.attempts));
  const bank = quizBankDocs({
    userId,
    date,
    theme,
    questions,
    answers: result.answers,
    timings,
    attempts,
  });
  const snaps = await Promise.all(bank.map((item) => getDoc(doc(db, 'quizBank', item.id))));
  const fresh = bank.filter((_, i) => !snaps[i].exists());
  const batch = writeBatch(db);
  batch.set(ref, {
    userId,
    date,
    ...plan.data,
    completedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  for (const item of fresh) {
    batch.set(doc(db, 'quizBank', item.id), { ...item.data, createdAt: serverTimestamp() });
  }
  await batch.commit();
  await afterDayDone(userId, date, result.score, result.totalQuestions);
  try {
    // registro único (docs/NIVEL_POR_CRIANCA.md): na ordem em que as opções apareceram
    const { answerSessionId, keepAnswers, sendAnswers } = await import('./answers/answerLog');
    const { quizAnswers } = await import('./answers/fromQuiz');
    keepAnswers(userId, answerSessionId(userId, 'prova', date, 'dia'), 'prova', date, quizAnswers(date, arrangeQuizOptions(questions, ref.id), result.answers, timings, attempts));
    await sendAnswers(userId);
  } catch (e) {
    console.warn('registro da prova', e);
  }
  try {
    const { saveQuizProfile } = await import('./learningService');
    await saveQuizProfile(userId, date);
  } catch (e) {
    console.warn('perfil da prova', e);
  }
}

/**
 * O que o dia feito solta na Vila, seja prova ou Achado: desafio, esmeralda dos 8 de 8, sequência e
 * amizade do Sábio. Cada parte que falha só avisa: o dia já está gravado e pago.
 */
export async function afterDayDone(userId: string, date: string, score: number, totalQuestions: number): Promise<void> {
  try {
    await bumpChallenge(userId, 'quiz_correct', score);
  } catch (e) {
    console.warn('desafio quiz_correct', e);
  }
  if (perfectQuiz(score, totalQuestions)) {
    try {
      const { grantRare } = await import('./villageService');
      const { claimKey } = await import('./village/claims');
      await grantRare(userId, 'esmeralda', claimKey('quiz8', date));
    } catch (e) {
      console.warn('quiz 8/8 esmeralda', e);
    }
  }
  try {
    const { bumpVillage, bumpFriend } = await import('./village/statsBump');
    const yesterday = await getDailyQuiz(userId, addDays(date, -1));
    const yDate = addDays(date, -1);
    const yProg = await getDoc(doc(db, 'dailyProgress', `${userId}_${yDate}`));
    const skipped = yProg.data()?.vacation === true || yProg.data()?.paused === true;
    const vSnap = await getDoc(doc(db, 'village', userId));
    const prevStreak = Number(vSnap.data()?.stats?.quizStreak) || 0;
    const deltas: Record<string, number> = { quizzesDone: 1 };
    if (score >= 6) deltas.quizScore = score;
    if (perfectQuiz(score, totalQuestions)) deltas.quizPerfect = 1;
    await bumpVillage(userId, { ...deltas, reflections: 1 }, { set: { quizStreak: nextQuizStreak(prevStreak, yesterday?.completed === true, skipped) } });
    await bumpFriend(userId, 'sabio', 2);
  } catch (e) {
    console.warn('stats prova', e);
  }
}

/** Prova linear: gold e XP por acerto (economia v2). */
export function quizRewards(
  score: number,
  total: number,
  settings: Pick<EconomySettings, 'quizGoldPerHit' | 'quizXpPerHit'> = DEFAULT_ECONOMY
): { xp: number; gold: number } {
  const hits = Math.max(0, Math.min(score, total));
  const goldPer = settings.quizGoldPerHit ?? 2;
  const xpPer = settings.quizXpPerHit ?? 6;
  return { gold: hits * goldPer, xp: hits * xpPer };
}
