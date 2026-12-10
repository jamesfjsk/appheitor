// Pedido do pai, 10/12/2026: a mesma coisa tem sempre o mesmo desenho. O endereço mora em src/config/arte.ts
// (docs/DICIONARIO_VISUAL.md). Se este teste falhar, use o desenho que já existe em vez de criar outro.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as arte from '../../../config/arte';
import { ITEM_BY_ID } from '../../../config/items';
import { expect, run, test } from '../../english/__tests__/harness';

const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : walk(`${dir}/${e.name}`)) : [`${dir}/${e.name}`]));
const code = walk('src').filter((f) => /\.(tsx?|css)$/.test(f));
const read = (f: string): string => readFileSync(join(ROOT, f), 'utf8');
const { GOLD, GOLD_GIRO } = arte;

test('todo desenho oficial existe, e a pasta não tem nada sem nome', () => {
  const named = Object.values(arte);
  expect(named.filter((f) => !existsSync(join(ROOT, 'public', f)))).toEqual([]);
  expect(walk('public/assets/ui/oficial').filter((f) => !named.some((n) => f === `public${n}`))).toEqual([]);
});

test('só um desenho de gold: nenhuma tela aponta para outro arquivo de moeda', () => {
  // picareta, troféu, botão e minério de ouro não são gold
  const other = /\/[\w/-]*(?:gold|coin|moeda)[\w-]*\.(?:png|webp|svg|gif)/gi;
  const bad = code.flatMap((f) => (read(f).match(other) ?? []).filter((m) => m !== GOLD && m !== GOLD_GIRO && !/pick-gold|btn-gold/.test(m)).map((m) => `${f}: ${m}`));
  expect(bad).toEqual([]);
});

test('o gold da lista de itens é a moeda; o maço de dinheiro é só prêmio de verdade', () => {
  expect(ITEM_BY_ID.gold.icon).toBe(GOLD);
  expect(code.filter((f) => read(f).includes('rewards/dinheiro.'))).toEqual([]);
});

test('a tela importa o nome: ninguém escreve o caminho da pasta oficial', () => {
  expect(code.filter((f) => f.endsWith('.tsx') && read(f).includes('/ui/oficial/'))).toEqual([]);
});

test('emoji e ícone de linha não fazem o papel da moeda', () => {
  const bad = code.filter((f) => f.endsWith('.tsx') && !f.startsWith('src/icons/')).filter((f) => /\bCoins\b|\bHandCoins\b|CircleDollarSign|\u{1FA99}/u.test(read(f)));
  expect(bad).toEqual([]);
});

test('os desenhos aposentados não voltam', () => {
  const old = /\/(gold|coin|obj-moeda|star|seal-star|estrela|diamond|gem|obj-gema|lock|seal-lock|cadeado|trophy|tab-trofeus|clock|item-clock|seal-wait|entregue|torch|check|seal-done|selo-aprovado|seal-heart|pickaxe|diamond-pickaxe)\.(png|webp|svg)$/;
  expect(walk('public/assets').concat(walk('public/emoji')).filter((f) => !/\/(ui\/oficial|masks|scene)\//.test(f) && old.test(f))).toEqual([]);
});

run();
