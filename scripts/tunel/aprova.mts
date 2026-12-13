// Aprova perguntas do estoque do Túnel: tira de src/data/tunnel/estoque-<matéria>.json e põe em aprovadas.json,
// o único arquivo que o jogo lê. Só roda com a lista que o pai aprovou na prancha. Nada vai ao banco.
//
//   npx tsx scripts/tunel/aprova.mts ingles-001 ingles-002 mundo-004
//   npx tsx scripts/tunel/aprova.mts --volta ingles-001        (tira do jogo e devolve ao estoque)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PerguntaGerada } from '../../src/data/tunnel/aprovadas.ts';

type Guardada = PerguntaGerada & Record<string, unknown>;
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const D = join(RAIZ, 'src/data/tunnel');
const volta = process.argv.includes('--volta');
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ids.length) { console.error('uso: aprova.mts <id> [<id>...]  |  aprova.mts --volta <id> [...]'); process.exit(1); }

const ler = (f: string): Guardada[] => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []);
const grava = (f: string, a: Guardada[]): void => writeFileSync(f, `${JSON.stringify(a, null, 1)}\n`);
const ARQ_OK = join(D, 'aprovadas.json');
const aprovadas = ler(ARQ_OK);
const estoques = Object.fromEntries(['ingles', 'portugues', 'mundo'].map((m) => [m, ler(join(D, `estoque-${m}.json`))]));
if (['ingles', 'portugues', 'mundo'].some((m) => existsSync(join(D, `estoque-${m}.json.trava`)))) { console.error('uma fábrica está rodando; espere ela terminar'); process.exit(1); }

const falta: string[] = [];
for (const id of ids) {
  const m = id.split('-')[0]!;
  const estoque = estoques[m];
  if (!estoque) { falta.push(id); continue; }
  if (volta) {
    const i = aprovadas.findIndex((q) => q.id === id);
    if (i < 0) { falta.push(id); continue; }
    const [q] = aprovadas.splice(i, 1);
    const { aprovadoEm: _fora, ...resto } = q!;
    estoque.push({ ...resto, aprovado: false } as Guardada);
  } else {
    const i = estoque.findIndex((q) => q.id === id);
    if (i < 0) { falta.push(id); continue; }
    const [q] = estoque.splice(i, 1);
    // no jogo vai só o que ele usa (quem escreveu e quem leu fica no histórico do git)
    const { escritor: _e, leitores: _l, criado: _c, aprovado: _a, ...jogo } = q!;
    aprovadas.push({ ...jogo, aprovadoEm: new Date().toISOString().slice(0, 10) } as Guardada);
  }
}
if (falta.length) { console.error(`não achei: ${falta.join(', ')} (nada foi mudado)`); process.exit(1); }
grava(ARQ_OK, aprovadas);
for (const [m, a] of Object.entries(estoques)) grava(join(D, `estoque-${m}.json`), a);
console.log(`${volta ? 'devolvidas ao estoque' : 'aprovadas'}: ${ids.length}. No jogo agora: ${aprovadas.length} da fábrica.`);
