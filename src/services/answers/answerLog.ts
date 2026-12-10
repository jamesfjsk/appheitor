// ========================================
// Grava o registro único em answerLog/{sessão} e atualiza learning/{uid}.levels na mesma transação.
// Cada resposta fica guardada no aparelho até a sessão chegar ao banco: fechar a aba não perde nada.
// ========================================

import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { getAppVersion } from '../observability';
import { applyAnswers, checkAnswers, emptyLevels, guessingAlert, type AnswerGame, type AnswerItem, type Levels } from './answers';

interface Pending {
  game: AnswerGame;
  date: string;
  items: AnswerItem[];
}

const KEY = (uid: string): string => `mm_answers_${uid}`;

function readPending(uid: string): Record<string, Pending> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY(uid)) || '{}') as Record<string, Pending>;
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function writePending(uid: string, all: Record<string, Pending>): void {
  try {
    localStorage.setItem(KEY(uid), JSON.stringify(all));
  } catch {
    /* sem espaço no aparelho: a sessão ainda vai para o banco no fim */
  }
}

export const answerSessionId = (uid: string, game: AnswerGame, date: string, mark: string | number = Date.now()): string => `${uid}_${date}_${game}_${mark}`;

/** Guarda no aparelho o que já foi respondido nesta sessão. */
export function keepAnswers(uid: string, id: string, game: AnswerGame, date: string, items: AnswerItem[]): void {
  if (!items.length) return;
  writePending(uid, { ...readPending(uid), [id]: { game, date, items } });
}

export function readLevels(raw: unknown): Levels {
  const row = (raw && typeof raw === 'object' ? raw : {}) as Partial<Levels>;
  return { ...emptyLevels(), areas: row.areas ?? {}, skills: row.skills ?? {} };
}

export async function getLevels(uid: string): Promise<Levels> {
  const snap = await getDoc(doc(db, 'learning', uid));
  return readLevels(snap.data()?.levels);
}

async function send(uid: string, id: string, p: Pending): Promise<void> {
  const items = checkAnswers(p.items);
  const logRef = doc(db, 'answerLog', id);
  const learnRef = doc(db, 'learning', uid);
  await runTransaction(db, async (tx) => {
    const [log, learning] = await Promise.all([tx.get(logRef), tx.get(learnRef)]);
    if (log.exists()) return;
    const levels = applyAnswers(readLevels(learning.data()?.levels), items, p.date);
    tx.set(logRef, {
      v: 1,
      userId: uid,
      game: p.game,
      date: p.date,
      items,
      total: items.filter((x) => x.key >= 0).length,
      right: items.filter((x) => x.key >= 0 && x.ok).length,
      valid: items.filter((x) => x.key >= 0 && x.valid).length,
      guessing: guessingAlert(items),
      app: getAppVersion(),
      createdAt: serverTimestamp(),
    });
    tx.set(learnRef, { userId: uid, levels }, { merge: true });
  });
}

/** Manda para o banco tudo o que está guardado no aparelho, menos a sessão que ainda está aberta. */
export async function sendAnswers(uid: string, open?: string): Promise<void> {
  for (const [id, p] of Object.entries(readPending(uid))) {
    if (id === open) continue;
    try {
      await send(uid, id, p);
      const rest = readPending(uid);
      delete rest[id];
      writePending(uid, rest);
    } catch (e) {
      console.warn('registro de respostas', e);
      return;
    }
  }
}
