import { expect, run, test } from '../../english/__tests__/harness';
import { crackedLabel, crackedListSentence, crackedSentence, DEFAULT_ECONOMY, DISTRICT_ICONS, EMPTY_GEAR, houseSprite, houseTier, houseTitle, houseWelcome, kidName, LOT_SCENE_LABEL, MATERIAL_BY_PERIOD, SCENE_PROPS, villageLabel } from '../../../config/village';
import { bgmDuckFor } from '../bgm';
import { ITEMS } from '../../../config/items';
import { isoWeekOf } from '../../../utils/isoWeek';
import { getLevelFromXP, getLevelTitle, getSeason1LevelFromXP, getSeason1XPForLevel, getXPForLevel } from '../../../utils/levelSystem';
import { claimKey, hasClaim, levelGiftClaimKey, rareGiftForLevel } from '../claims';
import { chestAllowed, chestDayOf, chestLocks, chestMapLook, dailyChestContents, warehouseHoldsChest } from '../chest';
import { computeTaskLoot, xpWithBoots } from '../loot';
import { defaultHabitsForNow, noticesForNow, pickLine } from '../notices';
import { dueTasksOn, isChestTime, nextFullDays, periodAllowedAt, rangeCoversDate, weekdayFromDate } from '../schedule';
import { canBuy, canCraft, costOf, isForSale, isShopOpen, missingFor, tradePreview } from '../shop';
import { burnedToday, furnaceOpensForge, forgeStartTab } from '../furnace';
import type { NoticeContext, ScheduleTask, VillageGear } from '../../../types/village';

const gear = (over: Partial<VillageGear> = {}): VillageGear => ({ ...EMPTY_GEAR, ...over });
const none = { morning: 0, afternoon: 0, evening: 0 };
const ONE_PER_TASK = { ...DEFAULT_ECONOMY, materialsPerTask: 1 }; // regra antiga (1 material por missão), para testar o bônus da picareta

const task = (over: Partial<ScheduleTask> & Pick<ScheduleTask, 'id'>): ScheduleTask => ({
  active: true,
  frequency: 'daily',
  period: 'morning',
  ...over,
});

test('período manhã/tarde/noite vira madeira/pedra/ferro', () => {
  expect(MATERIAL_BY_PERIOD.morning).toBe('madeira');
  expect(MATERIAL_BY_PERIOD.afternoon).toBe('pedra');
  expect(MATERIAL_BY_PERIOD.evening).toBe('ferro');
  const morning = computeTaskLoot({
    period: 'morning',
    gear: gear(),
    completionsTodayByPeriod: none,
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(morning).toEqual({ material: 'madeira', qty: 1 });
  expect(
    computeTaskLoot({
      period: 'afternoon',
      gear: gear(),
      completionsTodayByPeriod: none,
      settings: ONE_PER_TASK,
      effectsEnabled: true,
    }).material
  ).toBe('pedra');
  expect(
    computeTaskLoot({
      period: 'evening',
      gear: gear(),
      completionsTodayByPeriod: none,
      settings: ONE_PER_TASK,
      effectsEnabled: true,
    }).material
  ).toBe('ferro');
});

test('picaretas 1-4 em dias simulados', () => {
  const stoneFirst = computeTaskLoot({
    period: 'morning',
    gear: gear({ pickaxe: 1 }),
    completionsTodayByPeriod: none,
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(stoneFirst.qty).toBe(2);
  const stoneSecond = computeTaskLoot({
    period: 'afternoon',
    gear: gear({ pickaxe: 1 }),
    completionsTodayByPeriod: { morning: 1, afternoon: 0, evening: 0 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(stoneSecond.qty).toBe(1);

  const ironFirstAfternoon = computeTaskLoot({
    period: 'afternoon',
    gear: gear({ pickaxe: 2 }),
    completionsTodayByPeriod: { morning: 2, afternoon: 0, evening: 0 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(ironFirstAfternoon.qty).toBe(2);
  const ironSecondAfternoon = computeTaskLoot({
    period: 'afternoon',
    gear: gear({ pickaxe: 2 }),
    completionsTodayByPeriod: { morning: 2, afternoon: 1, evening: 0 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(ironSecondAfternoon.qty).toBe(1);
  // decisão 41 (22/09): por padrão a missão não paga material; só o bônus da picareta entra
  expect(DEFAULT_ECONOMY.materialsPerTask).toBe(0);
  expect(computeTaskLoot({ period: 'morning', gear: gear(), completionsTodayByPeriod: none, effectsEnabled: true, settings: DEFAULT_ECONOMY }).qty).toBe(0);
  expect(computeTaskLoot({ period: 'morning', gear: gear({ pickaxe: 1 }), completionsTodayByPeriod: none, effectsEnabled: true, settings: DEFAULT_ECONOMY }).qty).toBe(1);

  const goldFirst = computeTaskLoot({
    period: 'evening',
    gear: gear({ pickaxe: 3 }),
    completionsTodayByPeriod: { morning: 1, afternoon: 1, evening: 0 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(goldFirst.qty).toBe(2);
  const goldAgain = computeTaskLoot({
    period: 'evening',
    gear: gear({ pickaxe: 3 }),
    completionsTodayByPeriod: { morning: 1, afternoon: 1, evening: 1 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(goldAgain.qty).toBe(2);

  const diamondEvery = computeTaskLoot({
    period: 'evening',
    gear: gear({ pickaxe: 4 }),
    completionsTodayByPeriod: { morning: 2, afternoon: 2, evening: 1 },
    settings: ONE_PER_TASK,
    effectsEnabled: true,
  });
  expect(diamondEvery.qty).toBe(3);
});

test('botas arredondam +20% de XP', () => {
  expect(xpWithBoots(10, gear({ boots: 1 }))).toBe(12);
  expect(xpWithBoots(5, gear({ boots: 1 }))).toBe(6);
  expect(xpWithBoots(1, gear({ boots: 1 }))).toBe(1);
  expect(xpWithBoots(10, gear({ boots: 0 }))).toBe(10);
  expect(xpWithBoots(10, gear({ boots: 1 }), false)).toBe(10);
});

test('dueTasksOn: daily, weekday, weekend e createdAt futuro', () => {
  // 2026-09-15 é terça
  const tue = '2026-09-15';
  const sat = '2026-09-19';
  const tasks: ScheduleTask[] = [
    task({ id: 'd', frequency: 'daily' }),
    task({ id: 'w', frequency: 'weekday' }),
    task({ id: 'e', frequency: 'weekend' }),
    task({ id: 'off', active: false }),
    task({ id: 'future', createdAt: '2026-09-16T10:00:00.000-03:00' }),
  ];
  const tueIds = dueTasksOn(tasks, tue).map((t) => t.id).sort();
  expect(tueIds).toEqual(['d', 'w']);
  const satIds = dueTasksOn(tasks, sat).map((t) => t.id).sort();
  expect(satIds).toEqual(['d', 'e', 'future']);
});

test('periodAllowedAt e isChestTime', () => {
  // padrão desde 18/09 (decisão do pai): a missão do dia pode ser feita o dia inteiro
  expect(DEFAULT_ECONOMY.periodGating).toBe(false);
  expect(periodAllowedAt('morning', 8)).toBe(true);
  expect(periodAllowedAt('afternoon', 11)).toBe(true);
  expect(periodAllowedAt('evening', 10)).toBe(true);
  const gated = { ...DEFAULT_ECONOMY, periodGating: true };
  expect(periodAllowedAt('afternoon', 11, gated)).toBe(false);
  expect(periodAllowedAt('afternoon', 12, gated)).toBe(true);
  expect(periodAllowedAt('evening', 17, gated)).toBe(false);
  expect(periodAllowedAt('evening', 18, gated)).toBe(true);
  expect(isChestTime(17)).toBe(false);
  expect(isChestTime(18)).toBe(true);
  expect(weekdayFromDate('2026-09-15')).toBe(2);
});

test('nextFullDays: soma no dia completo, zera no perdido, não mexe sem missão devida/folga/punição', () => {
  const base = { fullDays: 3, fullDaysStart: '2026-09-12', date: '2026-09-15', skip: false };
  expect(nextFullDays({ ...base, due: 6, done: 6 })).toEqual({ fullDays: 4, fullDaysStart: '2026-09-12', changed: true });
  expect(nextFullDays({ ...base, due: 6, done: 5 })).toEqual({ fullDays: 0, fullDaysStart: null, changed: true });
  expect(nextFullDays({ ...base, due: 0, done: 0 })).toEqual({ fullDays: 3, fullDaysStart: '2026-09-12', changed: false });
  expect(nextFullDays({ ...base, due: 6, done: 0, skip: true })).toEqual({ fullDays: 3, fullDaysStart: '2026-09-12', changed: false });
  expect(nextFullDays({ ...base, fullDays: 0, fullDaysStart: null, due: 2, done: 2 })).toEqual({ fullDays: 1, fullDaysStart: '2026-09-15', changed: true });
});

test('rangeCoversDate compara no fuso do Brasil', () => {
  // punição ativada terça 21h de Brasília (= quarta 00h UTC) cobre a terça
  const start = Date.parse('2026-09-15T21:00:00.000-03:00');
  const end = Date.parse('2026-09-22T21:00:00.000-03:00');
  expect(rangeCoversDate(start, end, '2026-09-15')).toBe(true);
  expect(rangeCoversDate(start, end, '2026-09-14')).toBe(false);
  expect(rangeCoversDate(start, end, '2026-09-22')).toBe(true);
  expect(rangeCoversDate(start, end, '2026-09-23')).toBe(false);
  expect(rangeCoversDate(start, end, 'data-ruim')).toBe(false);
});

test('baú: gold = base + tochas até o teto; 2 do material mais escasso; esmeralda a cada N', () => {
  const v0 = { fullDays: 0, gear: gear() };
  const a = dailyChestContents('uid-a', '2026-09-15', v0);
  const b = dailyChestContents('uid-a', '2026-09-15', v0);
  expect(a).toEqual(b);
  expect(a.gold).toBe(9); // 5 + 4 das vagas da Mina (11/12/2026)

  const withTorches = dailyChestContents('uid-a', '2026-09-15', { fullDays: 3, gear: gear() });
  expect(withTorches.gold).toBe(12);

  const capped = dailyChestContents('uid-a', '2026-09-15', { fullDays: 20, gear: gear() });
  expect(capped.gold).toBe(12);

  const day3 = dailyChestContents('uid-a', '2026-09-15', { fullDays: 2, gear: gear() }, DEFAULT_ECONOMY);
  expect(day3.esmeralda).toBe(1);
  const day2 = dailyChestContents('uid-a', '2026-09-15', { fullDays: 1, gear: gear() }, DEFAULT_ECONOMY);
  expect(day2.esmeralda).toBe(0);

  const scarce = dailyChestContents(
    'uid-a',
    '2026-09-15',
    v0,
    DEFAULT_ECONOMY,
    { madeira: 8, pedra: 1, ferro: 5 }
  );
  expect(scarce.materials.pedra).toBe(2);
  const goldChest = dailyChestContents(
    'uid-a',
    '2026-09-15',
    { fullDays: 0, gear: gear({ pickaxe: 3 }) },
    DEFAULT_ECONOMY,
    { madeira: 8, pedra: 1, ferro: 5 }
  );
  expect(goldChest.materials.pedra).toBe(3);
  const diamondChest = dailyChestContents(
    'uid-a',
    '2026-09-15',
    { fullDays: 0, gear: gear({ pickaxe: 4 }) },
    DEFAULT_ECONOMY,
    { madeira: 8, pedra: 1, ferro: 5 }
  );
  expect(diamondChest.materials.pedra).toBe(4);
  const n2 = dailyChestContents(
    'uid-a',
    '2026-09-15',
    v0,
    DEFAULT_ECONOMY,
    { madeira: 8, pedra: 1, ferro: 5 },
    2,
  );
  expect(n2.materials.pedra).toBe(3);

  // três cadeados (pai, 11/12/2026): 4 contratos, uma partida de cada jogo ligado, 5 missões; sem hora
  const day = { contractsTotal: 4, contractsDone: 4, tunnelOn: true, tunnelPlayed: true, cartOn: true, cartPlayed: true, due: 8, done: 5 };
  const ready = { village: { claimed: {} }, date: '2026-09-15' };
  expect(chestAllowed({ ...ready, locks: chestLocks(day), bauLevel: 1 }).ok).toBe(true);
  expect(chestAllowed({ ...ready, locks: chestLocks(day), bauLevel: 0 }).reason).toBe('warehouse');
  expect(chestAllowed({ ...ready, village: { claimed: { [claimKey('daily', '2026-09-15')]: 'x' } }, locks: chestLocks(day), bauLevel: 1 }).reason).toBe('already');
  expect(chestAllowed({ ...ready, locks: chestLocks({ ...day, contractsDone: 3 }), bauLevel: 1 }).reason).toBe('incomplete');
  expect(chestAllowed({ ...ready, locks: chestLocks({ ...day, cartPlayed: false }), bauLevel: 1 }).reason).toBe('incomplete');
  expect(chestAllowed({ ...ready, locks: chestLocks({ ...day, done: 4 }), bauLevel: 1 }).reason).toBe('incomplete');
  // jogo desligado no painel não é pedido
  expect(chestLocks({ ...day, cartOn: false, cartPlayed: false })[1]).toEqual({ id: 'jogos', done: 1, need: 1, full: true });
  expect(chestLocks({ ...day, tunnelOn: false, cartOn: false, tunnelPlayed: false, cartPlayed: false })[1].full).toBe(true);
  // dia com menos de 5 missões pede todas as que houver; sem missão, a estrela já está livre
  expect(chestLocks({ ...day, due: 3, done: 3 })[2]).toEqual({ id: 'missoes', done: 3, need: 3, full: true });
  expect(chestLocks({ ...day, due: 3, done: 2 })[2].full).toBe(false);
  expect(chestLocks({ ...day, due: 0, done: 0 })[2].full).toBe(true);
  expect(chestLocks({ ...day, done: 9 })[2]).toEqual({ id: 'missoes', done: 5, need: 5, full: true });
  // a tela e a abertura contam igual: plano, Túnel, Vagoneta
  const plan = { order: ['c1', 'c2', 'c3', 'c4'], contracts: { c1: { status: 'done' }, c2: { status: 'done' }, c3: { status: 'open' }, c4: { status: 'done' } } };
  const dayOf = chestDayOf({ plan, village: { claimed: { [claimKey('redstone', '2026-09-15')]: 'x' }, stats: {} }, modules: { tunnel: true, logic: true }, date: '2026-09-15', due: 6, done: 2 });
  expect(dayOf.contractsDone).toBe(3);
  expect(dayOf.contractsTotal).toBe(4);
  expect(dayOf.cartPlayed).toBe(true);
  expect(dayOf.tunnelPlayed).toBe(false);
  expect(chestDayOf({ plan: null, village: { claimed: {}, stats: {} }, modules: {}, date: '2026-09-15', due: 0, done: 0 }).contractsTotal).toBe(4);
  expect(warehouseHoldsChest(0, false)).toBe(false);
  expect(warehouseHoldsChest(1, false)).toBe(true);
  expect(warehouseHoldsChest(3, true)).toBe(false);
  expect(chestMapLook({ bauLevel: 0, ruined: false, ready: true, already: false })).toBe('locked');
  expect(chestMapLook({ bauLevel: 1, ruined: false, ready: true, already: false })).toBe('ready');
  expect(chestMapLook({ bauLevel: 1, ruined: false, ready: false, already: false })).toBe('wait');
  expect(chestMapLook({ bauLevel: 1, ruined: false, ready: false, already: true })).toBe('open');
  expect(chestMapLook({ bauLevel: 2, ruined: true, ready: true, already: false })).toBe('ruin');
});

test('claimKey estável', () => {
  expect(claimKey('daily', '2026-09-15')).toBe('daily:2026-09-15');
  expect(claimKey('level', 10)).toBe('level:10');
  expect(claimKey('streak', 7, '2026-09-01')).toBe('streak:7:2026-09-01');
  expect(hasClaim({ claimed: { 'daily:2026-09-15': 'iso' } }, 'daily:2026-09-15')).toBe(true);
  expect(hasClaim({ claimed: {} }, 'daily:2026-09-15')).toBe(false);
});

test('curva nova e chave de presente por temporada', () => {
  // curva de 08/12/2026: 10 * (L - 1) * (L + 2), teto 100
  expect(getXPForLevel(1)).toBe(0);
  expect(getXPForLevel(2)).toBe(40);
  expect(getXPForLevel(3)).toBe(100);
  expect(getXPForLevel(5)).toBe(280);
  expect(getXPForLevel(10)).toBe(1080);
  expect(getXPForLevel(20)).toBe(4180);
  expect(getXPForLevel(40)).toBe(16380);
  expect(getXPForLevel(100)).toBe(100980);
  expect(getXPForLevel(150)).toBe(100980);
  expect(getLevelFromXP(0)).toBe(1);
  expect(getLevelFromXP(39)).toBe(1);
  expect(getLevelFromXP(40)).toBe(2);
  expect(getLevelFromXP(16379)).toBe(39);
  expect(getLevelFromXP(16380)).toBe(40);
  expect(getLevelFromXP(500000)).toBe(100);
  // cada nível pede 20 XP a mais que o anterior
  for (let L = 2; L < 100; L++) expect(getXPForLevel(L + 1) - getXPForLevel(L) - (getXPForLevel(L) - getXPForLevel(L - 1))).toBe(20);
  // curva da temporada 1, para migrar sem tirar nível de ninguém
  expect(getSeason1XPForLevel(40)).toBe(9750);
  expect(getSeason1LevelFromXP(11468)).toBe(40);
  expect(getSeason1LevelFromXP(5800)).toBe(30);
  expect(getLevelTitle(1)).toBe('Novato da Mina');
  expect(getLevelTitle(5)).toBe('Aprendiz da Mina');
  expect(getLevelTitle(10)).toBe('Minerador de Madeira');
  expect(getLevelTitle(40)).toBe('Lenda da Mina');
  expect(getLevelTitle(49)).toBe('Lenda da Mina');
  expect(getLevelTitle(50)).toBe('Mestre das Profundezas');
  expect(getLevelTitle(100)).toBe('Lenda Eterna');
  expect(levelGiftClaimKey(0, 2)).toBe('level:0:2');
  expect(levelGiftClaimKey(1, 2)).toBe('level:1:2');
  expect(levelGiftClaimKey(2, 10)).toBe('level:2:10');
  expect(rareGiftForLevel(4)).toBe(null);
  expect(rareGiftForLevel(5)).toBe('esmeralda');
  expect(rareGiftForLevel(10)).toBe('diamante');
  expect(rareGiftForLevel(40)).toBe('diamante');
  expect(rareGiftForLevel(45)).toBe('esmeralda');
  expect(rareGiftForLevel(100)).toBe('diamante');
  expect(rareGiftForLevel(41)).toBe(null);
});

test('Mercado cobra materiais (08/12/2026) e canCraft recusa sem ferro', () => {
  expect(costOf('top_moletom').cost).toEqual({ madeira: 20, pedra: 10, ferro: 0, redstone: 0 });
  expect(costOf('hat_crown').rare).toEqual({ diamante: 2, esmeralda: 0 });
  expect(costOf('skin_1').cost).toEqual({ madeira: 0, pedra: 0, ferro: 0, redstone: 0 });
  expect(isForSale('top_moletom')).toBe(true);
  expect(isForSale('hat_cap')).toBe(false);
  expect(isForSale('milestone_30')).toBe(false); // peça de marco não se compra
  expect(isForSale('shirt_1')).toBe(false);
  const poor = { materials: { madeira: 5, pedra: 10 }, rare: {} };
  expect(missingFor(poor, 'top_moletom')).toEqual([{ key: 'madeira', need: 15 }]);
  expect(missingFor({ materials: { madeira: 60, pedra: 40 }, rare: { esmeralda: 1 } }, 'pet_wolf')).toEqual([{ key: 'esmeralda', need: 2 }]);
  const mats = { madeira: 10, pedra: 10, ferro: 0, redstone: 10 };
  const rare = { diamante: 0, esmeralda: 0 };
  expect(canCraft(mats, rare, 'pickaxe_iron', 1).ok).toBe(false);
  expect(canCraft(mats, rare, 'pickaxe_iron', 1).reason).toBe('materials');
  expect(canCraft({ ...mats, ferro: 20, pedra: 12 }, rare, 'pickaxe_iron', 1).ok).toBe(true);
  expect(canCraft({ ...mats, ferro: 19, pedra: 12 }, rare, 'pickaxe_iron', 1).ok).toBe(false); // custo x2 em 08/12/2026
  const rich = { materials: { madeira: 20, pedra: 10 }, rare: {} };
  expect(canBuy({ owned: [] }, poor, 'top_moletom').reason).toBe('materials');
  expect(canBuy({ owned: [] }, rich, 'top_moletom').ok).toBe(true);
  expect(canBuy({ owned: ['top_moletom'] }, rich, 'top_moletom').reason).toBe('owned');
  expect(canBuy({ owned: [] }, rich, 'milestone_30').reason).toBe('not_for_sale');
  expect(tradePreview('madeira', 'pedra')).toEqual({ ok: true, fromQty: 3, toQty: 1, from: 'madeira', to: 'pedra' });
  // a loja publicada só abre com as duas chaves do painel; o atalho é só do localhost
  expect(isShopOpen({ shopEnabled: true }, { shop: true }, false)).toBe(true);
  expect(isShopOpen({ shopEnabled: true }, { shop: false }, false)).toBe(false);
  expect(isShopOpen({ shopEnabled: false }, { shop: true }, false)).toBe(false);
  expect(isShopOpen({ shopEnabled: true }, { shop: false }, true)).toBe(true);
  expect(tradePreview('ferro', 'ferro').ok).toBe(false);
  expect(tradePreview('madeira', 'redstone').ok).toBe(false);
  expect(tradePreview('redstone', 'pedra').ok).toBe(false);
  expect(canBuy({ owned: [] }, rich, 'top_moletom', 1).reason).toBe('level');
  expect(canCraft({ madeira: 10, pedra: 10, ferro: 10, redstone: 10 }, rare, 'pickaxe_iron', 1, 5).reason).toBe('level');
  expect(canCraft({ madeira: 0, pedra: 0, ferro: 28, redstone: 20 }, rare, 'pickaxe_gold', 2, 22).reason).toBe('rare');
  expect(canCraft({ madeira: 0, pedra: 0, ferro: 28, redstone: 20 }, { diamante: 0, esmeralda: 2 }, 'pickaxe_gold', 2, 22).ok).toBe(true);
  expect(canCraft({ madeira: 0, pedra: 0, ferro: 36, redstone: 28 }, { diamante: 3, esmeralda: 0 }, 'pickaxe_diamond', 3, 30).reason).toBe('level');
  expect(canCraft({ madeira: 0, pedra: 0, ferro: 36, redstone: 28 }, { diamante: 3, esmeralda: 0 }, 'pickaxe_diamond', 3, 32).ok).toBe(true);
});

test('isoWeekOf em viradas de ano', () => {
  expect(isoWeekOf('2026-09-15')).toBe('2026-W38');
  expect(isoWeekOf('2026-01-01')).toBe('2026-W01');
  expect(isoWeekOf('2025-12-29')).toBe('2026-W01');
  expect(isoWeekOf('2024-12-30')).toBe('2025-W01');
});

test('noticesForNow e habitsForNow e pickLine sem repetir 14 dias', () => {
  const ctx: NoticeContext = {
    due: 6,
    done: 2,
    minDueForChest: 3,
    chestOpenHour: 18,
    birthdayMmDd: '09-18',
    gold: 10,
    nearestReward: { title: 'Noite de pizza', costGold: 28 },
    avgGoldPerDay: 9,
    tomorrowQuizTitle: 'Honestidade',
    pauseDates: [],
    vacation: false,
    fatherNotices: [{ id: 'n1', type: 'recado', text: 'Treino às 16h' }],
    dismissed: [],
  };
  const day = noticesForNow(ctx, '2026-09-15', 10);
  expect(day[0].kind).toBe('father');
  // o baú mostra os cadeados no canto da tela: a placa não repete em frase (11/12/2026)
  expect(day.some((i) => i.text.includes('Baú do Dia'))).toBe(false);
  const night = noticesForNow(ctx, '2026-09-15', 22);
  // com o Achado ligado o de amanhã é surpresa: a placa não avisa o tema
  expect(night.some((i) => i.text.startsWith('Amanhã:'))).toBe(false);
  expect(night.some((i) => i.text.includes('Baú'))).toBe(false);

  const morningHabits = defaultHabitsForNow('2026-09-16', 9);
  expect(morningHabits).toHaveLength(1);
  expect(['agua', 'postura', 'alongar']).toContain(morningHabits[0].id);
  const tuesday = defaultHabitsForNow('2026-09-15', 9);
  expect(tuesday.map((h) => h.id)).toEqual(['gentileza']);
  const late = defaultHabitsForNow('2026-09-15', 22);
  expect(late.map((h) => h.id)).toEqual(['sono']);

  const lines = Array.from({ length: 5 }, (_, i) => ({ id: `l${i}`, text: `fala ${i}` }));
  const recent = ['l0', 'l1', 'l2', 'l3'];
  expect(pickLine(lines, recent).id).toBe('l4');
  expect(pickLine(lines, ['l0', 'l1', 'l2', 'l3', 'l4']).id).toBe('l0');
});

test('casa cresce por temporada e os ícones da grade não se repetem', () => {
  expect(houseTier(0)).toBe(1);
  expect(houseTier(1)).toBe(1);
  expect(houseSprite(2)).toBe('/assets/village/buildings/casa-2.png');
  expect(houseTitle(3)).toBe('Sobrado');
  expect(houseTitle(9)).toBe('Sobrado');
  expect(kidName('teste')).toBe('Heitor');
  expect(kidName('Teste')).toBe('Heitor');
  expect(kidName('Heitor')).toBe('Heitor');
  expect(villageLabel('Vila do teste')).toBe('Vila do Heitor');
  expect(houseWelcome(1, 'teste', false)).toBe('Cabana do Heitor. Aqui ficam as missões de hoje.');
  expect(houseWelcome(1, 'teste', true)).toBe('Cabana do Heitor. A chaminé está acesa: o dia está completo.');
  expect(houseWelcome(1, 'Heitor', false)).not.toMatch(/teste/i);
  expect(DISTRICT_ICONS.house).toBe('/assets/village/buildings/casa-1.png');
  expect(DISTRICT_ICONS.pack).toBe('/assets/village/items/mochila.png');
  expect(DISTRICT_ICONS.bank).toBe('/assets/village/buildings/cofre-1.png');
  expect(DISTRICT_ICONS.arena).toBe('/assets/village/buildings/arena-1.png');
  expect(new Set(Object.values(DISTRICT_ICONS)).size).toBe(Object.keys(DISTRICT_ICONS).length);
  expect(SCENE_PROPS.map((p) => p.id).sort()).toEqual(['pack']);
  expect(LOT_SCENE_LABEL.fornalha).toBe('Fornalha');
  expect(crackedLabel('fornalha')).toBe('Fornalha em ruínas');
  expect(crackedLabel('bau')).toBe('Museu em ruínas');
  expect(crackedSentence('fornalha')).toBe('A Fornalha caiu.');
  expect(crackedSentence('cofre')).toBe('O Cofre caiu.');
  expect(crackedListSentence(['fornalha', 'bau'])).toBe('2 obras cairam.');
  expect(LOT_SCENE_LABEL.mesa).toBe('Biblioteca');
  expect(LOT_SCENE_LABEL.cofre).toBe('Cofre');
  expect(LOT_SCENE_LABEL.agenda).toBe('Agenda');
  expect(LOT_SCENE_LABEL.mercado).toBe('Mercado');
});

test('ids únicos no catálogo de itens', () => {
  const ids = ITEMS.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('trilha da vila some na mina e na prova, e fica nas missões', () => {
  expect(bgmDuckFor(null, false)).toBe(false);
  expect(bgmDuckFor('house', false)).toBe(false);
  expect(bgmDuckFor('workshop', false)).toBe(false);
  expect(bgmDuckFor('mine', false)).toBe(true);
  expect(bgmDuckFor(null, true)).toBe(true);
});

test('fornalha e ferraria são o mesmo fogo', () => {
  expect(furnaceOpensForge(0, false)).toBe(false);
  expect(furnaceOpensForge(1, false)).toBe(true);
  expect(furnaceOpensForge(3, true)).toBe(false);
  expect(forgeStartTab('furnace')).toBe('fire');
  expect(forgeStartTab('fundir')).toBe('fire');
  expect(forgeStartTab('hotbar')).toBe('gear');
  expect(forgeStartTab('pack')).toBe('gear');
  expect(forgeStartTab('obras')).toBe('works');
  expect(burnedToday({ claimed: {} }, '2026-09-18')).toBe(false);
  expect(burnedToday({ claimed: { 'burn:2026-09-18': '1' } }, '2026-09-18')).toBe(true);
});

void run();
