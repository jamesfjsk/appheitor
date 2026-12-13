// Cadeados que a criança já viu quebrar hoje. O mapa mantém o cadeado cheio pendurado, tremendo,
// até ela abrir a cena e ver ele quebrar: a quebra é o momento, não uma troca silenciosa de desenho.
import type { ChestLockId } from './chest';

const EVENT = 'mm-bau-seen';
const keyOf = (uid: string, date: string, preview: boolean) => `mm-bau-visto:${uid}:${date}${preview ? ':teste' : ''}`;

export function seenLocks(uid: string | null | undefined, date: string, preview = false): ChestLockId[] {
  if (!uid || typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(uid, date, preview)) || '[]');
    return Array.isArray(raw) ? raw.filter((x): x is ChestLockId => x === 'mina' || x === 'jogos' || x === 'missoes') : [];
  } catch {
    return [];
  }
}

export function markLockSeen(uid: string | null | undefined, date: string, id: ChestLockId, preview = false): void {
  if (!uid || typeof localStorage === 'undefined') return;
  const now = seenLocks(uid, date, preview);
  if (now.includes(id)) return;
  try {
    // só o dia de hoje importa: as chaves de outros dias saem
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`mm-bau-visto:${uid}:`) && !k.startsWith(`mm-bau-visto:${uid}:${date}`)) localStorage.removeItem(k);
    }
    localStorage.setItem(keyOf(uid, date, preview), JSON.stringify([...now, id]));
  } catch {
    // sem espaço: o mapa só vai mostrar o cadeado tremendo de novo
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearSeenLocks(uid: string | null | undefined, date: string, preview = false): void {
  if (!uid || typeof localStorage === 'undefined') return;
  localStorage.removeItem(keyOf(uid, date, preview));
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeSeenLocks(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}
