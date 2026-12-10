// Casos do Inspetor da Vila no Firestore (docs/LABORATORIO.md).
// cases/{id}: a criança cria e responde; avaliar, guardar e marcar que entrou é do pai.
// careers/{uid}.inspetor: contrato, título e envelopes, só o pai escreve. O envelope vira gold
// quando a criança abre no sábado: goldTransactions/salario_{uid}_{sábado} impede pagar duas vezes.

import {
  collection, doc, increment, onSnapshot, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, type DocumentData,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../config/firebase';
import { INSPECTOR_RANKS, KIND, SHIPPED_GOLD, type InspectorRank } from '../config/inspetor';
import { addDays, getTodayBrazil } from '../utils/clock';
import {
  addToEnvelope, caseGold, countCases, envelopeGold, envelopeKey, inspectorRank, paydayFor, rankDef, salaryTxId, settleCase, weekOf,
  type CaseDraft, type CaseWhere, type Envelope, type Envelopes, type Grade, type VillageCase,
} from './village/cases';

export interface InspectorState {
  startedAt: string;
  rank: InspectorRank;
  envelopes: Envelopes;
  /** Título novo ainda não comemorado na tela dele. */
  promotions: Partial<Record<InspectorRank, string>>;
}

export { contractKey, envelopeKey, lensKey, openedEnvelopes, rankSeenKey, roundKey, shippedSeenKey } from './village/cases';

const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function fromInspector(raw: DocumentData | undefined): InspectorState | null {
  const i = raw?.inspetor as Record<string, unknown> | undefined;
  if (!i || typeof i.startedAt !== 'string' || i.active === false) return null;
  return {
    startedAt: i.startedAt,
    rank: INSPECTOR_RANKS.some((r) => r.id === i.rank) ? (i.rank as InspectorRank) : 'observador',
    envelopes: (i.envelopes && typeof i.envelopes === 'object' ? i.envelopes : {}) as Envelopes,
    promotions: (i.promotions && typeof i.promotions === 'object' ? i.promotions : {}) as InspectorState['promotions'],
  };
}

export function subscribeInspector(uid: string, onChange: (s: InspectorState | null) => void): () => void {
  return onSnapshot(doc(db, 'careers', uid), (s) => onChange(s.exists() ? fromInspector(s.data()) : null), () => onChange(null));
}

const byDate = (a: VillageCase, b: VillageCase): number => (a.createdAt < b.createdAt ? -1 : 1);

export function subscribeCases(uid: string, onChange: (list: VillageCase[]) => void): () => void {
  return onSnapshot(
    query(collection(db, 'cases'), where('userId', '==', uid)),
    (s) => onChange(s.docs.map((d) => ({ ...(d.data() as VillageCase), id: d.id })).sort(byDate)),
    (e) => { console.warn('casos', e); onChange([]); },
  );
}

// ---------- criança ----------

const cleanClues = (c: CaseDraft['clues']): CaseDraft['clues'] =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [k, (v ?? '').trim().slice(0, 600)]).filter(([, v]) => v));

/** Manda o caso. A foto é ajuda: se ela não subir, o caso vai assim mesmo. */
export async function sendCase(uid: string, draft: CaseDraft, at?: CaseWhere, shot?: Blob | null): Promise<string> {
  const r = doc(collection(db, 'cases'));
  let path: string | undefined;
  if (shot) {
    try {
      path = `proofs/${uid}/cases/${r.id}.jpg`;
      await uploadBytes(ref(storage, path), shot, { contentType: 'image/jpeg' });
    } catch (e) {
      console.warn('casos: foto', e);
      path = undefined;
    }
  }
  await setDoc(r, clean({
    v: 1,
    userId: uid,
    kind: draft.kind,
    clues: cleanClues(draft.clues),
    repeats: draft.repeats,
    round: draft.round,
    where: at ? clean({ ...at, shot: path }) : undefined,
    status: 'enviado',
    by: 'child',
    createdOn: getTodayBrazil(),
    createdAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  }));
  return r.id;
}

/** Completa pistas ou responde ao pai, enquanto o caso ainda não foi avaliado. */
export async function improveCase(c: VillageCase, change: { clues?: CaseDraft['clues']; answer?: string }): Promise<void> {
  const talk = c.talk?.map((t, i, all) => (change.answer && i === all.length - 1 ? { ...t, a: change.answer.trim().slice(0, 600) } : t));
  await updateDoc(doc(db, 'cases', c.id), clean({
    clues: change.clues ? cleanClues({ ...c.clues, ...change.clues }) : undefined,
    talk: change.answer ? talk : undefined,
    // caso aberto pelo pai: a semana que conta é a da resposta
    sentOn: change.answer && c.by === 'admin' && !c.sentOn ? getTodayBrazil() : undefined,
    status: 'enviado',
    updatedAt: serverTimestamp(),
  }));
}

export async function markSeen(uid: string, key: string): Promise<void> {
  await updateDoc(doc(db, 'village', uid), { [`claimed.${key}`]: new Date().toISOString(), updatedAt: new Date().toISOString() });
}

/** Abre o envelope do sábado: salário e extra viram gold. Devolve o que saiu, ou null se já tinha aberto. */
export async function openEnvelope(uid: string, payday: string): Promise<{ env: Envelope; gold: number; before: number } | null> {
  if (payday > getTodayBrazil()) throw new Error('Este envelope abre no sábado.');
  return runTransaction(db, async (tx) => {
    const cRef = doc(db, 'careers', uid); const pRef = doc(db, 'progress', uid); const vRef = doc(db, 'village', uid);
    const gRef = doc(db, 'goldTransactions', salaryTxId(uid, payday));
    const [c, p, g] = [await tx.get(cRef), await tx.get(pRef), await tx.get(gRef)];
    const env = fromInspector(c.data())?.envelopes[payday];
    if (!env || g.exists() || !p.exists()) return null;
    const gold = envelopeGold(env);
    const before = Number(p.data()?.availableGold) || 0;
    tx.update(pRef, { availableGold: increment(gold), totalGoldEarned: increment(gold), updatedAt: serverTimestamp() });
    tx.set(gRef, {
      userId: uid, amount: gold, type: 'earned', source: 'salary',
      description: `Salário de ${rankDef(env.rank).name}`,
      metadata: { payday, salary: env.salary, bonus: env.bonus, round: env.round ?? 0, cases: env.cases },
      balanceBefore: before, balanceAfter: before + gold, createdAt: serverTimestamp(),
    });
    tx.update(vRef, { [`claimed.${envelopeKey(payday)}`]: new Date().toISOString(), updatedAt: new Date().toISOString() });
    return { env, gold, before };
  });
}

export const shotUrl = (path: string): Promise<string | null> => getDownloadURL(ref(storage, path)).catch(() => null);

// ---------- pai ----------

export async function hireInspector(uid: string, today: string): Promise<void> {
  const r = doc(db, 'careers', uid);
  await runTransaction(db, async (tx) => {
    const s = await tx.get(r);
    const had = s.data()?.inspetor as Record<string, unknown> | undefined;
    tx.set(r, { userId: uid, inspetor: had ? { active: true } : { active: true, startedAt: today, rank: 'observador', envelopes: {}, promotions: { observador: today } } }, { merge: true });
  });
}

export const pauseInspector = (uid: string): Promise<void> => updateDoc(doc(db, 'careers', uid), { 'inspetor.active': false });

/** Um caso aberto pelo pai, para ele investigar. */
export async function openCaseForChild(uid: string, kind: VillageCase['kind'], clue: string, question: string): Promise<void> {
  const r = doc(collection(db, 'cases'));
  await setDoc(r, {
    v: 1, userId: uid, kind, clues: { viu: clue.trim() }, status: 'pergunta', talk: [{ q: question.trim() }], by: 'admin',
    createdOn: getTodayBrazil(), createdAt: new Date().toISOString(), updatedAt: serverTimestamp(), createdBy: auth.currentUser?.uid ?? '',
  });
}

/** Põe gold no envelope e recalcula o título. `list` já traz o caso como vai ficar. */
async function payIntoEnvelope(
  uid: string, c: VillageCase, list: VillageCase[],
  pay: (s: InspectorState, opened: boolean, today: string) => { next: Envelopes; patch: DocumentData },
): Promise<InspectorRank | null> {
  return runTransaction(db, async (tx) => {
    const cr = doc(db, 'careers', uid); const ca = doc(db, 'cases', c.id);
    const [career, fresh, spent] = [await tx.get(cr), await tx.get(ca), await tx.get(doc(db, 'goldTransactions', salaryTxId(uid, weekOf(c))))];
    const state = fromInspector(career.data());
    if (!state) throw new Error('Contrate o inspetor antes de avaliar.');
    if (!fresh.exists() || fresh.data().status !== c.status) throw new Error('Este caso mudou. Abra de novo.');
    const today = getTodayBrazil();
    const { next, patch } = pay(state, spent.exists(), today);
    const rank = inspectorRank(countCases(list), state.rank);
    const rose = rank !== state.rank;
    // só guarda os envelopes recentes: os antigos já são extrato
    const keep = Object.fromEntries(Object.entries(next).filter(([d]) => d >= addDays(today, -120)));
    tx.update(ca, { ...patch, updatedAt: serverTimestamp() });
    tx.update(cr, { 'inspetor.envelopes': keep, 'inspetor.rank': rank, ...(rose ? { [`inspetor.promotions.${rank}`]: today } : {}) });
    return rose ? rank : null;
  });
}

export function approveCase(uid: string, c: VillageCase, all: VillageCase[], impact: Grade, explain: Grade, note: string): Promise<InspectorRank | null> {
  const review = (gold: number, round: number, payday: string) => clean({ impact, explain, gold, round: round || undefined, note: note.trim() || undefined, at: new Date().toISOString(), payday });
  const after = all.map((x) => (x.id === c.id ? { ...x, status: 'aprovado' as const, review: review(0, 0, '') } : x));
  return payIntoEnvelope(uid, c, after, (state, opened, today) => {
    const s = settleCase(state.envelopes, c, after, caseGold(c.kind, impact, explain), state.rank, opened, today);
    return { next: s.next, patch: { status: 'aprovado', review: review(s.added, s.round, s.payday) } };
  });
}

export function shipCase(uid: string, c: VillageCase, all: VillageCase[], note: string): Promise<InspectorRank | null> {
  const after = all.map((x) => (x.id === c.id ? { ...x, status: 'entrou' as const } : x));
  return payIntoEnvelope(uid, c, after, (state, _opened, today) => {
    const payday = paydayFor(today);
    const { next, added } = addToEnvelope(state.envelopes, payday, SHIPPED_GOLD, c.id, state.rank);
    return { next, patch: { status: 'entrou', shipped: clean({ on: today, note: note.trim() || undefined, gold: added, payday }) } };
  });
}

export async function askAboutCase(c: VillageCase, question: string): Promise<void> {
  await updateDoc(doc(db, 'cases', c.id), { status: 'pergunta', talk: [...(c.talk ?? []), { q: question.trim() }], updatedAt: serverTimestamp() });
}

export async function keepCase(c: VillageCase, why: string): Promise<void> {
  await updateDoc(doc(db, 'cases', c.id), { status: 'guardado', kept: why.trim() || `${KIND[c.kind].label}: visto e guardado.`, updatedAt: serverTimestamp() });
}
