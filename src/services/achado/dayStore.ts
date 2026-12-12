// Onde o dia do Achado fica guardado. O ensaio (rehearsal.ts) e o banco (dayBank.ts) têm a mesma cara:
// o museu não sabe qual dos dois está usando.
import type { AnswerItem } from '../answers/answers';
import type { AchadoDay } from './record';

export interface DayStore {
  /** Os dias de Achado dele. `oldDone`: hoje ele já fez a prova antiga (dia da troca), e o dia está feito. */
  load(uid: string, today: string): Promise<{ days: AchadoDay[]; oldDone: boolean }>;
  /** Abre o dia. Se já estava aberto, devolve o que foi gravado, para ele voltar ao mesmo dia. */
  begin(day: AchadoDay): Promise<AchadoDay>;
  /** Cada passo vai na hora: palpite, resposta, erro na pergunta em que está. */
  save(uid: string, date: string, patch: Partial<AchadoDay>): Promise<void>;
  /** Voltou de uma recarregada: o pai vê quantas vezes. */
  resumed(uid: string, date: string, at: number): Promise<void>;
  /** Paga, fecha o dia e manda as respostas ao registro único. Chamar de novo não paga duas vezes. */
  finish(day: AchadoDay, patch: Partial<AchadoDay>, log: AnswerItem[]): Promise<void>;
}
