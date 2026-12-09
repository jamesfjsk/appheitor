// Trava do padrão do boneco: rosto, corpo e cabelos (e os NPCs) aprovados pelo pai não mudam mais (09/12/2026).
// node scripts/travar-boneco.mjs                 -> trava só o que é NOVO (cabelo recém-aprovado)
// node scripts/travar-boneco.mjs --refazer=nome  -> troca uma arte já travada (só com o OK do pai)
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const char = `${root}/public/assets/char/`;
const lockFile = `${root}/src/config/dollLock.json`;
const sha = (data) => createHash('sha256').update(data).digest('hex');
const redo = new Set(process.argv.filter((a) => a.startsWith('--refazer=')).map((a) => a.slice(10)));

const lock = existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, 'utf8')) : { files: {} };
let bad = 0;
const doll = readdirSync(`${char}doll`).filter((n) => /^(body|head-|hair-).*\.png$/.test(n)).sort();
const npcs = readdirSync(`${char}npc`).filter((n) => n.endsWith('.png')).sort().map((n) => `npc/${n}`);
for (const f of [...doll, ...npcs]) {
  const now = sha(readFileSync(f.startsWith('npc/') ? char + f : `${char}doll/${f}`));
  const was = lock.files[f];
  if (!was || redo.has(f)) { lock.files[f] = now; console.log(was ? 'refeito' : 'travado', f); }
  else if (was !== now) { bad++; console.error(`MUDOU sem autorização: ${f}. Volte a arte aprovada (git checkout) ou peça o OK do pai.`); }
}
lock.files = Object.fromEntries(Object.entries(lock.files).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(lockFile, `${JSON.stringify(lock, null, 2)}\n`);
process.exit(bad ? 1 : 0);
