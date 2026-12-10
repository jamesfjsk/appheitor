// Prova do dia → registro único. Puro.
import { dayNumber } from '../quiz/dailyPrompt';
import type { BankAttempt, QuizTiming } from '../quiz/bankWrite';
import type { AnswerItem } from './answers';
import { quizSkill } from './skills';

interface QuizQuestion {
  question: string;
  options?: string[];
  answer?: string;
  skill?: string;
  kind?: string;
  scenario?: string;
  subject?: string;
  trap?: string;
}

/** `questions` já na ordem da tela (arrangeQuizOptions). */
export function quizAnswers(date: string, questions: QuizQuestion[], answers: string[], timings?: QuizTiming[], attempts?: BankAttempt[]): AnswerItem[] {
  const out: AnswerItem[] = [];
  const day = dayNumber(date);
  questions.forEach((q, i) => {
    const chosen = answers[i];
    const opts = q.options ?? [];
    const tag = quizSkill(q, day);
    if (!tag || chosen === undefined || !opts.includes(chosen)) return;
    const opinion = tag.skill === 'esc_dilema';
    const ok = !opinion && chosen === q.answer;
    const second = attempts?.[i]?.second;
    out.push({
      skill: tag.skill,
      d: tag.d,
      q: q.question,
      opts,
      key: opinion ? -1 : opts.indexOf(q.answer ?? ''),
      pick: opts.indexOf(chosen),
      ok,
      ms: Math.round(timings?.[i]?.msToAnswer ?? 0),
      ...(second && second === q.answer ? { second: true } : {}),
    });
  });
  return out;
}
