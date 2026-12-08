import { seedFromString, seededShuffle } from './shuffle';

/** Tempo mínimo da Carta se ele parar o áudio ou a voz falhar. 600 ms por palavra, entre 12 s e 45 s. */
export function letterGateMs(words: number): number {
  const n = Number.isFinite(words) ? Math.max(0, words) : 0;
  return Math.min(45000, Math.max(12000, n * 600));
}

export interface LetterAsk {
  struck: number[];
  misses: number;
  open: boolean;
  mark: 'found' | 'shown' | null;
  showId: number | null;
}

export const letterAskEmpty = (): LetterAsk => ({ struck: [], misses: 0, open: false, mark: null, showId: null });

/** Compreensão: a frase certa abre as opções; uma errada não; duas erradas abrem com a certa marcada. */
export function letterQuestionStep(state: LetterAsk, sentenceId: number, evidence: boolean, correctId: number): LetterAsk {
  if (state.open) return state;
  if (evidence) return { ...state, open: true, mark: 'found' };
  const misses = state.misses + 1;
  const struck = state.struck.includes(sentenceId) ? state.struck : [...state.struck, sentenceId];
  if (misses >= 2) return { struck, misses, open: true, mark: 'shown', showId: correctId };
  return { struck, misses, open: false, mark: null, showId: null };
}

/**
 * Ordem das opções na tela. A IA e o banco põem a certa em primeiro em 74% das perguntas
 * (161 de 219, revisão de 08/12/2026): sem embaralhar, a primeira opção bastava.
 * Mesmo contrato, mesma ordem. Devolve índices originais: a nota continua no índice gravado.
 */
export function letterOptionOrder(count: number, key: string): number[] {
  const idx = Array.from({ length: Math.max(0, count) }, (_, i) => i);
  return seededShuffle(idx, seedFromString(key));
}

/**
 * Acerto que conta ponto. Na compreensão, depois de 2 frases erradas o app mostra a frase certa:
 * aí ele vê a resposta, aprende com ela, mas não ganha o ponto (39 de 50 eram "mostrada").
 */
export function letterHitCounts(kind: string, correct: boolean | null, mark: LetterAsk['mark']): boolean {
  if (!correct) return false;
  return !(kind === 'comprehension' && mark === 'shown');
}
