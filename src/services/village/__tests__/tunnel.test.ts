import { expect, run, test } from '../../english/__tests__/harness';
import { TUNNEL_MOLDS } from '../tunnelMath';
import { TUNNEL_SEEDS, difficultyFor, finish, missed, mulberry, newDeck, nextQuestion, REVISIT_AFTER } from '../tunnelQuestions';
import { diffRange, vizFor } from '../tunnelViz';
import { inWords, lessonVoice, spoken } from '../tunnelVoice';
import type { TunnelSeed } from '../../../data/tunnel/types';
import {
  MAX_HEARTS, MOBS_PER_LEVEL, SPECIAL_AT, ZONES, advance, answer, bossGold, bossHp, dayStats, dimmedOption, goldToday, lastMisses, mobHp, newRun, perkChoices, rareLevels, readMs,
  runStars, runsToday, takePerk, tunnelPay, updateWeak, zoneOf, type TunnelRun,
} from '../tunnel';

const r0 = (): number => 0;

/** O que toda pergunta precisa ter (lei do professor). Devolve o primeiro problema. */
function problem(s: TunnelSeed): string | null {
  const all = [s.right, ...s.wrong.map((w) => w[0])];
  const key = (t: string): string => t.trim();
  if (all.length < 3 || all.length > 4) return 'número de opções';
  if (new Set(all.map(key)).size !== all.length) return 'opções repetidas';
  if (all.some((o) => !o || o.length > 34)) return 'opção vazia ou longa';
  if (/NaN|undefined|null/.test(JSON.stringify(s))) return 'valor quebrado';
  if (s.prompt.length > 125) return 'enunciado longo';
  if (!s.why || s.why.length > 130) return 'explicação vazia ou longa';
  if (s.wrong.some(([, t]) => !t || t.length > 130)) return 'armadilha vazia ou longa';
  if (s.subject === 'ingles' && !s.prompt.includes('___')) return 'inglês sem lacuna';
  if (s.hint === undefined && s.rule.startsWith('onde está')) return 'preposição sem a cena';
  const clocks = `${s.prompt} ${s.right} ${s.wrong.map((w) => w[0]).join(' ')}`.match(/\d+h\d+/g) || [];
  for (const hit of clocks) {
    const [hh, mm] = hit.split('h');
    if (!mm || mm.length !== 2 || Number(mm) > 59 || Number(hh) > 23) return `hora impossível: ${hit}`;
  }
  return null;
}

test('perguntas escritas: bem montadas e sem repetir', () => {
  const bad = TUNNEL_SEEDS.map((s) => [s.prompt, problem(s)]).filter((x) => x[1]);
  expect(bad).toEqual([]);
  const ids = TUNNEL_SEEDS.map((s) => `${s.rule}|${s.prompt}`);
  expect(new Set(ids).size).toBe(ids.length);
  expect(TUNNEL_SEEDS.length >= 220).toBe(true);
});

test('moldes: 400 sorteios de cada, sempre válidos e variados', () => {
  const rng = mulberry(7);
  const bad: string[] = [];
  for (const m of TUNNEL_MOLDS) {
    const seen = new Set<string>();
    for (let k = 0; k < 400; k++) {
      const s = { ...m.make(rng), rule: m.rule, subject: m.subject, d: m.d };
      const p = problem(s);
      if (p) bad.push(`${m.rule}: ${p}: ${JSON.stringify(s)}`);
      seen.add(JSON.stringify([s.prompt, s.right]));
    }
    if (seen.size < 5) bad.push(`${m.rule}: só ${seen.size} versões`);
  }
  expect(bad.slice(0, 3)).toEqual([]);
});

/** Refaz a conta por outro caminho: a resposta certa do molde tem que bater. */
test('moldes: a resposta certa confere', () => {
  const rng = mulberry(21);
  const n = (t: string): number => Number(t.replace(/[^\d,-]/g, '').replace(',', '.'));
  const check: Record<string, (p: string) => number> = {
    'número que falta': (p) => { const [a, c, t] = p.match(/\d+/g)!.map(Number); return (t! - c!) / a!; },
    'duas contas': (p) => { const [a, b, c] = p.match(/\d+/g)!.map(Number); return a! * b! + c!; },
    'a vezes vem primeiro': (p) => { const [a, b, c] = p.match(/\d+/g)!.map(Number); return a! + b! * c!; },
    troco: (p) => { const [q, v, t] = p.match(/\d+/g)!.map(Number); return t! - q! * v!; },
    'dividir com sobra': (p) => { const [a, b] = p.match(/\d+/g)!.map(Number); return Math.ceil(a! / b!); },
    'fração de uma quantidade': (p) => { const [a, b, c] = p.match(/\d+/g)!.map(Number); return (a! * c!) / b!; },
    'quanto custa cada': (p) => { const [a, b, c] = p.match(/\d+/g)!.map(Number); return (b! / a!) * c!; },
    'somar com vírgula': (p) => p.split('+').reduce((s, x) => s + n(x), 0),
    porcentagem: (p) => { const [a, b] = p.match(/\d+/g)!.map(Number); return (a! * b!) / 100; },
    desconto: (p) => { const [a, b] = p.match(/\d+/g)!.map(Number); return a! - (a! * b!) / 100; },
    'média': (p) => p.match(/\d+/g)!.map(Number).reduce((s, x) => s + x, 0) / 3,
  };
  let done = 0;
  for (const m of TUNNEL_MOLDS) {
    const f = check[m.rule];
    if (!f) continue;
    done++;
    for (let k = 0; k < 200; k++) {
      const s = m.make(rng);
      if (Math.abs(n(s.right) - f(s.prompt)) > 1e-9) throw new Error(`${m.rule}: ${s.prompt} = ${s.right}`);
      const same = s.wrong.filter(([w]) => Math.abs(n(w) - n(s.right)) < 1e-9);
      if (same.length) throw new Error(`${m.rule}: duas certas em ${s.prompt}`);
    }
  }
  expect(done).toBe(Object.keys(check).length);
});

test('embaralhar guarda a certa no lugar marcado', () => {
  const rng = mulberry(3);
  const spots = new Set<number>();
  for (const s of TUNNEL_SEEDS) {
    const q = finish(s, rng);
    if (q.options[q.answer]?.text !== s.right) throw new Error(s.prompt);
    if (q.options.some((o, i) => i !== q.answer && !o.trap)) throw new Error(`sem armadilha: ${s.prompt}`);
    spots.add(q.answer);
  }
  expect(spots.size >= 3).toBe(true);
});

test('a descida não repete pergunta, mistura as matérias e sobe de dificuldade', () => {
  const deck = newDeck(99);
  const ids = new Set<string>();
  const subj = new Set<string>();
  const avg = (level: number): number => {
    let s = 0;
    for (let k = 0; k < 40; k++) {
      const q = nextQuestion(deck, level, false);
      if (ids.has(q.id)) throw new Error(`repetiu ${q.id}`);
      ids.add(q.id);
      subj.add(q.subject);
      s += q.d;
    }
    return s / 40;
  };
  const a = avg(1), b = avg(4), c = avg(8);
  expect(a < c && a <= b + 0.3).toBe(true);
  expect(subj.size).toBe(5);
  expect(difficultyFor(undefined, 30, true, 0.9) > difficultyFor(undefined, 1, false, 0.9)).toBe(true);
});

test('regra errada volta logo, com outra pergunta', () => {
  const deck = newDeck(5);
  const q = nextQuestion(deck, 2, false);
  missed(deck, q);
  missed(deck, q);
  const next = Array.from({ length: REVISIT_AFTER }, () => nextQuestion(deck, 2, false));
  const back = next[REVISIT_AFTER - 1]!;
  expect(back.rule).toBe(q.rule);
  expect(back.id === q.id).toBe(false);
  expect(deck.due.length).toBe(0);
});

const q1 = finish(TUNNEL_SEEDS[0]!, mulberry(1));
const wrongOf = (q1.answer + 1) % q1.options.length;
const hit = (r: TunnelRun): TunnelRun => answer(r, q1, q1.answer)[0];

test('quanto mais fundo, mais golpes cada bicho aguenta', () => {
  const level = (l: number): number[] => Array.from({ length: MOBS_PER_LEVEL }, (_, i) => mobHp(l, i));
  expect(level(1)).toEqual([1, 1, 1, 1]);
  expect(level(2)).toEqual([1, 1, 2, 2]);
  expect(level(3)).toEqual([2, 2, 2, 2]);
  expect(level(4)).toEqual([2, 2, 3, 3]);
  expect(level(5)).toEqual([3, 3, 3, 3]);
  expect(level(40)).toEqual([3, 3, 3, 3]);
  expect([1, 2, 3, 8, 20].map(bossHp)).toEqual([3, 4, 5, 10, 10]);
});

test('nível 1: quatro bichos, o chefe, e desce para a zona seguinte', () => {
  let r = newRun(r0);
  for (let i = 0; i < MOBS_PER_LEVEL; i++) {
    expect(r.stage).toBe(i);
    expect(r.enemy.boss).toBe(false);
    r = advance(hit(r), r0);
  }
  expect(r.enemy).toEqual({ id: 'mole', boss: true, hp: 3, max: 3 });
  while (r.enemy.hp > 0) r = hit(r);
  expect(r.bosses).toBe(1);
  expect(r.depth).toBe(40);
  r = advance(r, r0);
  expect(r.level).toBe(2);
  expect(zoneOf(r.level).id).toBe('cristal');
  expect(zoneOf(6).id).toBe('mina');
  expect(ZONES.length).toBe(5);
});

test('errar custa um coração, zera o combo e não machuca o bicho; três erros acabam', () => {
  let r = hit({ ...newRun(r0), enemy: { id: 'mole', boss: true, hp: 10, max: 10 } });
  expect(r.combo).toBe(1);
  r = answer(r, q1, wrongOf)[0];
  expect([r.hearts, r.combo, r.charge, r.enemy.hp, r.over]).toEqual([2, 0, 0, 9, false]);
  r = answer(answer(r, q1, wrongOf)[0], q1, wrongOf)[0];
  expect([r.hearts, r.over]).toEqual([0, true]);
  expect(r.right).toBe(1);
});

test('quatro acertos seguidos soltam o golpe especial, que vale por dois', () => {
  let r: TunnelRun = { ...newRun(r0), enemy: { id: 'mole', boss: true, hp: 10, max: 10 } };
  let special = 0;
  for (let i = 0; i < SPECIAL_AT; i++) {
    const [n, s] = answer(r, q1, q1.answer);
    r = n;
    if (s.special) special++;
  }
  expect(special).toBe(1);
  expect(r.enemy.hp).toBe(10 - SPECIAL_AT - 1);
  expect(r.charge).toBe(0);
});

test('golpe duplo e martelo não se gastam em bicho de 1 de vida', () => {
  const weak = { id: 'bat' as const, boss: false, hp: 1, max: 1 };
  const tough = { id: 'mole' as const, boss: true, hp: 10, max: 10 };
  let r: TunnelRun = { ...newRun(r0), enemy: weak, charge: SPECIAL_AT - 1, hammer: 3 };
  let [n, s] = answer(r, q1, q1.answer);
  expect([s.special, s.damage, n.charge, n.hammer]).toEqual([false, 1, SPECIAL_AT - 1, 3]);
  // no bicho forte sai primeiro o golpe carregado; o martelo fica para os seguintes
  r = { ...n, enemy: tough };
  [n, s] = answer(r, q1, q1.answer);
  expect([s.special, s.damage, n.charge, n.hammer]).toEqual([true, 2, 0, 3]);
  [n, s] = answer(n, q1, q1.answer);
  expect([s.special, s.damage, n.hammer, n.enemy.hp]).toEqual([false, 2, 2, 6]);
});

test('revanche: a regra errada volta marcada e acertar devolve o coração, sem passar do teto', () => {
  const deck = newDeck(9);
  const first = nextQuestion(deck, 1, false);
  expect(Boolean(first.comeback)).toBe(false);
  missed(deck, first);
  let back = nextQuestion(deck, 1, false);
  for (let i = 1; i < REVISIT_AFTER; i++) back = nextQuestion(deck, 1, false);
  expect([back.rule, back.comeback, back.prompt !== first.prompt]).toEqual([first.rule, true, true]);
  const hurt: TunnelRun = { ...newRun(r0), hearts: 1 };
  const [healed, s] = answer(hurt, back, back.answer);
  expect([healed.hearts, s.healed]).toEqual([2, true]);
  // uma vez por nível
  expect(answer({ ...healed, hearts: 1 }, back, back.answer)[1].healed).toBe(false);
  expect(answer({ ...healed, hearts: 1, level: 2 }, back, back.answer)[1].healed).toBe(true);
  const [full, s2] = answer(newRun(r0), back, back.answer);
  expect([full.hearts, s2.healed]).toEqual([3, false]);
});

test('no fim voltam até dois erros, de regras diferentes; a leitura tem piso e teto', () => {
  const x = (rule: string, prompt: string, ok = false) => ({ subject: 'logica' as const, rule, prompt, answer: 'a', chosen: 'b', ok });
  const out = lastMisses([x('r1', 'p1'), x('r2', 'p2'), x('r3', 'p3', true), x('r2', 'p4')]);
  expect(out.map((m) => m.prompt)).toEqual(['p4', 'p1']);
  expect([readMs(''), readMs('x'.repeat(50)), readMs('x'.repeat(300))]).toEqual([1600, 2800, 3600]);
});

test('baús: três diferentes; machucado sempre tem coração; escudo segura um erro', () => {
  const rng = mulberry(11);
  for (let k = 0; k < 200; k++) {
    const p = perkChoices({ ...newRun(rng), hearts: 1 }, rng);
    if (new Set(p).size !== 3 || !p.includes('coracao')) throw new Error(p.join());
    const full = perkChoices({ ...newRun(rng), hearts: MAX_HEARTS, maxHearts: MAX_HEARTS, shield: true }, rng);
    if (new Set(full).size !== 3 || full.includes('coracao') || full.includes('escudo')) throw new Error(full.join());
  }
  const s = takePerk(newRun(r0), 'escudo');
  const [after, res] = answer(s, q1, wrongOf);
  expect([after.hearts, after.shield, res.shieldBroke]).toEqual([3, false, true]);
  expect(takePerk(newRun(r0), 'coracao').hearts).toBe(4);
  const healed = takePerk({ ...newRun(r0), hearts: 1 }, "coracao");
  expect([healed.hearts, healed.maxHearts]).toEqual([2, 3]);
  expect(answer({ ...takePerk(newRun(r0), 'martelo'), enemy: { id: 'bat', boss: false, hp: 2, max: 2 } }, q1, q1.answer)[1].damage).toBe(2);
  const dim = dimmedOption(takePerk(newRun(r0), 'lanterna'), q1, r0);
  expect(dim !== null && dim !== q1.answer).toBe(true);
});

test('prêmio: só a primeira do dia, com teto', () => {
  expect(tunnelPay({ right: 12, bosses: 1 }, false)).toEqual({ materials: {}, xp: 0 });
  expect(tunnelPay({ right: 0, bosses: 0 }, true)).toEqual({ materials: {}, xp: 0 });
  expect(tunnelPay({ right: 12, bosses: 2 }, true)).toEqual({ materials: { pedra: 6, madeira: 2 }, xp: 16 });
  const top = tunnelPay({ right: 500, bosses: 50 }, true);
  expect(top).toEqual({ materials: { pedra: 6, madeira: 2, ferro: 4, redstone: 2 }, xp: 20 });
  expect(rareLevels(4)).toEqual([]);
  expect(rareLevels(10)).toEqual([{ level: 5, rare: 'esmeralda' }, { level: 10, rare: 'diamante' }]);
});

test('contador do dia zera na virada; regra fraca entra e sai', () => {
  const s = { tunnelDay: 20261209, tunnelDayRuns: 2 };
  expect(runsToday(s, '2026-12-09')).toBe(2);
  expect(runsToday(s, '2026-12-10')).toBe(0);
  expect(dayStats(s, '2026-12-09')).toEqual({ tunnelDay: 20261209, tunnelDayRuns: 3, tunnelDayGold: 0 });
  expect(dayStats(s, '2026-12-10')).toEqual({ tunnelDay: 20261210, tunnelDayRuns: 1, tunnelDayGold: 0 });
  const log = (rule: string, ok: boolean) => ({ subject: 'ingles' as const, rule, prompt: '', answer: '', chosen: '', ok });
  expect(updateWeak(['a', 'b'], [log('a', true), log('a', true), log('c', false)])).toEqual(['c', 'b']);
});

// ---------- a lição desenhada ----------
test('lição desenhada: a resposta aparece no desenho, e só na parte acesa', () => {
  const rng = mulberry(11);
  const noViz = new Set<string>();
  const seeds = [...TUNNEL_SEEDS, ...TUNNEL_MOLDS.flatMap((m) => Array.from({ length: 40 }, () => ({ rule: m.rule, subject: m.subject, d: m.d, ...m.make(rng) })))];
  for (const s of seeds) {
    const q = finish(s, rng);
    for (const o of q.options) {
      const v = vizFor(q, o.text);
      if (!v) {
        noViz.add(q.rule);
        continue;
      }
      const at = `${q.rule}: ${q.prompt}`;
      const shows = (text: string): void => expect([at, text.includes(s.right.replace('R$ ', ''))]).toEqual([at, true]);
      switch (v.k) {
        // a resposta aparece no fim do desenho, e só na linha acesa
        case 'pairs':
          expect([at, v.hit >= 0 && v.hit < v.rows.length]).toEqual([at, true]);
          for (const [a, b] of v.rows) expect([at, a.length > 0 && b.length > 0]).toEqual([at, true]);
          break;
        case 'jumps':
          expect([at, v.jumps.length]).toEqual([at, v.stops.length - 1]);
          expect([at, s.right.startsWith(v.stops[v.stops.length - 1]!)]).toEqual([at, true]);
          break;
        case 'queue': shows(v.names[v.win]!); break;
        case 'balance': shows(String(v.x)); break;
        case 'truth': {
          shows(v.rows.find((r) => r.win)!.label);
          for (const r of v.rows) expect([at, r.marks.filter(Boolean).length === 1]).toEqual([at, r.win === true]);
          break;
        }
        case 'pillars': shows(v.level !== undefined ? String(v.level) : v.items.find((i) => i.win)!.label); break;
        case 'fractions': {
          const w = v.bars.find((b) => b.win)!;
          shows(`${w.n}/${w.d}`);
          break;
        }
        case 'letters':
          expect([at, v.word]).toEqual([at, s.right]);
          expect([at, v.from < v.to && v.to <= v.word.length]).toEqual([at, true]);
          break;
        case 'place': shows(v.where); break;
        case 'crates': shows(String(v.full + 1)); break;
        case 'grid': {
          const all = v.rows * v.cols;
          const value = v.mark ? v.mark * v.cols : v.leave ? v.rows : all + (v.extra ?? 0);
          shows(String(value));
          break;
        }
        case 'rect': shows(String(v.mode === 'volta' ? 2 * (v.w + v.h) : v.w * v.h)); break;
        case 'bar': {
          const win = v.parts.filter((p) => p.tone === 'win');
          const used = win.length ? win : v.parts;
          shows(String(used.reduce((n, p) => n + Number(p.label), 0)));
          break;
        }
        case 'stack': expect([at, Number(v.sum.replace(',', '.'))]).toEqual([at, Number(s.right.replace(',', '.'))]); break;
      }
    }
  }
  // só leitura e conhecimento geral ficam sem desenho
  expect([...noViz].sort()).toEqual(['ciências: por que acontece', 'combinar o verbo', 'geografia: ler o mundo', 'história: antes e depois', 'ler nas entrelinhas', 'o que a palavra quer dizer']);
  expect(diffRange('pássaro', 'pásaro')).toEqual([3, 4]);
  expect(diffRange('está', 'esta')).toEqual([3, 4]);

});

test('gold dos chefes', () => {
  //  2 por chefe, teto de 10 por dia somando as descidas
  expect(bossGold(0, 0)).toBe(0);
  expect(bossGold(2, 0)).toBe(4);
  expect(bossGold(3, 8)).toBe(2);
  expect(bossGold(1, 10)).toBe(0);
  const g = { tunnelDay: 20261210, tunnelDayRuns: 1, tunnelDayGold: 4 };
  expect(goldToday(g, '2026-12-10')).toBe(4);
  expect(goldToday(g, '2026-12-11')).toBe(0);
  expect(dayStats(g, '2026-12-10', 2).tunnelDayGold).toBe(6);
});

test('a voz do Sábio: conta vira fala', () => {
  expect([inWords(0), inWords(100), inWords(121), inWords(1822), inWords(2, true)]).toEqual(['zero', 'cem', 'cento e vinte e um', 'mil oitocentos e vinte e dois', 'duas']);
  expect(spoken('Pegue 2 partes: 2 × 5 = 10.')).toBe('Pegue duas partes: dois vezes cinco dá dez.');
  expect(spoken('2/3 de R$ 15')).toBe('dois terços de quinze reais');
  expect(spoken('6,05')).toBe('seis vírgula zero cinco');
  expect(spoken('14h05')).toBe('catorze horas e cinco');
  const r = mulberry(5);
  const seeds: TunnelSeed[] = [...TUNNEL_SEEDS, ...TUNNEL_MOLDS.flatMap((m) => Array.from({ length: 25 }, () => ({ ...m.make(r), rule: m.rule, subject: m.subject, d: m.d })))];
  for (const s of seeds) {
    const q = finish(s, r);
    q.options.forEach((o, i) => {
      if (i === q.answer) return;
      const viz = vizFor(q, o.text);
      const v = lessonVoice(q, i, viz);
      const at = `${q.prompt} | ${o.text}`;
      // um trecho por momento do desenho; nada de símbolo, algarismo ou texto longo demais para a voz
      const beats = viz && viz.steps.length === 0 ? 0 : Math.max(1, viz?.steps.length ?? 1);
      expect([at, v.steps.length]).toEqual([at, beats]);
      for (const line of [v.trap, ...v.steps, v.end]) {
        expect([at, line, /[0-9×÷=+%/_]|🔷|🔶|undefined|NaN/u.test(line)]).toEqual([at, line, false]);
        expect([at, line.length <= 220]).toEqual([at, true]);
      }
      expect([at, Boolean(v.trap && v.steps.every(Boolean))]).toEqual([at, true]);
      if (!v.end) expect([at, Boolean(q.say)]).toEqual([at, true]);
    });
  }
});

test('a/an: o quadro parado não repete a regra na voz', () => {
  const seed = TUNNEL_SEEDS.find((s) => s.prompt === 'I need ___ umbrella.');
  if (!seed) throw new Error('falta a pergunta do umbrella');
  const q = finish(seed, () => 0);
  const picked = q.options.findIndex((o) => o.text === 'a');
  const v = lessonVoice(q, picked, vizFor(q, 'a'));
  expect(v.steps).toEqual([]);
  expect(v.trap).toBe('A é para dog, bat, new. Umbrella começa com som de vogal.');
  expect(v.end).toBe('');
  expect(q.say).toBe('I need an umbrella.');
});

test('estrelas do fim da descida', () => {
  const log = (ok: number, bad: number) => [...Array(ok).fill(true), ...Array(bad).fill(false)].map((x) => ({ subject: 'logica' as const, rule: 'x', prompt: 'x', answer: 'a', chosen: 'a', ok: x as boolean }));
  expect([runStars([]), runStars(log(1, 3)), runStars(log(5, 5)), runStars(log(7, 3)), runStars(log(9, 1)), runStars(log(3, 0))]).toEqual([0, 0, 1, 2, 3, 2]);
});

void run();
