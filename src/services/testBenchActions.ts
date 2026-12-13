import { doc, getDoc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { FirestoreService } from './firestoreService';
import { ensureBase } from './englishBaseService';
import { dailyQuizId } from './dailyQuizService';
import { getLevelFromXP, getXPForLevel } from '../utils/levelSystem';
import { MIX, UNIT_ORDER } from '../config/englishUnits';
import { LEVEL_CAP } from '../config/rules';
import { noteFromScene, noteScene } from '../config/recados';
import { dilemaById } from '../data/dilemas';
import { dilemaContentOf } from './english/dilema';
import type { Material } from '../types/english';
import { addDays } from '../utils/clock';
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

/**
 * Ferraria de teste: o assunto pedido com um dia bom, e medalha em todos os de antes (a segunda sem brilho). Acertando 5 hoje, sai o selo.
 * `fresh`: no primeiro dia do assunto, para ver a lição e a medalha de quem acerta tudo.
 * A Ferraria de hoje reabre; ela é montada de novo quando a Mina abrir.
 */
export async function setTestForge(email: string | null | undefined, uid: string, date: string, unit = 'u5', fresh = false): Promise<void> {
  assertTest(email);
  await ensureBase(uid);
  const plan = doc(db, 'englishPlans', `${uid}_${date}`);
  const snap = await getDoc(plan);
  const contracts = (snap.data()?.contracts ?? {}) as Record<string, { type?: string }>;
  const id = Object.keys(contracts).find((k) => contracts[k]?.type === 'forge');
  if (!id) throw new Error('Abra a Mina uma vez e volte aqui.');
  const before = unit === MIX ? [...UNIT_ORDER] : UNIT_ORDER.slice(0, UNIT_ORDER.findIndex((u) => u === unit));
  await updateDoc(doc(db, 'englishBase', uid), {
    unit: { id: unit, startedOn: addDays(date, -2), forges: fresh ? [] : [{ date: addDays(date, -1), first: 5, max: 6 }] },
    units: Object.fromEntries(before.map((id, i) => [id, { sealedOn: addDays(date, -10 * (before.length - i)), ...(id === 'u2' ? { last: addDays(date, -1), dull: true } : {}) }])),
    reviewQueue: [],
    updatedAt: new Date().toISOString(),
  });
  await updateDoc(plan, { [`contracts.${id}.status`]: 'open', [`contracts.${id}.result`]: null });
}

/** Recado de teste: a cena pedida no Recado de hoje, aberto de novo, no degrau pedido (0 monta, 1 com palavras, 2 livre). */
export async function setTestNote(email: string | null | undefined, uid: string, date: string, sceneId: string, rung: 0 | 1 | 2): Promise<void> {
  assertTest(email);
  await ensureBase(uid);
  const scene = noteScene(sceneId);
  const plan = doc(db, 'englishPlans', `${uid}_${date}`);
  const contracts = ((await getDoc(plan)).data()?.contracts ?? {}) as Record<string, { type?: string }>;
  const id = Object.keys(contracts).find((k) => contracts[k]?.type === 'note');
  if (!id || !scene) throw new Error('Abra a Mina uma vez e volte aqui.');
  await updateDoc(doc(db, 'englishBase', uid), { scaffoldStage: rung, updatedAt: new Date().toISOString() });
  await updateDoc(plan, { [`contracts.${id}.content`]: noteFromScene(scene), [`contracts.${id}.status`]: 'open', [`contracts.${id}.result`]: null });
}

/** Dilema de teste: o pedido entra no lugar da Carta (ou do Dilema) de hoje, aberto de novo. */
export async function setTestDilema(email: string | null | undefined, uid: string, date: string, dilemaId: string): Promise<void> {
  assertTest(email);
  const d = dilemaById(dilemaId);
  const plan = doc(db, 'englishPlans', `${uid}_${date}`);
  const contracts = ((await getDoc(plan)).data()?.contracts ?? {}) as Record<string, { type?: string }>;
  const id = Object.keys(contracts).find((k) => contracts[k]?.type === 'dilema') ?? Object.keys(contracts).find((k) => contracts[k]?.type === 'letter');
  if (!id || !d) throw new Error('Abra a Mina uma vez e volte aqui.');
  await updateDoc(plan, {
    [`contracts.${id}.type`]: 'dilema',
    [`contracts.${id}.material`]: 'pedra',
    [`contracts.${id}.title`]: d.titulo,
    [`contracts.${id}.content`]: dilemaContentOf(d),
    [`contracts.${id}.status`]: 'open',
    [`contracts.${id}.result`]: null,
    [`contracts.${id}.retryUsed`]: false,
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
