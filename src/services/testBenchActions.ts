import { doc, getDoc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { FirestoreService } from './firestoreService';
import { ensureBase } from './englishBaseService';
import { dailyQuizId } from './dailyQuizService';
import { getLevelFromXP, getXPForLevel } from '../utils/levelSystem';
import { LEVEL_CAP } from '../config/rules';
import type { Material } from '../types/english';
import { isTestAccount } from './testBench';

function assertTest(email: string | null | undefined): void {
  if (!isTestAccount(email)) throw new Error('Só a conta de teste.');
}

export async function grantTestGold(email: string | null | undefined, uid: string, amount: number): Promise<void> {
  assertTest(email);
  const qty = Math.trunc(amount);
  if (!qty) return;
  await FirestoreService.adjustGoldManually(uid, qty, 'bancada de teste', uid);
}

export async function grantTestMaterial(email: string | null | undefined, uid: string, material: Material, amount: number): Promise<void> {
  assertTest(email);
  const qty = Math.trunc(amount);
  if (!qty) return;
  await ensureBase(uid);
  await updateDoc(doc(db, 'englishBase', uid), {
    [`materials.${material}`]: increment(qty),
    updatedAt: new Date().toISOString(),
  });
}

/** Fecha a prova de hoje sem pagar gold. A Mina e o Mercado deixam de pedir a prova. */
export async function skipTestQuiz(email: string | null | undefined, uid: string, date: string): Promise<void> {
  assertTest(email);
  const ref = doc(db, 'dailyQuizzes', dailyQuizId(uid, date));
  const snap = await getDoc(ref);
  const data = snap.exists() ? snap.data() : {};
  const questions = Array.isArray(data.questions) ? data.questions.length : 0;
  const reflection = typeof data.reflection === 'string' && data.reflection.trim()
    ? data.reflection
    : 'Prova fechada na conta de teste.';
  await setDoc(ref, {
    userId: uid,
    date,
    status: 'completed',
    completed: true,
    awaitingReflection: false,
    score: Number(data.score) || 0,
    totalQuestions: Number(data.totalQuestions) || questions,
    xpEarned: Number(data.xpEarned) || 0,
    goldEarned: Number(data.goldEarned) || 0,
    reflection,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

/** Grava o XP do nível pedido. Não abre a fila de presentes. */
export async function setTestLevel(email: string | null | undefined, uid: string, level: number): Promise<number> {
  assertTest(email);
  const next = Math.min(LEVEL_CAP, Math.max(1, Math.trunc(level)));
  const totalXP = getXPForLevel(next);
  await updateDoc(doc(db, 'progress', uid), {
    totalXP,
    level: getLevelFromXP(totalXP),
  });
  return next;
}
