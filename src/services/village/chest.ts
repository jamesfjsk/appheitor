import type { Material } from '../../types/english';
import type { ChestContents, EconomySettings, VillageDoc, VillageGear } from '../../types/village';
import { DEFAULT_ECONOMY } from '../../config/village';
import { claimKey, hasClaim } from './claims';
import { runsToday } from './tunnel';
import { PLAN_SIZE } from '../../config/englishBase';
import { createRng, seedFromString } from '../english/shuffle';

const COMMONS: Material[] = ['madeira', 'pedra', 'ferro'];

export type ChestBlockReason = 'ok' | 'incomplete' | 'already' | 'warehouse';
export type ChestMapLook = 'locked' | 'wait' | 'ready' | 'open' | 'ruin';

export const CHEST_OPEN_MS = 1600;
export const CHEST_OPEN_REDUCED_MS = 400;
/** Gold das duas vagas da Mina, que agora vem no baú (pai, 11/12/2026). */
export const CHEST_GOLD_BONUS = 4;
/** Missões do dia pedidas pelo cadeado da estrela; num dia com menos, pede todas as que houver. */
export const CHEST_MISSIONS = 5;

/** Os três cadeados do Baú do Dia (pai, 11/12/2026): Mina, jogos e missões. */
export type ChestLockId = 'mina' | 'jogos' | 'missoes';
export const CHEST_LOCK_IDS: readonly ChestLockId[] = ['mina', 'jogos', 'missoes'];

export interface ChestLock {
  id: ChestLockId;
  done: number;
  need: number;
  full: boolean;
}

/** O que cada cadeado conta hoje. Jogo com o módulo desligado no painel não é pedido. */
export interface ChestDay {
  /** Contratos do plano de hoje; sem plano ainda, o tamanho padrão do quadro. */
  contractsTotal: number;
  contractsDone: number;
  tunnelOn: boolean;
  tunnelPlayed: boolean;
  cartOn: boolean;
  cartPlayed: boolean;
  /** Missões devidas hoje e quantas delas estão feitas. */
  due: number;
  done: number;
}

export function chestLocks(day: ChestDay): ChestLock[] {
  const lock = (id: ChestLockId, done: number, need: number): ChestLock => {
    const n = Math.max(0, need);
    const d = Math.min(n, Math.max(0, done));
    return { id, done: d, need: n, full: d >= n };
  };
  const games = (day.tunnelOn ? 1 : 0) + (day.cartOn ? 1 : 0);
  const played = (day.tunnelOn && day.tunnelPlayed ? 1 : 0) + (day.cartOn && day.cartPlayed ? 1 : 0);
  return [
    lock('mina', day.contractsDone, day.contractsTotal),
    lock('jogos', played, games),
    lock('missoes', day.done, Math.min(CHEST_MISSIONS, day.due)),
  ];
}

/**
 * Monta o dia do baú a partir do que já está gravado: plano da Mina, descidas do Túnel,
 * resgate da Vagoneta e missões. A tela e a abertura (villageService) usam a mesma conta.
 */
export function chestDayOf(args: {
  plan: { status?: string; order?: readonly string[]; contracts?: Record<string, { status?: string } | undefined> } | null | undefined;
  village: Pick<VillageDoc, 'claimed' | 'stats'>;
  modules: { tunnel?: boolean; logic?: boolean };
  date: string;
  due: number;
  done: number;
}): ChestDay {
  const order = args.plan?.order ?? [];
  return {
    // plano ainda sendo escrito pode ter a lista pela metade: nunca pede menos que o quadro cheio
    contractsTotal: args.plan?.status === 'generating' ? Math.max(PLAN_SIZE, order.length) : order.length > 0 ? order.length : PLAN_SIZE,
    contractsDone: order.filter((id) => args.plan?.contracts?.[id]?.status === 'done').length,
    tunnelOn: args.modules.tunnel === true,
    tunnelPlayed: runsToday(args.village.stats ?? {}, args.date) > 0,
    cartOn: args.modules.logic === true,
    cartPlayed: hasClaim(args.village, claimKey('redstone', args.date)),
    due: args.due,
    done: args.done,
  };
}

/** Sem Armazém em pé não existe Baú do Dia. */
export function warehouseHoldsChest(level: number, ruined: boolean): boolean {
  return level >= 1 && !ruined;
}

/** Como o baú aparece no mapa: cadeado, espera, brilho da hora, aberto ou ruína. */
export function chestMapLook(opts: {
  bauLevel: number;
  ruined: boolean;
  ready: boolean;
  already: boolean;
}): ChestMapLook {
  if (opts.ruined) return 'ruin';
  if (opts.bauLevel < 1) return 'locked';
  if (opts.already) return 'open';
  if (opts.ready) return 'ready';
  return 'wait';
}

/** Abre quando os três cadeados estão cheios, a qualquer hora (pai, 11/12/2026: sem esperar as 18h). */
export function chestAllowed(args: {
  locks: readonly ChestLock[];
  village: Pick<VillageDoc, 'claimed'>;
  date: string;
  bauLevel: number;
}): { ok: boolean; reason: ChestBlockReason } {
  if (args.bauLevel < 1) return { ok: false, reason: 'warehouse' };
  if (hasClaim(args.village, claimKey('daily', args.date))) return { ok: false, reason: 'already' };
  if (!args.locks.every((l) => l.full)) return { ok: false, reason: 'incomplete' };
  return { ok: true, reason: 'ok' };
}

function scarcest(stock: Partial<Record<Material, number>>, rng: () => number): Material {
  let best: Material = 'madeira';
  let bestQty = Number.POSITIVE_INFINITY;
  const tied: Material[] = [];
  for (const m of COMMONS) {
    const q = stock[m] ?? 0;
    if (q < bestQty) {
      bestQty = q;
      best = m;
      tied.length = 0;
      tied.push(m);
    } else if (q === bestQty) {
      tied.push(m);
    }
  }
  if (tied.length <= 1) return best;
  return tied[Math.floor(rng() * tied.length) % tied.length];
}

/**
 * Gold determinístico: min(teto, base + tochas), os dois com o bônus das vagas.
 * 2 materiais do tipo mais escasso (empate: hash; ordem madeira, pedra, ferro).
 */
export function dailyChestContents(
  uid: string,
  date: string,
  village: Pick<VillageDoc, 'fullDays' | 'gear'>,
  settings: EconomySettings = DEFAULT_ECONOMY,
  stock: Partial<Record<Material, number>> = {},
  bauLevel = 0
): ChestContents {
  const [base, cap] = settings.dailyChestGold;
  // +4 das antigas vagas da Mina (pai, 11/12/2026): 5–8 vira 9–12
  const gold = Math.min(cap + CHEST_GOLD_BONUS, base + CHEST_GOLD_BONUS + Math.max(0, village.fullDays));
  const rng = createRng(seedFromString(`${uid}|${date}|chest`));
  const pick = scarcest(stock, rng);
  const extra = bauLevel >= 2 ? 1 : 0;
  const materials: Partial<Record<Material, number>> = { [pick]: 2 + extra };
  const gear: VillageGear = village.gear;
  if (gear.pickaxe >= 4) {
    materials[pick] = (materials[pick] ?? 0) + 2;
  } else if (gear.pickaxe >= 3) {
    materials[pick] = (materials[pick] ?? 0) + 1;
  }
  const counted = village.fullDays + 1;
  const n = bauLevel >= 3 ? 2 : Math.max(1, settings.rareEveryNDays);
  const esmeralda = counted % n === 0 ? 1 : 0;
  return { gold, materials, esmeralda };
}
