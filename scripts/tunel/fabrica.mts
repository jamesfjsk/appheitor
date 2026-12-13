// Fábrica de perguntas do Túnel: a IA escreve perguntas novas de uma regra, no jeito das escritas à mão; a regra
// confere (tunnelFabrica.ts) e dois leitores de empresas diferentes conferem com IA. Só o que todos aprovam entra
// em src/data/tunnel/estoque-<matéria>.json, como "não aprovado": o jogo só lê aprovadas.json (scripts/tunel/aprova.mts).
// Roda no computador, com as chaves do .env; nada vai ao banco.
//
//   npx tsx scripts/tunel/fabrica.mts --subject ingles --n 4            (todas as regras da matéria)
//   npx tsx scripts/tunel/fabrica.mts --subject ingles --rule "a ou an" --n 4
//   ESCRITOR=claude-opus-5-5  LEITORES=gpt-5.6-sol,claude-sonnet-5-5
import { closeSync, existsSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chat, type UsageByModel } from '../../functions/src/aiChat.ts';
import { MODEL_USD_PER_MILLION } from '../../functions/src/aiPrices.ts';
import { TUNNEL_ENGLISH } from '../../src/data/tunnel/english.ts';
import { TUNNEL_PORTUGUES } from '../../src/data/tunnel/portugues.ts';
import { TUNNEL_WORLD } from '../../src/data/tunnel/mundo.ts';
import type { TunnelDifficulty, TunnelSeed, TunnelSubject } from '../../src/data/tunnel/types.ts';
import { confereSemente, normaliza } from '../../src/services/village/tunnelFabrica.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k: string, d?: string): string | undefined => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const SUBJECT = arg('subject') as TunnelSubject;
const RULE = arg('rule');
const N = Number(arg('n', '4'));
const ESCRITOR = process.env.ESCRITOR || 'claude-opus-5-5';
// leitores: nenhum é o próprio escritor (quem escreve não confere o próprio trabalho)
const LEITORES = (process.env.LEITORES || 'gpt-5.6-sol,claude-sonnet-5-5').split(',');
if (LEITORES.includes(ESCRITOR)) { console.error('o escritor não pode ser leitor'); process.exit(1); }
const MAO: Record<string, TunnelSeed[]> = { ingles: TUNNEL_ENGLISH, portugues: TUNNEL_PORTUGUES, mundo: TUNNEL_WORLD };
if (!MAO[SUBJECT]) { console.error('uso: --subject ingles|portugues|mundo [--rule "..."] --n 4'); process.exit(1); }

const env = Object.fromEntries(readFileSync(join(RAIZ, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const KEYS = { openai: env.OPENAI_API_KEY || env.VITE_OPENAI_API_KEY, anthropic: env.ANTHROPIC_API_KEY };

export interface PerguntaGerada {
  id: string; subject: TunnelSubject; rule: string; d: TunnelDifficulty; prompt: string; right: string;
  wrong: Array<[string, string]>; why: string; hint?: string;
  escritor: string; leitores: string[]; criado: string; aprovado: boolean;
}
const ARQ = join(RAIZ, `src/data/tunnel/estoque-${SUBJECT}.json`);
// uma fábrica por arquivo: duas ao mesmo tempo perderiam o que a outra escreveu
const TRAVA = `${ARQ}.trava`;
try { closeSync(openSync(TRAVA, 'wx')); } catch { console.error(`outra fábrica já está escrevendo em ${ARQ} (apague ${TRAVA} se não estiver)`); process.exit(1); }
process.on('exit', () => { try { unlinkSync(TRAVA); } catch { /* já saiu */ } });
// Ctrl+C também solta a trava (sem isto, o 'exit' não roda e a próxima fábrica não começa)
for (const sinal of ['SIGINT', 'SIGTERM'] as const) process.on(sinal, () => process.exit(130));
const estoque: PerguntaGerada[] = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : [];
// as já aprovadas (aprovadas.json) também contam: nada de repetir, e o número delas não volta
const ARQ_OK = join(RAIZ, 'src/data/tunnel/aprovadas.json');
const ARQ_ID = join(RAIZ, 'scripts/tunel/ultimo-id.json');
const ultimoId: Record<string, number> = existsSync(ARQ_ID) ? JSON.parse(readFileSync(ARQ_ID, 'utf8')) : {};
const APROVADAS: PerguntaGerada[] = (existsSync(ARQ_OK) ? JSON.parse(readFileSync(ARQ_OK, 'utf8')) as PerguntaGerada[] : []).filter((q) => q.subject === SUBJECT);
const usadas = new Set([...Object.values(MAO).flat(), ...estoque, ...APROVADAS].map((s) => normaliza(s.prompt)));

const MATERIA: Record<string, string> = {
  ingles: 'English for a Brazilian 10-year-old (the sentence is in English; every explanation is in Brazilian Portuguese)',
  portugues: 'Brazilian Portuguese for a 10-year-old in 5th grade',
  mundo: 'science, geography and history for a Brazilian 10-year-old (only facts every textbook agrees on; the question makes the child think about the cause, not memorize names)',
};

// ---------- gasto ----------
const gasto: Record<string, { chamadas: number; in: number; out: number }> = {};
const anota = (u: UsageByModel): void => { for (const [m, x] of Object.entries(u)) { const g = (gasto[m] ||= { chamadas: 0, in: 0, out: 0 }); g.chamadas++; g.in += x.in; g.out += x.out; } };
const usd = (): number => Object.entries(gasto).reduce((s, [m, g]) => { const p = MODEL_USD_PER_MILLION[m] ?? { in: 5, out: 25 }; return s + (g.in * p.in + g.out * p.out) / 1e6; }, 0);
async function pede(model: string, system: string, user: string, schema: Record<string, unknown>, maxTokens = 6000): Promise<unknown> {
  try { const r = await chat(KEYS, { model, system, user, maxTokens, schema }); anota(r.usage); return r.json; }
  catch (e) { anota((e as { usage?: UsageByModel }).usage ?? {}); throw e; }
}

// ---------- quem escreve ----------
const ITEM = {
  type: 'object',
  properties: {
    d: { type: 'integer' }, prompt: { type: 'string' }, right: { type: 'string' },
    wrong: { type: 'array', items: { type: 'object', properties: { option: { type: 'string' }, trap: { type: 'string' } }, required: ['option', 'trap'] } },
    why: { type: 'string' }, hint: { type: 'string' },
  },
  required: ['d', 'prompt', 'right', 'wrong', 'why', 'hint'],
};
const LISTA = { type: 'object', properties: { items: { type: 'array', items: ITEM } }, required: ['items'] };
type Escrita = { d: number; prompt: string; right: string; wrong: { option: string; trap: string }[]; why: string; hint: string };

const exemplo = (s: TunnelSeed) => ({ d: s.d, prompt: s.prompt, right: s.right, wrong: s.wrong.map(([option, trap]) => ({ option, trap })), why: s.why, hint: s.hint ?? '' });

function promptEscritor(rule: string, irmas: TunnelSeed[], ds: number[], problemas: string[]): { system: string; user: string } {
  const system = 'You write multiple-choice questions for a pixel-art mining game that teaches a Brazilian 10-year-old. You follow the given examples exactly in style, length and format. Output JSON only.';
  const user = `Subject: ${MATERIA[SUBJECT]}.
Rule (topic) of these questions: "${rule}".
Write ${ds.length} NEW questions for this rule, with these difficulties (1 easy to 5 hard), in this order: ${ds.join(', ')}.

Every hand-written question of this rule, as examples (copy their format, tone and length exactly):
${JSON.stringify(irmas.map(exemplo))}

Rules:
- Exactly ${irmas[0]?.wrong.length ?? 2} wrong options. Each wrong option is a REAL, typical mistake a Brazilian kid makes on this rule, and it is clearly wrong in this sentence. Exactly one option is right.
- "trap": short Brazilian Portuguese, says why that option is wrong HERE and points to the right one, like the examples. Never "Quase!".
- "why": one short Portuguese sentence with the reason the right one is right, like the examples.
- Options are short (max 30 letters). ${irmas.every((x) => x.prompt.includes('___')) ? 'The prompt has exactly one blank "___" where the option goes, like the examples.' : 'No blank: the prompt is a question, like the examples.'}
- "hint": ${irmas.length && irmas.every((x) => x.hint?.trim()) ? 'always a short Portuguese scene saying where the thing is, like the examples' : irmas.some((x) => x.hint) ?'a short Portuguese scene ONLY when the sentence alone does not decide the answer (like the examples that have one); otherwise ""' : 'always ""'}.
- Scenes from the child's world: the mine, the village, school, soccer, home, pets, friends, family. Warm, never scary.
- New sentences: do not reuse or lightly change any example. Vary situations and words between your questions.
${problemas.length ? `Some earlier tries were rejected, avoid these problems: ${problemas.join('; ')}\n` : ''}JSON shape: {"items": [{"d": 1, "prompt": "...", "right": "...", "wrong": [{"option": "...", "trap": "..."}], "why": "...", "hint": ""}]}`;
  return { system, user };
}

// ---------- quem confere ----------
const PONTOS = ['one_answer', 'traps', 'why', 'language', 'level'] as const;
const LEITURA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, ...Object.fromEntries(PONTOS.map((k) => [k, { type: 'boolean' }])), problem: { type: 'string' } }, required: ['n', ...PONTOS, 'problem'] } } },
  required: ['items'],
};
async function leitura(model: string, rule: string, itens: TunnelSeed[]): Promise<Map<number, string>> {
  const system = 'You are a strict teacher reviewing game questions for a Brazilian 10-year-old. You do not know who wrote them. Output JSON only.';
  const user = `Subject: ${MATERIA[SUBJECT]}. Rule: "${rule}". The child sees the prompt and taps one of the options (shuffled).
${JSON.stringify(itens.map((s, n) => ({ n, d: s.d, prompt: s.prompt, hint: s.hint || undefined, right: s.right, wrong: s.wrong.map(([option, trap]) => ({ option, trap })), why: s.why })), null, 1)}

For EACH question answer true/false on every point, and "problem" (empty when all true):
- one_answer: the "right" option is correct and NO wrong option is also acceptable in this context (be strict: a wrong option that a teacher would accept fails this).
- traps: every wrong option is a typical learner mistake for this rule, and its "trap" text is true and explains it.
- why: the "why" is true and fits a 10-year-old.
- language: all Portuguese is correct and natural Brazilian Portuguese${SUBJECT === 'ingles' ? ', and the English sentence is natural and correct with the right option' : ''}${SUBJECT === 'mundo' ? '; the fact is consensus in Brazilian school books, not disputed or outdated' : ''}.
- level: fits a 10-year-old at the given difficulty d (1 easy, 5 hard) and teaches the rule "${rule}".
JSON shape: {"items": [{"n": 0, ${PONTOS.map((k) => `"${k}": true`).join(', ')}, "problem": ""}]}`;
  const j = await pede(model, system, user, LEITURA) as { items: ({ n: number; problem: string } & Record<string, boolean>)[] };
  const out = new Map<number, string>();
  itens.forEach((_, n) => {
    const v = j.items.find((x) => x.n === n);
    if (!v) out.set(n, `[${model}] não leu`);
    else if (PONTOS.some((k) => !v[k])) out.set(n, `[${model}] ${PONTOS.filter((k) => !v[k]).join(', ')}: ${v.problem || 'sem motivo'}`);
  });
  return out;
}

// ---------- uma regra ----------
/** Dificuldades para os novos: segue o jeito da regra (as mesmas faixas das escritas à mão), uma de cada vez. */
function dificuldades(irmas: TunnelSeed[], n: number): TunnelDifficulty[] {
  const ds = [...new Set(irmas.map((s) => s.d))].sort();
  return Array.from({ length: n }, (_, k) => ds[k % ds.length]!);
}

async function fazRegra(rule: string): Promise<number> {
  const irmas = MAO[SUBJECT]!.filter((s) => s.rule === rule);
  let falta = dificuldades(irmas, N);
  const problemas: string[] = [];
  let feitas = 0;
  for (let rodada = 1; rodada <= 4 && falta.length; rodada++) {
    let escritas: Escrita[];
    try { escritas = (await pede(ESCRITOR, ...Object.values(promptEscritor(rule, irmas, falta, problemas.slice(-8))) as [string, string], LISTA) as { items: Escrita[] }).items; }
    catch (e) { console.log(`  ${rule} rodada ${rodada}: erro ${(e as Error).message}`); continue; }
    const candidatas: { s: TunnelSeed; d: TunnelDifficulty }[] = [];
    const sobra: TunnelDifficulty[] = [];
    escritas.slice(0, falta.length).forEach((e, k) => {
      const d = falta[k]!;
      const s: TunnelSeed = { subject: SUBJECT, rule, d, // a dificuldade é a pedida, não a que o escritor diz
         prompt: e.prompt.trim(), right: e.right.trim(), wrong: e.wrong.map((w) => [w.option.trim(), w.trap.trim()] as [string, string]), why: e.why.trim(), ...(e.hint?.trim() ? { hint: e.hint.trim() } : {}) };
      const p = confereSemente(s, irmas, usadas, [...MAO[SUBJECT]!, ...estoque, ...APROVADAS, ...candidatas.map((c) => c.s)]);
      if (p.length) { problemas.push(`"${s.prompt}": ${p.join(', ')}`); sobra.push(d); console.log(`  ${rule} r${rodada} regra: ${s.prompt} -> ${p.join(' / ')}`); }
      else { candidatas.push({ s, d }); usadas.add(normaliza(s.prompt)); }
    });
    for (let k = escritas.length; k < falta.length; k++) sobra.push(falta[k]!);
    if (candidatas.length) {
      const lidas = await Promise.all(LEITORES.map((m) => leitura(m, rule, candidatas.map((c) => c.s)).catch((e) => new Map(candidatas.map((_, n) => [n, `[${m}] erro ${(e as Error).message}`])))));
      candidatas.forEach(({ s, d }, n) => {
        const ruim = lidas.map((l) => l.get(n)).filter(Boolean) as string[];
        if (ruim.length) {
          problemas.push(`"${s.prompt}": ${ruim.join(' | ')}`); sobra.push(d); usadas.delete(normaliza(s.prompt));
          console.log(`  ${rule} r${rodada} leitores: ${s.prompt} -> ${ruim.join(' | ')}`);
          return;
        }
        // o número nunca volta: o contador lembra também das que foram apagadas (o pai pode citar um número antigo)
        const num = Math.max(ultimoId[SUBJECT] ?? 0, ...[...estoque, ...APROVADAS].map((x) => Number(x.id.split('-').pop())).filter(Number.isFinite)) + 1;
        ultimoId[SUBJECT] = num; writeFileSync(ARQ_ID, `${JSON.stringify(ultimoId, null, 1)}\n`);
        estoque.push({ id: `${SUBJECT}-${String(num).padStart(3, '0')}`, ...s, escritor: ESCRITOR, leitores: LEITORES, criado: new Date().toISOString().slice(0, 10), aprovado: false } as PerguntaGerada);
        feitas++;
        console.log(`ok ${rule} d${s.d} | ${s.prompt} -> ${s.right}`);
      });
      writeFileSync(ARQ, `${JSON.stringify(estoque, null, 1)}\n`);
    }
    falta = sobra;
  }
  return feitas;
}

const regras = RULE ? [RULE] : [...new Set(MAO[SUBJECT]!.map((s) => s.rule))];
if (RULE && !MAO[SUBJECT]!.some((s) => s.rule === RULE)) { console.error(`regra desconhecida: ${RULE}`); process.exit(1); }
const inicio = Date.now();
let total = 0;
for (const r of regras) total += await fazRegra(r);
console.log(`${total}/${regras.length * N} perguntas em ${Math.round((Date.now() - inicio) / 1000)} s, US$ ${usd().toFixed(2)}`, JSON.stringify(gasto));
