// Estado do Baú do Dia de 3 cadeados (pai, 11/12/2026), igual no mapa, no mini-baú e na cena.
// A conta é a mesma da abertura (chestDayOf + chestLocks); a abertura confere de novo no banco.
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useClock } from '../contexts/ClockContext';
import { useData } from '../contexts/DataContext';
import { useVillage } from '../contexts/VillageContext';
import type { DailyPlan } from '../types/english';
import { CONTRACT_ICONS } from '../config/englishBase';
import { subscribePlan } from '../services/englishBaseService';
import {
  CHEST_LOCK_IDS, chestAllowed, chestDayOf, chestLocks, chestMapLook, warehouseHoldsChest,
  type ChestBlockReason, type ChestLock, type ChestLockId, type ChestMapLook,
} from '../services/village/chest';
import { dueTasksOn } from '../services/village/schedule';
import { liveBuildingLevel, isBroken } from '../services/village/repair';
import { seenLocks, subscribeSeenLocks } from '../services/village/bauSeen';
import { subscribeBench, testBauLocks } from '../services/testBench';

const TUNEL_ART = '/assets/village/tunnel/mole-boss.png';
const VAGONETA_ART = '/assets/english/ui/cart/wagon.png';
const CASA_ART = '/assets/ui/hud/dock-casa.png';

export interface BauDoDia {
  locks: ChestLock[];
  ok: boolean;
  reason: ChestBlockReason;
  look: ChestMapLook;
  /** Cadeados que ela já viu quebrar hoje. */
  seen: ChestLockId[];
  /** O que falta em cada cadeado, em ícones (sem frase). */
  missing: Record<ChestLockId, string[]>;
  /** Conta de teste com cadeados de mentira: abrir não grava. */
  preview: boolean;
  bauLevel: number;
}

export function useBauDoDia(): BauDoDia {
  const { childUid, user } = useAuth();
  const { today } = useClock();
  const { tasks } = useData();
  const { village, buildings, modules } = useVillage();
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [seenTick, setSeenTick] = useState(0);
  const [fake, setFake] = useState<number | null>(() => testBauLocks(user?.email));

  useEffect(() => {
    if (!childUid) return undefined;
    return subscribePlan(childUid, today, setPlan, () => setPlan(null));
  }, [childUid, today]);
  useEffect(() => subscribeSeenLocks(() => setSeenTick((n) => n + 1)), []);
  useEffect(() => {
    const sync = () => setFake(testBauLocks(user?.email));
    sync();
    return subscribeBench(sync);
  }, [user?.email]);

  return useMemo(() => {
    void seenTick;
    const due = dueTasksOn(tasks, today);
    const done = due.filter((t) => {
      const full = tasks.find((x) => x.id === t.id);
      return full?.status === 'done' && full.lastCompletedDate === today;
    }).length;
    const day = chestDayOf({ plan, village, modules, date: today, due: due.length, done });
    const real = chestLocks(day);
    const preview = fake !== null;
    // modo de teste: os n primeiros cheios, os outros pela metade
    const locks = preview
      ? real.map((l, i) => {
        const need = Math.max(1, l.need);
        const d = i < (fake ?? 0) ? need : Math.floor(need / 2);
        return { ...l, need, done: d, full: d >= need };
      })
      : real;
    const bauLevel = liveBuildingLevel(buildings, village.cracks, 'bau');
    const gate = chestAllowed({ locks, village: preview ? { claimed: {} } : village, date: today, bauLevel });
    const look = chestMapLook({
      bauLevel,
      ruined: isBroken(village.cracks, 'bau'),
      ready: gate.ok,
      already: gate.reason === 'already',
    });
    const contractIcons = plan && plan.order.length
      ? plan.order.filter((id) => plan.contracts[id]?.status !== 'done').map((id) => CONTRACT_ICONS[plan.contracts[id]?.type ?? 'note'])
      : [CONTRACT_ICONS.note, CONTRACT_ICONS.merchant, CONTRACT_ICONS.letter, CONTRACT_ICONS.forge];
    const missing: Record<ChestLockId, string[]> = {
      mina: locks[0].full ? [] : contractIcons,
      jogos: locks[1].full ? [] : (() => {
        const left = [...(day.tunnelOn && !day.tunnelPlayed ? [TUNEL_ART] : []), ...(day.cartOn && !day.cartPlayed ? [VAGONETA_ART] : [])];
        return left.length ? left : [day.tunnelOn ? TUNEL_ART : VAGONETA_ART];
      })(),
      missoes: locks[2].full ? [] : [CASA_ART],
    };
    const seen = seenLocks(childUid, today, preview).filter((id) => CHEST_LOCK_IDS.includes(id));
    return { locks, ok: gate.ok, reason: gate.reason, look, seen, missing, preview, bauLevel: warehouseHoldsChest(bauLevel, isBroken(village.cracks, 'bau')) ? bauLevel : 0 };
  }, [tasks, today, plan, village, modules, buildings, fake, childUid, seenTick]);
}
