// O dia do Achado no banco: dailyQuizzes/{uid}_{data}, o documento da prova (record.ts explica por quê).
// O pagamento usa a mesma chave da prova (`quiz:{data}`): no mesmo dia, nunca paga duas vezes.
import { arrayUnion, collection, doc, getDoc, getDocs, increment, query, runTransaction, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { afterDayDone, dailyQuizId } from '../dailyQuizService';
import { FirestoreService } from '../firestoreService';
import { answerSessionId, keepAnswers, sendAnswers } from '../answers/answerLog';
import type { AnswerItem } from '../answers/answers';
import type { DayStore } from './dayStore';
import { readDay, type AchadoDay } from './record';

const ref = (uid: string, date: string) => doc(db, 'dailyQuizzes', dailyQuizId(uid, date));
/** O Firestore recusa `undefined`. */
const clean = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** O que o dia feito solta na Vila, uma vez só: a marca `afterDone` fica no documento. */
async function release(day: Pick<AchadoDay, 'userId' | 'date'>, score: number, total: number): Promise<void> {
  await afterDayDone(day.userId, day.date, score, total);
  await setDoc(ref(day.userId, day.date), { afterDone: true }, { merge: true });
}

function sendLog(uid: string, date: string, log: AnswerItem[]): void {
  // guardado no aparelho antes de tudo: se a aba fechar no meio, vai para o banco na próxima vez
  keepAnswers(uid, answerSessionId(uid, 'achado', date, 'dia'), 'achado', date, log);
  void sendAnswers(uid).catch((e) => console.warn('registro do achado', e));
}

export const bankStore: DayStore = {
  async load(uid, today) {
    // só igualdades: o Firestore responde sem índice novo, e a prova antiga (com a resposta crua da IA) não vem junto
    const [snap, todayDoc] = await Promise.all([
      getDocs(query(collection(db, 'dailyQuizzes'), where('userId', '==', uid), where('kind', '==', 'achado'))),
      getDoc(ref(uid, today)),
    ]);
    const days = snap.docs.flatMap((d) => readDay(d.data()) ?? []);
    const t = todayDoc.data();
    const oldDone = Boolean(t && t.kind !== 'achado' && t.completed === true);
    // fim de hoje interrompido depois de gravar: a Vila ainda recebe o que é dela
    const cut = days.find((d) => d.date === today && d.completed && !d.afterDone);
    if (cut) void release(cut, cut.score ?? 0, cut.totalQuestions ?? 0).catch((e) => console.warn('Achado: fim interrompido', e));
    void sendAnswers(uid).catch(() => undefined);
    return { days, oldDone };
  },
  async begin(day) {
    const r = ref(day.userId, day.date);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(r);
      const found = snap.exists() ? readDay(snap.data()) : null;
      if (found) return found;
      if (snap.exists() && snap.data().completed === true) throw new Error('a prova antiga de hoje já foi feita');
      // a prova antiga gerada com antecedência e não feita é trocada inteira pelo Achado
      tx.set(r, { ...clean(day), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return day;
    });
  },
  async save(uid, date, patch) {
    const r = ref(uid, date);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(r);
      // dia terminado não muda mais: uma aba antiga não reescreve as respostas
      if (snap.data()?.completed === true) return;
      tx.set(r, { ...clean(patch), userId: uid, date, updatedAt: serverTimestamp() }, { merge: true });
    });
  },
  async resumed(uid, date, at) {
    await setDoc(ref(uid, date), { userId: uid, date, resumes: increment(1), resumeLog: arrayUnion({ at: new Date().toISOString(), question: at + 1 }), updatedAt: serverTimestamp() }, { merge: true });
  },
  async finish(day, patch, log) {
    const r = ref(day.userId, day.date);
    const before = await getDoc(r);
    if (before.data()?.completed === true) return;
    sendLog(day.userId, day.date, log);
    // paga primeiro: se o pagamento falhar, o dia não fecha e ele tenta de novo sem perder nada
    await FirestoreService.payQuizRewards(day.userId, day.date, patch.xpEarned ?? 0, patch.goldEarned ?? 0);
    await setDoc(r, { ...clean(patch), userId: day.userId, date: day.date, completedAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
    await release(day, patch.score ?? 0, patch.totalQuestions ?? 0);
  },
};
