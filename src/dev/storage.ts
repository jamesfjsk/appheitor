// Entra no lugar de 'firebase/storage' nos serviços do Laboratório, só no desenvolvimento.
// Com o teste ligado, as fotos da lupa ficam no IndexedDB deste navegador.
import * as real from 'firebase/storage';
import { labOn } from './mode';

const open = (): Promise<IDBDatabase> => new Promise((ok, no) => {
  const r = indexedDB.open('mm-test-lab-fotos', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('fotos');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function ask<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await open();
  try {
    return await new Promise<T>((ok, no) => { const r = f(base.transaction('fotos', mode).objectStore('fotos')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  } finally { base.close(); }
}

interface Place { s: real.FirebaseStorage; path: string }
export const ref = (s: real.FirebaseStorage, path: string): Place => ({ s, path });
export const uploadBytes = (p: Place, blob: Blob, meta?: real.UploadMetadata): Promise<unknown> =>
  (labOn() ? ask('readwrite', (s) => s.put(blob, p.path)) : real.uploadBytes(real.ref(p.s, p.path), blob, meta));
export async function getDownloadURL(p: Place): Promise<string> {
  if (!labOn()) return real.getDownloadURL(real.ref(p.s, p.path));
  const blob = await ask('readonly', (s) => s.get(p.path) as IDBRequest<Blob | undefined>);
  if (!blob) throw new Error('foto não encontrada');
  return URL.createObjectURL(blob);
}
export const clearPhotos = (): Promise<unknown> => ask('readwrite', (s) => s.clear());
