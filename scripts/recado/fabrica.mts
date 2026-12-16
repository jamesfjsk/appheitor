// Fábrica do Recado: a IA escreve recados para uma cena pronta, a regra confere, e dois leitores de empresas
// diferentes conferem com IA. Só entra no estoque o que todos aprovam, e entra como "não aprovado": o jogo só
// usa o que o pai aprovou (campo aprovado). Roda no computador, com as chaves do .env; nada vai ao banco.
//
//   npx tsx scripts/recado/fabrica.mts --lugar cozinha --unit u5 --level 1 --n 4
//   ESCRITOR=claude-opus-5-5  LEITORES=gpt-5.6-sol,claude-sonnet-5-5  (padrão: o teste de 12/12/2026)
import { closeSync, existsSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chat, type UsageByModel } from '../../functions/src/aiChat.ts';
import { MODEL_USD_PER_MILLION } from '../../functions/src/aiPrices.ts';
import {
  ASSUNTOS, NIVEIS, confere, ouvir, type Escrito, type Historico, type Lugar, type Pedido, type Tipo,
} from '../../src/services/english/recadoRegras.ts';
import { findForbiddenTokens } from '../../src/config/englishLevels.ts';
import { unitById } from '../../src/config/englishUnits.ts';
import { missingInfos } from '../../src/services/english/notePrecheck.ts';
import { NOTE_SCENES } from '../../src/config/recados.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DADOS = join(RAIZ, 'src/data/recados');
const LUGARES = JSON.parse(readFileSync(join(DADOS, 'lugares.json'), 'utf8')) as Record<string, Lugar>;

const arg = (k: string, d?: string): string | undefined => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const LUGAR = arg('lugar', 'cozinha')!;
const UNIT = arg('unit')!;
const LEVEL = Number(arg('level', '1')) as 1 | 2 | 3;
const N = Number(arg('n', '4'));
const ESCRITOR = process.env.ESCRITOR || 'claude-opus-5-5';
// leitores: nenhum é o próprio escritor (quem escreve não confere o próprio trabalho)
const LEITORES = (process.env.LEITORES || 'gpt-5.6-sol,claude-sonnet-5-5').split(',');
if (LEITORES.includes(ESCRITOR)) { console.error('o escritor não pode ser leitor'); process.exit(1); }
if (!LUGARES[LUGAR] || !ASSUNTOS[UNIT] || !NIVEIS[LEVEL]) {
  console.error(`uso: --lugar ${Object.keys(LUGARES).join('|')} --unit ${Object.keys(ASSUNTOS).join('|')} --level 1|2|3 --n 4`);
  process.exit(1);
}
const L = LUGARES[LUGAR]!;

// Chaves do .env da raiz; nunca impressas.
const env = Object.fromEntries(readFileSync(join(RAIZ, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const KEYS = { openai: env.OPENAI_API_KEY || env.VITE_OPENAI_API_KEY, anthropic: env.ANTHROPIC_API_KEY };

// ---------- o que pedir ----------
/** Motivos de recado por assunto: quem recebe, se é bilhete ou resposta, e para quê. Rodam em ordem. */
const MOTIVOS: Record<string, [Tipo, string, string][]> = {
  u3: [
    ['bilhete', 'Grandma', 'tell her what there is to make a snack'],
    ['conversa', 'Mom', 'Mom asks what is in the kitchen'],
    ['bilhete', 'Dad', 'plan a picnic and say what to take'],
    ['conversa', 'a friend', 'the friend asks what there is to eat at your house'],
    ['bilhete', 'Mom', 'tell her what is left in the kitchen after breakfast'],
    ['conversa', 'Grandma', 'Grandma asks what you can use to bake with her'],
  ],
  u5: [
    ['bilhete', 'Mom', 'ask for breakfast'],
    ['conversa', 'Grandma', 'Grandma asks if the child is hungry'],
    ['bilhete', 'Dad', 'make a deal: do a chore first, then a treat'],
    ['conversa', 'a friend', 'the friend asks what you want to do in the kitchen'],
    ['bilhete', 'Grandma', 'plan a snack for when she comes to visit'],
    ['conversa', 'Dad', 'Dad asks what you want for lunch'],
    ['bilhete', 'a friend', 'invite a friend over for a snack after school'],
    ['conversa', 'Mom', 'Mom asks what you need to make a surprise for Dad'],
  ],
  u13: [
    ['bilhete', 'Mom', 'tell her what is happening in the kitchen right now'],
    ['conversa', 'Dad', 'Dad asks what is going on at home'],
    ['bilhete', 'Grandma', 'tell her about the busy kitchen while you wait for her'],
    ['conversa', 'a friend', 'the friend asks if your cat is awake'],
    ['bilhete', 'Dad', 'warn him about what is on the stove'],
    ['conversa', 'Mom', 'Mom asks if dinner is ready'],
  ],
  // can / can't: o que ele consegue (ou pode) fazer com cada coisa da cozinha, e o que ainda não
  u6: [
    ['conversa', 'Mom', 'Mom asks how you can help her in the kitchen'],
    ['bilhete', 'Grandma', "tell her what you can make alone and what you can't yet"],
    ['conversa', 'Dad', 'Dad asks if you can make a snack by yourself'],
    ['bilhete', 'a friend', 'invite the friend and say what you two can cook'],
    ['conversa', 'Grandma', 'Grandma asks what you can do to get the kitchen ready for her visit'],
    ['bilhete', 'Dad', "ask for help with something you can't do"],
  ],
};

const EXEMPLOS = JSON.stringify([
  { to: 'Grandma', ask: 'Do you want to make a cake with me? What do we need?', voz: 'A vovó mandou uma pergunta. Responda para ela.', brief: 'Responda à vovó: sim, um bolo rosa! Precisamos de três ovos. E eu preciso lavar as mãos.', say: ['Yes! A pink cake, please.', 'We need three eggs.', 'And I need to wash my hands.'], ideas: [{ obj: 'bolo', pt: 'sim, um bolo rosa!', keys: ['cake'], chunk: 'A pink cake' }, { obj: 'ovos', pt: 'precisamos de três ovos', keys: ['three eggs', '3 eggs'], chunk: 'need three eggs' }, { obj: 'pia', pt: 'e eu preciso lavar as mãos', keys: ['wash hands'], chunk: 'need to wash my hands' }] },
  { to: 'Mom', ask: '', voz: 'Hora de dormir. Faça um pedido para a mamãe.', brief: 'Peça para a mamãe: posso ler um livro na cama? Preciso do meu abajur, por favor. Antes preciso escovar os dentes.', say: ['Can I read a book in bed?', 'I need my lamp, please.', 'First I need to brush my teeth.'], ideas: [{ obj: 'livro', pt: 'posso ler um livro na cama?', keys: ['read book'], chunk: 'a book' }, { obj: 'abajur', pt: 'preciso do meu abajur', keys: ['lamp'], chunk: 'need my lamp' }, { obj: 'escova', pt: 'antes preciso escovar os dentes', keys: ['brush teeth'], chunk: 'need to brush my teeth' }] },
]);

const ESCRITO_SCHEMA = {
  type: 'object',
  properties: {
    to: { type: 'string' }, ask: { type: 'string' }, voz: { type: 'string' }, brief: { type: 'string' },
    say: { type: 'array', items: { type: 'string' } },
    ideas: { type: 'array', items: { type: 'object', properties: { obj: { type: 'string' }, pt: { type: 'string' }, keys: { type: 'array', items: { type: 'string' } }, chunk: { type: 'string' } }, required: ['obj', 'pt', 'keys', 'chunk'] } },
  },
  required: ['to', 'ask', 'voz', 'brief', 'say', 'ideas'],
};
const PONTOS = ['natural', 'purpose', 'picture', 'translation', 'wrong_options', 'voz_brief'] as const;
const LEITURA_SCHEMA = {
  type: 'object',
  properties: Object.fromEntries(PONTOS.map((k) => [k, { type: 'object', properties: { ok: { type: 'boolean' }, problem: { type: 'string' } }, required: ['ok', 'problem'] }])),
  required: [...PONTOS],
};

// ---------- gasto ----------
const gasto: Record<string, { chamadas: number; in: number; out: number }> = {};
const anota = (u: UsageByModel): void => {
  for (const [m, x] of Object.entries(u)) { const g = (gasto[m] ||= { chamadas: 0, in: 0, out: 0 }); g.chamadas++; g.in += x.in; g.out += x.out; }
};
const usd = (): number => Object.entries(gasto).reduce((s, [m, g]) => { const p = MODEL_USD_PER_MILLION[m] ?? { in: 5, out: 25 }; return s + (g.in * p.in + g.out * p.out) / 1e6; }, 0);

async function pede(model: string, system: string, user: string, schema: Record<string, unknown>): Promise<unknown> {
  try {
    const r = await chat(KEYS, { model, system, user, maxTokens: 2500, schema });
    anota(r.usage);
    return r.json;
  } catch (e) {
    anota((e as { usage?: UsageByModel }).usage ?? {});
    throw e;
  }
}

// ---------- quem escreve ----------
function promptEscritor(p: Pedido, hist: Historico, problems: string[], cansados: string[], usadosDemais: string[] = []): { system: string; user: string } {
  const u = ASSUNTOS[p.unit]!; const lv = NIVEIS[p.level];
  const objs = Object.entries(L.objetos).map(([id, o]) => `- ${id}: ${o.o_que}, ${o.onde}${(o.conta ?? 0) > 1 ? ` (exactly ${o.conta} drawn)` : ''}${o.acao ? ` [happening now: ${o.acao}]` : ''}`).join('\n');
  const system = 'You write short English notes for a 10-year-old Brazilian child learning English in a pixel-art village game. Output JSON only.';
  const user = `The child looks at a picture of ${L.lugar}. Things drawn in the picture (id: what it is, where it is):
${objs}

Write ONE note (${p.tipo === 'conversa' ? `an ANSWER to a question that ${p.para} sends first` : `a note to ${p.para}`}), purpose: ${p.motivo}.
Grammar point of the day: ${u.name}. ${u.lesson}
Level: ${lv.how}; at most ${lv.maxWords} words per sentence.
Rules:
- Only what is DRAWN, where it is drawn: nobody else is in the picture. Only the things marked [happening now] are doing something; every other thing just is there (a cheese does not sit, a cake does not wait).
- Exactly 3 sentences. Each sentence is about ONE different thing from the list and names only that thing (the receiver paints only these things).
- At least two of the three sentences use the grammar point. The third may skip it, but only if "a"/"an" fits naturally before its thing (like "A pink cake, please!"); otherwise use the grammar point in all three.
- If a sentence says how many of a thing, the number MUST be the exact number drawn.
- Every sentence serves the purpose${p.tipo === 'conversa' ? ', and the FIRST sentence answers the question directly (a yes/no question gets "Yes"/"No" first)' : ''}. The three together read like one real message.
- The three sentences must NOT follow one fixed mold (not I want… I want… I want…): vary how they start. Natural, warm, something a real kid would say. No names.
- "chunk": the 2-5 word piece copied EXACTLY from the sentence that carries the grammar point together with the thing: ${u.dica}. For the sentence that skips the grammar point: the thing with its a/an.
- "pt": a faithful short Portuguese translation of the sentence (what the child is told to say). The Portuguese verb is the plain, literal match of the English one, so a child who translates word by word lands on the chunk (check = conferir, never olhar; pour = despejar, never servir; get = pegar). "keys": 1-2 short English word groups that must appear for the idea to count; each key is 1 or 2 CONTENT words only (no the/a/some/my), so that correct English said another way still counts (e.g. "cut apples", not "cut the apples").
- If you say "a/an/one" + a thing that is drawn several times, that is fine; but say the number of eggs exactly, never "an egg".
- Sound like a native child, not a translation from Portuguese ("I need some milk, please", not "Please, I need some milk").
- "voz": one short Portuguese sentence spoken TO the child that only tells the SITUATION and who the note is for, like the examples (never the content of the sentences).
- "brief": the whole request in Portuguese, spoken to the child, like the examples ("Peça para a mamãe: ...", "Responda à vovó: ..."). Never talk about grammar, words or English in it.
- The child may be a boy or a girl: the Portuguese never shows it (no "sozinho/sozinha", "obrigado/obrigada", "estou cansado", "juntos/juntas", "nós dois"); say "sem ajuda", "você e eu", "a gente".
- Actions are plain words a beginner knows, e.g. open, wash, get, carry, put, make, cook, pour, feed, heat, break, reach, lift, eat, help; use a harder verb (slice, grate, chop, stir) only when no plain one fits, and no phrasal verb inside the chunk. Vary the actions: do not reuse one already in the chunks above. Never pair "cut" with the cheese.
- Every sentence must make sense to a real kid when read twice (not "I can't cook the soup because it is hot").${p.level >= 3 ? ' One or two sentences may add a short reason (so / because), not all three.' : ''}
- Do not say the same number in two sentences (not "the three cups" and "the three carrots").${p.unit === 'u3' ? ' (Not for this grammar point: here the numbers are the point.)' : ''}
- "ask": ${p.tipo === 'conversa' ? `the short English question (max 12 words) that arrives first${asks.size ? `; it must be clearly different from these questions already used: ${[...asks].join(' | ')}` : ''}` : 'empty string ""'}.
${cansados.length ? `Do NOT use these things, they were used too much already: ${cansados.map((id) => `${id} (${L.objetos[id]?.en ?? id})`).join(', ')}.\n` : ''}${usadosDemais.length ? `Prefer other things than these, used a lot already: ${usadosDemais.map((id) => L.objetos[id]?.en ?? id).join(', ')}.\n` : ''}Avoid these sentences already used: ${hist.frases.size ? [...hist.frases].join(' | ') : 'none'}.
${hist.pecas.size ? `These chunks are already used and are NOT allowed again: ${[...hist.pecas].join(' | ')}.\n` : ''}${hist.trios.size ? `These sets of three things are already used together; pick a different set of three: ${[...hist.trios].join(' | ')}.\n` : ''}Count the words of every sentence before answering (every word counts, "Yes" too).
${problems.length ? `Your last try had these problems, fix them: ${problems.join('; ')}\n` : ''}Two approved examples from other scenes (same style, different scene):
${EXEMPLOS}
JSON shape: {"to": "${p.para}", "ask": "...", "voz": "...", "brief": "...", "say": ["...","...","..."], "ideas": [{"obj": "<id>", "pt": "...", "keys": ["..."], "chunk": "..."}, x3]}`;
  return { system, user };
}

// ---------- o que o jogo exige (as mesmas checagens das cenas feitas à mão) ----------
function regrasDoJogo(r: Escrito, p: Pedido): string[] {
  const out: string[] = []; const unit = unitById(p.unit);
  const proibidas = findForbiddenTokens([r.ask, ...r.say].join(' '), unit.level, unit.beyond ?? []);
  if (proibidas.length) out.push(`formas acima do nível do assunto: ${proibidas.join(', ')}`);
  // pergunta com do/does é o assunto u14: antes dele, a criança não escreve pergunta assim (a pergunta do ask pode)
  // (só pergunta: frase com ? que começa por Do/Does, ou depois de chamar alguém: "Mom, do you...?"; "I need to do it" continua valendo)
  const perguntaDo = (l: string): boolean => l.split(/(?<=[.!?])\s+/).some((f) => /(^|,\s*)(do|does)\b/i.test(f.trim()) && f.trim().endsWith('?'));
  if (Number(p.unit.slice(1)) < 14 && r.say.some(perguntaDo)) out.push('pergunta com Do/Does é de um assunto que a criança ainda não viu; a criança não pergunta assim nas frases');
  // a pergunta que o falcão traz não repete (nem quase repete) a de outro recado
  if (r.ask && [...asks].some((a) => parecida(a, r.ask))) out.push(`a pergunta "${r.ask}" é igual ou quase igual à de outro recado; faça outra`);
  // só a frase daquela coisa acende o selo dela
  r.ideas.forEach((i, n) => r.say.forEach((line, k) => {
    const acende = missingInfos(line, [{ pt: i.pt, en: i.keys }]).length === 0;
    if (acende !== (k === n)) out.push(k === n ? `as chaves da frase ${n + 1} não acendem nela` : `as chaves da frase ${n + 1} também acendem na frase ${k + 1}`);
  }));
  return out;
}

// ---------- quem confere ----------
async function leitura(model: string, r: Escrito, p: Pedido): Promise<string[]> {
  const lista = Object.entries(L.objetos).map(([id, o]) => `- ${id}: ${o.o_que}, ${o.onde}${o.acao ? ` [the only thing happening: ${o.acao}]` : ''}`).join('\n');
  const system = 'You are a strict English teacher reviewing game material for 10-year-old Brazilian learners. You do not know who wrote it. Output JSON only.';
  const user = `The child sees a still picture of ${L.lugar} with NO people. Everything drawn and where it is:
${lista}

The child must write this note ${r.ask ? `answering ${p.para}'s question` : `to ${p.para}`}. Purpose: ${p.motivo}. Grammar point: ${ASSUNTOS[p.unit]!.name}.
${JSON.stringify({ ask: r.ask || undefined, voz: r.voz, brief: r.brief, say: r.say, ideas: r.ideas.map((i) => ({ thing: i.obj, pt: i.pt, chunk: i.chunk, wrong_options: i.decoys })) }, null, 1)}

The game shows "chunk" with its two "wrong_options" in place inside the sentence; the child picks one.
Judge EACH of these six points separately. For each one answer ok true/false and, when false, the concrete problem (empty string when ok):
- natural: each English sentence is correct and sounds natural, like a native-speaking child would really write it.
- purpose: each sentence serves the purpose, and the three read like one real message${r.ask ? '; the first sentence directly answers the question' : ''}.
- picture: nothing is said that the picture does not show: things in other places, things doing something (only the listed actions are happening), people, smells, tastes of things not eaten.
- translation: each "pt" is a faithful Portuguese translation of its sentence (small natural differences are fine).
- wrong_options: each wrong option, put in place inside the sentence, is WRONG English and a typical learner mistake. Good mistakes for this grammar point: ${ASSUNTOS[p.unit]!.erros}. For a sentence without the grammar point, a/an or a wrong -s is fine. False if any option is correct English in context.
- voz_brief: "voz" (Portuguese) only tells the situation and who the note is for; "brief" (Portuguese) tells what to say, matches the sentences, and does not talk about grammar.
One sentence may skip the grammar point; that is allowed. Do not fail a point for taste alone.`;
  const j = await pede(model, system, user, LEITURA_SCHEMA) as Record<string, { ok: boolean; problem: string }>;
  return PONTOS.filter((k) => !j[k]?.ok).map((k) => `[${model}] ${k}: ${j[k]?.problem || 'reprovou sem dizer por quê'}`);
}

// ---------- o estoque ----------
export interface Recado extends Escrito {
  id: string; lugar: string; unit: string; level: 1 | 2 | 3; tipo: Tipo; para: string; motivo: string;
  extra: string[]; escritor: string; leitores: string[]; tentativas: number; criado: string; aprovado: boolean;
}
const arquivo = join(DADOS, `${LUGAR}-${UNIT}.json`);
const ARQ_ID = fileURLToPath(new URL('./ultimo-id.json', import.meta.url));
const ultimoId: Record<string, number> = existsSync(ARQ_ID) ? JSON.parse(readFileSync(ARQ_ID, 'utf8')) : {};
// uma fábrica por arquivo: duas ao mesmo tempo perderiam o que a outra escreveu
const TRAVA = `${arquivo}.trava`;
try { closeSync(openSync(TRAVA, 'wx')); } catch { console.error(`outra fábrica já está escrevendo em ${arquivo} (apague ${TRAVA} se não estiver)`); process.exit(1); }
process.on('exit', () => { try { unlinkSync(TRAVA); } catch { /* já saiu */ } });
// Ctrl+C também solta a trava (sem isto, o 'exit' não roda e a próxima fábrica não começa)
for (const sinal of ['SIGINT', 'SIGTERM'] as const) process.on(sinal, () => process.exit(130));
const ler = (f: string): Recado[] => (existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Recado[]) : []);
const estoque = ler(arquivo);
// O histórico olha todo o estoque do lugar: nada de frase, peça ou trio repetido entre assuntos.
const doLugar = readdirSync(DADOS).filter((f) => f.startsWith(`${LUGAR}-u`) && f.endsWith('.json') && join(DADOS, f) !== arquivo).flatMap((f) => ler(join(DADOS, f)));
const hist: Historico = { frases: new Set(), pecas: new Set(), trios: new Set() };
const asks = new Set<string>();
const vezes: Record<string, number> = {};
/** Pergunta quase igual: 80% das palavras da menor estão na outra (tirando "today", "now" e a pontuação). */
const palavrasDe = (s: string): Set<string> => new Set(s.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w && !['today', 'now', 'please'].includes(w)));
function parecida(a: string, b: string): boolean {
  const x = palavrasDe(a), y = palavrasDe(b);
  const comum = [...x].filter((w) => y.has(w)).length;
  return comum / Math.max(1, Math.min(x.size, y.size)) >= 0.8;
}
const guarda = (r: Pick<Recado, 'say' | 'ask'> & { ideas: { chunk: string; obj?: string }[] }): void => {
  r.say.forEach((s) => hist.frases.add(s.toLowerCase()));
  r.ideas.forEach((i) => { hist.pecas.add(i.chunk.toLowerCase()); if (i.obj) vezes[i.obj] = (vezes[i.obj] || 0) + 1; });
  if (r.ideas.every((i) => i.obj)) hist.trios.add(r.ideas.map((i) => i.obj).sort().join('+'));
  if (r.ask) asks.add(r.ask.trim().toLowerCase());
};
// os recados feitos à mão também contam: nada de repetir a frase, a peça ou a pergunta deles
NOTE_SCENES.forEach((s) => guarda({ say: [...s.say], ask: s.ask ?? '', ideas: s.ideas.map((i) => ({ chunk: i.chunk })) }));
[...doLugar, ...estoque].forEach(guarda);

async function gera(p: Pedido): Promise<Recado | null> {
  let problems: string[] = [];
  const media = Object.values(vezes).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(L.objetos).length);
  // coisa usada bem mais que a média fica de fora deste recado (antes era só um pedido, e o queijo apareceu em quatro);
  // a que só passou da média vira pedido para o escritor
  const cansados = Object.entries(vezes).filter(([, n]) => n > media + 1).map(([id]) => id);
  const usadosDemais = Object.entries(vezes).filter(([, n]) => n > media && n <= media + 1).map(([id]) => id);
  for (let t = 1; t <= 6; t++) {
    const { system, user } = promptEscritor(p, hist, problems, cansados, usadosDemais);
    let r: Escrito;
    try { r = await pede(ESCRITOR, system, user, ESCRITO_SCHEMA) as Escrito; } catch (e) { problems = [`erro: ${(e as Error).message}`]; continue; }
    problems = confere(r, p, L, hist);
    if (!problems.length) problems = regrasDoJogo(r, p);
    const usado = r.ideas.find((i) => cansados.includes(i.obj));
    if (usado) problems.push(`${L.objetos[usado.obj]?.en ?? usado.obj} já apareceu demais nos outros recados; use outra coisa da cena`);
    let etapa = 'regra';
    if (!problems.length) {
      etapa = 'leitores';
      problems = (await Promise.all(LEITORES.map((m) => leitura(m, r, p).catch((e) => [`[${m}] erro: ${(e as Error).message}`])))).flat();
    }
    if (!problems.length) {
      const usados = new Set(r.ideas.map((i) => i.obj));
      const livres = Object.keys(L.objetos).filter((id) => !usados.has(id));
      // o número nunca volta: o contador lembra também dos que foram apagados (o pai pode citar um número antigo)
      const chaveId = `${LUGAR}-${UNIT}`;
      const n = Math.max(ultimoId[chaveId] ?? 0, ...estoque.map((x) => Number(x.id.split('-').pop())).filter(Number.isFinite)) + 1;
      ultimoId[chaveId] = n; writeFileSync(ARQ_ID, `${JSON.stringify(ultimoId, null, 1)}\n`);
      return {
        id: `${LUGAR}-${UNIT}-${String(n).padStart(2, '0')}`, lugar: LUGAR, unit: p.unit, level: p.level, tipo: p.tipo, para: p.para, motivo: p.motivo,
        // o cabeçalho do bilhete é o nome de quem recebe: 'a friend' vira 'Friend'
        to: /^a friend$/i.test(r.to) ? 'Friend' : r.to, ask: r.ask, voz: r.voz, brief: r.brief, say: r.say,
        ideas: r.ideas.map((i) => ({ ...i, ouvir: ouvir(i.chunk, p.unit, i.tipo ?? 'livre', L.objetos[i.obj]) })),
        // palavras a mais no degrau do meio: coisas da mesma cena que não estão no recado, uma diferente por recado
        extra: [0, 1, 2].map((k) => L.objetos[livres[(n * 3 + k) % livres.length]!]!.en),
        escritor: ESCRITOR, leitores: LEITORES, tentativas: t, criado: new Date().toISOString().slice(0, 10), aprovado: false,
      };
    }
    console.log(`  tentativa ${t} (${etapa}): ${problems.join(' / ')}`);
  }
  return null;
}

const motivos = MOTIVOS[UNIT] ?? [];
if (!motivos.length) { console.error(`sem motivos para ${UNIT}`); process.exit(1); }
const inicio = Date.now();
let feitos = 0;
// cada recado novo pega o motivo menos usado no estoque deste assunto (empate: o primeiro da lista)
const usoMotivo = (m: string): number => estoque.filter((r) => r.motivo === m).length;
// motivo que não deu certo neste lote (ex.: a pergunta dele já existe) passa a vez para o próximo menos usado
const gastos = new Set<string>();
for (let k = 0; k < N; k++) {
  const fila = [...motivos].filter((m) => !gastos.has(m[2])).sort((a, b) => usoMotivo(a[2]) - usoMotivo(b[2]));
  let r: Recado | null = null;
  for (const [tipo, para, motivo] of fila.slice(0, 2)) {
    const p: Pedido = { unit: UNIT, level: LEVEL, tipo, para, motivo };
    r = await gera(p).catch((e) => { console.log('erro', (e as Error).message); return null; });
    if (r) break;
    gastos.add(motivo); console.log('FALHOU', UNIT, `n${LEVEL}`, tipo, motivo, '-> tento outro motivo');
  }
  if (!r) continue;
  estoque.push(r); guarda(r); feitos++;
  writeFileSync(arquivo, `${JSON.stringify(estoque, null, 1)}\n`);
  console.log('ok', r.id, `n${LEVEL}`, r.tipo, `(${r.tentativas})`, '|', r.say.join(' '));
}
console.log(`${feitos}/${N} recados em ${Math.round((Date.now() - inicio) / 1000)} s, US$ ${usd().toFixed(2)}`, JSON.stringify(gasto));
