// ========================================
// Fazenda da Vila: regras puras (sem Firebase). O estado mora em village.farm.
// Crescimento real ao longo do dia; sede e bicho pausam o relógio (quem esquece só espera mais,
// nunca perde). Economia em cobre; troca de 10 cobre por 1 gold, teto por dia.
// O pedido do Comerciante é o contrato "merchant" do dia: sempre dá para cumprir
// (vende o que tem, planta o que tem, ou aponta no campo).
// ========================================

import {
  COPPER_PER_GOLD,
  CROP_IDS,
  CROPS,
  CROW_CHANCE,
  EN_NUMBERS,
  FARM_GOLD_DAY,
  GIFT_SEEDS,
  PEST_AT,
  PEST_CHANCE,
  PLOTS_MAX,
  PLOTS_START,
  THIRST_AT,
  plotCost,
  type CropId,
} from '../../config/fazenda';
import { createRng, mixSeed, pickOne, randInt, seedFromString, seededShuffle } from '../english/shuffle';

const HOUR = 3_600_000;

export type FarmEventKind = 'thirst' | 'weed' | 'bug';

export interface FarmEvent {
  kind: FarmEventKind;
  /** Fração do crescimento em que acontece. */
  at: number;
  /** Quando a criança resolveu (ms). */
  doneAt?: number;
}

export interface FarmPlot {
  crop: CropId;
  plantedAt: number;
  events: FarmEvent[];
  /** Corvo pousa quando fica pronta; um toque espanta. */
  crow?: boolean;
  crowDone?: boolean;
}

export interface FarmState {
  /** Um item por canteiro aberto; null = terra vazia. */
  plots: Array<FarmPlot | null>;
  copper: number;
  seeds: Partial<Record<CropId, number>>;
  basket: Partial<Record<CropId, number>>;
  /** Gold que já saiu da fazenda no dia (troca). */
  goldDay?: { date: string; gold: number };
  /** Dia em que o Comerciante já deu as sementes de boas-vindas. */
  giftOn?: string;
  /** Quantas gravações já houve: a tela fica sempre com a versão mais nova (banco ou a própria gravação). */
  rev?: number;
}

export function emptyFarm(): FarmState {
  return { plots: Array.from({ length: PLOTS_START }, () => null), copper: 0, seeds: {}, basket: {} };
}

/** Lê o que veio do Firestore sem confiar em nada. */
export function farmOf(raw: unknown): FarmState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  const counts = (v: unknown): Partial<Record<CropId, number>> => {
    const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    const out: Partial<Record<CropId, number>> = {};
    for (const id of CROP_IDS) if (n(o[id]) > 0) out[id] = n(o[id]);
    return out;
  };
  const plot = (v: unknown): FarmPlot | null => {
    if (!v || typeof v !== 'object') return null;
    const p = v as Record<string, unknown>;
    if (!CROP_IDS.includes(p.crop as CropId) || !Number.isFinite(Number(p.plantedAt))) return null;
    const events = Array.isArray(p.events)
      ? (p.events as unknown[]).flatMap((e) => {
          const x = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
          if (x.kind !== 'thirst' && x.kind !== 'weed' && x.kind !== 'bug') return [];
          const ev: FarmEvent = { kind: x.kind, at: Math.min(0.95, Math.max(0.05, Number(x.at) || 0.5)) };
          if (Number.isFinite(Number(x.doneAt)) && x.doneAt !== null && x.doneAt !== undefined) ev.doneAt = Number(x.doneAt);
          return [ev];
        })
      : [];
    return { crop: p.crop as CropId, plantedAt: Number(p.plantedAt), events: events.sort((a, b) => a.at - b.at), ...(p.crow ? { crow: true } : {}), ...(p.crowDone ? { crowDone: true } : {}) };
  };
  const plotsRaw = Array.isArray(r.plots) ? (r.plots as unknown[]) : [];
  const count = Math.min(PLOTS_MAX, Math.max(PLOTS_START, plotsRaw.length));
  const plots = Array.from({ length: count }, (_, i) => plot(plotsRaw[i]));
  const gd = (r.goldDay && typeof r.goldDay === 'object' ? r.goldDay : null) as Record<string, unknown> | null;
  return {
    plots,
    copper: n(r.copper),
    seeds: counts(r.seeds),
    basket: counts(r.basket),
    ...(gd && typeof gd.date === 'string' ? { goldDay: { date: gd.date, gold: n(gd.gold) } } : {}),
    ...(typeof r.giftOn === 'string' ? { giftOn: r.giftOn } : {}),
    ...(n(r.rev) > 0 ? { rev: n(r.rev) } : {}),
  };
}

/** Para gravar: sem undefined (o Firestore recusa). */
export function farmDoc(s: FarmState): Record<string, unknown> {
  return JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
}

const growMs = (crop: CropId) => CROPS[crop].growHours * HOUR;

export type PlotStage = 0 | 1 | 2 | 3;

export interface PlotView {
  stage: PlotStage;
  /** 0..1 do crescimento ativo. */
  progress: number;
  /** O que está segurando a planta agora. */
  blocked: FarmEventKind | null;
  ripe: boolean;
  /** Corvo pousado (só na planta pronta). */
  crow: boolean;
  /** Quando fica pronta se nada mais travar (ms; sem contar sede ou bicho que ainda vão aparecer); null se está travada ou pronta. */
  readyAt: number | null;
}

export const stageOf = (progress: number): PlotStage => (progress >= 1 ? 3 : progress >= 0.5 ? 2 : progress >= 0.12 ? 1 : 0);

/** Estado do canteiro num instante. O relógio só anda quando nada trava. */
export function plotView(plot: FarmPlot, now: number): PlotView {
  const total = growMs(plot.crop);
  let paused = 0;
  for (const ev of plot.events) {
    const start = plot.plantedAt + paused + ev.at * total;
    if (now < start) break;
    if (ev.doneAt !== undefined && ev.doneAt >= start) {
      paused += ev.doneAt - start;
      continue;
    }
    return { stage: stageOf(ev.at), progress: ev.at, blocked: ev.kind, ripe: false, crow: false, readyAt: null };
  }
  const progress = Math.min(1, Math.max(0, (now - plot.plantedAt - paused) / total));
  const ripe = progress >= 1;
  return {
    stage: stageOf(progress),
    progress,
    blocked: null,
    ripe,
    crow: ripe && !!plot.crow && !plot.crowDone,
    readyAt: ripe ? null : plot.plantedAt + paused + total,
  };
}

/** Semente do canteiro: decide bicho e corvo de forma fixa (a mesma plantação sempre dá o mesmo). */
function plotRng(uid: string, index: number, plantedAt: number) {
  return createRng(mixSeed(seedFromString(uid), `${index}:${plantedAt}`));
}

export type FarmError = 'sem-semente' | 'ocupado' | 'vazio' | 'nao-pronto' | 'corvo' | 'nada' | 'sem-cobre' | 'fechado' | 'sem-material';

export type Result = { ok: true; state: FarmState } | { ok: false; error: FarmError };

const clone = (s: FarmState): FarmState => JSON.parse(JSON.stringify(s)) as FarmState;

/** Tem a semente ou o cobre para comprar na hora. */
export const canPlant = (s: FarmState, crop: CropId): boolean => (Number(s.seeds[crop]) || 0) > 0 || s.copper >= CROPS[crop].seedCost;

/** Planta. Sem a semente guardada, compra na hora com cobre (`bought`). */
export function plant(s: FarmState, index: number, crop: CropId, now: number, uid: string): Result & { bought?: number } {
  if (index < 0 || index >= s.plots.length) return { ok: false, error: 'fechado' };
  if (s.plots[index]) return { ok: false, error: 'ocupado' };
  if (!canPlant(s, crop)) return { ok: false, error: 'sem-semente' };
  const next = clone(s);
  let bought = 0;
  if ((Number(next.seeds[crop]) || 0) > 0) next.seeds[crop] = Number(next.seeds[crop]) - 1;
  else { bought = CROPS[crop].seedCost; next.copper -= bought; }
  if (!next.seeds[crop]) delete next.seeds[crop];
  const rng = plotRng(uid, index, now);
  const events: FarmEvent[] = [{ kind: 'thirst', at: THIRST_AT }];
  if (rng() < PEST_CHANCE) events.push({ kind: rng() < 0.5 ? 'weed' : 'bug', at: PEST_AT });
  const crow = rng() < CROW_CHANCE;
  next.plots[index] = { crop, plantedAt: now, events, ...(crow ? { crow: true } : {}) };
  return { ok: true, state: next, ...(bought ? { bought } : {}) };
}

/** Regar, arrancar o mato, tirar a lagarta: só o que está travando agora. */
export function resolve(s: FarmState, index: number, kind: FarmEventKind, now: number): Result {
  const plot = s.plots[index];
  if (!plot) return { ok: false, error: 'vazio' };
  if (plotView(plot, now).blocked !== kind) return { ok: false, error: 'nada' };
  const next = clone(s);
  const ev = (next.plots[index] as FarmPlot).events.find((e) => e.kind === kind && e.doneAt === undefined);
  if (ev) ev.doneAt = now;
  return { ok: true, state: next };
}

export function shooCrow(s: FarmState, index: number, now: number): Result {
  const plot = s.plots[index];
  if (!plot) return { ok: false, error: 'vazio' };
  if (!plotView(plot, now).crow) return { ok: false, error: 'nada' };
  const next = clone(s);
  (next.plots[index] as FarmPlot).crowDone = true;
  return { ok: true, state: next };
}

export function harvest(s: FarmState, index: number, now: number): Result & { got?: { crop: CropId; qty: number } } {
  const plot = s.plots[index];
  if (!plot) return { ok: false, error: 'vazio' };
  const v = plotView(plot, now);
  if (!v.ripe) return { ok: false, error: 'nao-pronto' };
  if (v.crow) return { ok: false, error: 'corvo' };
  const next = clone(s);
  const qty = CROPS[plot.crop].yield;
  next.basket[plot.crop] = (Number(next.basket[plot.crop]) || 0) + qty;
  next.plots[index] = null;
  return { ok: true, state: next, got: { crop: plot.crop, qty } };
}

/** Venda comum no caixote do portão. */
export function sell(s: FarmState, crop: CropId, qty: number): Result {
  const have = Number(s.basket[crop]) || 0;
  if (qty <= 0 || have < qty) return { ok: false, error: 'nada' };
  const next = clone(s);
  next.basket[crop] = have - qty;
  if (!next.basket[crop]) delete next.basket[crop];
  next.copper += qty * CROPS[crop].sell;
  return { ok: true, state: next };
}

export function buySeed(s: FarmState, crop: CropId, qty = 1): Result {
  const cost = CROPS[crop].seedCost * qty;
  if (qty <= 0 || s.copper < cost) return { ok: false, error: 'sem-cobre' };
  const next = clone(s);
  next.copper -= cost;
  next.seeds[crop] = (Number(next.seeds[crop]) || 0) + qty;
  return { ok: true, state: next };
}

/** Abre o próximo canteiro; o material sai da Vila (quem chama desconta). */
export function openPlot(s: FarmState, have: { madeira: number; pedra: number }): Result & { cost?: { madeira: number; pedra: number } } {
  if (s.plots.length >= PLOTS_MAX) return { ok: false, error: 'fechado' };
  const cost = plotCost(s.plots.length);
  if (have.madeira < cost.madeira || have.pedra < cost.pedra) return { ok: false, error: 'sem-material' };
  const next = clone(s);
  next.plots.push(null);
  return { ok: true, state: next, cost };
}

/** Quanto gold a troca daria agora (respeita o teto do dia). */
export function exchangeQuote(s: FarmState, date: string): { gold: number; copperLeft: number; capLeft: number } {
  const used = s.goldDay?.date === date ? s.goldDay.gold : 0;
  const capLeft = Math.max(0, FARM_GOLD_DAY - used);
  const gold = Math.min(capLeft, Math.floor(s.copper / COPPER_PER_GOLD));
  return { gold, copperLeft: s.copper - gold * COPPER_PER_GOLD, capLeft };
}

export function exchange(s: FarmState, date: string): Result & { gold?: number } {
  const q = exchangeQuote(s, date);
  if (q.gold <= 0) return { ok: false, error: q.capLeft <= 0 ? 'fechado' : 'sem-cobre' };
  const next = clone(s);
  next.copper = q.copperLeft;
  const used = s.goldDay?.date === date ? s.goldDay.gold : 0;
  next.goldDay = { date, gold: used + q.gold };
  return { ok: true, state: next, gold: q.gold };
}

/** Sem semente, sem cobre para comprar e sem nada plantado ou no cesto: o Comerciante dá sementes (uma vez por dia). */
export function needsGift(s: FarmState, date: string): boolean {
  if (s.giftOn === date) return false;
  const seeds = CROP_IDS.some((c) => (Number(s.seeds[c]) || 0) > 0);
  const basket = CROP_IDS.some((c) => (Number(s.basket[c]) || 0) > 0);
  const planted = s.plots.some(Boolean);
  const canBuy = CROP_IDS.some((c) => canPlant(s, c));
  return !seeds && !basket && !planted && !canBuy;
}

export function giveGift(s: FarmState, date: string): FarmState {
  const next = clone(s);
  for (const [c, q] of Object.entries(GIFT_SEEDS) as [CropId, number][]) next.seeds[c] = (Number(next.seeds[c]) || 0) + q;
  next.giftOn = date;
  return next;
}

// ---------- O pedido do Comerciante (contrato do dia) ----------

export interface OrderLine {
  crop: CropId;
  qty: number;
}

export type FarmOrder =
  | { kind: 'sell'; lines: OrderLine[]; en: string; /** total em cobre (preço do pedido) */ total: number; options: number[] }
  | { kind: 'plant'; crops: CropId[]; en: string }
  | { kind: 'show'; crop: CropId; en: string; /** índices dos canteiros com essa planta */ plots: number[] }
  | { kind: 'count'; crop: CropId; en: string; plots: number[]; count: number; options: number[] };

export const enNumber = (n: number): string => EN_NUMBERS[n] ?? String(n);
export const enCrop = (crop: CropId, qty: number): string => (qty === 1 ? CROPS[crop].en : CROPS[crop].enPlural);

/** Quanto pode ser vendido agora: o cesto mais o que está pronto para colher (sem corvo conta também; ele espanta antes). */
export function sellable(s: FarmState, now: number): Partial<Record<CropId, number>> {
  const out: Partial<Record<CropId, number>> = {};
  for (const c of CROP_IDS) if ((Number(s.basket[c]) || 0) > 0) out[c] = Number(s.basket[c]);
  s.plots.forEach((p) => {
    if (p && plotView(p, now).ripe) out[p.crop] = (out[p.crop] ?? 0) + CROPS[p.crop].yield;
  });
  return out;
}

const line = (l: OrderLine) => `${enNumber(l.qty)} ${enCrop(l.crop, l.qty)}`;

function sellSentence(lines: OrderLine[], level: number): string {
  const what = lines.map(line).join(' and ');
  const cap = what.charAt(0).toUpperCase() + what.slice(1);
  if (level <= 2) return `${cap}, please!`;
  if (level === 3) return `Can I have ${what}?`;
  return `I need ${what}. How much is that?`;
}

/** As opções da conta: a certa e erros de verdade (esqueceu uma linha, usou a venda comum, somou em vez de multiplicar). */
export function priceOptions(lines: OrderLine[], seed: number): { total: number; options: number[] } {
  const total = lines.reduce((t, l) => t + l.qty * CROPS[l.crop].order, 0);
  const wrong = new Set<number>();
  if (lines.length > 1) wrong.add(lines[0].qty * CROPS[lines[0].crop].order);
  wrong.add(lines.reduce((t, l) => t + l.qty * CROPS[l.crop].sell, 0));
  wrong.add(lines.reduce((t, l) => t + l.qty + CROPS[l.crop].order, 0));
  wrong.delete(total);
  const picked = [...wrong].filter((n) => n > 0).slice(0, 2);
  for (let d = 1; picked.length < 2; d++) {
    for (const cand of [total + d, total - d]) if (cand > 0 && cand !== total && !picked.includes(cand) && picked.length < 2) picked.push(cand);
  }
  return { total, options: seededShuffle([total, ...picked], seed) };
}

/**
 * O pedido do dia. Sempre dá para cumprir:
 * 1) tem colheita (cesto ou pronta) -> vender; 2) tem semente e canteiro vazio -> plantar;
 * 3) senão -> apontar no campo onde está a planta pedida.
 * Quem não tem nada recebe sementes antes (giveGift), então cai no 2.
 */
export function orderFor(s: FarmState, args: { level: number; now: number; seed: string }): FarmOrder {
  const level = Math.max(1, Math.min(5, Math.round(args.level)));
  const rng = createRng(seedFromString(args.seed));
  const maxQty = level <= 2 ? 5 : 10;
  const have = sellable(s, args.now);
  const crops = seededShuffle(CROP_IDS.filter((c) => (have[c] ?? 0) > 0), rng);
  if (crops.length) {
    const lines = crops.slice(0, level >= 2 ? 2 : 1).map((crop) => ({ crop, qty: randInt(rng, 1, Math.min(maxQty, have[crop] ?? 1)) }));
    const { total, options } = priceOptions(lines, mixSeed(seedFromString(args.seed), 'conta'));
    return { kind: 'sell', lines, en: sellSentence(lines, level), total, options };
  }
  const empty = s.plots.filter((p) => !p).length;
  // semente guardada primeiro; senão a que o cobre paga (duas só se o cobre paga as duas)
  const seeds = seededShuffle(CROP_IDS.filter((c) => canPlant(s, c)), rng).sort((a, b) => Number((Number(s.seeds[b]) || 0) > 0) - Number((Number(s.seeds[a]) || 0) > 0));
  if (empty > 0 && seeds.length) {
    const want: CropId[] = [];
    let copper = s.copper;
    for (const c of seeds) {
      if (want.length >= Math.min(empty, level >= 2 ? 2 : 1)) break;
      if ((Number(s.seeds[c]) || 0) > 0) want.push(c);
      else if (copper >= CROPS[c].seedCost) { copper -= CROPS[c].seedCost; want.push(c); }
    }
    const en = want.length === 1 ? `Plant the ${CROPS[want[0]].enPlural}!` : `Plant ${CROPS[want[0]].enPlural} and ${CROPS[want[1]].enPlural}!`;
    return { kind: 'plant', crops: want, en };
  }
  const growing = s.plots.flatMap((p, i) => (p ? [{ crop: p.crop, i }] : []));
  const crop = growing.length ? pickOne(rng, growing).crop : 'carrot';
  const plots = growing.filter((g) => g.crop === crop).map((g) => g.i);
  if (level >= 3) {
    const count = plots.length;
    const wrong = [count + 1, count > 1 ? count - 1 : count + 2];
    return { kind: 'count', crop, en: `How many ${CROPS[crop].enPlural} are growing?`, plots, count, options: seededShuffle([count, ...wrong], rng) };
  }
  return { kind: 'show', crop, en: `Where are the ${CROPS[crop].enPlural}?`, plots };
}

/** Passos do pedido (para nota e material, como a Entrega antiga): cada linha/planta + a conta. */
export function orderSteps(o: FarmOrder): number {
  if (o.kind === 'sell') return o.lines.length + 1;
  if (o.kind === 'plant') return o.crops.length;
  return 1;
}

/** Entrega o pedido de venda: os frutos saem do cesto e o cobre do pedido entra. */
export function deliver(s: FarmState, o: Extract<FarmOrder, { kind: 'sell' }>): Result {
  for (const l of o.lines) if ((Number(s.basket[l.crop]) || 0) < l.qty) return { ok: false, error: 'nada' };
  const next = clone(s);
  for (const l of o.lines) {
    next.basket[l.crop] = Number(next.basket[l.crop]) - l.qty;
    if (!next.basket[l.crop]) delete next.basket[l.crop];
  }
  next.copper += o.total;
  return { ok: true, state: next };
}

/** Cobre pago pelo pedido de venda (no pedido de plantar e de apontar não há venda). */
export const orderCopper = (o: FarmOrder): number => (o.kind === 'sell' ? o.total : 0);
