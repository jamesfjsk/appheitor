import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useBenchFree } from '../../hooks/useTestBench';
import { TEST_QUIZ_EVENT } from '../../services/testBench';
import { useData } from '../../contexts/DataContext';
import { useVillage } from '../../contexts/VillageContext';
import { useSound } from '../../contexts/SoundContext';
import { FirestoreService } from '../../services/firestoreService';
import { getTodayBrazil } from '../../utils/clock';
import { DailyQuiz as DailyQuizDoc } from '../../types';
import { addDays, completeDailyQuiz, ensureDailyQuiz, payThenComplete, quizRewards, markQuizResume, regenerateDailyQuiz, shouldOpenReflection, stashQuizAnswers, stashQuizProgress, subscribeDailyQuiz, type QuizTiming, type StoredDailyQuiz } from '../../services/dailyQuizService';
import { prepareTodayThenTomorrow } from '../../services/quiz/prefetch';
import { freshQuizUi, resumeJoke, resumePoint } from '../../services/quiz/closeQuiz';
import { judgeReflection, type ReflectionJudge } from '../../services/aiDailyQuiz';
import { DAILY_QUIZ_QUESTIONS } from '../../config/rules';
import { quizDoneToday, quizOpensOnRequest } from '../../services/village/quizGate';
import { setAppBusy } from '../../services/appUpdate';
import { VERSION_PANEL, VERSION_TABLE } from '../../services/generationGuard';
import { EXPLAIN_READ_MS, LESSON_READ_MS, quizScoreOf, readingMs, readRingDash, reflectionGate, reflectionMinWords, reflectionThemeHits, reflectionWordCount, SAGE_DOT_MS, SAGE_LINE_MS, sageReadFrame, sageReadSpeech, retryable } from '../../services/quiz/provaRules';
import { nudgeFor, nudgeIdsInWindow, rememberNudge, resultLine } from '../../services/quiz/nudge';
import type { BankAttempt } from '../../services/quiz/bankWrite';
import { prefetchLesson, prefetchVerdicts, speakProvaLesson, speakProvaVerdict, stopProvaVoice } from '../../services/quiz/provaSpeak';
import { playText, TTS_SPEED_SLOW } from '../../services/englishTts';
import { AMPULHETA, CORACAO, ESTRELA, FEITO, GOLD } from '../../config/arte';

const STAR = ESTRELA;

interface DailyQuizProps {
  onComplete: () => void;
  onPending?: () => void;
  openRequested?: boolean | number;
}

type Phase = 'prompt' | 'lesson' | 'questions' | 'results';

const QUIZ_DONE_KEY = (uid: string, date: string) => `quiz_completed_${uid}_${date}`;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return reduced;
}

function useReadWait(text: string, min: number, max: number, active: boolean) {
  const ms = readingMs(text || 'x', min, max);
  const reduced = useReducedMotion();
  const [p, setP] = useState(active ? 0 : 1);
  const [ready, setReady] = useState(!active);

  useEffect(() => {
    if (!active) {
      setReady(true);
      setP(1);
      return;
    }
    setReady(false);
    setP(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setP(t);
      if (t >= 1) {
        setReady(true);
        setP(1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, ms, active, reduced]);

  return { p, ready, reduced };
}

const PapyrusUnroll: React.FC<{ open: number; children: React.ReactNode }> = ({ open, children }) => {
  const pageRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(160);

  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const sync = () => setFull(el.scrollHeight);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);

  const t = Math.min(1, Math.max(0, open));
  const sliver = 120;
  const h = Math.round(sliver + (Math.max(full, sliver) - sliver) * t);

  return (
    <div className={`mn-papiro ${t >= 0.995 ? 'is-open' : ''}`}>
      <div className="mn-papiro-rod" aria-hidden />
      <div className="mn-papiro-well" style={t >= 0.995 ? undefined : { height: h, flex: 'none' }}>
        <div className="mn-papiro-page" ref={pageRef}>
          {children}
        </div>
      </div>
      <div className="mn-papiro-rod is-foot" aria-hidden />
    </div>
  );
};

// Kit A (08/12/2026): matéria vira ícone; "3 de 8" vira a fileira de pedrinhas no topo.
const HUD = '/assets/ui/hud/';
const SUBJECT: Record<string, [string, string]> = {
  matematica: ['Matemática', 'subj-matematica'],
  ciencias: ['Ciências', 'subj-ciencias'],
  ingles: ['Inglês', 'subj-ingles'],
  historia: ['História', 'subj-historia'],
  geografia: ['Geografia', 'subj-geografia'],
  futebol: ['Futebol', 'subj-futebol'],
  tema: ['Ideia do dia', 'subj-tema'],
  arte: ['Arte', 'subj-arte'],
};
function subjectOf(s: string): [string, string] {
  return SUBJECT[s] ?? [s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Prova', 'subj-tema'];
}

/** O Sábio no medalhão; ao lado, a matéria (ícone + nome curto) e o título da etapa. */
const SageOnPaper: React.FC<{ kicker?: string; icon?: string; step?: string; reading?: boolean; children?: React.ReactNode }> = ({ kicker, icon, step, reading, children }) => (
  <div className="mn-papiro-head">
    <span className="pq-medal" aria-hidden>
      <img src={`${HUD}sabio-face.png`} alt="" className={`mn-papiro-face mc-pixel${reading ? ' is-reading' : ''}`} draggable={false} />
    </span>
    <div className="mn-papiro-head-say">
      <span className="sr-only">Sábio{step ? `, pergunta ${step}` : ''}</span>
      {kicker && (
        <p className="pq-kicker">
          {icon && <img src={icon.startsWith('/') ? icon : `${HUD}${icon}.png`} alt="" draggable={false} />}
          <span>{kicker}</span>
        </p>
      )}
      {children}
    </div>
  </div>
);

type PipState = 'empty' | 'now' | 'right' | 'wrong';
/** Topo da mesa: placa "Prova do dia" e uma pedrinha por pergunta (verde acertou, vermelha errou, dourada é a da vez). */
const ProvaTop: React.FC<{ pips: PipState[] }> = ({ pips }) => {
  const done = pips.filter((p) => p === 'right' || p === 'wrong').length;
  return (
    <div className="pq-top">
      <span className="pq-title">Prova do dia</span>
      {pips.length > 0 && (
        <span className="pq-pips" role="img" aria-label={`${done} de ${pips.length} respondidas`}>
          {pips.map((p, i) => <img key={i} src={`${HUD}pip-${p}.png`} alt="" className={`is-${p}`} draggable={false} />)}
        </span>
      )}
    </div>
  );
};

const ReadWaitButton: React.FC<{
  text?: string;
  min?: number;
  max?: number;
  active?: boolean;
  clock?: { p: number; ready: boolean; reduced: boolean };
  disabled?: boolean;
  className?: string;
  onFire: () => void;
  children: React.ReactNode;
}> = ({ text = '', min = 0, max = 0, active = true, clock, disabled, className, onFire, children }) => {
  const own = useReadWait(text, min, max, Boolean(active) && !clock);
  const p = clock?.p ?? own.p;
  const ready = clock?.ready ?? own.ready;
  const reduced = clock?.reduced ?? own.reduced;

  const locked = disabled || !ready;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey) return;
      if (e.target instanceof HTMLTextAreaElement) return;
      if (locked) return;
      e.preventDefault();
      onFire();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, onFire]);

  const dash = readRingDash(p, reduced, locked);

  return (
    <button
      type="button"
      disabled={locked}
      onClick={() => { if (!locked) onFire(); }}
      className={`mc-btn mc-btn-read ${!locked ? (className || 'mc-btn-green') : 'is-wait mc-btn-stone'} ${className?.includes('w-full') ? 'w-full' : ''} min-h-[44px] px-6`}
    >
      <span className="mc-read-ring" aria-hidden>
        <svg viewBox="0 0 200 48" preserveAspectRatio="none">
          <rect className="mc-read-track" x="3" y="3" width="194" height="42" rx="6" />
          <rect
            className="mc-read-fill"
            x="3"
            y="3"
            width="194"
            height="42"
            rx="6"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={dash}
          />
        </svg>
      </span>
      <span className="relative">{children}</span>
    </button>
  );
};

const DailyQuiz: React.FC<DailyQuizProps> = ({ onComplete, onPending, openRequested }) => {
  const { childUid } = useAuth();
  const free = useBenchFree();
  const { progress } = useData();
  const { economy, modules, village } = useVillage();
  const { playTaskComplete, playLevelUp, playClick, playProvaHit, playProvaMiss, playQuill, setMusicDuck, isSoundEnabled } = useSound();
  const reducedMotion = useReducedMotion();

  const today = getTodayBrazil();
  const enabled = progress.quizEnabled ?? true;
  const required = Boolean(progress.quizRequired);
  const count = progress.quizQuestionCount || DAILY_QUIZ_QUESTIONS;

  const [quiz, setQuiz] = useState<StoredDailyQuiz | null>(null);
  const [stale, setStale] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('prompt');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [tryPhase, setTryPhase] = useState<'open' | 'nudge' | 'retry' | 'done'>('open');
  /** A fala do Sábio quando a prova volta de uma recarregada; some no "Continuar". */
  const [resumeLine, setResumeLine] = useState<string | null>(null);
  const [secondPick, setSecondPick] = useState<string | null>(null);
  const [nudgeText, setNudgeText] = useState('');
  const [optionsLocked, setOptionsLocked] = useState(false);
  const attemptsRef = useRef<BankAttempt[]>([]);
  const offtopicAsked = useRef(false);
  const waiveThemeRef = useRef(false);
  const reflectStarted = useRef(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [reward, setReward] = useState({ xp: 0, gold: 0 });
  const [reflection, setReflection] = useState('');
  const [judgeSay, setJudgeSay] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [readMs, setReadMs] = useState(0);
  const [pendingVerdict, setPendingVerdict] = useState<ReflectionJudge | null>(null);
  const readGen = useRef(0);
  const readStarted = useRef(0);
  const verdictAt = useRef<number | null>(null);
  const pendingRef = useRef<ReflectionJudge | null>(null);
  const revealLock = useRef(false);
  const [voiceDone, setVoiceDone] = useState(true);
  const prefetched = useRef<string | null>(null);
  const askedAt = useRef(0);
  const choseAt = useRef(0);
  const timingsRef = useRef<QuizTiming[]>([]);
  const stepLock = useRef(false);
  const voiceTick = useRef(0);

  const lessonText = [quiz?.theme.lesson, quiz?.theme.whyItMatters, quiz?.theme.curiosity].filter(Boolean).join(' ');
  const lessonWait = useReadWait(
    lessonText,
    LESSON_READ_MS.min,
    LESSON_READ_MS.max,
    Boolean(enabled && open && quiz && phase === 'lesson'),
  );

  useEffect(() => {
    setMusicDuck('quiz', open);
    return () => setMusicDuck('quiz', false);
  }, [open, setMusicDuck]);

  useEffect(() => {
    const busy = open && (phase === 'lesson' || phase === 'questions' || (phase === 'results' && !paid));
    setAppBusy('quiz', busy);
    return () => setAppBusy('quiz', false);
  }, [open, phase, paid]);

  useEffect(() => {
    if (!open) stopProvaVoice();
    return () => stopProvaVoice();
  }, [open]);

  useEffect(() => {
    if (!childUid || !enabled) return;
    const unsub = subscribeDailyQuiz(childUid, today, (q) => {
      setQuiz(q);
      if (q && q.questions.length > 0) setStale(false);
      setLoaded(true);
      // chave antiga gravada por engano (aba que virou a meia-noite) não pode manter o dia destrancado
      if (q && !q.completed) { localStorage.removeItem(QUIZ_DONE_KEY(childUid, today)); onPending?.(); }
    }, () => setLoaded(true));
    return () => { unsub(); setQuiz(null); };
  }, [childUid, today, enabled, onPending]);

  const prepare = useCallback(async () => {
    if (!childUid) return;
    setGenerating(true);
    setError(null);
    try {
      const q = await ensureDailyQuiz(childUid, today, today, count);
      setQuiz(q);
      setStale(false);
    } catch (e) {
      console.error('DailyQuiz: erro ao preparar a prova', e);
      const message = e instanceof Error ? e.message : '';
      if (message === VERSION_PANEL) {
        setStale(true);
        setError(null);
      } else {
        setStale(false);
        setError('A mesa ainda está vazia. Tenta de novo.');
      }
    } finally {
      setGenerating(false);
    }
  }, [childUid, today, count]);

  useEffect(() => {
    // por dia, não por montagem: a aba que fica aberta na virada precisa preparar a prova nova e a de amanhã
    if (!loaded || !childUid || !enabled || prefetched.current === today) return;
    prefetched.current = today;
    const regen = import.meta.env.DEV && new URLSearchParams(window.location.search).get('quiz') === 'regen';
    if (regen && !quiz?.completed) {
      void regenerateDailyQuiz(childUid, today, today, count)
        .then((q) => {
          setQuiz(q);
          if (import.meta.env.DEV) {
            const w = window as unknown as { __lastQuiz?: typeof q; __quizEpoch?: number };
            w.__lastQuiz = q;
            w.__quizEpoch = (w.__quizEpoch ?? 0) + 1;
          }
        })
        .catch((e) => console.warn('DailyQuiz: regen falhou', e));
      return;
    }
    const needsToday = !quiz || (quiz.questions.length === 0 && !quiz.completed);
    void prepareTodayThenTomorrow({
      needsToday,
      prepare,
      prefetchTomorrow: () => ensureDailyQuiz(childUid, addDays(today, 1), today, count),
    }).catch((e) => console.warn('DailyQuiz: prefetch de amanhã falhou', e));
  }, [loaded, childUid, enabled, quiz, prepare, today, count]);

  useEffect(() => {
    if (import.meta.env.DEV && quiz) {
      (window as unknown as { __lastQuiz?: DailyQuizDoc }).__lastQuiz = quiz;
    }
  }, [quiz]);

  useEffect(() => {
    if (quizOpensOnRequest(openRequested)) setOpen(true);
  }, [openRequested]);

  useEffect(() => {
    const close = () => {
      setOpen(false);
      setPaid(true);
      stopProvaVoice();
    };
    window.addEventListener(TEST_QUIZ_EVENT, close);
    return () => window.removeEventListener(TEST_QUIZ_EVENT, close);
  }, []);

  useEffect(() => {
    if (!childUid || !quizDoneToday(quiz, today)) return;
    localStorage.setItem(QUIZ_DONE_KEY(childUid, today), '1');
    onComplete();
  }, [quiz, childUid, today, onComplete]);

  const ready = Boolean(quiz && quiz.questions.length > 0 && !quiz.completed);
  const question = quiz?.questions[current];
  const isLast = quiz ? current === quiz.questions.length - 1 : false;
  const canLeavePrompt = Boolean(quiz?.completed || !required || !ready);
  const canLeaveReflection = Boolean(quiz && shouldOpenReflection(quiz) && phase === 'results' && !paid);
  const canClose = Boolean((quiz?.completed && (phase === 'prompt' || paid)) || canLeaveReflection);
  const lessonKey = quiz
    ? [quiz.theme.title, quiz.theme.lesson, quiz.theme.whyItMatters, quiz.theme.curiosity].join('\n')
    : '';

  useEffect(() => {
    if (!open || phase === 'prompt') return;
    if (!quiz?.theme.lesson) return;
    prefetchLesson(quiz.theme);
    for (const q of quiz.questions) {
      if (q.explanation) prefetchVerdicts(q.explanation);
    }
  }, [open, phase, quiz?.id, lessonKey, quiz]);

  useEffect(() => {
    if (!open || phase !== 'lesson' || !quiz?.theme.lesson) return;
    const tick = ++voiceTick.current;
    const theme = quiz.theme;
    if (!isSoundEnabled) {
      setVoiceDone(true);
      return;
    }
    setVoiceDone(false);
    void speakProvaLesson(theme, true, () => voiceTick.current !== tick).finally(() => {
      if (voiceTick.current === tick) setVoiceDone(true);
    });
    return () => {
      voiceTick.current += 1;
      stopProvaVoice();
    };
  }, [open, phase, lessonKey, isSoundEnabled, quiz?.theme.title, quiz?.theme.lesson, quiz?.theme.whyItMatters, quiz?.theme.curiosity]);

  const postpone = () => {
    playClick();
    readGen.current += 1;
    pendingRef.current = null;
    setPendingVerdict(null);
    setSaving(false);
    voiceTick.current += 1;
    stopProvaVoice();
    setVoiceDone(true);
    setOpen(false);
    if (!quiz?.completed) setPhase('prompt');
  };

  const start = () => {
    playClick();
    if (quiz && shouldOpenReflection(quiz)) {
      setPhase('results');
      return;
    }
    // Prova começada: volta na pergunta seguinte, sem refazer as que já foram (pai, 09/10)
    const resume = quiz ? resumePoint(quiz) : null;
    if (resume) {
      setAnswers(resume.answers);
      setCurrent(resume.answers.length);
      timingsRef.current = resume.timings;
      attemptsRef.current = resume.attempts;
      setSelected(null);
      setSecondPick(null);
      setNudgeText('');
      setTryPhase('open');
      stepLock.current = false;
      const n = resume.answers.length + 1;
      const line = resumeJoke(n, quiz?.resumes ?? 0);
      setResumeLine(line);
      if (childUid) {
        void markQuizResume(childUid, today, n).catch((e) => console.warn('DailyQuiz: não deu para marcar a volta', e));
      }
      if (isSoundEnabled) void speakProvaVerdict(line, true);
      setPhase('questions');
      return;
    }
    setPhase('lesson');
  };

  /** A escolha vai para o doc na hora: recarregar a página não refaz a pergunta. */
  const saveProgress = (partial: string[]) => {
    if (!childUid) return;
    const timings = timingsRef.current.slice();
    while (timings.length < current) timings.push({ msToAnswer: 0, msReadingExplain: 0 });
    timings[current] = { msToAnswer: Math.max(1, Math.round(choseAt.current - askedAt.current)), msReadingExplain: 0 };
    void stashQuizProgress(childUid, today, partial, timings, attemptsRef.current).catch((e) => {
      console.warn('DailyQuiz: não deu para guardar a resposta', e);
    });
  };

  useEffect(() => {
    const ui = freshQuizUi();
    setCurrent(ui.current);
    setSelected(ui.selected);
    setAnswers(ui.answers);
    setScore(ui.score);
    setReward(ui.reward);
    setReflection(ui.reflection);
    setJudgeSay(ui.judgeSay);
    setPaid(ui.paid);
    setPhase(ui.phase);
    timingsRef.current = [];
    askedAt.current = 0;
    choseAt.current = 0;
    stepLock.current = false;
    revealLock.current = false;
    readGen.current += 1;
    pendingRef.current = null;
    setPendingVerdict(null);
    setSaving(false);
    // Pacote 11: sem isto, a aba que atravessa a meia-noite abre a prova nova com tryPhase 'done' e tudo travado.
    setTryPhase('open');
    setSecondPick(null);
    setNudgeText('');
    setResumeLine(null);
    attemptsRef.current = [];
    offtopicAsked.current = false;
    waiveThemeRef.current = false;
    reflectStarted.current = 0;
  }, [today]);

  useEffect(() => {
    if (!quiz || !shouldOpenReflection(quiz)) return;
    const stored = quiz.answers ?? [];
    setAnswers(stored);
    const scored = typeof quiz.score === 'number'
      ? { correct: quiz.score, total: quiz.totalQuestions ?? quizScoreOf(quiz.questions, stored).total }
      : quizScoreOf(quiz.questions, stored);
    setScore(scored.correct);
    setReward(quizRewards(scored.correct, scored.total, economy));
    if (open) setPhase('results');
  }, [quiz, open, economy]);

  useEffect(() => {
    if (phase !== 'questions' || selected) return;
    askedAt.current = performance.now();
  }, [phase, current, selected]);

  useEffect(() => {
    if (tryPhase === 'nudge' || tryPhase === 'retry') {
      document.querySelector('[data-testid="quiz-nudge"]')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (tryPhase !== 'done') return;
    document.querySelector('[data-testid="quiz-explain"]')?.lastElementChild?.scrollIntoView({ block: 'end' });
  }, [tryPhase, current, nudgeText]);

  useEffect(() => {
    if (!quiz?.awaitingReflection) return;
    const stored = quiz.timings;
    if (!stored?.length || timingsRef.current.length >= stored.length) return;
    timingsRef.current = stored;
  }, [quiz]);

  useEffect(() => {
    if (!quiz?.awaitingReflection) return;
    const stored = quiz.attempts;
    if (!stored?.some((row) => row?.second)) return;
    if (attemptsRef.current.some((row) => row?.second)) return;
    attemptsRef.current = stored;
  }, [quiz]);

  const choose = (option: string) => {
    if (!question || optionsLocked || tryPhase === 'nudge' || tryPhase === 'done') return;
    if (tryPhase === 'retry' && option === selected) return;
    if (tryPhase === 'open' && selected) return;
    const ok = option === question.answer;
    const speak = (line: string) => {
      if (!isSoundEnabled) {
        setVoiceDone(true);
        return;
      }
      setVoiceDone(false);
      void speakProvaVerdict(line, true).finally(() => setVoiceDone(true));
    };
    if (tryPhase === 'retry') {
      setSecondPick(option);
      setTryPhase('done');
      const hit = option === question.answer;
      if (hit) playProvaHit();
      else playProvaMiss();
      const slot = attemptsRef.current[current] ?? {};
      attemptsRef.current[current] = { ...slot, second: option, nudge: slot.nudge };
      if (selected) saveProgress([...answers, selected]);
      speak([question.why, question.trap].filter(Boolean).join(' ') || question.explanation);
      return;
    }
    choseAt.current = performance.now();
    setSelected(option);
    saveProgress([...answers, option]);
    if (question.kind === 'dilemma') playClick();
    else if (ok) playProvaHit();
    else playProvaMiss();
    if (ok || question.kind === 'dilemma' || !retryable(question)) {
      setTryPhase('done');
      speak(question.explanation);
      return;
    }
    const seed = question.question.length + current;
    let rows: { id?: string; date?: string }[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem('mm_nudge_used') || '[]') as unknown;
      if (Array.isArray(raw)) rows = raw as { id?: string; date?: string }[];
    } catch { /* lista vazia */ }
    const nudge = nudgeFor(question, option, seed, nudgeIdsInWindow(rows, today));
    setNudgeText(nudge.text);
    setTryPhase('nudge');
    attemptsRef.current[current] = { nudge: nudge.nudge, ...(attemptsRef.current[current]?.audioPlayed ? { audioPlayed: true } : {}) };
    if (nudge.lineId) {
      try {
        localStorage.setItem('mm_nudge_used', JSON.stringify(rememberNudge(rows, nudge.lineId, today)));
      } catch { /* sem armazenamento: o aviso segue */ }
    }
    const wait = readingMs(nudge.text, 3000, 8000);
    setVoiceDone(false);
    const voice = isSoundEnabled ? speakProvaVerdict(nudge.text, true) : Promise.resolve();
    void Promise.all([voice, new Promise((r) => window.setTimeout(r, wait))]).finally(() => {
      setVoiceDone(true);
      setTryPhase('retry');
    });
  };

  const goNext = () => {
    if (!quiz || !question || !selected || tryPhase !== 'done' || stepLock.current) return;
    stepLock.current = true;
    playClick();
    stopProvaVoice();
    setVoiceDone(true);
    const nextAnswers = [...answers, selected];
    const msToAnswer = Math.max(1, Math.round(choseAt.current - askedAt.current));
    const msReadingExplain = Math.max(1, Math.round(performance.now() - choseAt.current));
    const nextTimings = timingsRef.current.slice();
    while (nextTimings.length < current) nextTimings.push({ msToAnswer: 0, msReadingExplain: 0 });
    nextTimings[current] = { msToAnswer, msReadingExplain };
    timingsRef.current = nextTimings;
    setAnswers(nextAnswers);
    if (!isLast) {
      setCurrent(current + 1);
      setSelected(null);
      setSecondPick(null);
      setNudgeText('');
      setTryPhase('open');
      stepLock.current = false;
      return;
    }
    const scored = quizScoreOf(quiz.questions, nextAnswers);
    setScore(scored.correct);
    setReward(quizRewards(scored.correct, scored.total, economy));
    setPhase('results');
    if (childUid) {
      void stashQuizAnswers(childUid, today, nextAnswers, scored.correct, scored.total, timingsRef.current, attemptsRef.current).catch((e) => {
        console.warn('DailyQuiz: não deu para guardar as respostas', e);
      });
    }
  };

  useEffect(() => {
    if (free || phase !== 'questions' || !question || resumeLine || question.subject !== 'ingles' || !question.audioText) {
      setOptionsLocked(false);
      return;
    }
    let stop = false;
    setOptionsLocked(true);
    void playText(question.audioText, { lang: 'en', speed: TTS_SPEED_SLOW }).then((played) => {
      if (stop || !played) return;
      const prev = attemptsRef.current[current] ?? {};
      attemptsRef.current[current] = { ...prev, audioPlayed: true };
    }).finally(() => {
      if (!stop) setOptionsLocked(false);
    });
    return () => {
      stop = true;
      stopProvaVoice();
    };
  }, [free, phase, current, question, resumeLine]);

  useEffect(() => {
    if (phase === 'results' && reflectStarted.current === 0) reflectStarted.current = performance.now();
  }, [phase]);

  useEffect(() => {
    if (!judgeSay || saving) return;
    document.querySelector('[data-testid="reflect-say"]')?.scrollIntoView({ block: 'nearest' });
  }, [judgeSay, saving]);

  const conclude = async () => {
    if (!quiz || !childUid || paid || saving) return;
    if (free) {
      const say = 'Conta de teste. A mesa aceitou.';
      pendingRef.current = { ok: true, say, source: 'local' };
      verdictAt.current = 0;
      readStarted.current = performance.now() - 20000;
      setJudgeSay(null);
      setPendingVerdict({ ok: true, say, source: 'local' });
      setSaving(true);
      return;
    }
    const about = {
      prompt: quiz.reflectionPrompt,
      title: quiz.theme.title,
      lesson: quiz.theme.lesson,
    };
    if (reflectionWordCount(reflection) < reflectionMinWords(village.launchedOn, today)) return;
    const gate = reflectionGate(reflection, about, village.launchedOn, today, offtopicAsked.current);
    if (!gate.ok) {
      if (gate.code === 'offtopic') offtopicAsked.current = true;
      setJudgeSay(gate.say);
      playProvaMiss();
      return;
    }
    const waiveTheme = reflectionThemeHits(reflection, about) < 1;
    waiveThemeRef.current = waiveTheme;
    const gen = ++readGen.current;
    revealLock.current = false;
    verdictAt.current = null;
    pendingRef.current = null;
    setPendingVerdict(null);
    setJudgeSay(null);
    readStarted.current = performance.now();
    setReadMs(0);
    setSaving(true);
    playQuill();
    try {
      // Sem palavra do tema, a IA lê do mesmo jeito: antes, a segunda entrega
      // passava sem ninguém ler, e texto sem sentido entrava (pai, 08/12).
      const verdict = await judgeReflection({
        text: reflection,
        prompt: quiz.reflectionPrompt,
        title: quiz.theme.title,
        lesson: quiz.theme.lesson,
        forceOffline: modules.aiGeneration === false,
        offtopicAsked: waiveTheme,
      });
      if (gen !== readGen.current) return;
      pendingRef.current = verdict;
      verdictAt.current = performance.now() - readStarted.current;
      setPendingVerdict(verdict);
    } catch (e) {
      if (gen !== readGen.current) return;
      console.error('DailyQuiz: erro ao salvar resultado', e);
      toast.error('A mesa não gravou. Tenta de novo.');
      setSaving(false);
    }
  };

  const revealRef = useRef<() => void>(() => {});
  revealRef.current = () => {
    if (revealLock.current) return;
    const verdict = pendingRef.current;
    if (!verdict || !quiz || !childUid) return;
    const gen = readGen.current;
    revealLock.current = true;
    if (verdict.ok) playProvaHit();
    else playProvaMiss();
    const hold = 1200;
    window.setTimeout(() => {
      if (readGen.current !== gen) return;
      if (!verdict.ok) {
        setJudgeSay(verdict.say);
        pendingRef.current = null;
        setPendingVerdict(null);
        setSaving(false);
        return;
      }
      const finalAnswers = answers;
      const scored = quizScoreOf(quiz.questions, finalAnswers);
      const correct = scored.correct;
      const total = scored.total;
      const r = quizRewards(correct, total, economy);
      void (async () => {
        try {
          await payThenComplete(
            () => FirestoreService.payQuizRewards(childUid, today, r.xp, r.gold),
            () => completeDailyQuiz(childUid, today, {
              score: correct,
              totalQuestions: total,
              xpEarned: r.xp,
              goldEarned: r.gold,
              answers: finalAnswers,
              reflection,
              reflectionNote: verdict.say,
              about: {
                prompt: quiz.reflectionPrompt,
                title: quiz.theme.title,
                lesson: quiz.theme.lesson,
              },
              timings: timingsRef.current,
              attempts: attemptsRef.current,
              launchedOn: village.launchedOn,
              reflectionMs: Math.max(0, Math.round(performance.now() - reflectStarted.current)),
              waiveTheme: waiveThemeRef.current,
            }),
          );
          if (readGen.current !== gen) return;
          setScore(correct);
          setReward(r);
          if (total > 0 && correct / total >= 0.75) playLevelUp();
          else playTaskComplete();
          setJudgeSay(verdict.say);
          setPaid(true);
          localStorage.setItem(QUIZ_DONE_KEY(childUid, today), '1');
          onComplete();
          setSaving(false);
        } catch (e) {
          if (readGen.current !== gen) return;
          console.error('DailyQuiz: erro ao salvar resultado', e);
          toast.error('A mesa não gravou. Tenta de novo.');
          revealLock.current = false;
          setSaving(false);
        }
      })();
    }, hold);
  };

  useEffect(() => {
    if (!saving) return;
    let dead = false;
    let timer = 0;
    const arm = () => {
      if (dead) return;
      const elapsed = performance.now() - readStarted.current;
      setReadMs(elapsed);
      const frame = sageReadFrame(elapsed, verdictAt.current);
      if (frame.kind === 'verdict' && pendingRef.current) {
        revealRef.current();
        return;
      }
      const nextLine = (Math.floor(elapsed / SAGE_LINE_MS) + 1) * SAGE_LINE_MS;
      const nextDot = (Math.floor(elapsed / SAGE_DOT_MS) + 1) * SAGE_DOT_MS;
      timer = window.setTimeout(arm, Math.max(40, Math.min(nextLine, nextDot) - elapsed));
    };
    arm();
    return () => {
      dead = true;
      window.clearTimeout(timer);
    };
  }, [saving, pendingVerdict]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (canClose || (phase === 'prompt' && canLeavePrompt)) postpone();
        return;
      }
      if (e.key !== 'Enter' || e.shiftKey) return;
      if (e.target instanceof HTMLTextAreaElement) return;
      if (phase === 'prompt' && ready && !quiz?.completed) {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const readFrame = saving ? sageReadFrame(readMs, verdictAt.current) : null;

  if (!enabled || !open) return null;
  if (!quiz) {
    if (!stale) return null;
    return (
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 pb-24 sm:p-4 sm:pb-24 mn-veil">
          <div className="mc-modal mn-prova-sheet is-scroll mc-pop mn-child-sheet w-full max-w-3xl" role="dialog" aria-label="Prova do dia">
            <div className="mn-child-body">
              <ProvaTop pips={[]} />
              <div className="mn-prova-scroll-scene">
                <PapyrusUnroll open={1}>
                  <SageOnPaper>
                    <h3 className="mn-papiro-title">A prova de hoje ainda espera</h3>
                  </SageOnPaper>
                  <p>{VERSION_TABLE}</p>
                </PapyrusUnroll>
              </div>
            </div>
            <div className="mn-child-foot">
              <button
                type="button"
                onClick={() => { playClick(); window.location.reload(); }}
                className="mc-btn mc-btn-green min-h-[44px] px-6"
              >
                Recarregar agora
              </button>
              <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                Voltar à Vila
              </button>
            </div>
          </div>
        </div>
      </AnimatePresence>
    );
  }

  const explainText = selected && question ? question.explanation : '';
  const counted = quizScoreOf(quiz.questions, quiz.answers?.length ? quiz.answers : answers);
  const shownAnswers = quiz.answers?.length ? quiz.answers : answers;
  const pips: PipState[] = quiz.questions.map((q, i) => {
    const a = i < shownAnswers.length ? shownAnswers[i] : (phase === 'questions' && i === current && tryPhase === 'done' ? selected : null);
    if (a != null) return q.kind === 'dilemma' || a === q.answer ? 'right' : 'wrong';
    return phase === 'questions' && i === current ? 'now' : 'empty';
  });
  const reflectMin = free ? 0 : reflectionMinWords(village.launchedOn, today);
  const canDeliver = free || reflectionWordCount(reflection) >= reflectMin;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 pb-24 sm:p-4 sm:pb-24 mn-veil">
        <div className="mc-modal mn-prova-sheet is-scroll mc-pop mn-child-sheet w-full max-w-3xl" role="dialog" aria-label="Prova do dia">
          <div className="mn-child-body">
            <ProvaTop pips={pips} />
            <div className="mn-prova-scroll-scene">
              <PapyrusUnroll open={phase === 'lesson' ? lessonWait.p : 1}>
                {phase === 'prompt' && (
                  <>
                    {quiz.completed ? (
                      <>
                        <SageOnPaper icon={FEITO} kicker={`${quiz.score ?? score} de ${counted.total}`}>
                          <h3 className="mn-papiro-title">A prova de hoje fechou</h3>
                        </SageOnPaper>
                        <p>O Sábio já leu.</p>
                      </>
                    ) : shouldOpenReflection(quiz) ? (
                      <>
                        <SageOnPaper icon="btn-conversa" kicker="Falta a frase">
                          <h3 className="mn-papiro-title">As oito respostas estão na mesa</h3>
                        </SageOnPaper>
                        <p>Falta a frase para o Sábio. A Mina ainda espera.</p>
                      </>
                    ) : (
                      <>
                        <SageOnPaper>
                          <h3 className="mn-papiro-title">
                            {required ? 'A prova de hoje ainda espera' : 'A prova de hoje está na Biblioteca'}
                          </h3>
                        </SageOnPaper>
                        <p>
                          {ready
                            ? `Uma ideia na mesa e ${quiz.questions.length} perguntas. A Mina abre depois.`
                            : generating
                              ? 'O Sábio ainda escreve. Um instante.'
                              : error ?? 'A mesa ainda está vazia.'}
                        </p>
                      </>
                    )}
                  </>
                )}

                {phase === 'lesson' && (
                  <>
                    <SageOnPaper icon="subj-tema" kicker="Ideia do dia">
                      <h3 className="mn-papiro-title">{quiz.theme.title}</h3>
                    </SageOnPaper>
                    <p>{quiz.theme.lesson}</p>
                    {quiz.theme.whyItMatters && (
                      <p className="mn-papiro-why">{quiz.theme.whyItMatters}</p>
                    )}
                    {quiz.theme.curiosity && (
                      <div className="mn-papiro-canto">
                        <img src={`${HUD}subj-ciencias.png`} alt="" className="pq-canto-ico" draggable={false} />
                        <p><span className="sr-only">No canto da mesa: </span>{quiz.theme.curiosity}</p>
                      </div>
                    )}
                  </>
                )}

                {phase === 'questions' && question && resumeLine && (
                  <div data-testid="quiz-resume">
                    <SageOnPaper icon={AMPULHETA} kicker="Você voltou" step={`${current + 1} de ${quiz.questions.length}`}>
                      <p className="mn-papiro-title">{resumeLine}</p>
                    </SageOnPaper>
                    <p className="mn-papiro-why">As respostas que você já deu continuam valendo.</p>
                    <button
                      type="button"
                      className="mc-btn mc-btn-green min-h-[44px] px-6 mt-3"
                      onClick={() => { playClick(); stopProvaVoice(); setResumeLine(null); askedAt.current = performance.now(); }}
                    >
                      Continuar
                    </button>
                  </div>
                )}

                {phase === 'questions' && question && !resumeLine && (
                  <>
                    <SageOnPaper
                      icon={question.kind === 'dilemma' ? CORACAO : question.kind === 'lesson' ? 'subj-tema' : subjectOf(question.subject)[1]}
                      kicker={question.kind === 'dilemma' ? 'E você?' : question.kind === 'lesson' ? 'Sobre a ideia' : subjectOf(question.subject)[0]}
                      step={`${current + 1} de ${quiz.questions.length}`}
                    >
                    <div className="flex items-start gap-2">
                      <h3 className="mn-papiro-title flex-1">{question.question}</h3>
                      {question.subject === 'ingles' && question.audioText && tryPhase !== 'nudge' && tryPhase !== 'retry' && (
                        <button
                          type="button"
                          aria-label="Ouvir de novo"
                          title="Ouvir de novo"
                          className="pq-listen shrink-0"
                          onClick={() => {
                            playClick();
                            void playText(question.audioText || '', { lang: 'en', speed: TTS_SPEED_SLOW }).then((played) => {
                              if (!played) return;
                              const prev = attemptsRef.current[current] ?? {};
                              attemptsRef.current[current] = { ...prev, audioPlayed: true };
                            });
                          }}
                        >
                          <img src={`${HUD}btn-som.png`} alt="" draggable={false} />
                        </button>
                      )}
                    </div>
                    </SageOnPaper>
                    <div className="mn-prova-opts">
                      {question.options.map((option, i) => {
                        const isCorrect = option === question.answer;
                        const isFirst = option === selected;
                        const isSecond = option === secondPick;
                        const ladder = retryable(question);
                        const showRight = tryPhase === 'done' && question.kind !== 'dilemma' && (
                          selected === question.answer || !ladder || Boolean(secondPick)
                        );
                        let rowClass = 'mn-prova-opt';
                        if (question.kind === 'dilemma') {
                          // dilema não tem errada (decisão 33): nada fica vermelho. A escolha dele fica marcada
                          // em neutro e a atitude mais justa acende; antes a escolha dele ficava verde (09/10)
                          if (tryPhase === 'done' && isCorrect) rowClass += ' is-right';
                          else if (tryPhase === 'done' && isFirst) rowClass += ' is-mine';
                          else if (tryPhase === 'done') rowClass += ' is-dim';
                        }
                        else if (showRight && isCorrect) rowClass += ' is-right';
                        else if (isFirst && selected !== question.answer) rowClass += ' is-wrong';
                        else if (isSecond && secondPick !== question.answer) rowClass += ' is-wrong';
                        else if (tryPhase === 'done' && !isFirst && !isSecond) rowClass += ' is-dim';
                        const locked = optionsLocked || tryPhase === 'nudge' || tryPhase === 'done' || (tryPhase === 'retry' ? option === selected : Boolean(selected));
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => choose(option)}
                            disabled={locked}
                            className={rowClass}
                          >
                            <span className="mn-prova-opt-letter">{String.fromCharCode(65 + i)}</span>
                            <span className="pq-opt-text">{option}</span>
                            {rowClass.includes('is-right') && <img src={FEITO} alt="" className="pq-opt-seal" draggable={false} />}
                            {rowClass.includes('is-wrong') && <img src={`${HUD}seal-must.png`} alt="" className="pq-opt-seal" draggable={false} />}
                          </button>
                        );
                      })}
                    </div>
                    {(tryPhase === 'nudge' || tryPhase === 'retry') && nudgeText && (
                      <div className="mn-papiro-explain" data-testid="quiz-nudge">
                        <p className="mn-papiro-why">{nudgeText}</p>
                      </div>
                    )}
                    {tryPhase === 'done' && selected && (
                      <div className="mn-papiro-explain" data-testid="quiz-explain">
                        {question.kind !== 'dilemma' && (
                          <p className="mn-papiro-why" data-testid="quiz-result-line">
                            {selected === question.answer
                              ? 'Isso.'
                              : secondPick === question.answer
                                ? resultLine('desc', current)
                                : secondPick
                                  ? resultLine('seg', current)
                                  : resultLine('fato', current)}
                          </p>
                        )}
                        {question.kind === 'dilemma' && (
                          <p className="mn-papiro-why" data-testid="quiz-dilemma-line">
                            {selected === question.answer
                              ? 'Você escolheu a atitude que cuida dos dois lados.'
                              : 'Você escolheu outra atitude. Veja o que a mais justa resolve.'}
                          </p>
                        )}
                        <p>{question.why || question.explanation}</p>
                        {question.trap && <p className="mn-papiro-why">{question.trap}</p>}
                      </div>
                    )}
                  </>
                )}

                {phase === 'results' && (
                  <>
                    {paid ? (
                      <>
                        <SageOnPaper icon={ESTRELA} kicker="Na mesa">
                          <p className="mn-papiro-title pq-score">{score} de {counted.total}</p>
                        </SageOnPaper>
                        <div className="pq-loot mc-pop">
                          <span className="hk-plaque" aria-label={`mais ${reward.xp} XP`}>
                            <img src={STAR} alt="" draggable={false} />
                            <span className="hk-n">+{reward.xp}</span>
                          </span>
                          <span className="hk-plaque is-gold" aria-label={`mais ${reward.gold} gold`}>
                            <img src={GOLD} alt="" draggable={false} />
                            <span className="hk-n">+{reward.gold}</span>
                          </span>
                        </div>
                        <p className="mn-sabio-line">{judgeSay || 'O Sábio leu. A Mina abre.'}</p>
                      </>
                    ) : (
                      <>
                        <SageOnPaper icon="btn-conversa" kicker="O Sábio pergunta" reading={readFrame?.kind === 'line'} />
                        {readFrame?.kind === 'line' && (
                          <p
                            key={readFrame.index}
                            className="mn-papiro-why mn-sabio-line"
                            data-sage={String(readFrame.index)}
                            aria-live="polite"
                          >
                            {sageReadSpeech(
                              readFrame.text,
                              Math.max(0, readMs - readFrame.index * SAGE_LINE_MS),
                              reducedMotion,
                            )}
                          </p>
                        )}
                        {readFrame?.kind === 'verdict' && pendingVerdict && (
                          <p key="veredito" className="mn-papiro-why mn-sabio-line" data-sage="verdict">
                            {pendingVerdict.say}
                          </p>
                        )}
                        {!saving && <p className="mn-papiro-why">{quiz.reflectionPrompt}</p>}
                        {!saving && (village.stats.reflections || 0) < 10 && (
                          <button
                            type="button"
                            className="mc-btn mc-btn-stone min-h-[44px] px-3 mb-2 text-sm"
                            data-testid="reflect-mold"
                            onClick={() => setReflection((prev) => prev.trim() ? prev : 'Hoje eu … porque …')}
                          >
                            Hoje eu … porque …
                          </button>
                        )}
                        <textarea
                          value={reflection}
                          readOnly={saving}
                          onChange={(e) => {
                            setReflection(e.target.value);
                            if (judgeSay) setJudgeSay(null);
                          }}
                          placeholder="Com as suas palavras."
                          rows={4}
                          className={`mn-papiro-write${saving ? ' is-held' : ''}`}
                        />
                        {!saving && judgeSay && (
                          <div className="mn-papiro-explain mn-sabio-line" data-testid="reflect-say">
                            <p className="mn-papiro-why">{judgeSay}</p>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </PapyrusUnroll>
            </div>
          </div>

          <div className="mn-child-foot">
            {phase === 'prompt' && quiz.completed && (
              <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                Voltar à Vila
              </button>
            )}
            {phase === 'prompt' && !quiz.completed && (
              <>
                <button
                  type="button"
                  onClick={() => { if (ready) start(); else void prepare(); }}
                  disabled={generating}
                  className="mc-btn mc-btn-green min-h-[44px] px-6"
                >
                  {shouldOpenReflection(quiz) ? 'Escrever para o Sábio' : ready ? 'Abrir a mesa' : generating ? 'Escrevendo...' : 'Tentar de novo'}
                </button>
                {canLeavePrompt && (
                  <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                    Voltar à Vila
                  </button>
                )}
              </>
            )}
            {phase === 'lesson' && (
              <ReadWaitButton
                clock={free ? { p: 1, ready: true, reduced: true } : lessonWait}
                className="mc-btn-green"
                onFire={() => {
                  playClick();
                  voiceTick.current += 1;
                  stopProvaVoice();
                  setPhase('questions');
                }}
              >
                Começar
              </ReadWaitButton>
            )}
            {phase === 'questions' && !resumeLine && (
              <ReadWaitButton
                text={explainText || question?.question || ''}
                min={EXPLAIN_READ_MS.min}
                max={EXPLAIN_READ_MS.max}
                active={tryPhase === 'done'}
                disabled={tryPhase !== 'done' || saving || (!free && !voiceDone)}
                clock={free ? { p: 1, ready: true, reduced: true } : undefined}
                className="mc-btn-green"
                onFire={goNext}
              >
                {isLast ? 'Escrever' : 'Próxima'}
              </ReadWaitButton>
            )}
            {phase === 'results' && (paid ? (
              <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                Voltar à Vila
              </button>
            ) : saving ? (
              <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                Voltar à Vila
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => { void conclude(); }}
                  disabled={!canDeliver}
                  data-testid="reflect-deliver"
                  className={`mc-btn min-h-[44px] px-6 ${canDeliver ? 'mc-btn-green' : 'mc-btn-stone'}`}
                >
                  Entregar
                  <span className="mc-num ml-2" data-testid="reflect-count">{free ? 'livre' : `${reflectionWordCount(reflection)} / ${reflectMin}`}</span>
                </button>
                <button type="button" onClick={postpone} className="mc-btn mc-btn-stone min-h-[44px] px-6">
                  Voltar à Vila
                </button>
              </>
            ))}
          </div>
        </div>
      </div>
    </AnimatePresence>
  );
};

export default DailyQuiz;
