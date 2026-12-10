// Teste do Laboratório: um Firestore de mentira, guardado só neste navegador.
// Cobre o que casesService, careerService e assignmentsService usam. Quem decide entre ele e o de verdade é firestore.ts.
import { Timestamp } from 'firebase/firestore';

export { Timestamp };

type Data = Record<string, unknown>;
export interface Ref { path: string; id: string }
export interface Col { col: string; filters: Array<[string, unknown]> }
interface Op { op: 'now' | 'add' | 'del'; by?: number }

const KEY = 'mm-test-lab-banco';
const OP = Symbol('teste');
const isOp = (v: unknown): v is Op => typeof v === 'object' && v !== null && OP in v;
const op = (o: Op): Op => ({ ...o, [OP]: true }) as Op;
export const serverTimestamp = (): unknown => op({ op: 'now' });
export const increment = (by: number): unknown => op({ op: 'add', by });
export const deleteField = (): unknown => op({ op: 'del' });

const plain = (v: unknown): v is Data => typeof v === 'object' && v !== null && Object.getPrototypeOf(v) === Object.prototype;
const pack = (v: unknown): unknown => {
  if (v instanceof Timestamp) return { $t: v.toMillis() };
  if (Array.isArray(v)) return v.map(pack);
  return plain(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)])) : v;
};
const unpack = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(unpack);
  if (!plain(v)) return v;
  return typeof v.$t === 'number' ? Timestamp.fromMillis(v.$t) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x)]));
};

export type Bank = Record<string, Data>;
const read = (): Bank => { try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Bank; } catch { return {}; } };
const subs = new Set<() => void>();
const ping = (): void => subs.forEach((f) => f());
/** Com duas janelas abertas, o que o pai faz numa aparece na do filho. */
window.addEventListener('storage', (e) => { if (e.key === KEY) ping(); });

export const bank = (): Bank => read();
export function saveBank(b: Bank): void { localStorage.setItem(KEY, JSON.stringify(b)); setTimeout(ping, 40); }
export const onBank = (f: () => void): (() => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** O Firestore de verdade recusa `undefined`: aqui também, para o erro aparecer no teste. */
function check(v: unknown, at: string): void {
  if (v === undefined) throw new Error(`Campo sem valor: ${at}`);
  if (Array.isArray(v)) v.forEach((x, i) => check(x, `${at}[${i}]`));
  else if (plain(v) && !isOp(v)) Object.entries(v).forEach(([k, x]) => check(x, `${at}.${k}`));
}
function put(into: Data, key: string, v: unknown, merge: boolean): void {
  if (isOp(v)) {
    if (v.op === 'del') delete into[key];
    else into[key] = v.op === 'now' ? { $t: Date.now() } : (Number(into[key]) || 0) + (v.by ?? 0);
  } else if (plain(v)) {
    const base: Data = merge && plain(into[key]) ? (into[key] as Data) : {};
    Object.entries(v).forEach(([k, x]) => put(base, k, x, merge));
    into[key] = base;
  } else into[key] = pack(v);
}

type Write = (b: Bank) => void;
const setW = (r: Ref, d: Data, merge?: boolean): Write => (b) => {
  check(d, r.path);
  const base = merge ? (b[r.path] ?? {}) : {};
  Object.entries(d).forEach(([k, v]) => put(base, k, v, Boolean(merge)));
  b[r.path] = base;
};
const updW = (r: Ref, d: Data): Write => (b) => {
  check(d, r.path);
  const base = b[r.path];
  if (!base) throw new Error(`Documento não existe: ${r.path}`);
  for (const [k, v] of Object.entries(d)) {
    const path = k.split('.');
    let at = base;
    for (const p of path.slice(0, -1)) { if (!plain(at[p])) at[p] = {}; at = at[p] as Data; }
    put(at, path[path.length - 1]!, v, false);
  }
};
const run = (list: Write[]): void => { const b = read(); list.forEach((w) => w(b)); saveBank(b); };

export const collection = (_db: unknown, col: string): Col => ({ col, filters: [] });
export const where = (field: string, sign: string, value: unknown): [string, unknown] => {
  if (sign !== '==') throw new Error(`Teste do Laboratório: filtro ${sign} não existe aqui.`);
  return [field, value];
};
export const query = (c: Col, ...filters: Array<[string, unknown]>): Col => ({ col: c.col, filters });
export function doc(a: unknown, col?: string, id?: string): Ref {
  if (col !== undefined && id !== undefined) return { path: `${col}/${id}`, id };
  const fresh = `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return { path: `${(a as Col).col}/${fresh}`, id: fresh };
}

const snapOf = (r: Ref, b: Bank) => { const d = b[r.path]; return { id: r.id, exists: () => Boolean(d), data: () => (d ? (unpack(d) as Data) : undefined) }; };
const listOf = (c: Col, b: Bank) => {
  const docs = Object.keys(b)
    .filter((p) => p.startsWith(`${c.col}/`) && c.filters.every(([f, v]) => b[p]![f] === v))
    .map((p) => snapOf({ path: p, id: p.slice(c.col.length + 1) }, b));
  return { docs, empty: !docs.length, size: docs.length };
};
const anyOf = (r: Ref | Col, b: Bank) => ('path' in r ? snapOf(r, b) : listOf(r, b));

export const getDoc = async (r: Ref) => snapOf(r, read());
export const getDocs = async (c: Col) => listOf(c, read());
export const setDoc = async (r: Ref, d: Data, o?: { merge?: boolean }): Promise<void> => run([setW(r, d, o?.merge)]);
export const updateDoc = async (r: Ref, d: Data): Promise<void> => run([updW(r, d)]);

export function onSnapshot(r: Ref | Col, next: (s: unknown) => void): () => void {
  let last = '';
  const f = (): void => {
    const b = read();
    const now = 'path' in r ? JSON.stringify(b[r.path] ?? null) : JSON.stringify(listOf(r, b).docs.map((d) => [d.id, b[`${r.col}/${d.id}`]]));
    if (now === last) return;
    last = now;
    next(anyOf(r, b));
  };
  const t = setTimeout(f, 60);
  const off = onBank(f);
  return () => { clearTimeout(t); off(); };
}

export async function runTransaction<T>(_db: unknown, work: (tx: unknown) => Promise<T>): Promise<T> {
  const list: Write[] = [];
  const out = await work({
    get: async (r: Ref) => {
      if (list.length) throw new Error('Na transação, toda leitura vem antes das gravações.');
      return snapOf(r, read());
    },
    set: (r: Ref, d: Data, o?: { merge?: boolean }) => { list.push(setW(r, d, o?.merge)); },
    update: (r: Ref, d: Data) => { list.push(updW(r, d)); },
  });
  run(list);
  return out;
}
