import { expect, run, test } from './harness';
import type { MerchantStep } from '../../../types/english';
import { MERCHANT_CATALOGS, MERCHANT_ITEMS, MERCHANT_SPOTS } from '../../../config/englishBase';
import { buildMerchantContent, buildMerchantRoom, CONTRAST_OF, evaluateRoom, gapped, KITCHEN_ITEMS, lessonRelations, merchantKey, merchantLevelFromSkill, merchantRetryOn, merchantStepKey, merchantStepsForDay, nextMerchantLevel, offlineSentences, repairMerchantContent, roomSizeFor, stepsFor, warehouseSpots } from '../merchantRoom';

test('nível do Comerciante sobe pelo desempenho, nunca no chute', () => {
  expect(merchantLevelFromSkill(0, 0)).toBe(1);
  expect(merchantLevelFromSkill(2, 2)).toBe(1);
  expect(merchantLevelFromSkill(3, 3)).toBe(2);
  expect(merchantLevelFromSkill(7, 4)).toBe(2);
  expect(merchantLevelFromSkill(7, 5)).toBe(3);
});

test('pedido já usado não volta; quantidade muda depois de duas entregas', () => {
  const first = buildMerchantRoom(9, 1);
  const key = merchantStepKey(first.steps[0]);
  const next = buildMerchantRoom(9, 1, undefined, undefined, { done: 3, avoidSteps: [key] });
  expect(next.steps.some((s) => merchantStepKey(s) === key)).toBeFalsy();
  expect(next.items.length).toBe(first.items.length + 1);
  const later = buildMerchantRoom(21, 1, undefined, undefined, { done: 2 });
  expect(later.steps[0].qty).toBe(2);
});

test('sala válida em 1000 sementes por nível (invariantes da seção 4.2)', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 1000; seed++) {
      const room = buildMerchantRoom(seed, level, MERCHANT_SPOTS, MERCHANT_ITEMS);
      const fail = (msg: string): never => {
        throw new Error(`semente ${seed} nível ${level}: ${msg}`);
      };
      if (room.spots.length < 4 || room.spots.length > 6) fail(`${room.spots.length} lugares`);
      if (room.spots.length !== roomSizeFor(level)) fail('tamanho da sala');
      if (new Set(room.spots.map((s) => s.id)).size !== room.spots.length) fail('lugar repetido na sala');
      if (room.steps.length !== stepsFor(level)) fail(`${room.steps.length} passos`);
      if (room.items.length !== room.steps.length + 1) fail('bandeja sem o distrator');
      const itemIds = room.steps.map((s) => s.item);
      if (new Set(itemIds).size !== itemIds.length) fail('item repetido');
      const spotIds = room.steps.map((s) => s.spot);
      if (level < 3 && new Set(spotIds).size !== spotIds.length) fail('lugar repetido fora do nível 3');
      for (const step of room.steps) {
        const spot = room.spots.find((s) => s.id === step.spot);
        if (!spot) fail('passo com lugar fora da sala');
        if (spot && !spot.relations.includes(step.relation)) fail(`relação ${step.relation} não permitida em ${step.spot}`);
        if (step.qty < 1 || step.qty > 3) fail('qty fora de 1-3');
        const tray = room.items.find((it) => it.id === step.item);
        if (!tray) fail('item do passo fora da bandeja');
        if (tray && tray.stock < step.qty) fail('estoque menor que a quantidade');
        if (tray && tray.stock > 3) fail('estoque acima de 3');
        if (!MERCHANT_ITEMS.some((it) => it.id === step.item)) fail('item fora do catálogo');
      }
      const distractor = room.items[room.items.length - 1];
      if (itemIds.includes(distractor.id)) fail('distrator é item de passo');
      if (distractor.stock < 1 || distractor.stock > 3) fail('estoque do distrator');
    }
  }
});

test('lição: n1 só in/on e a mesma regra nos dois pedidos; n2/n3 contrapõem no último', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const a = buildMerchantRoom(seed, 1);
    expect(a.steps).toHaveLength(2);
    expect(a.steps[0].qty).toBe(1);
    expect(a.steps.every((s) => lessonRelations(1).includes(s.relation))).toBeTruthy();
    expect(a.steps[0].relation).toBe(a.steps[1].relation);
    expect(a.steps[0].item).not.toBe(a.steps[1].item);
    expect(a.steps[0].spot).not.toBe(a.steps[1].spot);
    const b = buildMerchantRoom(seed, 2);
    expect(b.steps).toHaveLength(3);
    expect(b.steps[0].relation).toBe(b.steps[1].relation);
    expect(b.steps[2].relation).toBe(CONTRAST_OF[b.steps[0].relation]);
    const c = buildMerchantRoom(seed, 3);
    expect(c.steps).toHaveLength(4);
    expect(c.steps.slice(0, 3).every((s) => s.relation === c.steps[0].relation)).toBeTruthy();
    expect(c.steps[3].relation).toBe(CONTRAST_OF[c.steps[0].relation]);
  }
  const k1 = merchantKey(buildMerchantRoom(11, 1).steps);
  const k2 = merchantKey(buildMerchantRoom(12, 1).steps);
  expect(k1).not.toBe(k2);
});

test('mesma semente, mesma sala; sementes diferentes variam', () => {
  const a = buildMerchantRoom(123, 2);
  const b = buildMerchantRoom(123, 2);
  expect(a).toEqual(b);
  const c = buildMerchantRoom(124, 2);
  expect(JSON.stringify(c)).not.toBe(JSON.stringify(a));
});

const steps: MerchantStep[] = [
  { item: 'torch', qty: 1, relation: 'next_to', spot: 'door' },
  { item: 'apple', qty: 2, relation: 'on', spot: 'table' },
  { item: 'key', qty: 3, relation: 'in', spot: 'chest' },
];
const tray = [
  { id: 'torch', stock: 1 },
  { id: 'apple', stock: 2 },
  { id: 'key', stock: 3 },
];

test('offlineSentences: artigo, plural, preposição e tradução corretos', () => {
  const { sentences, translations } = offlineSentences(steps, MERCHANT_CATALOGS, tray);
  expect(sentences).toEqual(['Put the torch next to the door.', 'Then put two apples on the table.', 'Now put three keys in the chest.']);
  expect(translations).toEqual([
    'Coloque a tocha ao lado da porta.',
    'Depois coloque duas maçãs em cima da mesa.',
    'Agora coloque três chaves dentro do baú.',
  ]);
});

test('offlineSentences: a/an quando há mais na bandeja, the para boots, plural irregular', () => {
  const s1 = offlineSentences([{ item: 'apple', qty: 1, relation: 'on', spot: 'table' }], MERCHANT_CATALOGS, [{ id: 'apple', stock: 2 }]);
  expect(s1.sentences[0]).toBe('Put an apple on the table.');
  expect(s1.translations[0]).toBe('Coloque uma maçã em cima da mesa.');
  const s2 = offlineSentences([{ item: 'torch', qty: 1, relation: 'under', spot: 'bed' }], MERCHANT_CATALOGS, [{ id: 'torch', stock: 3 }]);
  expect(s2.sentences[0]).toBe('Put a torch under the bed.');
  const s3 = offlineSentences([{ item: 'boots', qty: 1, relation: 'next_to', spot: 'fence' }], MERCHANT_CATALOGS, [{ id: 'boots', stock: 2 }]);
  expect(s3.sentences[0]).toBe('Put the boots next to the fence.');
  expect(s3.translations[0]).toBe('Coloque as botas ao lado da cerca.');
  const s4 = offlineSentences([{ item: 'torch', qty: 3, relation: 'in', spot: 'barrel' }]);
  expect(s4.sentences[0]).toBe('Put three torches in the barrel.');
  expect(s4.translations[0]).toBe('Coloque três tochas dentro do barril.');
  const s5 = offlineSentences([{ item: 'map', qty: 2, relation: 'on', spot: 'rug' }]);
  expect(s5.translations[0]).toBe('Coloque dois mapas em cima do tapete.');
});

test('gapped troca item e lugar por ___ e mantém o número', () => {
  const g = gapped(['Put the torch next to the door.', 'Then put two apples on the table.', 'Now put three keys in the chest.'], steps);
  expect(g).toEqual(['Put the ___ next to the ___.', 'Then put two ___ on the ___.', 'Now put three ___ in the ___.']);
  const ai = gapped(['Can you put the Torch next to the door, please?'], [steps[0]]);
  expect(ai[0]).toBe('Can you put the ___ next to the ___, please?');
  const single = gapped(['Put an orange on the shelf.'], [{ item: 'orange', qty: 1, relation: 'on', spot: 'shelf' }]);
  expect(single[0]).toBe('Put an ___ on the ___.');
});

test('evaluateRoom compara item, quantidade, relação e lugar; colocação vale uma vez', () => {
  const perfect = evaluateRoom(steps, [
    { item: 'key', qty: 3, relation: 'in', spot: 'chest' },
    { item: 'torch', qty: 1, relation: 'next_to', spot: 'door' },
    { item: 'apple', qty: 2, relation: 'on', spot: 'table' },
  ]);
  expect(perfect).toEqual({ hits: 3, perStep: [true, true, true] });
  const wrongQty = evaluateRoom(steps, [
    { item: 'torch', qty: 1, relation: 'next_to', spot: 'door' },
    { item: 'apple', qty: 1, relation: 'on', spot: 'table' },
    { item: 'key', qty: 3, relation: 'on', spot: 'chest' },
  ]);
  expect(wrongQty).toEqual({ hits: 1, perStep: [true, false, false] });
  expect(evaluateRoom(steps, []).hits).toBe(0);
  const twin: MerchantStep[] = [steps[0], { ...steps[0], item: 'sword' }];
  expect(evaluateRoom(twin, [{ item: 'torch', qty: 1, relation: 'next_to', spot: 'door' }]).hits).toBe(1);
  const spread = evaluateRoom(
    [{ item: 'apple', qty: 1, relation: 'on', spot: 'table' }],
    [
      { item: 'apple', qty: 1, relation: 'on', spot: 'table' },
      { item: 'apple', qty: 1, relation: 'in', spot: 'box' },
    ]
  );
  expect(spread).toEqual({ hits: 0, perStep: [false] });
});

test('F11 F12: boots qty 1; cama e cerca fora; under só em móvel; forno in só com comida', () => {
  const filtered = warehouseSpots(MERCHANT_SPOTS);
  expect(filtered.some((s) => s.id === 'bed' || s.id === 'fence')).toBeFalsy();
  expect(filtered.find((s) => s.id === 'door')?.relations.includes('under')).toBeFalsy();
  expect(filtered.find((s) => s.id === 'window')?.relations.includes('under')).toBeFalsy();
  for (let seed = 1; seed <= 400; seed++) {
    for (const level of [1, 2, 3] as const) {
      const room = buildMerchantRoom(seed, level);
      expect(room.spots.some((s) => s.id === 'bed' || s.id === 'fence')).toBeFalsy();
      for (const step of room.steps) {
        if (step.item === 'boots') expect(step.qty).toBe(1);
        if (step.relation === 'under') {
          expect(['door', 'window', 'fence'].includes(step.spot)).toBeFalsy();
        }
        if (step.spot === 'oven' && step.relation === 'in') {
          expect(KITCHEN_ITEMS.has(step.item)).toBeTruthy();
        }
      }
    }
  }
});

test('buildMerchantContent monta o contrato inteiro', () => {
  const c = buildMerchantContent(77, 1);
  expect(c.sentences).toHaveLength(c.steps.length);
  expect(c.gapped).toHaveLength(c.steps.length);
  expect(c.translation).toHaveLength(c.steps.length);
  c.gapped.forEach((g) => expect(g.split('___').length - 1).toBe(2));
  c.sentences.forEach((s) => expect(s).toMatch(/^(Put|Then put|Now put|Please put) .+ the \w+\.$/));
});

test('merchantLevel sobe, desce e para no teto', () => {
  const up = nextMerchantLevel({ ceiling: 3, done: 3, perfect: 3, weakStreak: 0, halfOrLess: false });
  expect(up).toEqual({ level: 2, weakStreak: 0 });
  const held = nextMerchantLevel({ stored: 2, ceiling: 3, done: 3, perfect: 3, weakStreak: 0, halfOrLess: true });
  expect(held).toEqual({ level: 2, weakStreak: 1 });
  const down = nextMerchantLevel({ stored: 2, ceiling: 3, done: 4, perfect: 3, weakStreak: 1, halfOrLess: true });
  expect(down).toEqual({ level: 1, weakStreak: 0 });
  const cap = nextMerchantLevel({ stored: 2, ceiling: 2, done: 7, perfect: 5, weakStreak: 0, halfOrLess: false });
  expect(cap.level).toBe(2);
  const fresh = nextMerchantLevel({ ceiling: 1, done: 7, perfect: 5, weakStreak: 0, halfOrLess: false });
  expect(fresh.level).toBe(1);
});

test('pedido errado volta em 3 e em 10 dias', () => {
  expect(merchantRetryOn('2026-10-01')).toEqual(['2026-10-04', '2026-10-11']);
  const rows = [{ date: '2026-10-01', keys: ['apple in box'], score: 1, max: 2 }];
  expect(merchantStepsForDay(rows, '2026-10-02').due).toEqual([]);
  expect(merchantStepsForDay(rows, '2026-10-02').avoid).toEqual(['apple in box']);
  expect(merchantStepsForDay(rows, '2026-10-04').due).toEqual(['apple in box']);
  expect(merchantStepsForDay(rows, '2026-10-04').avoid).toEqual([]);
  expect(merchantStepsForDay(rows, '2026-10-11').due).toEqual(['apple in box']);
  const perfect = [{ date: '2026-10-01', keys: ['apple in box'], score: 2, max: 2 }];
  expect(merchantStepsForDay(perfect, '2026-10-04').due).toEqual([]);
});

test('contrato gravado sem frases (27/10/2026) ganha frase, lacuna e tradução por código', () => {
  const full = buildMerchantContent(42, 2);
  const broken = { ...full, sentences: [], gapped: [], translation: [] };
  const fixed = repairMerchantContent(broken);
  expect(fixed.sentences.length).toBe(full.steps.length);
  expect(fixed.sentences.every((s) => s.length > 0)).toBeTruthy();
  expect(fixed.translation.every((s) => s.length > 0)).toBeTruthy();
  expect(fixed.gapped.every((s) => s.includes('___'))).toBeTruthy();
  expect(repairMerchantContent(full)).toBe(full);
});

const possivel = (steps: MerchantStep[], spots: { id: string; relations: string[] }[]): string | null => {
  for (const s of steps) {
    const sp = spots.find((x) => x.id === s.spot);
    if (!sp) return `${s.spot} fora da sala`;
    if (!sp.relations.includes(s.relation)) return `${s.item} ${s.relation} ${s.spot}`;
    if (s.spot === 'oven' && s.relation === 'in' && !KITCHEN_ITEMS.has(s.item)) return `${s.item} no forno`;
  }
  return null;
};

test('pedido nunca é impossível, mesmo com todos os pedidos já usados (16/12: torch in window)', () => {
  const todos = MERCHANT_ITEMS.flatMap((it) => MERCHANT_SPOTS.flatMap((sp) => (['in', 'on', 'under', 'next_to'] as const).map((r) => merchantStepKey({ item: it.id, relation: r, spot: sp.id }))));
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 400; seed++) {
      for (const avoid of [todos, todos.filter((_, i) => (i + seed) % 3 !== 0), todos.filter((k) => !k.includes(' in '))]) {
        const room = buildMerchantRoom(seed, level, MERCHANT_SPOTS, MERCHANT_ITEMS, { done: 40, avoidSteps: avoid });
        const erro = possivel(room.steps, room.spots);
        if (erro) throw new Error(`semente ${seed} nível ${level}: ${erro}`);
        if (!room.steps.every((s) => lessonRelations(level).includes(s.relation))) throw new Error(`semente ${seed} nível ${level}: relação fora da lição`);
        if (new Set(room.steps.map((s) => s.item)).size !== room.steps.length) throw new Error(`semente ${seed}: item repetido`);
        if (!room.steps.every((s) => room.items.some((it) => it.id === s.item && it.stock >= s.qty))) throw new Error(`semente ${seed}: item fora da bandeja`);
      }
    }
  }
});

test('plano já gravado com pedido impossível se conserta ao abrir (plano real de 16/12)', () => {
  const rel = (...r: string[]) => r as MerchantStep['relation'][];
  const sp = (id: string, relations: MerchantStep['relation'][]) => ({ id, label: id, image: '', relations });
  const content = {
    spots: [sp('chest', rel('in', 'on', 'next_to')), sp('shelf', rel('on', 'under', 'next_to')), sp('rug', rel('on', 'under', 'next_to')), sp('oven', rel('in', 'on', 'next_to')), sp('table', rel('on', 'under', 'next_to')), sp('window', rel('next_to'))],
    items: [{ id: 'potion', stock: 2 }, { id: 'lamp', stock: 2 }, { id: 'apple', stock: 3 }, { id: 'torch', stock: 2 }, { id: 'key', stock: 3 }],
    steps: [{ spot: 'shelf', item: 'potion', qty: 2, relation: 'on' }, { item: 'lamp', relation: 'on', qty: 2, spot: 'rug' }, { spot: 'oven', qty: 3, relation: 'on', item: 'apple' }, { qty: 2, relation: 'in', item: 'torch', spot: 'window' }] as MerchantStep[],
    sentences: ['Two potions on the shelf, please.', 'Put two lamps on the rug.', 'Three apples on the oven.', 'Two torches in the window.'],
    translation: ['a', 'b', 'c', 'd'],
    gapped: ['Two ___ on the ___, please.', 'Put two ___ on the ___.', 'Three ___ on the ___.', 'Two ___ in the ___.'],
  };
  const fixed = repairMerchantContent(content);
  expect(possivel(fixed.steps, fixed.spots)).toBe(null);
  expect(fixed.steps[3]).toEqual({ qty: 2, relation: 'in', item: 'torch', spot: 'chest' });
  expect(fixed.sentences[3]).toContain('chest');
  expect(fixed.sentences.slice(0, 3)).toEqual(content.sentences.slice(0, 3));
  expect(fixed.translation[3]).not.toBe('d');
  expect(fixed.gapped[3]).toContain('___');
  // só o forno aceita "in" e tocha não vai no forno: troca a relação pela da lição do dia
  const semIn = repairMerchantContent({ ...content, spots: content.spots.filter((s) => s.id !== 'chest') });
  expect(possivel(semIn.steps, semIn.spots)).toBe(null);
  expect(semIn.steps[3].relation).toBe('on');
  // bandeja com menos do que o pedido (item repetido por revisão): o pedido cabe no estoque
  const pouco = repairMerchantContent({ ...content, items: content.items.map((it) => (it.id === 'apple' ? { ...it, stock: 1 } : it)) });
  expect(pouco.steps[2].qty).toBe(1);
  expect(pouco.sentences[2]).not.toContain('three');
  // revisão de erro antigo não repete item de outro pedido
  for (let seed = 1; seed <= 300; seed++) {
    const base = buildMerchantRoom(seed, 3, MERCHANT_SPOTS, MERCHANT_ITEMS);
    const outro = base.steps[base.steps.length - 1]!;
    const volta = merchantStepKey({ item: outro.item, relation: base.steps[0]!.relation, spot: base.steps[0]!.spot });
    const room = buildMerchantRoom(seed, 3, MERCHANT_SPOTS, MERCHANT_ITEMS, { preferSteps: [volta] });
    if (new Set(room.steps.map((s) => s.item)).size !== room.steps.length) throw new Error(`semente ${seed}: item repetido pela revisão`);
  }
  // forno "in" só com comida
  const forno = repairMerchantContent({ ...content, steps: [content.steps[0], { qty: 1, relation: 'in', item: 'torch', spot: 'oven' }] });
  expect(possivel(forno.steps, forno.spots)).toBe(null);
});

void run();
