/**
 * Conversa com a IA de texto, nas duas empresas (OpenAI e Anthropic). Módulo puro: as chaves chegam como
 * parâmetro e nada aqui toca no banco, para dar para testar sem Firebase.
 * Teste lado a lado de 12/12/2026 (design/recado-2026-12/v2): GPT-5.6 Sol, Claude Sonnet 5.5 e Claude Opus 5.5
 * empataram em qualidade; o GPT-4.1 ficou muito atrás. Os modelos antigos continuam aceitos para quem já os pede.
 */
import Anthropic from '@anthropic-ai/sdk';
import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema';

export type Provider = 'openai' | 'anthropic';
export type Effort = 'low' | 'medium' | 'high';

/** Modelos aceitos e de que empresa são. Fora desta lista, o servidor usa o padrão antigo (gpt-4o-mini). */
export const CHAT_MODELS: Record<string, Provider> = {
  'gpt-4o-mini': 'openai',
  'gpt-4o': 'openai',
  'gpt-4.1-mini': 'openai',
  'gpt-4.1': 'openai',
  'gpt-5.6-sol': 'openai',
  'claude-opus-5-5': 'anthropic',
  'claude-sonnet-5-5': 'anthropic',
  'claude-haiku-5-5': 'anthropic',
};

/** Modelos que pensam antes de responder: o pensamento gasta do limite de saída e não aceitam temperatura. */
const PENSA = (model: string): boolean => model.startsWith('gpt-5') || CHAT_MODELS[model] === 'anthropic';
/** Folga de saída para o pensamento, por cima do que o chamador pediu. */
const FOLGA_PENSAR = 12_000;
const TETO_SAIDA = 32_000;
/**
 * Tempo de cada tentativa. A função do servidor morre aos 300 s: a OpenAI tem uma tentativa de até 280 s;
 * a Anthropic tem até duas de 135 s (a segunda só quando o servidor dela está cheio ou cai).
 */
const ESPERA_OPENAI_MS = 280_000;
const ESPERA_CLAUDE_MS = 135_000;

export interface ChatInput {
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  temperature?: number;
  /** JSON Schema da resposta. Sem ele, a resposta é qualquer objeto JSON. */
  schema?: Record<string, unknown>;
  /** Quanto o modelo pensa. Sem ele, cada modelo usa o padrão de fábrica. */
  effort?: Effort;
}

/** Tokens gastos por modelo: numa recusa com troca de modelo, a conta vem de mais de um. */
export type UsageByModel = Record<string, { in: number; out: number }>;

export interface ChatResult {
  json: unknown;
  usage: UsageByModel;
  /** Quem respondeu de fato (muda só se o modelo pedido recusou e outro assumiu). */
  servedBy: string;
}

/** Tira qualquer coisa com cara de chave (sk-...) de um texto de erro. */
export const semChave = (t: string): string => t.replace(/sk-[\w*-]+/g, 'sk-***');

export class ChatError extends Error {
  constructor(message: string, readonly usage: UsageByModel = {}) {
    super(message);
  }
}

export function providerOf(model: string): Provider | null {
  return CHAT_MODELS[model] ?? null;
}

export function outputCap(model: string, asked: number): number {
  const base = Math.max(16, Math.floor(asked) || 800);
  return PENSA(model) ? Math.min(TETO_SAIDA, base + FOLGA_PENSAR) : base;
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Tira o objeto JSON de uma resposta em texto (aceita cerca de código em volta). Só objeto, como o json_object da OpenAI. */
export function parseJsonText(text: string): Record<string, unknown> {
  const t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  let v: unknown;
  try { v = JSON.parse(t); } catch {
    // tenta o trecho entre a primeira { e a última }
    const a = t.indexOf('{'); const b = t.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('sem JSON');
    v = JSON.parse(t.slice(a, b + 1));
  }
  if (!ehObjeto(v)) throw new Error('JSON não é objeto');
  return v;
}

/** Deixa um campo aceitar null (o modo estrito da OpenAI pede todo campo; o opcional vira "pode ser null"). */
function aceitaNull(o: Record<string, unknown>): void {
  if (Array.isArray(o.anyOf)) {
    if (!o.anyOf.some((v) => ehObjeto(v) && v.type === 'null')) o.anyOf.push({ type: 'null' });
    return;
  }
  if (typeof o.type === 'string' && o.type !== 'null') o.type = [o.type, 'null'];
  else if (Array.isArray(o.type) && !o.type.includes('null')) o.type.push('null');
  if (Array.isArray(o.enum) && !o.enum.includes(null)) o.enum.push(null);
}

/**
 * JSON Schema estrito para a OpenAI: todo objeto fecha (additionalProperties false) e lista todos os campos
 * em required; o campo que era opcional passa a aceitar null, para a IA não ter de inventar valor.
 */
export function strictSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const s = JSON.parse(JSON.stringify(schema)) as Record<string, unknown>;
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (!ehObjeto(n)) return;
    const tipos = Array.isArray(n.type) ? n.type : [n.type];
    if (tipos.includes('object')) {
      const props = ehObjeto(n.properties) ? n.properties : (n.properties = {});
      const antes = new Set(Array.isArray(n.required) ? n.required as string[] : []);
      n.additionalProperties = false;
      n.required = Object.keys(props);
      for (const [k, p] of Object.entries(props)) if (!antes.has(k) && ehObjeto(p)) aceitaNull(p);
    }
    for (const k of ['properties', '$defs', 'definitions']) if (ehObjeto(n[k])) Object.values(n[k] as object).forEach(walk);
    for (const k of ['items', 'anyOf', 'oneOf', 'allOf', 'prefixItems']) walk(n[k]);
  };
  walk(s);
  return s;
}

/**
 * JSON Schema no formato que a Anthropic aceita: a função oficial do SDK fecha os objetos e passa para a
 * descrição o que a API não aceita como regra (mínimo, máximo, tamanho de texto).
 */
export function claudeSchema(schema: Record<string, unknown>): Record<string, unknown> {
  return transformJSONSchema(schema) as Record<string, unknown>;
}

async function chatOpenAI(key: string, i: ChatInput): Promise<ChatResult> {
  const novo = PENSA(i.model);
  const body: Record<string, unknown> = {
    model: i.model,
    messages: [{ role: 'system', content: i.system }, { role: 'user', content: i.user }],
    response_format: i.schema
      ? { type: 'json_schema', json_schema: { name: 'saida', strict: true, schema: strictSchema(i.schema) } }
      : { type: 'json_object' },
  };
  if (novo) {
    body.max_completion_tokens = outputCap(i.model, i.maxTokens);
    if (i.effort) body.reasoning_effort = i.effort;
  } else {
    // Os modelos antigos seguem exatamente como antes.
    body.max_tokens = i.maxTokens;
    body.temperature = i.temperature ?? 0.9;
  }
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ESPERA_OPENAI_MS),
  });
  // a OpenAI às vezes repete um pedaço da chave na mensagem de erro: nunca deixar isso sair para o app
  if (!r.ok) throw new ChatError(`OpenAI ${r.status}: ${semChave((await r.text().catch(() => '')).slice(0, 180))}`);
  const data = await r.json() as {
    choices?: { message?: { content?: string; refusal?: string }; finish_reason?: string }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const usage: UsageByModel = { [i.model]: { in: data.usage?.prompt_tokens ?? 0, out: data.usage?.completion_tokens ?? 0 } };
  const choice = data.choices?.[0];
  if (choice?.message?.refusal) throw new ChatError('A IA recusou o pedido', usage);
  if (choice?.finish_reason === 'length') throw new ChatError('A resposta passou do limite de tamanho', usage);
  const content = choice?.message?.content;
  if (!content) throw new ChatError('Resposta vazia da IA', usage);
  let json: unknown;
  try { json = JSON.parse(content); } catch {
    throw new ChatError('A IA não devolveu JSON válido', usage);
  }
  if (!ehObjeto(json)) throw new ChatError('A IA não devolveu JSON válido', usage);
  return { json, usage, servedBy: i.model };
}

let anthropic: { key: string; client: Anthropic } | null = null;
function anthropicClient(key: string): Anthropic {
  if (!anthropic || anthropic.key !== key) anthropic = { key, client: new Anthropic({ apiKey: key, maxRetries: 1, timeout: ESPERA_CLAUDE_MS }) };
  return anthropic.client;
}

const PEDE_JSON = '\n\nResponda só com um objeto JSON válido, sem nenhum texto fora dele.';

async function chatClaude(key: string, i: ChatInput): Promise<ChatResult> {
  const outputConfig: Anthropic.Beta.BetaOutputConfig = {};
  if (i.effort) outputConfig.effort = i.effort;
  if (i.schema) {
    try { outputConfig.format = { type: 'json_schema', schema: claudeSchema(i.schema) }; } catch (e) {
      throw new ChatError(`Schema inválido: ${e instanceof Error ? e.message.slice(0, 120) : 'erro'}`);
    }
  }
  // Se o modelo recusar, outro modelo da Anthropic assume na mesma chamada (o Haiku não tem essa troca).
  const comTroca = i.model !== 'claude-haiku-5-5';
  const r = await anthropicClient(key).beta.messages.create({
    model: i.model,
    max_tokens: outputCap(i.model, i.maxTokens),
    system: i.schema ? i.system : `${i.system}${PEDE_JSON}`,
    // A Anthropic recusa mensagem vazia; a OpenAI aceitava. Quem manda tudo no system continua funcionando.
    messages: [{ role: 'user', content: i.user.trim() ? i.user : 'Responda.' }],
    ...(Object.keys(outputConfig).length ? { output_config: outputConfig } : {}),
    ...(comTroca ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
  });
  const usage: UsageByModel = {};
  const soma = (m: string, a: number, b: number) => {
    const u = (usage[m] ||= { in: 0, out: 0 });
    u.in += a; u.out += b;
  };
  const partes = r.usage.iterations ?? [];
  if (partes.length) {
    for (const p of partes) {
      if (p.type === 'message' || p.type === 'fallback_message') {
        const m = (p.model as string | null) ?? i.model;
        soma(m, p.input_tokens + p.cache_creation_input_tokens + p.cache_read_input_tokens, p.output_tokens);
      }
    }
  } else {
    soma(i.model, r.usage.input_tokens + (r.usage.cache_creation_input_tokens ?? 0) + (r.usage.cache_read_input_tokens ?? 0), r.usage.output_tokens);
  }
  if (r.stop_reason === 'refusal') throw new ChatError('A IA recusou o pedido', usage);
  if (r.stop_reason === 'max_tokens') throw new ChatError('A resposta passou do limite de tamanho', usage);
  const text = r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
  if (!text.trim()) throw new ChatError('Resposta vazia da IA', usage);
  try { return { json: parseJsonText(text), usage, servedBy: r.model }; } catch {
    throw new ChatError('A IA não devolveu JSON válido', usage);
  }
}

/** Uma chamada de texto. As chaves vêm do cofre do servidor; a que faltar só bloqueia os modelos daquela empresa. */
export async function chat(keys: { openai?: string; anthropic?: string }, i: ChatInput): Promise<ChatResult> {
  const p = providerOf(i.model);
  if (p === 'anthropic') {
    if (!keys.anthropic) throw new ChatError('A chave da Anthropic ainda não foi configurada no servidor.');
    try { return await chatClaude(keys.anthropic, i); } catch (e) {
      if (e instanceof ChatError) throw e;
      throw new ChatError(`Anthropic: ${e instanceof Error ? e.message.slice(0, 180) : 'erro'}`);
    }
  }
  if (p === 'openai') {
    if (!keys.openai) throw new ChatError('A chave da OpenAI ainda não foi configurada no servidor.');
    try { return await chatOpenAI(keys.openai, i); } catch (e) {
      if (e instanceof ChatError) throw e;
      const tempo = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError');
      throw new ChatError(tempo ? 'A IA demorou demais para responder' : `OpenAI: ${e instanceof Error ? e.message.slice(0, 180) : 'erro'}`);
    }
  }
  throw new ChatError(`Modelo desconhecido: ${i.model}`);
}
