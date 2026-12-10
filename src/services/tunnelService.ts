// ========================================
// Túnel: fecha uma descida. A primeira do dia paga material e XP; todas valem recorde
// e cada chefe paga gold, com teto por dia.
// Recordes em village.records, contagem em village.stats, resumo em englishSessions (game 'tunnel').
// ========================================

import { collection, doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { initialBaseDoc } from '../config/englishBase';
import { initialVillageDoc } from '../config/village';
import { getLevelFromXP } from '../utils/levelSystem';
import { getTodayBrazil } from '../utils/clock';
import { fromBaseDoc } from './englishBaseService';
import { fromVillageDoc } from './villageService';
import { claimKey, hasClaim } from './village/claims';
import { addVillageStats } from './village/stats';
import { bumpVillage } from './village/statsBump';
import { RUNS_PER_DAY, bossGold, dayStats, goldToday, rareLevels, runsToday, tunnelPay, type TunnelPay, type TunnelRun } from './village/tunnel';
import type { Material } from '../types/english';

export interface TunnelResult extends TunnelPay {
  gold: number;
  rares: Array<'esmeralda' | 'diamante'>;
  bestScore: boolean;
  bestDepth: boolean;
  runsLeft: number;
  previousXP: number;
  totalXP: number;
}

/** Acertos por regra: { regra: [certas, total] } (o pai lê no painel; ninguém vê as respostas). */
function byRule(run: Pick<TunnelRun, 'log'>): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  for (const x of run.log) {
    const r = out[x.rule] ?? [0, 0];
    out[x.rule] = [r[0] + (x.ok ? 1 : 0), r[1] + 1];
  }
  return out;
}

export async function completeTunnel(uid: string, date: string, run: TunnelRun, durationSec: number, opts?: { unlimited?: boolean }): Promise<TunnelResult> {
  if (!uid) throw new Error('Entre com a conta da criança para jogar.');
  if (date !== getTodayBrazil()) throw new Error('O dia virou. Abra a Mina de novo.');
  const now = new Date().toISOString();
  const vRef = doc(db, 'village', uid);
  const bRef = doc(db, 'englishBase', uid);
  const pRef = doc(db, 'progress', uid);
  const sRef = doc(collection(db, 'englishSessions'));
  let out: TunnelResult | null = null;

  await runTransaction(db, async (tx) => {
    const [vSnap, bSnap, pSnap] = await Promise.all([tx.get(vRef), tx.get(bRef), tx.get(pRef)]);
    const village = vSnap.exists() ? fromVillageDoc(uid, (vSnap.data() || {}) as Record<string, unknown>) : initialVillageDoc(uid, now);
    const base = bSnap.exists() ? fromBaseDoc(uid, (bSnap.data() || {}) as Record<string, unknown>) : initialBaseDoc(uid, now);
    const done = runsToday(village.stats, date);
    if (!opts?.unlimited && done >= RUNS_PER_DAY) throw new Error('As descidas de hoje acabaram. Amanhã tem mais.');

    const pay = tunnelPay(run, done === 0);
    const gold = pSnap.exists() ? bossGold(run.bosses, goldToday(village.stats, date)) : 0;
    const materials = { ...base.materials };
    for (const [m, n] of Object.entries(pay.materials)) materials[m as Material] = (materials[m as Material] || 0) + (n || 0);

    const claimed = { ...village.claimed };
    const rare = { ...village.rare };
    const rares: TunnelResult['rares'] = [];
    for (const r of rareLevels(run.bosses)) {
      const key = claimKey('tunnel', 'nivel', r.level);
      if (hasClaim(village, key)) continue;
      claimed[key] = now;
      rare[r.rare] += 1;
      rares.push(r.rare);
    }

    const prev = village.records;
    const records = {
      ...prev,
      tunnelScore: Math.max(prev.tunnelScore || 0, run.score),
      tunnelDepth: Math.max(prev.tunnelDepth || 0, run.depth),
      tunnelLevel: Math.max(prev.tunnelLevel || 0, run.level),
      tunnelCombo: Math.max(prev.tunnelCombo || 0, run.maxCombo),
    };
    const stats = { ...addVillageStats(village.stats, { tunnelRuns: 1, tunnelRight: run.right, tunnelBosses: run.bosses }), ...dayStats(village.stats, date, gold) };
    const previousXP = Number(pSnap.data()?.totalXP) || 0;
    const totalXP = previousXP + pay.xp;

    if (vSnap.exists()) tx.update(vRef, { claimed, rare, records, stats, updatedAt: now });
    else tx.set(vRef, { ...village, claimed, rare, records, stats, updatedAt: now });
    if (Object.keys(pay.materials).length) {
      if (bSnap.exists()) tx.update(bRef, { materials, updatedAt: now });
      else tx.set(bRef, { ...base, materials, updatedAt: now });
    }
    if (pSnap.exists() && (pay.xp > 0 || gold > 0)) {
      tx.update(pRef, {
        ...(pay.xp > 0 ? { totalXP, level: getLevelFromXP(totalXP) } : {}),
        ...(gold > 0 ? { availableGold: increment(gold), totalGoldEarned: increment(gold) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
    if (gold > 0) {
      const before = Number(pSnap.data()?.availableGold) || 0;
      tx.set(doc(collection(db, 'goldTransactions')), {
        userId: uid,
        amount: gold,
        type: 'earned',
        source: 'tunnel',
        description: `Túnel: ${run.bosses === 1 ? '1 chefe vencido' : `${run.bosses} chefes vencidos`}`,
        metadata: { date, bosses: run.bosses },
        balanceBefore: before,
        balanceAfter: before + gold,
        createdAt: serverTimestamp(),
      });
    }
    tx.set(sRef, {
      userId: uid,
      game: 'tunnel',
      category: 'tunnel',
      date,
      correct: run.right,
      total: run.log.length,
      score: run.score,
      depth: run.depth,
      level: run.level,
      bosses: run.bosses,
      maxCombo: run.maxCombo,
      rules: byRule(run),
      durationSec: Math.max(0, Math.round(durationSec)),
      xpEarned: pay.xp,
      goldEarned: gold,
      rewarded: pay.xp > 0 || gold > 0,
      createdAt: serverTimestamp(),
    });
    out = {
      ...pay,
      gold,
      rares,
      bestScore: run.score > (prev.tunnelScore || 0),
      bestDepth: run.depth > (prev.tunnelDepth || 0),
      runsLeft: opts?.unlimited ? 1 : RUNS_PER_DAY - done - 1,
      previousXP,
      totalXP,
    };
  });

  const result = out as TunnelResult | null;
  if (!result) throw new Error('Não deu para guardar a descida.');
  if (result.xp > 0) await bumpVillage(uid, {}, { level: getLevelFromXP(result.totalXP) });
  return result;
}
