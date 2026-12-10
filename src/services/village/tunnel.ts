// ========================================
// O Túnel (docs/JOGO_TUNEL.md): regras puras da descida sem fim. Cada nível tem 4 bichos e um
// chefe. Resposta certa é golpe; errada custa um coração. Quanto mais fundo, mais golpes cada
// bicho aguenta. Acaba quando acabam os corações. Sem Firebase, sem React.
// ========================================

import type { Material } from '../../types/english';
import type { TunnelQuestion } from '../../data/tunnel/types';

export type MobId = 'bat' | 'spider' | 'golem' | 'slime' | 'cogumelo' | 'tatu';
export type BossId = 'mole' | 'rainha' | 'lava' | 'morcegao' | 'dragao';
export type PerkId = 'coracao' | 'escudo' | 'martelo' | 'lanterna' | 'dobro';

export interface TunnelZone {
  id: 'mina' | 'cristal' | 'lava' | 'caverna' | 'toca';
  name: string;
  boss: BossId;
  bossName: string;
  mobs: MobId[];
  material: Material;
}

export const ZONES: TunnelZone[] = [
  { id: 'mina', name: 'Mina Velha', boss: 'mole', bossName: 'Toupeira Mineira', mobs: ['bat', 'tatu', 'spider'], material: 'pedra' },
  { id: 'cristal', name: 'Gruta de Cristal', boss: 'rainha', bossName: 'Rainha Aranha', mobs: ['spider', 'slime', 'bat'], material: 'madeira' },
  { id: 'lava', name: 'Fenda de Lava', boss: 'lava', bossName: 'Golem de Lava', mobs: ['golem', 'tatu', 'slime'], material: 'ferro' },
  { id: 'caverna', name: 'Caverna dos Morcegos', boss: 'morcegao', bossName: 'Rei Morcego', mobs: ['bat', 'cogumelo', 'spider'], material: 'redstone' },
  { id: 'toca', name: 'Toca do Dragão', boss: 'dragao', bossName: 'Dragão de Cristal', mobs: ['golem', 'slime', 'cogumelo'], material: 'ferro' },
];

export const MOBS_PER_LEVEL = 4;
export const START_HEARTS = 3;
export const MAX_HEARTS = 5;
/** Acertos seguidos que carregam o golpe especial (vale por dois). */
export const SPECIAL_AT = 4;
/** Descidas por dia. A primeira paga; as outras valem recorde. */
export const RUNS_PER_DAY = 3;
/** Cada chefe vencido paga gold (pai, 10/12/2026, em teste), com teto por dia para não passar a missão da vida real. */
export const BOSS_GOLD = 2;
export const BOSS_GOLD_DAY = 10;
export const MOB_METERS = 5;
export const BOSS_METERS = 20;

export const zoneOf = (level: number): TunnelZone => ZONES[(Math.max(1, level) - 1) % ZONES.length] as TunnelZone;

/** Golpes que o bicho aguenta: 1 no nível 1, 2 a partir do fim do nível 2, 3 a partir do fim do nível 4. */
export function mobHp(level: number, index: number): number {
  return Math.min(3, 1 + Math.floor(((Math.max(1, level) - 1) * 2 + index) / 4));
}

export function bossHp(level: number): number {
  return Math.min(10, 2 + Math.max(1, level));
}

export interface TunnelEnemy {
  id: MobId | BossId;
  boss: boolean;
  hp: number;
  max: number;
}

export interface TunnelLogItem {
  subject: TunnelQuestion['subject'];
  rule: string;
  prompt: string;
  answer: string;
  chosen: string;
  ok: boolean;
}

export interface TunnelRun {
  level: number;
  /** 0..MOBS_PER_LEVEL-1 bichos; MOBS_PER_LEVEL = chefe. */
  stage: number;
  enemy: TunnelEnemy;
  hearts: number;
  maxHearts: number;
  shield: boolean;
  /** Próximos golpes que valem por dois. */
  hammer: number;
  /** Próximas perguntas com uma opção errada a menos. */
  lantern: number;
  /** Pontos em dobro até este nível (inclusive). */
  doubleUntil: number;
  combo: number;
  maxCombo: number;
  charge: number;
  score: number;
  depth: number;
  bosses: number;
  right: number;
  /** Último nível em que a revanche já devolveu um coração. */
  healedAt: number;
  log: TunnelLogItem[];
  over: boolean;
}

function enemyAt(level: number, stage: number, rng: () => number, last?: string): TunnelEnemy {
  const z = zoneOf(level);
  if (stage >= MOBS_PER_LEVEL) {
    const hp = bossHp(level);
    return { id: z.boss, boss: true, hp, max: hp };
  }
  const pool = z.mobs.filter((m) => m !== last);
  const hp = mobHp(level, stage);
  return { id: pool[Math.floor(rng() * pool.length)] ?? z.mobs[0]!, boss: false, hp, max: hp };
}

export function newRun(rng: () => number): TunnelRun {
  return {
    level: 1, stage: 0, enemy: enemyAt(1, 0, rng), hearts: START_HEARTS, maxHearts: START_HEARTS, shield: false, hammer: 0, lantern: 0,
    doubleUntil: 0, combo: 0, maxCombo: 0, charge: 0, score: 0, depth: 0, bosses: 0, right: 0, healedAt: 0, log: [], over: false,
  };
}

export interface StrikeResult {
  ok: boolean;
  damage: number;
  special: boolean;
  points: number;
  down: boolean;
  bossDown: boolean;
  shieldBroke: boolean;
  /** Acertou a revanche e recuperou um coração. */
  healed: boolean;
}

/** Multiplicador do combo: x1, x2 (3 seguidas), x3 (6), x4 (9 ou mais). */
export const comboMulti = (combo: number): number => Math.min(4, 1 + Math.floor(combo / 3));

/** Revanche: corrigir o próprio erro devolve um coração, uma vez por nível (mais que isso a descida não acabaria). */
export const canHeal = (run: Pick<TunnelRun, 'hearts' | 'maxHearts' | 'level' | 'healedAt'>, q: Pick<TunnelQuestion, 'comeback'>): boolean =>
  q.comeback === true && run.hearts < run.maxHearts && run.healedAt !== run.level;

/** Por quanto valem os pontos agora: combo e, se tiver, a Estrela. */
export const scoreMulti = (run: Pick<TunnelRun, 'combo' | 'level' | 'doubleUntil'>): number => comboMulti(run.combo) * (run.level <= run.doubleUntil ? 2 : 1);

/** Tempo para ler uma explicação (ms), conforme o tamanho. */
export const readMs = (text: string): number => Math.max(1600, Math.min(3600, 900 + 38 * text.length));

/** Estrelas do fim da descida, pelos acertos. Poucas respostas não valem três. */
export function runStars(log: TunnelLogItem[]): 0 | 1 | 2 | 3 {
  if (!log.length) return 0;
  const rate = log.filter((x) => x.ok).length / log.length;
  const s = rate >= 0.85 ? 3 : rate >= 0.65 ? 2 : rate >= 0.4 ? 1 : 0;
  return log.length < 8 && s === 3 ? 2 : s;
}

/** Uma resposta. Certa bate; errada apanha, e o bicho continua com a mesma vida. */
export function answer(run: TunnelRun, q: TunnelQuestion, chosen: number): [TunnelRun, StrikeResult] {
  const ok = chosen === q.answer;
  const item: TunnelLogItem = {
    subject: q.subject, rule: q.rule, prompt: q.prompt, answer: q.options[q.answer]?.text ?? '', chosen: q.options[chosen]?.text ?? '', ok,
  };
  const lantern = Math.max(0, run.lantern - 1);
  if (!ok) {
    const broke = run.shield;
    const hearts = broke ? run.hearts : run.hearts - 1;
    return [
      { ...run, hearts, shield: false, lantern, combo: 0, charge: 0, log: [...run.log, item], over: hearts <= 0 },
      { ok, damage: 0, special: false, points: 0, down: false, bossDown: false, shieldBroke: broke, healed: false },
    ];
  }
  const combo = run.combo + 1;
  // o golpe duplo e o martelo esperam um bicho que aguente: em quem tem só 1 de vida seriam desperdício
  const tough = run.enemy.hp > 1;
  const special = tough && run.charge + 1 >= SPECIAL_AT;
  const hammer = tough && !special && run.hammer > 0;
  const damage = special || hammer ? 2 : 1;
  const hp = run.enemy.hp - damage;
  const down = hp <= 0;
  const double = run.level <= run.doubleUntil ? 2 : 1;
  const hit = (10 + 2 * (run.level - 1)) * comboMulti(combo);
  const kill = down ? (run.enemy.boss ? 100 * run.level : 20 * run.enemy.max) : 0;
  const points = (hit + kill) * double;
  const healed = canHeal(run, q);
  return [
    {
      ...run,
      hearts: healed ? run.hearts + 1 : run.hearts,
      healedAt: healed ? run.level : run.healedAt,
      lantern,
      hammer: hammer ? run.hammer - 1 : run.hammer,
      combo,
      maxCombo: Math.max(run.maxCombo, combo),
      charge: special ? 0 : Math.min(SPECIAL_AT - 1, run.charge + 1),
      right: run.right + 1,
      score: run.score + points,
      depth: run.depth + (down ? (run.enemy.boss ? BOSS_METERS : MOB_METERS) : 0),
      bosses: run.bosses + (down && run.enemy.boss ? 1 : 0),
      enemy: { ...run.enemy, hp: Math.max(0, hp) },
      log: [...run.log, item],
    },
    { ok, damage, special, points, down, bossDown: down && run.enemy.boss, shieldBroke: false, healed },
  ];
}

/** Caiu um bicho: vem o próximo. Caiu o chefe: desce um nível. */
export function advance(run: TunnelRun, rng: () => number): TunnelRun {
  if (run.enemy.hp > 0 || run.over) return run;
  if (run.enemy.boss) return { ...run, level: run.level + 1, stage: 0, enemy: enemyAt(run.level + 1, 0, rng) };
  const stage = run.stage + 1;
  return { ...run, stage, enemy: enemyAt(run.level, stage, rng, run.enemy.id) };
}

const PERKS: PerkId[] = ['coracao', 'escudo', 'martelo', 'lanterna', 'dobro'];

/** Três baús depois do chefe. Machucado, o coração sempre aparece. */
export function perkChoices(run: TunnelRun, rng: () => number): PerkId[] {
  const pool = PERKS.filter((p) => !(p === 'escudo' && run.shield) && !(p === 'coracao' && run.hearts >= MAX_HEARTS));
  const out: PerkId[] = run.hearts < run.maxHearts ? ['coracao'] : [];
  while (out.length < 3) {
    const left = pool.filter((p) => !out.includes(p));
    out.push(left[Math.floor(rng() * left.length)] as PerkId);
  }
  return out.sort(() => rng() - 0.5);
}

/** `run` já está no nível novo. */
export function takePerk(run: TunnelRun, perk: PerkId): TunnelRun {
  switch (perk) {
    case 'coracao': {
      const maxHearts = run.hearts >= run.maxHearts ? Math.min(MAX_HEARTS, run.maxHearts + 1) : run.maxHearts;
      return { ...run, maxHearts, hearts: Math.min(maxHearts, run.hearts + 1) };
    }
    case 'escudo': return { ...run, shield: true };
    case 'martelo': return { ...run, hammer: 3 };
    case 'lanterna': return { ...run, lantern: 4 };
    case 'dobro': return { ...run, doubleUntil: run.level };
  }
}

/** Com a lanterna acesa, uma opção errada some (sempre sobram duas). */
export function dimmedOption(run: Pick<TunnelRun, 'lantern'>, q: TunnelQuestion, rng: () => number): number | null {
  if (run.lantern <= 0 || q.options.length < 3) return null;
  const wrong = q.options.map((_, i) => i).filter((i) => i !== q.answer);
  return wrong[Math.floor(rng() * wrong.length)] ?? null;
}

/** O que ele errou nesta descida, sem repetir: volta no fim, já com a resposta certa. */
export function lastMisses(log: TunnelLogItem[], max = 2): TunnelLogItem[] {
  const out: TunnelLogItem[] = [];
  for (const x of [...log].reverse()) if (!x.ok && out.length < max && !out.some((y) => y.rule === x.rule)) out.push(x);
  return out;
}

// ---------- prêmio e recorde ----------

export interface TunnelPay {
  materials: Partial<Record<Material, number>>;
  xp: number;
}

/** Gold dos chefes do Túnel já pago hoje. */
export function goldToday(stats: Record<string, number>, date: string): number {
  return Number(stats.tunnelDay) === dayNumber(date) ? Number(stats.tunnelDayGold) || 0 : 0;
}

/** Gold desta descida, respeitando o que já recebeu hoje. */
export const bossGold = (bosses: number, paidToday: number): number => Math.max(0, Math.min(bosses * BOSS_GOLD, BOSS_GOLD_DAY - paidToday));

/** A primeira descida do dia paga material e XP, com teto. O gold vem só dos chefes (bossGold). */
export function tunnelPay(run: Pick<TunnelRun, 'right' | 'bosses'>, firstToday: boolean): TunnelPay {
  if (!firstToday || run.right <= 0) return { materials: {}, xp: 0 };
  const materials: Partial<Record<Material, number>> = {};
  const add = (m: Material, n: number): void => {
    if (n > 0) materials[m] = (materials[m] ?? 0) + n;
  };
  add('pedra', Math.min(4, Math.floor(run.right / 3)));
  for (let k = 0; k < Math.min(5, run.bosses); k++) add(ZONES[k]!.material, 2);
  return { materials, xp: Math.min(20, 4 + run.right) };
}

/** Pedra rara na primeira vez que vence o chefe do nível 5, 10, 15... (uma vez na vida). */
export function rareLevels(bosses: number): Array<{ level: number; rare: 'esmeralda' | 'diamante' }> {
  const out: Array<{ level: number; rare: 'esmeralda' | 'diamante' }> = [];
  for (let l = 5; l <= bosses; l += 5) out.push({ level: l, rare: l % 10 === 0 ? 'diamante' : 'esmeralda' });
  return out;
}

const dayNumber = (date: string): number => Number(date.replace(/-/g, '')) || 0;

export function runsToday(stats: Record<string, number>, date: string): number {
  return Number(stats.tunnelDay) === dayNumber(date) ? Number(stats.tunnelDayRuns) || 0 : 0;
}

export function dayStats(stats: Record<string, number>, date: string, gold = 0): { tunnelDay: number; tunnelDayRuns: number; tunnelDayGold: number } {
  return { tunnelDay: dayNumber(date), tunnelDayRuns: runsToday(stats, date) + 1, tunnelDayGold: goldToday(stats, date) + gold };
}

/** Regras que ele mais errou nesta descida (aparecem no fim e voltam primeiro na próxima). */
export function rulesToTrain(log: TunnelLogItem[]): string[] {
  const miss = new Map<string, number>();
  for (const x of log) if (!x.ok) miss.set(x.rule, (miss.get(x.rule) ?? 0) + 1);
  return [...miss.entries()].sort((a, b) => b[1] - a[1]).map(([rule]) => rule);
}

/** Memória das fracas: erra entra, acerta duas vezes sem errar sai. */
export function updateWeak(weak: string[], log: TunnelLogItem[]): string[] {
  const by = new Map<string, { ok: number; no: number }>();
  for (const x of log) {
    const r = by.get(x.rule) ?? { ok: 0, no: 0 };
    if (x.ok) r.ok++;
    else r.no++;
    by.set(x.rule, r);
  }
  const keep = weak.filter((r) => !((by.get(r)?.ok ?? 0) >= 2 && (by.get(r)?.no ?? 0) === 0));
  return [...new Set([...rulesToTrain(log), ...keep])].slice(0, 12);
}
