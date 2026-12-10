// Entra no lugar de 'firebase/firestore' nos serviços do Laboratório, só no desenvolvimento (scripts/lab-teste.ts).
// Com o teste desligado, repassa tudo ao Firestore de verdade. Ligado, usa o banco deste navegador (bank.ts).
import * as real from 'firebase/firestore';
import * as fake from './bank';
import { labOn, onLab } from './mode';

export const Timestamp = real.Timestamp;

type Db = real.Firestore;
type Data = Record<string, unknown>;
type Ref = fake.Ref & { db: Db };
type Col = fake.Col & { db: Db };

const rd = (r: Ref): real.DocumentReference => real.doc(r.db, r.path);
const rc = (c: Col): real.Query => real.query(real.collection(c.db, c.col), ...c.filters.map(([f, v]) => real.where(f, '==', v)));

export const serverTimestamp = (): unknown => (labOn() ? fake.serverTimestamp() : real.serverTimestamp());
export const increment = (n: number): unknown => (labOn() ? fake.increment(n) : real.increment(n));
export const deleteField = (): unknown => (labOn() ? fake.deleteField() : real.deleteField());

export const collection = (db: Db, col: string): Col => ({ ...fake.collection(db, col), db });
export const where = fake.where;
export const query = (c: Col, ...filters: Array<[string, unknown]>): Col => ({ ...fake.query(c, ...filters), db: c.db });
export const doc = (a: Db | Col, col?: string, id?: string): Ref => ({ ...fake.doc(a, col, id), db: col === undefined ? (a as Col).db : (a as Db) });

export const getDoc = (r: Ref): Promise<unknown> => (labOn() ? fake.getDoc(r) : real.getDoc(rd(r)));
export const getDocs = (c: Col): Promise<unknown> => (labOn() ? fake.getDocs(c) : real.getDocs(rc(c)));
export const setDoc = (r: Ref, d: Data, o?: { merge?: boolean }): Promise<void> => (labOn() ? fake.setDoc(r, d, o) : real.setDoc(rd(r), d, o ?? {}));
export const updateDoc = (r: Ref, d: Data): Promise<void> => (labOn() ? fake.updateDoc(r, d) : real.updateDoc(rd(r), d));

/** Ao ligar ou desligar o teste, quem está ouvindo troca de banco sem recarregar a página. */
export function onSnapshot(r: Ref | Col, next: (s: unknown) => void, fail?: (e: Error) => void): () => void {
  const listen = (): (() => void) => {
    if (labOn()) return fake.onSnapshot(r, next);
    return 'path' in r ? real.onSnapshot(rd(r), next, fail) : real.onSnapshot(rc(r), next, fail);
  };
  let stop = listen();
  const off = onLab(() => { stop(); stop = listen(); });
  return () => { off(); stop(); };
}

export function runTransaction<T>(db: Db, work: (tx: unknown) => Promise<T>): Promise<T> {
  if (labOn()) return fake.runTransaction(db, work);
  return real.runTransaction(db, (tx) => work({
    get: (r: Ref) => tx.get(rd(r)),
    set: (r: Ref, d: Data, o?: { merge?: boolean }) => { tx.set(rd(r), d, o ?? {}); },
    update: (r: Ref, d: Data) => { tx.update(rd(r), d); },
    delete: (r: Ref) => { tx.delete(rd(r)); },
  }));
}
