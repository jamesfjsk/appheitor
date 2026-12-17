import { expect, run, test } from '../../english/__tests__/harness';
import { COPPER_PER_GOLD, CROPS, FARM_GOLD_DAY, PLOTS_MAX, PLOTS_START, THIRST_AT } from '../../../config/fazenda';
import {
  buySeed,
  deliver,
  emptyFarm,
  exchange,
  exchangeQuote,
  farmDoc,
  farmOf,
  giveGift,
  harvest,
  needsGift,
  openPlot,
  orderFor,
  orderSteps,
  plant,
  plotView,
  priceOptions,
  resolve,
  sell,
  shooCrow,
  type FarmState,
} from '../fazenda';

const H = 3_600_000;
const T0 = Date.UTC(2026, 11, 16, 12);
const UID = 'teste';

const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error('esperava ok: ' + JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};

const withSeeds = (seeds: FarmState['seeds']): FarmState => ({ ...emptyFarm(), seeds });

test('começa com 4 canteiros vazios, sem cobre', () => {
  const s = emptyFarm();
  expect(s.plots.length).toBe(PLOTS_START);
  expect(s.plots.every((p) => p === null)).toBe(true);
  expect(s.copper).toBe(0);
});

test('plantar gasta a semente e não deixa plantar em cima', () => {
  const s = ok(plant(withSeeds({ carrot: 1 }), 0, 'carrot', T0, UID)).state;
  expect(s.seeds.carrot).toBe(undefined);
  expect(s.plots[0]?.crop).toBe('carrot');
  expect(plant(s, 0, 'carrot', T0, UID).ok).toBe(false);
  expect(plant(s, 1, 'carrot', T0, UID).ok).toBe(false); // sem semente
});

test('a sede trava o relógio até regar; quem esquece só espera mais', () => {
  let s = ok(plant(withSeeds({ carrot: 1 }), 0, 'carrot', T0, UID)).state;
  const p = s.plots[0]!;
  p.events = [{ kind: 'thirst', at: THIRST_AT }];
  delete p.crow;
  const grow = CROPS.carrot.growHours * H;
  const thirstAt = T0 + THIRST_AT * grow;
  expect(plotView(p, thirstAt - 1).blocked).toBe(null);
  expect(plotView(p, thirstAt + 5 * H).blocked).toBe('thirst');
  expect(plotView(p, thirstAt + 5 * H).progress).toBe(THIRST_AT);
  // regou 1 h depois de ter sede: fica pronta 1 h mais tarde
  const wateredAt = thirstAt + H;
  s = ok(resolve(s, 0, 'thirst', wateredAt)).state;
  const v = plotView(s.plots[0]!, wateredAt);
  expect(v.blocked).toBe(null);
  expect(v.readyAt).toBe(T0 + grow + H);
  expect(plotView(s.plots[0]!, T0 + grow + H - 1).ripe).toBe(false);
  expect(plotView(s.plots[0]!, T0 + grow + H).ripe).toBe(true);
});

test('regar sem sede não faz nada', () => {
  const s = ok(plant(withSeeds({ carrot: 1 }), 0, 'carrot', T0, UID)).state;
  expect(resolve(s, 0, 'thirst', T0 + 1000).ok).toBe(false);
});

test('mato depois da sede também pausa, e as duas pausas somam', () => {
  let s = ok(plant(withSeeds({ tomato: 1 }), 0, 'tomato', T0, UID)).state;
  s.plots[0]!.events = [{ kind: 'thirst', at: 0.4 }, { kind: 'weed', at: 0.7 }];
  delete s.plots[0]!.crow;
  const grow = CROPS.tomato.growHours * H;
  s = ok(resolve(s, 0, 'thirst', T0 + 0.4 * grow + 2 * H)).state; // 2 h de sede
  const weedAt = T0 + 2 * H + 0.7 * grow;
  expect(plotView(s.plots[0]!, weedAt + 10).blocked).toBe('weed');
  s = ok(resolve(s, 0, 'weed', weedAt + 3 * H)).state; // 3 h de mato
  expect(plotView(s.plots[0]!, weedAt + 3 * H).readyAt).toBe(T0 + grow + 5 * H);
});

test('colher: precisa estar pronta e sem corvo; enche o cesto e libera a terra', () => {
  let s = ok(plant(withSeeds({ pumpkin: 1 }), 0, 'pumpkin', T0, UID)).state;
  s.plots[0]!.events = [];
  s.plots[0]!.crow = true;
  const grow = CROPS.pumpkin.growHours * H;
  expect(harvest(s, 0, T0 + grow - 1).ok).toBe(false);
  const r = harvest(s, 0, T0 + grow);
  expect(r.ok ? 'ok' : r.error).toBe('corvo');
  s = ok(shooCrow(s, 0, T0 + grow)).state;
  const h = ok(harvest(s, 0, T0 + grow));
  expect(h.state.basket.pumpkin).toBe(CROPS.pumpkin.yield);
  expect(h.state.plots[0]).toBe(null);
});

test('vender no caixote paga a venda comum em cobre', () => {
  const s: FarmState = { ...emptyFarm(), basket: { carrot: 3 } };
  const r = ok(sell(s, 'carrot', 3));
  expect(r.state.copper).toBe(3 * CROPS.carrot.sell);
  expect(r.state.basket.carrot).toBe(undefined);
  expect(sell(s, 'carrot', 4).ok).toBe(false);
});

test('comprar semente gasta cobre', () => {
  const s: FarmState = { ...emptyFarm(), copper: 5 };
  const r = ok(buySeed(s, 'tomato'));
  expect(r.state.copper).toBe(5 - CROPS.tomato.seedCost);
  expect(r.state.seeds.tomato).toBe(1);
  expect(buySeed({ ...emptyFarm(), copper: 1 }, 'tomato').ok).toBe(false);
});

test('todo canteiro dá lucro (venda comum maior que a semente)', () => {
  for (const c of Object.values(CROPS)) expect(c.yield * c.sell > c.seedCost).toBe(true);
});

test('troca: 10 cobre = 1 gold, teto de 3 por dia, sobra guardada', () => {
  const s: FarmState = { ...emptyFarm(), copper: 37 };
  expect(exchangeQuote(s, '2026-12-16')).toEqual({ gold: 3, copperLeft: 7, capLeft: FARM_GOLD_DAY });
  const r = ok(exchange(s, '2026-12-16'));
  expect(r.gold).toBe(3);
  expect(r.state.copper).toBe(7);
  // mais cobre no mesmo dia não vira gold
  const again = { ...r.state, copper: 50 };
  expect(exchange(again, '2026-12-16').ok).toBe(false);
  // no dia seguinte volta a trocar
  expect(ok(exchange(again, '2026-12-17')).gold).toBe(3);
  expect(exchangeQuote({ ...emptyFarm(), copper: 9 }, 'x').gold).toBe(0);
  expect(COPPER_PER_GOLD).toBe(10);
});

test('troca respeita o que já saiu no dia', () => {
  const s: FarmState = { ...emptyFarm(), copper: 40, goldDay: { date: '2026-12-16', gold: 2 } };
  expect(ok(exchange(s, '2026-12-16')).gold).toBe(1);
});

test('abrir canteiro: grátis até 4, depois material; para em 12', () => {
  let s = emptyFarm();
  const r = openPlot(s, { madeira: 0, pedra: 0 });
  expect(r.ok ? 'ok' : r.error).toBe('sem-material');
  s = ok(openPlot(s, { madeira: 10, pedra: 0 })).state;
  expect(s.plots.length).toBe(PLOTS_START + 1);
  while (s.plots.length < PLOTS_MAX) s = ok(openPlot(s, { madeira: 99, pedra: 99 })).state;
  expect(openPlot(s, { madeira: 99, pedra: 99 }).ok).toBe(false);
});

test('presente do Comerciante só para quem não tem nada, uma vez por dia', () => {
  const s = emptyFarm();
  expect(needsGift(s, 'd1')).toBe(true);
  const g = giveGift(s, 'd1');
  expect(g.seeds.carrot).toBe(3);
  expect(needsGift({ ...g, seeds: {} }, 'd1')).toBe(false);
  expect(needsGift({ ...emptyFarm(), copper: 2 }, 'd1')).toBe(false); // dá para comprar cenoura
});

test('pedido: com colheita vende; com semente planta; senão aponta', () => {
  const sell1 = orderFor({ ...emptyFarm(), basket: { pumpkin: 2 } }, { level: 1, now: T0, seed: 'a' });
  expect(sell1.kind).toBe('sell');
  if (sell1.kind === 'sell') {
    expect(sell1.lines.length).toBe(1);
    expect(sell1.lines[0].qty <= 2).toBe(true);
    expect(sell1.options.includes(sell1.total)).toBe(true);
    expect(new Set(sell1.options).size).toBe(3);
    expect(sell1.en.endsWith(', please!')).toBe(true);
  }
  const plantO = orderFor(withSeeds({ tomato: 1 }), { level: 1, now: T0, seed: 'b' });
  expect(plantO.kind).toBe('plant');
  expect(plantO.en).toBe('Plant the tomatoes!');
  const full = ok(plant(withSeeds({ carrot: 4 }), 0, 'carrot', T0, UID)).state;
  full.plots = full.plots.map(() => ({ ...full.plots[0]! }));
  const show = orderFor({ ...full, seeds: {} }, { level: 1, now: T0 + 1000, seed: 'c' });
  expect(show.kind).toBe('show');
  if (show.kind === 'show') expect(show.plots.length).toBe(4);
});

test('pedido nunca pede mais do que dá para entregar', () => {
  for (let i = 0; i < 300; i++) {
    const basket = { carrot: (i % 4) + 1, tomato: i % 3, pumpkin: i % 2 * 2 };
    const o = orderFor({ ...emptyFarm(), basket }, { level: 1 + (i % 5), now: T0, seed: 's' + i });
    expect(o.kind).toBe('sell');
    if (o.kind !== 'sell') continue;
    for (const l of o.lines) expect(l.qty >= 1 && l.qty <= (basket as Record<string, number>)[l.crop]).toBe(true);
    expect(new Set(o.lines.map((l) => l.crop)).size).toBe(o.lines.length);
    expect(o.options.length).toBe(3);
    expect(o.options.filter((n) => n === o.total).length).toBe(1);
    expect(o.options.every((n) => n > 0)).toBe(true);
  }
});

test('frase do pedido em inglês, singular e plural', () => {
  const o = orderFor({ ...emptyFarm(), basket: { carrot: 1 } }, { level: 1, now: T0, seed: 'x' });
  expect(o.en).toBe('One carrot, please!');
  const two = orderFor({ ...emptyFarm(), basket: { tomato: 3, pumpkin: 1 } }, { level: 3, now: T0, seed: 'y' });
  expect(two.en.startsWith('Can I have ')).toBe(true);
  expect(two.en.includes(' and ')).toBe(true);
});

test('conta do pedido: erros de verdade entre as opções', () => {
  const lines = [{ crop: 'pumpkin' as const, qty: 3 }, { crop: 'carrot' as const, qty: 2 }];
  const { total, options } = priceOptions(lines, 1);
  expect(total).toBe(3 * 6 + 2 * 2);
  expect(options.includes(18)).toBe(true); // esqueceu as cenouras
  expect(options.includes(14)).toBe(true); // venda comum: 3x4 + 2x1
});

test('passos do pedido para a nota', () => {
  expect(orderSteps({ kind: 'sell', lines: [{ crop: 'carrot', qty: 1 }], en: '', total: 2, options: [] })).toBe(2);
  expect(orderSteps({ kind: 'plant', crops: ['carrot', 'tomato'], en: '' })).toBe(2);
});

test('farmOf limpa lixo e farmDoc não tem undefined', () => {
  const s = farmOf({ plots: [{ crop: 'banana', plantedAt: 1 }, { crop: 'carrot', plantedAt: T0, events: [{ kind: 'x' }, { kind: 'thirst', at: 0.4 }] }], copper: -5, seeds: { carrot: '2', zzz: 9 } });
  expect(s.plots.length).toBe(PLOTS_START);
  expect(s.plots[0]).toBe(null);
  expect(s.plots[1]?.events.length).toBe(1);
  expect(s.copper).toBe(0);
  expect(s.seeds).toEqual({ carrot: 2 });
  expect(JSON.stringify(farmDoc(s)).includes('undefined')).toBe(false);
  expect(farmOf(null).plots.length).toBe(PLOTS_START);
});

test('a mesma plantação sorteia sempre os mesmos bichos', () => {
  const a = ok(plant(withSeeds({ carrot: 1 }), 2, 'carrot', T0, UID)).state.plots[2];
  const b = ok(plant(withSeeds({ carrot: 1 }), 2, 'carrot', T0, UID)).state.plots[2];
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
});

test('sem semente guardada, planta comprando com cobre', () => {
  const r = ok(plant({ ...emptyFarm(), copper: 5 }, 0, 'tomato', T0, UID));
  expect(r.bought).toBe(CROPS.tomato.seedCost);
  expect(r.state.copper).toBe(5 - CROPS.tomato.seedCost);
  expect(plant({ ...emptyFarm(), copper: 1 }, 0, 'carrot', T0, UID).ok).toBe(false);
  // com semente guardada não gasta cobre
  const g = ok(plant({ ...emptyFarm(), copper: 5, seeds: { tomato: 1 } }, 0, 'tomato', T0, UID));
  expect(g.bought).toBe(undefined);
  expect(g.state.copper).toBe(5);
});

test('pedido de plantar com cobre e sem semente: só pede o que o cobre paga', () => {
  for (let i = 0; i < 100; i++) {
    const s = { ...emptyFarm(), copper: 2 + (i % 6) };
    const o = orderFor(s, { level: 2, now: T0, seed: 'p' + i });
    expect(o.kind).toBe('plant');
    if (o.kind !== 'plant') continue;
    const cost = o.crops.reduce((t, c) => t + CROPS[c].seedCost, 0);
    expect(cost <= s.copper).toBe(true);
  }
});

test('nível 3: conta quantas estão crescendo, com a certa entre as placas', () => {
  const full = ok(plant(withSeeds({ carrot: 4 }), 0, 'carrot', T0, UID)).state;
  full.plots = full.plots.map((p, i) => (i < 3 ? { ...full.plots[0]! } : null));
  const o = orderFor({ ...full, seeds: {} }, { level: 3, now: T0 + 1000, seed: 'c' });
  expect(o.kind).toBe('count');
  if (o.kind === 'count') {
    expect(o.count).toBe(3);
    expect(o.options.filter((n) => n === 3).length).toBe(1);
    expect(new Set(o.options).size).toBe(3);
    expect(o.options.every((n) => n > 0)).toBe(true);
    expect(o.en).toBe('How many carrots are growing?');
  }
});

test('entregar o pedido: tira do cesto e paga o preço do pedido', () => {
  const o = { kind: 'sell' as const, lines: [{ crop: 'pumpkin' as const, qty: 3 }, { crop: 'carrot' as const, qty: 2 }], en: '', total: 22, options: [22, 18, 14] };
  const r = ok(deliver({ ...emptyFarm(), copper: 15, basket: { pumpkin: 3, carrot: 4 } }, o));
  expect(r.state.copper).toBe(37);
  expect(r.state.basket).toEqual({ carrot: 2 });
  expect(deliver({ ...emptyFarm(), basket: { pumpkin: 2, carrot: 4 } }, o).ok).toBe(false);
});

run();
