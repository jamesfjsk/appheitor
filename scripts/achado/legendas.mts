// Legendas dos desenhos do Achado (public/assets/village/achado/obj): a IA olha cada desenho e diz em poucas
// palavras o que ele mostra, para o escritor da fábrica escolher pelo desenho, e não só pelo nome do arquivo.
// Só faz os que ainda não têm legenda. Roda no computador, com a chave do .env; nada vai ao banco.
//
//   npx tsx scripts/achado/legendas.mts
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MODEL_USD_PER_MILLION } from '../../functions/src/aiPrices.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OBJ = join(RAIZ, 'public/assets/village/achado/obj');
const ARQ = join(RAIZ, 'src/data/achados/legendas.json');
const MODELO = process.env.MODELO || 'claude-sonnet-5-5';
const env = Object.fromEntries(readFileSync(join(RAIZ, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const sdk = await import(pathToFileURL(createRequire(join(RAIZ, 'functions', 'package.json')).resolve('@anthropic-ai/sdk')).href);
const Anthropic = sdk.Anthropic ?? sdk.default?.Anthropic ?? sdk.default;
const claude = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2 });

const legendas: Record<string, string> = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
const falta = readdirSync(OBJ).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).filter((id) => !legendas[id]).sort();
let tin = 0; let tout = 0;
for (let i = 0; i < falta.length; i += 20) {
  const lote = falta.slice(i, i + 20);
  const content = lote.flatMap((id) => [
    { type: 'text', text: `Picture "${id}":` },
    { type: 'image', source: { type: 'base64', media_type: 'image/png', data: readFileSync(join(OBJ, `${id}.png`)).toString('base64') } },
  ]);
  content.push({ type: 'text', text: `For each picture above, say in English, in 4 to 10 words, what it SHOWS (the thing itself, its look; not the file name). If it is a label or tag with an icon, describe the icon. JSON only: {"<id>": "<caption>", ...} with exactly these ids: ${lote.join(', ')}` });
  const r = await claude.messages.create({ model: MODELO, max_tokens: 3000, messages: [{ role: 'user', content }] });
  tin += r.usage.input_tokens; tout += r.usage.output_tokens;
  const txt = r.content.filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
  const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)) as Record<string, string>;
  for (const id of lote) if (j[id]) legendas[id] = j[id]!.trim();
  writeFileSync(ARQ, `${JSON.stringify(Object.fromEntries(Object.entries(legendas).sort()), null, 1)}\n`);
  console.log(`${Math.min(i + 20, falta.length)}/${falta.length}`);
}
const p = MODEL_USD_PER_MILLION[MODELO] ?? { in: 5, out: 25 };
console.log(`legendas: ${Object.keys(legendas).length}, US$ ${((tin * p.in + tout * p.out) / 1e6).toFixed(2)}`);
