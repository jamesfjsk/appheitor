// ========================================
// Fazenda: onde o estado mora (village/{uid}.farm) e as gravações. Tudo por transação, sem regra nova no banco:
// a criança já grava o doc da Vila. Abrir canteiro desconta material da Mina; a troca põe gold no progresso
// e no livro-razão (fonte 'farm'), com o teto do dia dentro da própria fazenda.
// ========================================

import { collection, doc, increment, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { COPPER_PER_GOLD } from '../../config/fazenda';
import { exchange, farmDoc, farmOf, openPlot, type FarmError, type FarmState } from './fazenda';

const villageRef = (uid: string) => doc(db, 'village', uid);
const baseRef = (uid: string) => doc(db, 'englishBase', uid);
const progressRef = (uid: string) => doc(db, 'progress', uid);
const nowIso = (): string => new Date().toISOString();
/** Cada gravação sobe a versão da fazenda (a tela usa a mais nova). */
const bump = (s: FarmState): FarmState => ({ ...s, rev: (s.rev ?? 0) + 1 });

export class FarmRefused extends Error {
  constructor(readonly code: FarmError) {
    super(`fazenda: ${code}`);
  }
}

/** A fazenda ao vivo (e o que veio do banco para quem quiser conferir). */
export function subscribeFarm(uid: string, onChange: (s: FarmState) => void, onError?: (e: Error) => void): () => void {
  return onSnapshot(
    villageRef(uid),
    (snap) => onChange(farmOf(snap.data()?.farm)),
    (e) => onError?.(e),
  );
}

/**
 * Aplica uma ação sobre o estado que está no banco agora (não sobre o da tela).
 * A ação devolve o próximo estado, ou o motivo de não poder.
 */
export async function mutateFarm(uid: string, act: (s: FarmState) => { ok: true; state: FarmState } | { ok: false; error: FarmError }): Promise<FarmState> {
  let out: FarmState | null = null;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(villageRef(uid));
    if (!snap.exists()) throw new Error('A Vila ainda não existe.');
    const r = act(farmOf(snap.data()?.farm));
    if (!r.ok) throw new FarmRefused(r.error);
    const next = bump(r.state);
    tx.update(villageRef(uid), { farm: farmDoc(next), updatedAt: nowIso() });
    out = next;
  });
  return out!;
}

/** Abre o canteiro `index` (tem de ser o próximo) e desconta a madeira e a pedra da Mina. Toque repetido não abre dois. */
export async function openFarmPlot(uid: string, index: number): Promise<{ madeira: number; pedra: number }> {
  let cost = { madeira: 0, pedra: 0 };
  await runTransaction(db, async (tx) => {
    const [vSnap, bSnap] = await Promise.all([tx.get(villageRef(uid)), tx.get(baseRef(uid))]);
    if (!vSnap.exists()) throw new Error('A Vila ainda não existe.');
    const mats = (bSnap.data()?.materials ?? {}) as Record<string, unknown>;
    const have = { madeira: Math.max(0, Number(mats.madeira) || 0), pedra: Math.max(0, Number(mats.pedra) || 0) };
    const cur = farmOf(vSnap.data()?.farm);
    if (cur.plots.length !== index) throw new FarmRefused('ocupado');
    const r = openPlot(cur, have);
    if (!r.ok) throw new FarmRefused(r.error);
    cost = r.cost ?? cost;
    tx.update(villageRef(uid), { farm: farmDoc(bump(r.state)), updatedAt: nowIso() });
    if (cost.madeira || cost.pedra) {
      tx.update(baseRef(uid), {
        'materials.madeira': have.madeira - cost.madeira,
        'materials.pedra': have.pedra - cost.pedra,
        updatedAt: nowIso(),
      });
    }
  });
  return cost;
}

/** Troca o cobre por gold (10 por 1, teto do dia). Devolve o gold que entrou. */
export async function exchangeFarm(uid: string, date: string): Promise<{ gold: number; copperLeft: number }> {
  let out = { gold: 0, copperLeft: 0 };
  await runTransaction(db, async (tx) => {
    const [vSnap, pSnap] = await Promise.all([tx.get(villageRef(uid)), tx.get(progressRef(uid))]);
    if (!vSnap.exists() || !pSnap.exists()) throw new Error('A Vila ainda não existe.');
    const r = exchange(farmOf(vSnap.data()?.farm), date);
    if (!r.ok) throw new FarmRefused(r.error);
    const gold = r.gold ?? 0;
    const before = Number(pSnap.data()?.availableGold) || 0;
    tx.update(villageRef(uid), { farm: farmDoc(bump(r.state)), updatedAt: nowIso() });
    tx.update(progressRef(uid), { availableGold: increment(gold), totalGoldEarned: increment(gold), updatedAt: serverTimestamp() });
    tx.set(doc(collection(db, 'goldTransactions')), {
      userId: uid,
      amount: gold,
      type: 'earned',
      source: 'farm',
      description: `Fazenda: ${gold * COPPER_PER_GOLD} cobre trocados com o Comerciante`,
      metadata: { date, copper: gold * COPPER_PER_GOLD, copperLeft: r.state.copper },
      balanceBefore: before,
      balanceAfter: before + gold,
      createdAt: serverTimestamp(),
    });
    out = { gold, copperLeft: r.state.copper };
  });
  return out;
}
