import { expect, run, test } from '../../english/__tests__/harness';
import { TUNNEL_ENGLISH } from '../../../data/tunnel/english';
import { TUNNEL_PORTUGUES } from '../../../data/tunnel/portugues';
import { TUNNEL_WORLD } from '../../../data/tunnel/mundo';
import { TUNNEL_GERADAS } from '../../../data/tunnel/estoque';
import { seedDaFabrica, TUNNEL_APROVADAS_BRUTAS } from '../../../data/tunnel/aprovadas';
import type { TunnelSeed } from '../../../data/tunnel/types';
import { confereSemente, normaliza, quaseIgual, temDesenho } from '../tunnelFabrica';
import { TUNNEL_SEEDS } from '../tunnelQuestions';

const MAO: TunnelSeed[] = [...TUNNEL_ENGLISH, ...TUNNEL_PORTUGUES, ...TUNNEL_WORLD];
const irmasDe = (s: TunnelSeed): TunnelSeed[] => MAO.filter((x) => x.rule === s.rule && x !== s);

test('fábrica do Túnel: as 229 escritas à mão passam nas regras da fábrica', () => {
  for (const s of MAO) {
    const usadas = new Set(MAO.filter((x) => x !== s).map((x) => normaliza(x.prompt)));
    expect(confereSemente(s, irmasDe(s), usadas, MAO)).toEqual([]);
  }
});

test('fábrica do Túnel: a regra pega o que estraga a pergunta', () => {
  const base = TUNNEL_ENGLISH.find((s) => s.rule === 'a ou an')!;
  const irmas = irmasDe(base);
  const vazio = new Set<string>();
  expect(confereSemente({ ...base, prompt: 'I have ___ apple and ___ egg.' }, irmas, vazio).some((p) => p.includes('lacuna'))).toBe(true);
  expect(confereSemente({ ...base, wrong: [base.wrong[0]!, [base.right, 'x']] }, irmas, vazio).some((p) => p.includes('repetidas'))).toBe(true);
  expect(confereSemente({ ...base, wrong: [base.wrong[0]!] }, irmas, vazio).some((p) => p.includes('2 opções erradas'))).toBe(true);
  expect(confereSemente(base, irmas, new Set([normaliza(base.prompt)])).some((p) => p.includes('repetida'))).toBe(true);
  expect(confereSemente({ ...base, wrong: base.wrong.map(([t]) => [t, ''] as [string, string]) }, irmas, vazio).some((p) => p.includes('armadilha'))).toBe(true);
  // preposição sem a cena em português: o jogo não aceita (13/12, duas passaram assim)
  const onde = TUNNEL_ENGLISH.find((s) => s.rule.startsWith('onde está'))!;
  expect(confereSemente({ ...onde, hint: undefined },irmasDe(onde), vazio).some((p) => p.includes('cena'))).toBe(true);
  // plural sem a armadilha do "é um só": a lição desenhada não consegue mostrar
  const pl = TUNNEL_ENGLISH.find((s) => s.rule === 'mais de um: plural')!;
  expect(temDesenho(pl)).toBe(true);
  expect(temDesenho({ ...pl, wrong: pl.wrong.map(([t]) => [t, 'Errado.'] as [string, string]) })).toBe(false);
  // comparar sem o "more X" errado: o desenho não inventa a palavra de base ("good" ao lado de "thinner")
  const cmp = TUNNEL_ENGLISH.find((s) => s.rule === 'comparar: bigger than' && s.right === 'bigger')!;
  expect(temDesenho(cmp)).toBe(true);
  expect(temDesenho({ ...cmp, right: 'thinner', wrong: [['thiner', 'x'], ['thinnest', 'y']] })).toBe(false);
  // quase igual: a mesma ideia com outras palavras é barrada, mesmo em outra regra; a mesma forma com outra cena, não
  const rio = TUNNEL_WORLD.find((s) => s.prompt.includes('perto de um rio'))!;
  expect(quaseIgual({ rule: 'história: antes e depois', prompt: 'Por que as primeiras cidades nasceram perto de rios?', right: rio.right }, MAO)).toBe(rio.prompt);
  expect(quaseIgual({ rule: rio.rule, prompt: 'Por que quase toda cidade antiga nasceu perto de um rio grande?', right: 'Peixe' }, MAO)).toBe(rio.prompt);
  expect(quaseIgual({ rule: 'idade em inglês', prompt: 'My dog Bolt ___ three years old.', right: 'is' }, MAO)).toBe(null);
  // curta: todas as palavras que contam iguais e a mesma resposta
  const bolo = { rule: 'agora: is + -ing', prompt: 'Grandma is ___ a cake.', right: 'making' };
  expect(quaseIgual({ ...bolo, prompt: 'My sister is ___ a cake for Grandma.' }, [bolo])).toBe(bolo.prompt);
  expect(quaseIgual({ ...bolo, prompt: 'My sister is ___ a cake for Grandma.', right: 'eating' }, [bolo])).toBe(null);
});

test('fábrica do Túnel: estoque e aprovadas passam nas regras, e só as aprovadas entram no jogo', () => {
  const ids = new Set<string>();
  const doJogo = new Set(TUNNEL_SEEDS.map((s) => `${s.rule}|${s.prompt}`));
  const todas = [...TUNNEL_APROVADAS_BRUTAS, ...TUNNEL_GERADAS];
  for (const [k, g] of todas.entries()) {
    expect(ids.has(g.id)).toBe(false); ids.add(g.id);
    const s = seedDaFabrica(g);
    const usadas = new Set([...MAO, ...todas.filter((x) => x !== g).map(seedDaFabrica)].map((x) => normaliza(x.prompt)));
    // a quase igual se confere com as de antes, como a fábrica faz (a primeira de um par fica, a segunda é barrada)
    expect(confereSemente(s, irmasDe(s), usadas, [...MAO, ...todas.slice(0, k).map(seedDaFabrica)])).toEqual([]);
    expect(MAO.some((x) => x.subject === g.subject && x.rule === g.rule)).toBe(true);
    if (g.subject === 'ingles') expect(s.say?.includes('___')).toBe(false);
    expect(doJogo.has(`${s.rule}|${s.prompt}`)).toBe(k < TUNNEL_APROVADAS_BRUTAS.length);
  }
});

void run();
