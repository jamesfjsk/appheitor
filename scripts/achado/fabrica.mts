// Fábrica do Achado do Dia (docs/ACHADO_DO_DIA.md, "Fábrica"): a IA escreve dias novos no jeito dos escritos à mão,
// a regra confere (src/services/achado/confere.ts, as mesmas do teste) e dois leitores de empresas diferentes conferem
// fatos, contas e português. O que falha volta ao escritor para consertar. Só o que passa em tudo entra em
// src/data/achados/estoque.json, como "não aprovado": o jogo só lê aprovados.json (scripts/achado/aprova.mts).
// Roda no computador, com as chaves do .env; nada vai ao banco.
//
//   npx tsx scripts/achado/fabrica.mts --pauta ruinas --n 12        (temas para achados novos: o pai escolhe)
//   npx tsx scripts/achado/fabrica.mts --visita farol --n 1         (outra visita a um achado que já existe)
//   npx tsx scripts/achado/fabrica.mts --novo pauta-007             (um achado novo de um tema da pauta: texto e pedido de arte)
//   ESCRITOR=claude-opus-5-5  LEITORES=gpt-5.6-sol,claude-sonnet-5-5
import { closeSync, existsSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chat, parseJsonText, type UsageByModel } from '../../functions/src/aiChat.ts';
import { MODEL_USD_PER_MILLION } from '../../functions/src/aiPrices.ts';
import { FINDS } from '../../src/data/achados/index.ts';
import type { Find, FindPlace, Visit } from '../../src/data/achados/types.ts';
import { askKey, asksOf, confereDia, normaliza } from '../../src/services/achado/confere.ts';
import { visitOf, visitsOf } from '../../src/services/achado/museum.ts';
import { BOXED } from '../../src/services/achado/session.ts';
import { SKILLS } from '../../src/services/answers/skills.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k: string, d?: string): string | undefined => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const PAUTA = arg('pauta') as FindPlace | undefined;
const VISITA = arg('visita');
const NOVO = arg('novo');
const CONFERE = arg('confere');
const N = Number(arg('n', '1'));
const ESCRITOR = process.env.ESCRITOR || 'claude-opus-5-5';
// leitores: nenhum é o próprio escritor (quem escreve não confere o próprio trabalho)
const LEITORES = (process.env.LEITORES || 'gpt-5.6-sol,claude-sonnet-5-5').split(',');
if (LEITORES.includes(ESCRITOR)) { console.error('o escritor não pode ser leitor'); process.exit(1); }
if ([PAUTA, VISITA, NOVO, CONFERE].filter(Boolean).length !== 1) { console.error('uso: --pauta <lugar> --n 12 | --visita <achado> --n 1 | --novo <id da pauta> | --confere <achado> --dia <n>'); process.exit(1); }

// Chaves do .env da raiz; nunca impressas.
const env = Object.fromEntries(readFileSync(join(RAIZ, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const KEYS = { openai: env.OPENAI_API_KEY || env.VITE_OPENAI_API_KEY, anthropic: env.ANTHROPIC_API_KEY };
// o SDK mora em functions/ (o mesmo que o servidor usa)
const sdk = await import(pathToFileURL(createRequire(join(RAIZ, 'functions', 'package.json')).resolve('@anthropic-ai/sdk')).href);
const Anthropic = sdk.Anthropic ?? sdk.default?.Anthropic ?? sdk.default;

// ---------- os arquivos ----------
const D = join(RAIZ, 'src/data/achados');
export interface Gerado {
  id: string;
  tipo: 'visita' | 'novo';
  /** O achado (visita) ou o id que o achado novo vai ter. */
  find: string;
  place: FindPlace;
  visit?: Visit;
  novo?: Find;
  /** Achado novo: o que falta desenhar antes de ele entrar no jogo. */
  arte?: { peca: string; trofeu: string; novos: Array<{ id: string; desc: string }> };
  /** Cada fato usado, com de onde veio. Vira o comentário "Fatos conferidos" no arquivo do achado. */
  fontes: string[];
  /** O que um leitor ainda apontou depois do último conserto: o pai decide. */
  pendencias?: string[];
  escritor: string; leitores: string[]; criado: string; usd: number; aprovado: boolean;
}
export interface Tema {
  id: string; place: FindPlace; slug: string; nome: string; peca: string; misterio: string[]; materias: string;
  brasil: string; visitas: string[]; porque: string; criado: string; usado?: string; aprovado: boolean;
}
const ARQ = join(D, 'estoque.json');
const ARQ_PAUTA = join(D, 'pauta.json');
const ARQ_ID = join(RAIZ, 'scripts/achado/ultimo-id.json');
// uma fábrica por vez: duas ao mesmo tempo perderiam o que a outra escreveu
const TRAVA = `${ARQ}.trava`;
try { closeSync(openSync(TRAVA, 'wx')); } catch { console.error(`outra fábrica já está escrevendo (apague ${TRAVA} se não estiver)`); process.exit(1); }
process.on('exit', () => { try { unlinkSync(TRAVA); } catch { /* já saiu */ } });
for (const sinal of ['SIGINT', 'SIGTERM'] as const) process.on(sinal, () => process.exit(130));
const ler = <T,>(f: string, d: T): T => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as T : d);
const grava = (f: string, v: unknown): void => writeFileSync(f, `${JSON.stringify(v, null, 1)}\n`);
const estoque = ler<Gerado[]>(ARQ, []);
const pauta = ler<Tema[]>(ARQ_PAUTA, []);
const ultimoId = ler<Record<string, number>>(ARQ_ID, {});
/** O número nunca volta: o contador lembra também dos apagados (o pai pode citar um número antigo). */
const proximo = (tipo: string, usados: string[]): number => {
  const n = Math.max(ultimoId[tipo] ?? 0, ...usados.map((x) => Number(x.split('-').pop())).filter(Number.isFinite)) + 1;
  ultimoId[tipo] = n; grava(ARQ_ID, ultimoId);
  return n;
};

const OBJS = new Set(readdirSync(join(RAIZ, 'public/assets/village/achado/obj')).filter((x) => x.endsWith('.png')).map((x) => x.slice(0, -4)));
// o que cada desenho mostra (scripts/achado/legendas.mts): o escritor escolhe pelo desenho, não pelo nome
const LEGENDAS = ler<Record<string, string>>(join(D, 'legendas.json'), {});
const listaObjs = (): string => [...OBJS].sort().map((id) => (LEGENDAS[id] ? `${id} (${LEGENDAS[id]})` : id)).join('; ');
// os achados de agora com as visitas do estoque: a pergunta de um não se repete em outro
const todos = (): Find[] => FINDS.map((f) => {
  const mais = estoque.filter((g) => !g.aprovado && g.tipo === 'visita' && g.find === f.id).map((g) => g.visit!);
  return mais.length ? { ...f, visits: [...(f.visits ?? []), ...mais] } : f;
}).concat(estoque.filter((g) => !g.aprovado && g.tipo === 'novo').map((g) => g.novo!));
const usadas = (): Set<string> => new Set(todos().flatMap((f) => Array.from({ length: visitsOf(f) }, (_, n) => visitOf(f, n))).flatMap((f) => asksOf(f).map(askKey)));

// ---------- gasto ----------
const gasto: Record<string, { chamadas: number; in: number; out: number }> = {};
const anota = (u: UsageByModel): void => { for (const [m, x] of Object.entries(u)) { const g = (gasto[m] ||= { chamadas: 0, in: 0, out: 0 }); g.chamadas++; g.in += x.in; g.out += x.out; } };
const usd = (): number => Object.entries(gasto).reduce((s, [m, g]) => { const p = MODEL_USD_PER_MILLION[m] ?? { in: 5, out: 25 }; return s + (g.in * p.in + g.out * p.out) / 1e6; }, 0);

/**
 * O escritor: resposta longa, então vai em fluxo (streaming). As regras e os exemplos (`contexto`) vão em cache: no
 * conserto ele não paga de novo por elas. `esforco` baixo no conserto: é trocar um trecho, não pensar o dia de novo.
 */
const claude = new Anthropic({ apiKey: KEYS.anthropic, maxRetries: 2 });
async function escreve(contexto: string, tarefa: string, esforco?: 'low' | 'medium' | 'high'): Promise<Record<string, unknown>> {
  const r = await claude.messages.stream({
    model: ESCRITOR, max_tokens: 32000, thinking: { type: 'adaptive' },
    system: [{ type: 'text', text: contexto, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: tarefa }],
    ...(esforco ? { output_config: { effort: esforco } } : {}),
  }).finalMessage();
  // em tokens "de preço cheio": criar o cache custa 1,25; ler dele, 0,1
  const u = r.usage;
  anota({ [ESCRITOR]: { in: u.input_tokens + 1.25 * (u.cache_creation_input_tokens ?? 0) + 0.1 * (u.cache_read_input_tokens ?? 0), out: u.output_tokens } });
  if (r.stop_reason === 'max_tokens') throw new Error('passou do limite de tamanho');
  if (r.stop_reason === 'refusal') throw new Error('recusou');
  return parseJsonText(r.content.filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join(''));
}

// ---------- o que o escritor precisa saber ----------
const LUGAR: Record<FindPlace, string> = {
  sitio: 'the dig site: the hero digs dirt away in 9 holes and a buried piece appears (fossils, archaeology).',
  observatorio: 'the observatory: the hero looks through a big lens that clears in 9 steps (sky and space).',
  ruinas: 'the ruins: a wall of 12 stone tiles; the hero breaks tiles with the pickaxe and a picture of a monument, building or great work of the past appears behind them (history, architecture, ancient wonders).',
  invencoes: 'the inventions workshop: the parts of an invention come down one by one on a rope from a beam, the hero guides each part and nails it in place until the machine is whole (inventions, machines, how things work, inventors).',
  misturas: 'the mixing lab: a glass tank full of mist; the hero turns a valve, the mist leaves through a chimney and a mineral, material or substance appears (chemistry, minerals, materials, mixtures, states of matter).',
  fogueira: 'the Sage\'s campfire: a shadow appears on a cloth by the fire; the hero throws a handful into the fire, sparks fly and paint the cloth in color, revealing the scene (stories, legends, myths and the true history behind them, from Brazil and the world).',
};
const TIPOS = readFileSync(join(D, 'types.ts'), 'utf8').replace(/^import.*$/m, '');
const HABILIDADES = Object.entries(SKILLS).map(([k, s]) => `${k} (${s.area}: ${s.rule})`).join('; ');
const compacto = (v: unknown): string => JSON.stringify(v);
const exemploVisita = (): { find: string; visit: Visit } => {
  const t = FINDS.find((f) => f.id === 'trex')!;
  return { find: t.name, visit: t.visits![0]! };
};

const REGRAS = `How a day works (the child is 10, in 5th grade in Brazil, and plays alone on a tablet):
- The piece is hidden. First a "mystery": 3 short guesses with a picture each (art), "right" is the index of the true one, "bet" is the Sage's line accepting the guess without saying if it is right.
- Then 8 steps (beats). Each step asks one question; when the child answers, part of the piece opens and the step's "fact" appears (one short, surprising sentence about the piece). The last step has fact "".
- Exactly one beat is "volta" and one is "sonda" (the game fills those two from another question bank; they only carry a fact). The other 6 are written questions.
- A beat with several versions of the same question (an array of 2-3 asks, d going up) lets the game pick by the child's level. Use that for the math beat (3 versions: d 1-2, d 2-3, d 4) and the English beat (3 versions: d 1, 2, 3), like the example.
- Kinds: "escolha" (tap one of 3 plates: right + 2 wrong), "rodas" (turn number wheels, 1 to 99, no options to guess), "lacuna" (fit an English word into an English sentence, with the Portuguese meaning), "ordem" (put 3-4 events in time order; items already in the right order, each with "when").
- At the end: "reveal" (what it was) and a "plaque": an open question with two sides to start the child's sentence ("sides"), a short "title" and a 1-2 sentence "lesson" that sums up the day.

The teacher's law (follow it strictly):
- Short sentences, one idea each, warm and concrete. Simple words a 10-year-old knows. Nothing scary or gory.
- Every question is about THIS piece and makes the child think (cause, comparison, consequence), not memorize names or dates.
- Each wrong option is a mistake a real kid would make. Its "trap" says why it does not work HERE and points to the right path without saying the answer.
- "teach.hint" (shown after the first mistake) points to the clue and NEVER contains the right answer's text. "teach.text" shows the right path. "teach.art" lists pictures to show (use "=", "→", "≠", "+" as signs between them).
- Math: a real problem about the piece, with numbers that make sense. "value" is the answer. "traps" maps each typical wrong number to the reason (wrong operation, forgot a step, used the wrong number). Check every number twice.
  show: {"k":"pulos"} (equal jumps on a trail), {"k":"caixas","total","per","thing"} (dividing into boxes; thing only ${Object.keys(BOXED).join(' or ')}; ceil(total/per) must equal value), or {"k":"desenho","steps":[...]} with viz {"k":"grid","steps":[],"thing":"obj:<picture>","rows","cols"} or {"k":"bar","steps":[],"parts":[{"label","size","tone":"base"}]}.
- English: "lacuna" with the sentence about the piece, one "___", "pt" = the same idea in Portuguese, 2 wrong options that are typical Brazilian mistakes, "rule.rows" pairs (Portuguese idea → English form) and "hit" = the row that applies, "why" one short sentence. "ask" is always "Complete a placa em inglês.".
- Portuguese grammar questions are "escolha" with the sentence containing "___" as the ask and a viz {"k":"pairs","steps":[],"rows":[[idea, form],...],"hit":n}, teach.art [] (like the example, if any).
- Facts: only what museums, NASA/ESA, encyclopedias and Brazilian school books agree on. No disputed or legend-as-fact claims (a legend is said to be a legend). Every fact you use goes in "fontes" as "fact — source".
- Pictures (every "art", "show", teach.art, teach.hide, mystery option art, ordem item art, grid "obj:" thing) come ONLY from this list (id and what the picture shows): ${listaObjs()}. Pick a picture only when what it SHOWS fits; if none fits, leave art out (it is optional) instead of forcing one.
- Skill codes only from: ${HABILIDADES}.
- Do not reuse any question of the find or of the example. All text the child sees is Brazilian Portuguese, except the English sentences of "lacuna".

The TypeScript types the JSON must follow:
${TIPOS}`;

// ---------- quem confere ----------
/** Escrever + até 2 consertos. O que os leitores ainda apontarem depois disso vai para o pai decidir na prancha. */
const RODADAS = 3;
const LEITURA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    problems: { type: 'array', items: { type: 'object', properties: { where: { type: 'string' }, problem: { type: 'string' } }, required: ['where', 'problem'] } },
  },
  required: ['ok', 'problems'],
};
const COMO_LER = `The child sees the mystery, then 8 steps: each question (one version picked by level), then the fact; "volta"/"sonda" steps are filled by another bank. After a mistake the child sees the trap of the option chosen, then teach.hint, then teach.text. By design: the last step's fact is always "" (the reveal comes right after), "volta"/"sonda" steps have no question here, and the plaque question is open (any side is fine). The hint is SUPPOSED to point to the clue and to the way of thinking; it only fails if the child can answer by copying words from it or if it names the answer. The lesson after the mistakes (teach.text, and the "show" drawing of number questions) is SUPPOSED to show the way step by step: the game stops it before saying the final number. A trap of a number wheel may say what went wrong and point to the missing step. A simple true sentence for a child ("pedra dissolvida na água") is fine; do not ask for the adult term.`;
const SO_O_REAL = `Only what a careful teacher would refuse to give a child: no style preferences, nothing that is fine, no wording you would merely do differently. Keep a 10-year-old's words: never ask for academic precision or hard words ("representada", "dinastia", "comprovado"); a simpler sentence that is still true is better.`;
/**
 * Um leitor. Na 1ª leitura ele lê tudo; depois, só confere o que ELE apontou e os trechos que mudaram (sem isso,
 * cada releitura achava uma implicância nova e o conserto não acabava).
 */
async function leitura(model: string, sobre: string, dia: unknown, fontes: string[], antes?: { apontou: string[]; mudou: string[] }): Promise<string[]> {
  const system = 'You are a strict Brazilian 5th-grade teacher and fact-checker reviewing one day of an educational game for a 10-year-old. You do not know who wrote it. Output JSON only.';
  const tarefa = antes
    ? `You reviewed this day before and reported these problems:
- ${antes.apontou.join('\n- ')}
It was fixed. The changed parts are: ${antes.mudou.join(', ')}. Check ONLY: (1) is each problem you reported now really fixed? (2) did the changed parts get a NEW real problem? Do not review the rest again.`
    : `Check, strictly, and list EVERY real problem (where = the question or field, problem = what is wrong and how to fix it, in Portuguese):
- facts: every fact, number and date is true and agreed by encyclopedias/museums/school books; nothing outdated, disputed or a legend told as fact.
- answers: each question has exactly one right answer; no wrong option is also acceptable; the mystery's right guess matches the reveal.
- math: each "value" is right; each number in "traps" really comes from the mistake its text describes; the "show" drawing matches the problem.
- traps and hints: each trap is true and explains why that option fails; no hint or trap gives the answer away.
- language: natural, correct Brazilian Portuguese; English sentences correct and natural with the right word; the "pt" matches the English.
- level: fits a 10-year-old at the given d (1 easy, 5 hard); short sentences; warm; nothing scary.`;
  const user = `${sobre}
The day (JSON). ${COMO_LER}
${compacto(dia)}

Sources the writer gave: ${compacto(fontes)}

${tarefa}
${SO_O_REAL} "ok" is true only when "problems" is empty.
JSON shape: {"ok": true, "problems": [{"where": "...", "problem": "..."}]}`;
  const r = await chat(KEYS, { model, system, user, maxTokens: 6000, schema: LEITURA, effort: antes ? 'low' : 'medium' });
  anota(r.usage);
  const j = r.json as { ok: boolean; problems: Array<{ where: string; problem: string }> };
  const ps = (j.problems ?? []).map((p) => `[${model}] ${p.where}: ${p.problem}`);
  return j.ok && !ps.length ? [] : ps.length ? ps : [`[${model}] não aprovou, sem motivo`];
}

/** Troca no JSON só os trechos consertados ("visit.beats.3", "find.plaque", "fontes"...). Devolve os caminhos trocados. */
function remenda(j: Record<string, unknown>, fix: Array<{ path: string; value: unknown }>): string[] {
  const feitos: string[] = [];
  for (const { path, value } of fix ?? []) {
    const ks = path.split('.');
    let o = j as Record<string, unknown>;
    for (const k of ks.slice(0, -1)) { if (!o[k] || typeof o[k] !== 'object') throw new Error(`conserto em caminho que não existe: ${path}`); o = o[k] as Record<string, unknown>; }
    o[ks[ks.length - 1]!] = value;
    feitos.push(path);
  }
  return feitos;
}

/**
 * Escreve, confere e conserta. A regra tem de passar sempre; o que só os leitores apontam depois do último conserto
 * fica em `pendencias`, para o pai ver na prancha (o dia não é jogado fora por uma frase).
 */
async function ciclo<T>(o: {
  system: string; pedido: string; sobre: string; raiz: 'visit' | 'find';
  monta: (j: Record<string, unknown>) => { dia: Find; guarda: T; fontes: string[] };
  novo?: boolean;
}): Promise<{ guarda: T; fontes: string[]; pendencias: string[] } | null> {
  const contexto = `${o.system}\n\n${o.pedido}`;
  let j: Record<string, unknown>;
  try { j = await escreve(contexto, 'Write it now. Output the JSON only.'); } catch (e) { console.log(`  escritor: ${(e as Error).message}`); return null; }
  let apontado = new Map<string, string[]>(); // leitor -> o que ele apontou na última leitura
  let mudou: string[] = [];
  for (let rodada = 1; rodada <= RODADAS; rodada++) {
    let regra: string[];
    let m: ReturnType<typeof o.monta> | null = null;
    try { m = o.monta(j); regra = confereDia(m.dia, { objs: new Set([...OBJS, ...extras(j)]), usadas: usadas(), novo: o.novo }); }
    catch (e) { regra = [(e as Error).message]; }
    let leitores: string[] = [];
    if (!regra.length && m) {
      // 1ª leitura: os dois; depois, só quem apontou algo, conferindo o que apontou
      const quem = rodada === 1 || !apontado.size ? LEITORES : [...apontado.keys()];
      console.log(`  r${rodada}: a regra passou; lendo (${quem.join(', ')})`);
      const lidas = await Promise.all(quem.map(async (l) => [l, await leitura(l, o.sobre, m!.dia, m!.fontes, rodada > 1 && apontado.has(l) ? { apontou: apontado.get(l)!, mudou } : undefined).catch((e) => [`[${l}] erro ${(e as Error).message}`])] as const));
      apontado = new Map(lidas.filter(([, ps]) => ps.length && !ps.every((p) => / erro /.test(p))).map(([l, ps]) => [l, ps]));
      leitores = [...apontado.values()].flat();
      if (!leitores.length && lidas.every(([, ps]) => !ps.length)) return { guarda: m.guarda, fontes: m.fontes, pendencias: [] };
      if (!leitores.length) { console.log(`  leitor fora: ${lidas.flatMap(([, ps]) => ps).join(' | ')}`); continue; }
    }
    const ps = [...regra, ...leitores];
    console.log(`  r${rodada}: ${ps.length} problema(s)\n    - ${ps.slice(0, 12).join('\n    - ')}`);
    if (rodada === RODADAS) return !regra.length && m ? { guarda: m.guarda, fontes: m.fontes, pendencias: leitores } : null;
    try {
      const r = await escreve(contexto, `You wrote this:\n${compacto(j)}\n\nIt was checked and these problems were found:\n- ${ps.join('\n- ')}\n\nFix ALL of them, touching only what is needed. Return ONLY the changed parts, each as the whole new value of a path: "${o.raiz}.beats.N" (a whole beat, N from 0), "${o.raiz}.mystery", "${o.raiz}.reveal", "${o.raiz}.plaque", "${o.raiz}.angle", "fontes", "arte". JSON shape: {"fix": [{"path": "${o.raiz}.beats.3", "value": {...}}]}`, 'low');
      mudou = remenda(j, (r as { fix: Array<{ path: string; value: unknown }> }).fix);
      console.log(`  conserto: ${mudou.join(', ')}`);
    } catch (e) { console.log(`  escritor: ${(e as Error).message}`); return null; }
  }
  return null;
}
/** Desenhos que o escritor pediu para um achado novo (contam como existentes, para a regra; viram pedido de arte). */
const extras = (j: Record<string, unknown>): string[] => ((j.arte as { novos?: Array<{ id: string }> } | undefined)?.novos ?? []).map((x) => x.id);

// ---------- pauta: temas para achados novos ----------
async function fazPauta(place: FindPlace): Promise<void> {
  const ja = [...FINDS.map((f) => `${f.name} (${f.place}${f.visits?.length ? `; visits: ${f.visits.map((v) => v.angle).join(', ')}` : ''})`), ...pauta.map((t) => `${t.nome} (${t.place}, already proposed)`)];
  const system = 'You plan content for an educational pixel-art game for a Brazilian 10-year-old. Output JSON only.';
  const user = `The game has "Achado do Dia": one piece per day, uncovered in a place while the child answers questions of many school subjects about it. This place is ${LUGAR[place]}
Propose ${N} NEW pieces for this place. They will be drawn as one pixel-art picture each, so the piece must be ONE clear, recognizable thing that looks good and different from the others${place === 'invencoes' ? ', made of 7-9 visible parts that can come down one by one' : ''}${place === 'fogueira' ? ', whose shadow alone does not give it away' : ''}.
Pieces that already exist (do not repeat them or anything too close): ${ja.join('; ')}.
Mix: different eras and continents; about a third from Brazil or Latin America; things a 10-year-old finds amazing; each must allow good questions of science or history or geography, math with real numbers, and English. Only well-documented things (no disputed claims).
For each: "slug" (short id, lowercase, no accents), "nome" (Portuguese name, shown only at the end), "peca" (what the picture shows, in English, concrete and visual), "misterio" (3 short Portuguese guesses for "what is it?", the first one right), "materias" (Portuguese: which subjects and ideas the day can teach), "brasil" (Portuguese: a link to Brazil, or ""), "visitas" (2 more Portuguese angles for later days, different from the first day), "porque" (Portuguese, one sentence: why a kid would love it).
JSON shape: {"items": [{"slug": "", "nome": "", "peca": "", "misterio": ["", "", ""], "materias": "", "brasil": "", "visitas": ["", ""], "porque": ""}]}`;
  const j = await escreve(system, user) as { items: Array<Omit<Tema, 'id' | 'place' | 'criado' | 'aprovado'>> };
  const ids = new Set([...FINDS.map((f) => f.id), ...pauta.map((t) => t.slug)]);
  const nomes = new Set([...FINDS.map((f) => normaliza(f.name)), ...pauta.map((t) => normaliza(t.nome))]);
  for (const t of j.items) {
    if (ids.has(t.slug) || nomes.has(normaliza(t.nome))) { console.log(`  repetido: ${t.nome}`); continue; }
    ids.add(t.slug); nomes.add(normaliza(t.nome));
    const n = proximo('pauta', pauta.map((x) => x.id));
    pauta.push({ id: `pauta-${String(n).padStart(3, '0')}`, place, ...t, criado: new Date().toISOString().slice(0, 10), aprovado: false });
    console.log(`  pauta-${String(n).padStart(3, '0')} ${t.nome}: ${t.peca}`);
  }
  grava(ARQ_PAUTA, pauta);
}

// ---------- outra visita a um achado ----------
async function fazVisita(id: string): Promise<void> {
  const f = todos().find((x) => x.id === id);
  if (!f) { console.error(`achado desconhecido: ${id}`); process.exit(1); }
  const dias = Array.from({ length: visitsOf(f) }, (_, n) => visitOf(f, n));
  const ex = exemploVisita();
  const system = 'You write one day of "Achado do Dia" for Miner Missions, an educational pixel-art game for a Brazilian 10-year-old. You copy the format, tone and length of the examples exactly. Output one JSON object only.';
  const pedido = `${REGRAS}

The place: ${LUGAR[f.place]}
The piece: ${f.name}. The child already met it (first day below), so now the name is known and the mystery becomes the big question of the day about it, like the example visit.
Write a NEW visit (another day with the same piece): a new angle, a new mystery question, 6 new written questions, new facts and a new plaque. It must not repeat any question, fact, mystery or plaque of the days below.
Days that already exist for this piece:
${dias.map((d, n) => `Day ${n + 1}${n ? ` (angle: ${f.visits![n - 1]!.angle})` : ''}: ${compacto({ mystery: d.mystery, reveal: d.reveal, beats: d.beats, plaque: d.plaque })}`).join('\n')}

Example of a complete visit of another piece (${ex.find}), copy its format exactly:
${compacto(ex.visit)}

JSON shape: {"fontes": ["fact — source", ...], "visit": {"angle": "...", "mystery": {...}, "reveal": "...", "beats": [...8...], "plaque": {...}}}`;
  const sobre = `The piece: ${f.name} (${f.reveal}). This is a later visit: the child already knows what it is.`;
  for (let k = 0; k < N; k++) {
    console.log(`${f.id}: visita nova ${k + 1}/${N}`);
    const antes = usd();
    const r = await ciclo<Visit>({
      system, pedido, sobre, raiz: 'visit',
      monta: (j) => {
        const v = j.visit as Visit;
        if (!v?.beats || !v.mystery || !v.plaque || !v.angle) throw new Error('faltam campos em "visit"');
        delete (v as Partial<Visit>).spots; // a visita usa as aberturas da 1ª: elas são da arte
        const dia = visitOf({ ...f, visits: [...(f.visits ?? []), v] }, visitsOf(f));
        // o mistério e a placa também não se repetem entre as visitas
        if (dias.some((d) => normaliza(d.mystery.ask) === normaliza(v.mystery.ask))) throw new Error('o mistério repete uma visita');
        if (dias.some((d) => normaliza(d.plaque.ask) === normaliza(v.plaque.ask))) throw new Error('a placa repete uma visita');
        return { dia, guarda: v, fontes: (j.fontes as string[]) ?? [] };
      },
    });
    const gastou = usd() - antes;
    if (!r) { console.log(`  desisti (US$ ${gastou.toFixed(2)})`); continue; }
    const n = proximo('achado', estoque.map((g) => g.id));
    estoque.push({ id: `achado-${String(n).padStart(3, '0')}`, tipo: 'visita', find: f.id, place: f.place, visit: r.guarda, fontes: r.fontes, ...(r.pendencias.length ? { pendencias: r.pendencias } : {}), escritor: ESCRITOR, leitores: LEITORES, criado: new Date().toISOString().slice(0, 10), usd: Number(gastou.toFixed(2)), aprovado: false });
    grava(ARQ, estoque);
    console.log(`ok achado-${String(n).padStart(3, '0')}: ${f.id} "${r.guarda.angle}" (US$ ${gastou.toFixed(2)})`);
  }
}

// ---------- achado novo, de um tema da pauta ----------
async function fazNovo(temaId: string): Promise<void> {
  const t = pauta.find((x) => x.id === temaId);
  if (!t) { console.error(`tema desconhecido: ${temaId}`); process.exit(1); }
  const irmao = FINDS.find((f) => f.place === t.place && !f.visits?.length) ?? FINDS.find((f) => f.place === t.place)!;
  const { visits: _v, ...exemplo } = irmao;
  const system = 'You write one day of "Achado do Dia" for Miner Missions, an educational pixel-art game for a Brazilian 10-year-old. You copy the format, tone and length of the examples exactly. Output one JSON object only.';
  const pedido = `${REGRAS}

The place: ${LUGAR[t.place]}
The new piece: ${t.nome} — the picture shows: ${t.peca}. Ideas for the day: ${t.materias}. ${t.brasil ? `Link to Brazil: ${t.brasil}.` : ''} Mystery guesses (first is right): ${t.misterio.join(' / ')}.
Write its FIRST day. During the day the piece is "ele"/"ela": the name "${t.nome}" (or any obvious part of it) must NOT appear before "reveal" and the plaque.
Leave "spots"${t.place === 'invencoes' ? ' and "boxes"' : ''}${t.place === 'fogueira' ? ' and "shadowTo"' : ''} out: they are measured on the picture later.
Pictures: use the list. If the day really needs a few pictures that are not in it (at most 8, including the 3 mystery tags if needed), invent short ids for them (lowercase, hyphens; mystery tags start with "tag-") and list them in "arte.novos" with a short English description of what to draw. Prefer the list.
Example of a complete first day of this same place (${irmao.name}), copy its format exactly:
${compacto(exemplo)}

JSON shape: {"fontes": ["fact — source", ...], "arte": {"peca": "what the piece picture shows, in English", "trofeu": "a small trophy version of it for the museum shelf, in English", "novos": [{"id": "", "desc": ""}]}, "find": {"id": "${t.slug}", "place": "${t.place}", "name": "${t.nome}", "reveal": "...", "mystery": {...}, "beats": [...8...], "plaque": {...}}}`;
  const sobre = `The piece: ${t.nome} — ${t.peca}. This is the first day: the child does not know what it is until the reveal.`;
  console.log(`${t.id}: achado novo "${t.nome}"`);
  const antes = usd();
  let arte: Gerado['arte'];
  const r = await ciclo<Find>({
    system, pedido, sobre, novo: true, raiz: 'find',
    monta: (j) => {
      const f = j.find as Find;
      if (!f?.beats || !f.mystery || !f.plaque) throw new Error('faltam campos em "find"');
      const a = j.arte as Gerado['arte'];
      if (!a?.peca || !a.trofeu) throw new Error('falta "arte" (peca e trofeu)');
      arte = { peca: a.peca, trofeu: a.trofeu, novos: (a.novos ?? []).filter((x) => !OBJS.has(x.id)) };
      if (arte.novos.length > 8) throw new Error(`pediu ${arte.novos.length} desenhos novos; o máximo é 8`);
      const dia: Find = { ...f, id: t.slug, place: t.place, name: t.nome, spots: [] };
      return { dia, guarda: dia, fontes: (j.fontes as string[]) ?? [] };
    },
  });
  const gastou = usd() - antes;
  if (!r) { console.log(`  desisti (US$ ${gastou.toFixed(2)})`); return; }
  const n = proximo('achado', estoque.map((g) => g.id));
  estoque.push({ id: `achado-${String(n).padStart(3, '0')}`, tipo: 'novo', find: t.slug, place: t.place, novo: r.guarda, arte, fontes: r.fontes, ...(r.pendencias.length ? { pendencias: r.pendencias } : {}), escritor: ESCRITOR, leitores: LEITORES, criado: new Date().toISOString().slice(0, 10), usd: Number(gastou.toFixed(2)), aprovado: false });
  t.usado = `achado-${String(n).padStart(3, '0')}`;
  grava(ARQ, estoque); grava(ARQ_PAUTA, pauta);
  console.log(`ok achado-${String(n).padStart(3, '0')}: novo ${t.slug}, ${arte?.novos.length ?? 0} desenho(s) novo(s) (US$ ${gastou.toFixed(2)})`);
}

// ---------- conferir um dia escrito à mão ----------
/**
 * O dia escrito à mão (em src/data/achados/<id>.ts) passa pela regra e pelos dois leitores. O que eles apontam fica em
 * scripts/achado/leituras.json; quando o dia é rodado de novo depois do conserto, cada leitor só confere o que
 * apontou (e o que mudou), como no ciclo da fábrica. Nada vai para o estoque: o dia já está no arquivo do achado.
 */
async function fazConfere(id: string, n: number): Promise<void> {
  const f = FINDS.find((x) => x.id === id);
  if (!f || n < 0 || n >= visitsOf(f)) { console.error(`não achei o dia ${n} de ${id} (tem ${f ? visitsOf(f) : 0})`); process.exit(1); }
  const dia = visitOf(f, n);
  const ARQ_L = join(RAIZ, 'scripts/achado/leituras.json');
  const leituras = ler<Record<string, { texto: string; apontou: Record<string, string[]> }>>(ARQ_L, {});
  const chave = `${id}#${n}`;
  const texto = compacto({ mystery: dia.mystery, reveal: dia.reveal, beats: dia.beats, plaque: dia.plaque });
  const outros = new Set(FINDS.flatMap((x) => Array.from({ length: visitsOf(x) }, (_, k) => [x, k] as const)).filter(([x, k]) => !(x.id === id && k === n)).flatMap(([x, k]) => asksOf(visitOf(x, k)).map(askKey)));
  const regra = confereDia(dia, { objs: OBJS, usadas: outros, novo: n === 0 });
  if (regra.length) { console.log(`regra: ${regra.length} problema(s)\n  - ${regra.join('\n  - ')}`); return; }
  const antes = leituras[chave];
  if (antes?.texto === texto) { console.log('igual à última leitura: nada a ler de novo', JSON.stringify(antes.apontou)); return; }
  const quem = antes && Object.keys(antes.apontou).length ? Object.keys(antes.apontou) : LEITORES;
  if (!quem.length) { console.log('os dois leitores já aprovaram este dia'); return; }
  const mudou = antes ? dia.beats.map((b, i) => [b, i] as const).filter(([b]) => !antes.texto.includes(compacto(b))).map(([, i]) => `beats.${i}`) : [];
  const sobre = `The piece: ${f.name} (${f.reveal}). ${n ? 'This is a later visit: the child already knows what it is.' : 'This is the first day: the child does not know what it is until the reveal.'}`;
  console.log(`${chave}: lendo (${quem.join(', ')})${mudou.length ? `, mudou ${mudou.join(', ')}` : ''}`);
  const lidas = await Promise.all(quem.map(async (l) => [l, await leitura(l, sobre, dia, [], antes?.apontou[l] ? { apontou: antes.apontou[l]!, mudou: mudou.length ? mudou : ['mystery, reveal or plaque'] } : undefined)] as const));
  const apontou = Object.fromEntries(lidas.filter(([, ps]) => ps.length));
  leituras[chave] = { texto, apontou };
  grava(ARQ_L, leituras);
  const ps = lidas.flatMap(([, x]) => x);
  console.log(ps.length ? `${ps.length} problema(s):\n  - ${ps.join('\n  - ')}` : 'os dois leitores aprovaram');
}

const inicio = Date.now();
if (CONFERE) await fazConfere(CONFERE, Number(arg('dia', '0')));
if (PAUTA) await fazPauta(PAUTA);
if (VISITA) await fazVisita(VISITA);
if (NOVO) await fazNovo(NOVO);
console.log(`fim em ${Math.round((Date.now() - inicio) / 1000)} s, US$ ${usd().toFixed(2)}`, JSON.stringify(gasto));
