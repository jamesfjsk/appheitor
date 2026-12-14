// Aprova o que a fábrica do Achado escreveu: tira de src/data/achados/estoque.json e põe em aprovados.json, o único
// arquivo que o jogo lê. Só roda com a lista que o pai aprovou. Achado novo só entra com a arte pronta (peça,
// troféu, desenhos novos e as aberturas medidas na imagem). Nada vai ao banco.
//
//   npx tsx scripts/achado/aprova.mts achado-001 achado-004
//   npx tsx scripts/achado/aprova.mts --volta achado-001        (tira do jogo e devolve ao estoque)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Find, Visit } from '../../src/data/achados/types.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const D = join(RAIZ, 'src/data/achados');
const PUB = join(RAIZ, 'public/assets/village/achado');
const volta = process.argv.includes('--volta');
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ids.length) { console.error('uso: aprova.mts <id> [<id>...]  |  aprova.mts --volta <id> [...]'); process.exit(1); }
if (existsSync(join(D, 'estoque.json.trava'))) { console.error('a fábrica está rodando; espere ela terminar'); process.exit(1); }

type Gerado = { id: string; tipo: 'visita' | 'novo'; find: string; visit?: Visit; novo?: Find; arte?: { novos: Array<{ id: string }> }; aprovado: boolean } & Record<string, unknown>;
type Aprovados = { visitas: Array<{ id: string; find: string; visit: Visit; aprovadoEm: string }>; achados: Array<Find & { fabrica: string; aprovadoEm: string }> };
const grava = (f: string, v: unknown): void => writeFileSync(f, `${JSON.stringify(v, null, 1)}\n`);
const estoque = JSON.parse(readFileSync(join(D, 'estoque.json'), 'utf8')) as Gerado[];
const ok = JSON.parse(readFileSync(join(D, 'aprovados.json'), 'utf8')) as Aprovados;
const hoje = new Date().toISOString().slice(0, 10);

const erros: string[] = [];
for (const id of ids) {
  const g = estoque.find((x) => x.id === id);
  if (!g) { erros.push(`${id}: não está no estoque`); continue; }
  if (volta) {
    if (!g.aprovado) { erros.push(`${id}: não está no jogo`); continue; }
    // os dias jogados guardam a visita pela posição: tirar uma muda o número das seguintes
    if (g.tipo === 'visita') { erros.push(`${id}: visita não sai do jogo por aqui (os dias que ele jogou apontam pela posição); conserte o texto em aprovados.json`); continue; }
    ok.visitas = ok.visitas.filter((v) => v.id !== id);
    ok.achados = ok.achados.filter((f) => f.fabrica !== id);
    g.aprovado = false;
    continue;
  }
  if (g.aprovado || ok.visitas.some((v) => v.id === id) || ok.achados.some((f) => f.fabrica === id)) { erros.push(`${id}: já aprovado`); continue; }
  if (g.tipo === 'visita') ok.visitas.push({ id, find: g.find, visit: g.visit!, aprovadoEm: hoje });
  else {
    const f = g.novo!;
    const falta = [`pecas/${f.id}.webp`, `pecas/trofeu-${f.id}.png`, ...(g.arte?.novos ?? []).map((x) => `obj/${x.id}.png`)].filter((x) => !existsSync(join(PUB, x)));
    if (falta.length) { erros.push(`${id}: falta a arte ${falta.join(', ')}`); continue; }
    if (f.spots.length !== 9 && ['sitio', 'ruinas', 'misturas', 'fogueira'].includes(f.place)) { erros.push(`${id}: faltam as 9 aberturas (spots) medidas na peça`); continue; }
    if (f.place === 'invencoes' && f.boxes?.length !== 9) { erros.push(`${id}: faltam as 9 partes (boxes) medidas na peça`); continue; }
    ok.achados.push({ ...f, fabrica: id, aprovadoEm: hoje });
  }
  g.aprovado = true;
}
if (erros.length) { console.error(`nada foi mudado:\n- ${erros.join('\n- ')}`); process.exit(1); }
grava(join(D, 'estoque.json'), estoque);
grava(join(D, 'aprovados.json'), ok);
console.log(`${volta ? 'tirados do jogo' : 'aprovados'}: ${ids.length}. No jogo agora: ${ok.visitas.length} visita(s) e ${ok.achados.length} achado(s) da fábrica. Rode os testes (achado.test.ts).`);
