// ========================================
// Arena de Inglês: sala do Comerciante gerada por código (seção 4.2)
// Sorteio de lugares, itens, passos e frases de reserva por semente; a IA só
// reescreve as frases. Módulo puro, roda em Node.
// ========================================

import type { MerchantContent, MerchantPlacement, MerchantSpot, MerchantStep, Relation } from '../../types/english';
import {
  MERCHANT_CATALOGS,
  RELATION_EN,
  RELATION_PT,
  type MerchantCatalogs,
  type MerchantItemDef,
  type MerchantSpotDef,
} from '../../config/englishBase';
import { NUMBER_WORDS } from '../../config/englishLevels';
import { addDays } from '../../utils/clock';
import { createRng, pickOne, randInt, seededShuffle } from './shuffle';

/** Nível 1 = in/on; depois entram under e next to. Uma regra por sessão. */
export function lessonRelations(level: number): Relation[] {
  return clampLevel(level) === 1 ? ['in', 'on'] : ['in', 'on', 'under', 'next_to'];
}

/** Sobe pelo que ele acertou de primeira. O teto e a descida ficam em `nextMerchantLevel`. */
export function merchantLevelFromSkill(done: number, perfect: number): 1 | 2 | 3 {
  const d = Math.max(0, Math.floor(Number(done) || 0));
  const p = Math.max(0, Math.floor(Number(perfect) || 0));
  if (d >= 7 && p >= 5) return 3;
  if (d >= 3 && p >= 3) return 2;
  return 1;
}

/** Sem campo, o menor entre o teto e o desempenho. Dois meios-acertos seguidos descem 1. */
export function nextMerchantLevel(input: {
  stored?: number;
  ceiling: number;
  done: number;
  perfect: number;
  weakStreak: number;
  halfOrLess: boolean;
}): { level: 1 | 2 | 3; weakStreak: number } {
  const cap = Math.min(3, Math.max(1, Math.round(input.ceiling))) as 1 | 2 | 3;
  const skill = merchantLevelFromSkill(input.done, input.perfect);
  const stored = input.stored === 1 || input.stored === 2 || input.stored === 3 ? input.stored : Math.min(cap, skill);
  const current = Math.min(cap, stored) as 1 | 2 | 3;
  if (input.halfOrLess) {
    const weak = input.weakStreak + 1;
    if (weak >= 2) return { level: Math.max(1, current - 1) as 1 | 2 | 3, weakStreak: 0 };
    return { level: current, weakStreak: weak };
  }
  return { level: Math.min(cap, Math.max(current, skill)) as 1 | 2 | 3, weakStreak: 0 };
}

export function merchantRetryOn(date: string): [string, string] {
  return [addDays(date, 3), addDays(date, 10)];
}

/** Pedido que não saiu inteiro de primeira volta em +3 e +10. Os outros ficam de fora. */
export function merchantStepsForDay(
  rows: { date: string; keys: string[]; score: number; max: number }[],
  today: string,
): { avoid: string[]; due: string[] } {
  const due = new Set<string>();
  const avoid = new Set<string>();
  for (const row of rows) {
    const back = new Set(merchantRetryOn(row.date));
    const missed = row.max > 0 && row.score < row.max;
    for (const key of row.keys) {
      const clean = key.toLowerCase();
      if (missed && back.has(today)) due.add(clean);
      else avoid.add(clean);
    }
  }
  for (const key of due) avoid.delete(key);
  return { avoid: [...avoid], due: [...due] };
}

export function merchantStepKey(step: { item: string; relation: string; spot: string }): string {
  return `${step.item} ${step.relation} ${step.spot}`.toLowerCase();
}

function parseMerchantStepKey(key: string): { item: string; relation: Relation; spot: string } | null {
  const parts = key.toLowerCase().trim().split(/\s+/);
  if (parts.length !== 3) return null;
  const relation = parts[1];
  if (relation !== 'in' && relation !== 'on' && relation !== 'under' && relation !== 'next_to') return null;
  return { item: parts[0], relation, spot: parts[2] };
}

function forceDueStep(
  steps: MerchantStep[],
  chosen: MerchantItemDef[],
  spots: MerchantSpotDef[],
  catalog: MerchantItemDef[],
  level: number,
  prefer: string[] | undefined,
): void {
  const raw = prefer?.find(Boolean);
  if (!raw || steps.length === 0) return;
  const parsed = parseMerchantStepKey(raw);
  if (!parsed) return;
  if (steps.some((s) => merchantStepKey(s) === raw.toLowerCase())) return;
  if (!lessonRelations(level).includes(parsed.relation)) return;
  const spotOk = spots.some((s) => s.id === parsed.spot && s.relations.includes(parsed.relation));
  const def = catalog.find((it) => it.id === parsed.item);
  if (!spotOk || !def) return;
  if (parsed.spot === 'oven' && parsed.relation === 'in' && !KITCHEN_ITEMS.has(parsed.item)) return;
  if (steps.slice(1).some((s) => s.item === parsed.item)) return;
  if (steps.slice(1).some((s) => s.spot === parsed.spot)) return;
  steps[0] = { ...steps[0], item: parsed.item, relation: parsed.relation, spot: parsed.spot };
  const at = chosen.findIndex((it) => it.id === parsed.item);
  if (at === 0) return;
  if (at > 0) {
    const tmp = chosen[0];
    chosen[0] = chosen[at];
    chosen[at] = tmp;
  } else {
    chosen[0] = def;
  }
}

export interface MerchantRoomOpts {
  /** Entregas já feitas: muda quantidade e enche a bandeja. */
  done?: number;
  /** Pedidos já usados (item+relação+lugar). Não voltam. */
  avoidSteps?: string[];
  /** Pedido errado que volta hoje. Entra no primeiro passo quando a sala aceita. */
  preferSteps?: string[];
}

/** O par que um brasileiro troca: in/on, under/next to. */
export const CONTRAST_OF: Record<Relation, Relation> = {
  in: 'on',
  on: 'in',
  under: 'next_to',
  next_to: 'under',
};

/** Chave da sala para não repetir o mesmo trio item+preposição+lugar em 14 dias. */
export function merchantKey(steps: { item: string; relation: string; spot: string }[]): string {
  return steps.map((s) => `${s.item} ${s.relation} ${s.spot}`).join(' ').toLowerCase();
}

export interface MerchantRoom {
  spots: MerchantSpot[];
  items: { id: string; stock: number }[];
  steps: MerchantStep[];
}

export interface RoomEvaluation {
  hits: number;
  perStep: boolean[];
}

const clampLevel = (level: number): 1 | 2 | 3 => Math.min(3, Math.max(1, Math.round(level || 1))) as 1 | 2 | 3;

/** Lugares na sala: 4 (n1), 5 (n2), 6 (n3) */
export function roomSizeFor(level: number): number {
  return 3 + clampLevel(level);
}

/** Passos: 2 (n1), 3 (n2), 4 (n3) */
export function stepsFor(level: number): number {
  return 1 + clampLevel(level);
}

/** Chance de a bandeja ter 1 unidade a mais do item pedido (obriga a contar) */
const EXTRA_STOCK_CHANCE = 0.35;

export const KITCHEN_ITEMS = new Set(['apple', 'banana', 'orange', 'cake', 'bucket']);
const SKIP_WAREHOUSE = new Set(['bed', 'fence']);
const NO_UNDER = new Set(['door', 'window', 'fence']);

/** Cama e cerca fora do armazém; under só em móvel, não em porta/janela/cerca (F12). */
export function warehouseSpots(catalog: MerchantSpotDef[]): MerchantSpotDef[] {
  return catalog
    .filter((s) => !SKIP_WAREHOUSE.has(s.id))
    .map((s) => (NO_UNDER.has(s.id) ? { ...s, relations: s.relations.filter((r) => r !== 'under') } : s));
}

const toSpot = (s: MerchantSpotDef): MerchantSpot => ({ id: s.id, label: s.label, image: s.image, relations: [...s.relations] });

/**
 * Sala-lição: uma preposição do nível em todos os pedidos (menos o último no
 * n2/n3, que contrapõe o par típico). Item nunca repete; lugar só no n3;
 * pedido 1 sempre qty 1; bandeja = passos + 1 distrator.
 */
export function buildMerchantRoom(
  seed: number,
  level: number,
  spotsCatalogIn: MerchantSpotDef[] = MERCHANT_CATALOGS.spots,
  itemsCatalog: MerchantItemDef[] = MERCHANT_CATALOGS.items,
  opts: MerchantRoomOpts = {}
): MerchantRoom {
  const spotsCatalog = warehouseSpots(spotsCatalogIn);
  const rng = createRng(seed);
  const lv = clampLevel(level);
  const done = Math.max(0, Math.floor(opts.done ?? 0));
  const banned = new Set((opts.avoidSteps ?? []).map((k) => k.toLowerCase()));
  const size = Math.min(roomSizeFor(lv), spotsCatalog.length);
  const count = Math.min(stepsFor(lv), size, Math.max(0, itemsCatalog.length - 1));
  const pool = lessonRelations(lv);
  const need = lv < 3 ? count : 1;
  const viable = pool.filter((r) => spotsCatalog.filter((s) => s.relations.includes(r)).length >= need);
  const focus = pickOne(rng, viable.length ? viable : pool);
  const support = seededShuffle(
    spotsCatalog.filter((s) => s.relations.includes(focus)),
    rng
  );
  const decoys = seededShuffle(
    spotsCatalog.filter((s) => !s.relations.includes(focus)),
    rng
  );
  const keep = Math.min(support.length, Math.max(count, size - (decoys.length ? 1 : 0)));
  const spots = [...support.slice(0, keep), ...decoys, ...support.slice(keep)].slice(0, size);
  const contrast = CONTRAST_OF[focus];
  let reservedId: string | null = null;
  if (lv >= 2 && count >= 3 && contrast) {
    const extra = spotsCatalog.find((s) => s.relations.includes(contrast) && !spots.some((x) => x.id === s.id));
    const held = spots.find((s) => s.relations.includes(contrast)) ?? extra;
    if (held) {
      reservedId = held.id;
      if (!spots.some((s) => s.id === held.id)) spots[spots.length - 1] = held;
    }
  }
    const extraTray = Math.min(2, Math.floor(done / 3));
  const chosen = seededShuffle(itemsCatalog, rng).slice(0, count + 1 + extraTray);
  const usedSpots = new Set<string>();
  const steps: MerchantStep[] = [];
  for (let i = 0; i < count; i++) {
    const canContrast = i === count - 1 && Boolean(reservedId);
    const want: Relation = canContrast ? contrast : focus;
    let itemId = chosen[i].id;
    const fitsOven = (s: MerchantSpotDef) => s.id !== 'oven' || want !== 'in' || KITCHEN_ITEMS.has(itemId);
    const free = (list: typeof spots) =>
      list.filter((s) => !banned.has(merchantStepKey({ item: itemId, relation: want, spot: s.id })) && fitsOven(s));
    let open = free(
      spots.filter(
        (s) =>
          s.relations.includes(want) &&
          !usedSpots.has(s.id) &&
          (canContrast || !reservedId || s.id !== reservedId)
      )
    );
    let fallback = free(spots.filter((s) => s.relations.includes(want)));
    if (!open.length && !fallback.length && want === 'in' && !KITCHEN_ITEMS.has(itemId)) {
      const swap = chosen.findIndex((it, j) => j > i && j < count && KITCHEN_ITEMS.has(it.id));
      if (swap >= 0) {
        const tmp = chosen[i];
        chosen[i] = chosen[swap];
        chosen[swap] = tmp;
        itemId = chosen[i].id;
        open = free(
          spots.filter(
            (s) =>
              s.relations.includes(want) &&
              !usedSpots.has(s.id) &&
              (canContrast || !reservedId || s.id !== reservedId)
          )
        );
        fallback = free(spots.filter((s) => s.relations.includes(want)));
      }
    }
    let pool = open.length ? open : fallback;
    // A lista de pedidos já feitos esgotou as combinações: repetir um pedido antigo é melhor que
    // pedir o impossível (16/12: "two torches in the window", que a sala não deixa fazer).
    if (!pool.length) pool = spots.filter((s) => s.relations.includes(want) && fitsOven(s));
    if (!pool.length && want === 'in' && !KITCHEN_ITEMS.has(itemId) && spots.some((s) => s.relations.includes('in'))) {
      const food = itemsCatalog.find((it) => KITCHEN_ITEMS.has(it.id) && !chosen.some((c) => c.id === it.id));
      if (food) {
        chosen[i] = food;
        itemId = food.id;
        pool = spots.filter((s) => s.relations.includes(want));
      }
    }
    let relation: Relation = want;
    if (!pool.length) {
      const lesson = lessonRelations(lv);
      const fits = (s: MerchantSpotDef, r: Relation) => lesson.includes(r) && s.relations.includes(r) && (s.id !== 'oven' || r !== 'in' || KITCHEN_ITEMS.has(itemId));
      const able = spots.filter((s) => s.relations.some((r) => fits(s, r)));
      const fresh = able.filter((s) => !usedSpots.has(s.id) && s.id !== reservedId);
      pool = fresh.length ? fresh : able;
      const pick = pool.length ? pickOne(rng, pool) : null;
      if (pick) {
        relation = fits(pick, focus) ? focus : pick.relations.find((r) => fits(pick, r))!;
        pool = [pick];
      }
    }
    const spot = pickOne(rng, pool.length ? pool : spots);
    const qtyMax = lv === 1 ? 2 : 3;
    const pluralOnly = itemsCatalog.find((it) => it.id === itemId)?.pluralOnly === true;
    const rawQty = (
      i === 0 && done < 2 ? 1 : i === 0 ? ((done % 2 === 0 ? 2 : 1) as 1 | 2) : randInt(rng, 1, qtyMax)
    ) as 1 | 2 | 3;
    const qty = pluralOnly ? 1 : rawQty;
    steps.push({ item: itemId, qty, relation, spot: spot.id });
    usedSpots.add(spot.id);
  }
  forceDueStep(steps, chosen, spots, itemsCatalog, lv, opts.preferSteps);
  const items = chosen.map((it, i) => {
    if (i < count) {
      const qty = steps[i].qty;
      const extra = qty < 3 && rng() < EXTRA_STOCK_CHANCE ? 1 : 0;
      return { id: it.id, stock: qty + extra };
    }
    return { id: it.id, stock: randInt(rng, 1, 3) };
  });
  return { spots: spots.map(toSpot), items, steps };
}

const findItem = (catalogs: MerchantCatalogs, id: string): MerchantItemDef | undefined => catalogs.items.find((i) => i.id === id);
const findSpot = (catalogs: MerchantCatalogs, id: string): MerchantSpotDef | undefined => catalogs.spots.find((s) => s.id === id);

const startsWithVowel = (w: string): boolean => /^[aeiou]/i.test(w);

/** "the torch" (único na bandeja), "an apple" (há mais de um), "two apples" */
export function itemPhrase(step: MerchantStep, def: MerchantItemDef, stock?: number): string {
  if (step.qty >= 2) return `${NUMBER_WORDS[step.qty]} ${def.plural}`;
  if (def.pluralOnly) return `the ${def.label}`;
  if (stock !== undefined && stock > 1) return `${startsWithVowel(def.label) ? 'an' : 'a'} ${def.label}`;
  return `the ${def.label}`;
}

const PT_NUMBERS: Record<1 | 2 | 3, { m: string; f: string }> = {
  1: { m: 'um', f: 'uma' },
  2: { m: 'dois', f: 'duas' },
  3: { m: 'três', f: 'três' },
};

function itemPhrasePt(step: MerchantStep, def: MerchantItemDef, stock?: number): string {
  if (step.qty >= 2) return `${PT_NUMBERS[step.qty][def.ptGender]} ${def.ptPlural}`;
  if (def.pluralOnly) return `${def.ptGender === 'f' ? 'as' : 'os'} ${def.ptPlural}`;
  if (stock !== undefined && stock > 1) return `${PT_NUMBERS[1][def.ptGender]} ${def.pt}`;
  return `${def.ptGender === 'f' ? 'a' : 'o'} ${def.pt}`;
}

/** "em cima de" + "a mesa" -> "em cima da mesa" */
function spotPhrasePt(relation: Relation, spot: MerchantSpotDef): string {
  const base = RELATION_PT[relation];
  return `${base.slice(0, -2)}d${spot.ptGender === 'f' ? 'a' : 'o'} ${spot.pt}`;
}

/** Aberturas por passo; todas dentro da allowlist do validador */
const OPENERS: { en: string; pt: string }[] = [
  { en: 'Put', pt: 'Coloque' },
  { en: 'Then put', pt: 'Depois coloque' },
  { en: 'Now put', pt: 'Agora coloque' },
  { en: 'Please put', pt: 'Por favor, coloque' },
];

/** Frases de reserva corretas por código, com tradução; `items` dá o estoque para escolher a/an ou the */
export function offlineSentences(
  steps: MerchantStep[],
  catalogs: MerchantCatalogs = MERCHANT_CATALOGS,
  items?: { id: string; stock: number }[]
): { sentences: string[]; translations: string[] } {
  const sentences: string[] = [];
  const translations: string[] = [];
  steps.forEach((step, i) => {
    const def = findItem(catalogs, step.item);
    const spot = findSpot(catalogs, step.spot);
    if (!def || !spot) {
      sentences.push('');
      translations.push('');
      return;
    }
    const stock = items?.find((it) => it.id === step.item)?.stock;
    const opener = OPENERS[i % OPENERS.length];
    sentences.push(`${opener.en} ${itemPhrase(step, def, stock)} ${RELATION_EN[step.relation]} the ${spot.label}.`);
    translations.push(`${opener.pt} ${itemPhrasePt(step, def, stock)} ${spotPhrasePt(step.relation, spot)}.`);
  });
  return { sentences, translations };
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blank = (text: string, word: string): string => text.replace(new RegExp(`\\b${escapeRe(word)}\\b`, 'gi'), '___');

/** Mesma frase com item e lugar trocados por ___ (o número fica) */
export function gapped(sentences: string[], steps: MerchantStep[], catalogs: MerchantCatalogs = MERCHANT_CATALOGS): string[] {
  return sentences.map((sentence, i) => {
    const step = steps[i];
    if (!step) return sentence;
    const def = findItem(catalogs, step.item);
    const spot = findSpot(catalogs, step.spot);
    let out = sentence;
    if (def) {
      out = blank(out, def.plural);
      out = blank(out, def.label);
    }
    if (spot) out = blank(out, spot.label);
    return out;
  });
}

/** Compara o estado final da sala com os passos (item, qty, relação, lugar); cada colocação vale uma vez */
export function evaluateRoom(steps: MerchantStep[], placements: MerchantPlacement[]): RoomEvaluation {
  if (steps.length === 1 && new Set(placements.map((p) => `${p.spot}:${p.relation}`)).size > 1) {
    return { hits: 0, perStep: [false] };
  }
  const used = new Set<number>();
  const perStep = steps.map((step) => {
    const idx = placements.findIndex(
      (p, i) => !used.has(i) && p.item === step.item && p.qty === step.qty && p.relation === step.relation && p.spot === step.spot
    );
    if (idx < 0) return false;
    used.add(idx);
    return true;
  });
  return { hits: perStep.filter(Boolean).length, perStep };
}

/**
 * Pedido que a sala não deixa fazer: relação que o lugar não tem ("in" na janela) ou "in" no forno
 * sem comida. A tela só abre zonas das relações do lugar, então a entrega travava para sempre
 * (6 planos entre 10/10 e 17/12, nenhum terminado). Troca o lugar; se não der, a relação.
 */
export function possibleSteps(steps: MerchantStep[], spots: MerchantSpot[]): { steps: MerchantStep[]; changed: number[] } {
  const out = steps.map((s) => ({ ...s }));
  const changed: number[] = [];
  const fits = (item: string, spotId: string, rel: Relation): boolean => {
    const sp = spots.find((x) => x.id === spotId);
    return Boolean(sp && sp.relations.includes(rel) && (spotId !== 'oven' || rel !== 'in' || KITCHEN_ITEMS.has(item)));
  };
  out.forEach((s, i) => {
    if (fits(s.item, s.spot, s.relation)) return;
    const others = out.filter((_, j) => j !== i);
    const taken = (spotId: string, rel: Relation) => others.some((o) => o.spot === spotId && o.relation === rel);
    const busy = (spotId: string) => others.some((o) => o.spot === spotId);
    const sameRel = spots.filter((sp) => fits(s.item, sp.id, s.relation) && !taken(sp.id, s.relation));
    const spot = sameRel.find((sp) => !busy(sp.id)) ?? sameRel[0];
    if (spot) {
      out[i] = { ...s, spot: spot.id };
      changed.push(i);
      return;
    }
    // relações que a lição do dia já usa vêm primeiro (não puxa under/next to para o nível 1)
    const lesson = [...new Set(others.map((o) => o.relation))];
    const near = [...spots].sort((a, b) => Number(b.id === s.spot) - Number(a.id === s.spot));
    for (const onlyLesson of [true, false]) {
      for (const sp of near) {
        const rel = sp.relations.find((r) => (!onlyLesson || lesson.includes(r)) && fits(s.item, sp.id, r) && !taken(sp.id, r));
        if (rel) {
          out[i] = { ...s, spot: sp.id, relation: rel };
          changed.push(i);
          return;
        }
      }
    }
  });
  return { steps: out, changed };
}

/**
 * Contrato gravado sem frase para algum passo (12/10 e 27/10/2026: o "Ouvir" quebrava 34 vezes seguidas).
 * Completa frase, lacuna e tradução por código; o que já veio certo fica igual.
 */
export function repairMerchantContent(contentIn: MerchantContent, catalogs: MerchantCatalogs = MERCHANT_CATALOGS): MerchantContent {
  let content = contentIn;
  const rawSteps = Array.isArray(content.steps) ? content.steps : [];
  const possible = possibleSteps(rawSteps, Array.isArray(content.spots) ? content.spots : []);
  const items = Array.isArray(content.items) ? content.items : [];
  possible.steps.forEach((s, i) => {
    const stock = items.find((it) => it.id === s.item)?.stock ?? 0;
    if (stock >= 1 && s.qty > stock) {
      possible.steps[i] = { ...s, qty: stock as MerchantStep['qty'] };
      if (!possible.changed.includes(i)) possible.changed.push(i);
    }
  });
  if (possible.changed.length) {
    const offline = offlineSentences(possible.steps, catalogs, content.items);
    const swap = (list: unknown, fresh: string[]) =>
      possible.steps.map((_, i) => (possible.changed.includes(i) || !Array.isArray(list) ? fresh[i] : (list[i] as string) || fresh[i]));
    const sentences = swap(content.sentences, offline.sentences);
    content = {
      ...content,
      steps: possible.steps,
      sentences,
      translation: swap(content.translation, offline.translations),
      gapped: gapped(sentences, possible.steps, catalogs),
    };
  }
  const steps = Array.isArray(content.steps) ? content.steps : [];
  const sentences = Array.isArray(content.sentences) ? content.sentences : [];
  const translation = Array.isArray(content.translation) ? content.translation : [];
  const gaps = Array.isArray(content.gapped) ? content.gapped : [];
  const complete = steps.every((_, i) => Boolean(sentences[i]) && Boolean(translation[i]) && Boolean(gaps[i]));
  if (complete) return content;
  const offline = offlineSentences(steps, catalogs, content.items);
  const fixed = steps.map((_, i) => sentences[i] || offline.sentences[i]);
  return {
    ...content,
    sentences: fixed,
    translation: steps.map((_, i) => translation[i] || offline.translations[i]),
    gapped: gapped(fixed, steps, catalogs),
  };
}

/** Contrato do Comerciante inteiro por código (reserva infinita) */
export function buildMerchantContent(seed: number, level: number, catalogs: MerchantCatalogs = MERCHANT_CATALOGS): MerchantContent {
  const room = buildMerchantRoom(seed, level, catalogs.spots, catalogs.items);
  const { sentences, translations } = offlineSentences(room.steps, catalogs, room.items);
  return {
    spots: room.spots,
    items: room.items,
    steps: room.steps,
    sentences,
    gapped: gapped(sentences, room.steps, catalogs),
    translation: translations,
  };
}
