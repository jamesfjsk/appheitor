import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getDownloadURL, getStorage } from 'firebase-admin/storage';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret } from 'firebase-functions/params';
import { createHash } from 'crypto';
import { AI_MONTHLY_USD_CAP, estimateMonthUsd } from './aiPrices';
import { chat, ChatError, CHAT_MODELS, type Effort, type UsageByModel } from './aiChat';
import { nowBrazil } from './clock';
import { blockEleven, blockMsFor, elevenBlocked, elevenCacheKey, ElevenError, elevenSynthQueued, ELEVEN_MODEL, roleOf, speedTagOf } from './eleven';
import { sendPush, tokensOf } from './push';

export { chatReaction, chatRelay, chatSeen, telegramSetup, telegramWebhook } from './telegram';
export { arenaTurn } from './arena';
export { dailyReport, quizNudge } from './report';

initializeApp();
const db = getFirestore();
const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');
const ELEVENLABS_API_KEY = defineSecret('ELEVENLABS_API_KEY');
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const REGION = 'southamerica-east1';
const EFFORTS = new Set<Effort>(['low', 'medium', 'high']);
const SCHEMA_MAX_CHARS = 20_000;
const TTS_MODELS = new Set(['gpt-4o-mini-tts']);
const TTS_MAX_CHARS = 300;
const CHAT_MAX_TOKENS = 6000;

type Payload = {
  kind?: 'chat' | 'tts';
  model?: string;
  input?: { system?: string; user?: string; maxTokens?: number } | string;
  temperature?: number;
  withUsage?: boolean;
  voice?: string;
  speed?: number;
  lang?: string;
  /** Papel da voz na dublagem: sabio, comerciante, narradora (o inglês é sempre en). */
  role?: string;
  /** JSON Schema da resposta (opcional): a IA devolve exatamente esse formato. */
  schema?: Record<string, unknown>;
  /** Quanto o modelo pensa (só nos que pensam): low, medium ou high. */
  effort?: string;
};

/** Conta os tokens. Uma falha do banco aqui não derruba a resposta da IA, que já foi paga. */
async function bumpTokens(usage: UsageByModel): Promise<void> {
  try {
    for (const [m, u] of Object.entries(usage)) if (u.in || u.out) await bumpUsage(m, 0, u.in, u.out);
  } catch (e) {
    console.error('aiUsage: falha ao contar tokens', usage, e);
  }
}

const TTS_INSTRUCTIONS =
  'fale devagar e com clareza, tom acolhedor, para uma criança de 10 anos aprendendo inglês, pausa curta entre as palavras';
const TTS_INSTRUCTIONS_PT =
  'Português do Brasil, conversa natural com um menino de 10 anos. Tom de professor paciente. Ritmo de fala normal, não arrastado e não de locutor.';
const TTS_VOICES = new Set(['nova', 'sage']);
const TTS_SPEED_DEFAULT = 0.9;
const TTS_SPEED_SLOW = 0.75;
const TTS_SPEED_TALK = 1.05;
const TTS_SPEEDS = new Set([TTS_SPEED_SLOW, TTS_SPEED_DEFAULT, TTS_SPEED_TALK]);

function ttsSpeedOf(n: unknown): number {
  const s = Number(n);
  return TTS_SPEEDS.has(s) ? s : TTS_SPEED_DEFAULT;
}

function ttsVoiceOf(v: unknown): 'nova' | 'sage' {
  return TTS_VOICES.has(String(v || '')) ? (v as 'nova' | 'sage') : 'nova';
}

function ttsLangOf(v: unknown): 'en' | 'pt' {
  return v === 'pt' ? 'pt' : 'en';
}

function ttsInstructionsOf(lang: 'en' | 'pt'): string {
  return lang === 'pt' ? TTS_INSTRUCTIONS_PT : TTS_INSTRUCTIONS;
}

function addDays(date: string, n: number): string {
  const t = Date.parse(`${date}T12:00:00.000-03:00`) + n * 86400000;
  return nowBrazil(t).date;
}

function reminderDue(item: {
  date: string;
  time?: string;
  remindMinutesBefore?: number;
  remindedAt?: string;
}, now: { date: string; hour: number; minute: number }): boolean {
  if (item.remindedAt) return false;
  const minutes = item.remindMinutesBefore ?? 0;
  if (!item.time) {
    const prev = addDays(item.date, -1);
    return now.date > prev || (now.date === prev && now.hour >= 19);
  }
  const [h, m] = item.time.split(':').map(Number);
  const eventMin = h * 60 + m - minutes;
  const dayShift = eventMin < 0 ? -1 : 0;
  const targetDate = addDays(item.date, dayShift);
  const targetMin = ((eventMin % (24 * 60)) + 24 * 60) % (24 * 60);
  const targetH = Math.floor(targetMin / 60);
  const targetM = targetMin % 60;
  if (now.date > targetDate) return true;
  if (now.date < targetDate) return false;
  return now.hour > targetH || (now.hour === targetH && now.minute >= targetM);
}

/** Só a família usa a IA paga: o pai (role admin) ou uma criança ligada a um pai (managedChildId). */
async function isFamilyMember(uid: string): Promise<boolean> {
  const me = (await db.doc(`users/${uid}`).get()).data();
  if (me?.role === 'admin') return true;
  const linked = await db.collection('users').where('managedChildId', '==', uid).limit(1).get();
  if (!linked.empty) return true;
  // A conta de teste não tem pai ligado, mas é da família
  return uid === 'DydxTQ0cGEbX46LLlQxxD123pQD3';
}

async function modulesOf(): Promise<{ aiGeneration: boolean; tts: boolean; ttsPremium: boolean }> {
  const snap = await db.doc('settings/modules').get();
  const data = snap.data() || {};
  return {
    aiGeneration: data.aiGeneration !== false,
    tts: data.tts !== false,
    ttsPremium: data.ttsPremium !== false,
  };
}

async function monthUsage(): Promise<Record<string, unknown>> {
  const month = nowBrazil().date.slice(0, 7);
  const snap = await db.doc(`aiUsage/${month}`).get();
  return (snap.data() as Record<string, unknown> | undefined) ?? {};
}

async function bumpUsage(model: string, calls: number, inputTokens = 0, outputTokens = 0, ttsChars = 0): Promise<void> {
  const month = nowBrazil().date.slice(0, 7);
  const ref = db.doc(`aiUsage/${month}`);
  await ref.set({
    calls: FieldValue.increment(calls),
    inputTokens: FieldValue.increment(inputTokens),
    outputTokens: FieldValue.increment(outputTokens),
    ttsChars: FieldValue.increment(ttsChars),
    // Mapa aninhado: no set() o ponto não vira caminho, e "byModel.x" ficava um campo solto que o painel não lia.
    byModel: { [model]: FieldValue.increment(calls) },
    tokensByModel: {
      [model]: {
        in: FieldValue.increment(inputTokens),
        out: FieldValue.increment(outputTokens),
      },
    },
  }, { merge: true });
}


/** Créditos da ElevenLabs à parte: o plano é pago adiantado e não entra no teto em dólar da OpenAI. */
async function bumpEleven(chars: number, credits: number): Promise<void> {
  const month = nowBrazil().date.slice(0, 7);
  await db.doc(`aiUsage/${month}`).set({
    elevenCalls: FieldValue.increment(1),
    elevenChars: FieldValue.increment(chars),
    elevenCredits: FieldValue.increment(credits),
  }, { merge: true });
}

async function saveTts(hash: string, text: string, buf: Buffer, provider: 'eleven' | 'openai'): Promise<string> {
  const file = getStorage().bucket().file(`english/tts/${hash}.mp3`);
  await file.save(buf, { contentType: 'audio/mpeg', metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
  const url = await getDownloadURL(file);
  await db.doc(`englishAudio/${hash}`).set({ text, url, provider, createdAt: new Date() }, { merge: true });
  return url;
}

// 300 s: os modelos que pensam (Opus, GPT-5.6) podem levar mais que o padrão de 60 s para escrever um lote.
export const openai = onCall({ region: REGION, timeoutSeconds: 300, secrets: [OPENAI_API_KEY, ELEVENLABS_API_KEY, ANTHROPIC_API_KEY] }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Entre na conta para usar a IA.');
  if (!(await isFamilyMember(request.auth.uid))) throw new HttpsError('permission-denied', 'A IA é só da família.');
  const body = (request.data || {}) as Payload;
  const kind = body.kind === 'tts' ? 'tts' : 'chat';
  const mods = await modulesOf();
  if (kind === 'chat' && !mods.aiGeneration) {
    throw new HttpsError('failed-precondition', 'A geração por IA está desligada no painel.');
  }
  if (kind === 'tts' && !mods.tts) {
    throw new HttpsError('failed-precondition', 'A voz da Mina está desligada no painel.');
  }
  if (kind === 'chat') {
    // Custo, não chamadas. Só recusa no caso alarmante. A voz confere o teto só quando gera na OpenAI.
    if (estimateMonthUsd(await monthUsage()) >= AI_MONTHLY_USD_CAP) {
      throw new HttpsError('resource-exhausted', `Teto mensal de IA: US$ ${AI_MONTHLY_USD_CAP}`);
    }
    const model = CHAT_MODELS[body.model || ''] ? (body.model as string) : 'gpt-4o-mini';
    const input = typeof body.input === 'string' ? { system: '', user: body.input, maxTokens: 800 } : (body.input || {});
    const maxTokens = Math.min(CHAT_MAX_TOKENS, Math.max(16, Math.floor(Number(input.maxTokens) || 800)));
    const schema = body.schema && typeof body.schema === 'object' && JSON.stringify(body.schema).length <= SCHEMA_MAX_CHARS ? body.schema : undefined;
    const effort = EFFORTS.has(body.effort as Effort) ? (body.effort as Effort) : undefined;
    await bumpUsage(model, 1);
    try {
      const r = await chat(
        { openai: OPENAI_API_KEY.value() || undefined, anthropic: ANTHROPIC_API_KEY.value() || undefined },
        { model, system: input.system || '', user: input.user || '', maxTokens, temperature: body.temperature, schema, effort },
      );
      await bumpTokens(r.usage);
      // A forma antiga de "usage" continua igual para quem já lê (soma de todos os modelos da chamada).
      const total = Object.values(r.usage).reduce((a, u) => ({ inputTokens: a.inputTokens + u.in, outputTokens: a.outputTokens + u.out }), { inputTokens: 0, outputTokens: 0 });
      return body.withUsage ? { json: r.json, usage: total, servedBy: r.servedBy } : { json: r.json };
    } catch (e) {
      if (e instanceof ChatError) {
        await bumpTokens(e.usage);
        const code = /ainda não foi configurada/.test(e.message) ? 'failed-precondition'
          : /demorou demais/.test(e.message) ? 'deadline-exceeded' : 'internal';
        throw new HttpsError(code, e.message);
      }
      throw new HttpsError('internal', e instanceof Error ? e.message.slice(0, 180) : 'Erro na IA');
    }
  }

  const key = OPENAI_API_KEY.value();
  if (!key) throw new HttpsError('failed-precondition', 'A chave da OpenAI ainda não foi configurada no servidor.');

  const text = typeof body.input === 'string' ? body.input : String((body.input as { user?: string } | undefined)?.user || '');
  if (!text.trim()) throw new HttpsError('invalid-argument', 'Texto vazio para a voz.');
  if (text.length > TTS_MAX_CHARS) throw new HttpsError('invalid-argument', `A voz aceita no máximo ${TTS_MAX_CHARS} caracteres.`);
  const ttsModel = TTS_MODELS.has(body.model || '') ? (body.model as string) : 'gpt-4o-mini-tts';
  const ttsSpeed = ttsSpeedOf(body.speed);
  const ttsVoice = ttsVoiceOf(body.voice);
  const ttsLang = ttsLangOf(body.lang);
  const ttsInstructions = ttsInstructionsOf(ttsLang);

  // 1. Dublagem (ElevenLabs). Qualquer falha cai na voz da OpenAI, sem erro para a criança.
  const elevenKey = ELEVENLABS_API_KEY.value();
  if (mods.ttsPremium && elevenKey && !elevenBlocked()) {
    const role = roleOf(body.role, ttsLang);
    const tag = speedTagOf(ttsSpeed);
    const hash = createHash('sha256').update(elevenCacheKey(role, tag, text)).digest('hex');
    const cached = (await db.doc(`englishAudio/${hash}`).get()).data();
    if (typeof cached?.url === 'string' && cached.url) return { url: cached.url, provider: 'eleven' };
    try {
      const { buf, credits } = await elevenSynthQueued(elevenKey, role, tag, text);
      await bumpEleven(text.length, credits);
      const url = await saveTts(hash, text, buf, 'eleven');
      return { url, provider: 'eleven' };
    } catch (e) {
      if (e instanceof ElevenError) {
        const ms = blockMsFor(e.status, e.detail);
        if (ms > 0) blockEleven(ms);
      }
      console.warn(`${ELEVEN_MODEL}: caiu na OpenAI`, e instanceof Error ? e.message : e);
    }
  }

  // 2. Voz da OpenAI: primeiro o que já está gravado, depois gera (com o teto em dólar).
  const hash = createHash('sha256').update(`${ttsModel}|${ttsVoice}|${ttsSpeed}|${ttsInstructions}|${text}`).digest('hex');
  const old = (await db.doc(`englishAudio/${hash}`).get()).data();
  if (typeof old?.url === 'string' && old.url) return { url: old.url, provider: 'openai' };
  if (estimateMonthUsd(await monthUsage()) >= AI_MONTHLY_USD_CAP) {
    throw new HttpsError('resource-exhausted', 'Teto mensal de IA: US$ 50');
  }
  await bumpUsage(ttsModel, 1, 0, 0, text.length);
  const speech = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: ttsModel,
      voice: ttsVoice,
      speed: ttsSpeed,
      instructions: ttsInstructions,
      input: text,
      response_format: 'mp3',
    }),
  });
  if (!speech.ok) {
    const detail = await speech.text().catch(() => '');
    throw new HttpsError('internal', `OpenAI TTS ${speech.status}: ${detail.slice(0, 180)}`);
  }
  const url = await saveTts(hash, text, Buffer.from(await speech.arrayBuffer()), 'openai');
  return { url, provider: 'openai' };
});

export const agendaReminders = onSchedule({ region: REGION, schedule: 'every 5 minutes', timeZone: 'America/Sao_Paulo' }, async () => {
  const now = nowBrazil();
  const today = now.date;
  const tomorrow = addDays(today, 1);
  const [dated, weekly] = await Promise.all([
    db.collection('agenda').where('date', 'in', [today, tomorrow]).get(),
    db.collection('agenda').where('repeat', '==', 'weekly').limit(200).get(),
  ]);
  const seen = new Set<string>();
  const docs = [...dated.docs, ...weekly.docs].filter((d) => {
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return true;
  });
  const admins = await db.collection('users').where('role', '==', 'admin').get();
  const adminTokens: string[] = [];
  for (const a of admins.docs) adminTokens.push(...await tokensOf(a.id));

  for (const snap of docs) {
    const data = snap.data() as {
      userId?: string;
      title?: string;
      kind?: string;
      date: string;
      time?: string;
      remindMinutesBefore?: number;
      remindedAt?: string;
      remindedFor?: string;
      repeat?: string;
    };
    const occDate = data.repeat === 'weekly'
      ? (() => {
          let cursor = data.date;
          while (cursor < today) cursor = addDays(cursor, 7);
          return cursor;
        })()
      : data.date;
    const item = {
      date: occDate,
      time: data.time,
      remindMinutesBefore: data.remindMinutesBefore,
      remindedAt: data.remindedFor === occDate ? data.remindedAt : undefined,
    };
    if (!reminderDue(item, now)) continue;
    const title = String(data.title || 'Compromisso');
    const when = data.time ? `${occDate === tomorrow ? 'Amanhã' : 'Hoje'} ${data.time}` : (occDate === tomorrow ? 'Amanhã' : 'Hoje');
    const body = `${when}: ${title}. Já revisou?`;
    const childTokens = data.userId ? await tokensOf(data.userId) : [];
    await sendPush(childTokens, 'Agenda da Vila', body);
    if (data.kind === 'prova' || data.kind === 'compromisso') {
      await sendPush(adminTokens, 'Agenda da Vila', body);
    }
    await snap.ref.update({
      remindedAt: `${now.date}T${String(now.hour).padStart(2, '0')}:${String(now.minute).padStart(2, '0')}`,
      remindedFor: occDate,
    });
  }
});

function ymdAdd(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + n));
  const p = (x: number) => String(x).padStart(2, '0');
  return `${utc.getUTCFullYear()}-${p(utc.getUTCMonth() + 1)}-${p(utc.getUTCDate())}`;
}

function ymdWeekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 15, 0, 0)).getUTCDay();
}

function cleanRec(data: { [key: string]: unknown }): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/** Uma instância por recorrência e dia: `{id}_{AAAA-MM-DD}`. Igual a instanceId no cliente. */
async function runAssignmentDay(date: string): Promise<{ created: string[]; expired: string[] }> {
  const created: string[] = [];
  const expired: string[] = [];
  const weekday = ymdWeekday(date);
  const recs = await db.collection('assignmentRecurrences').where('active', '==', true).get();
  for (const rec of recs.docs) {
    const data = rec.data();
    const weekdays = Array.isArray(data.weekdays) ? data.weekdays.map((n: unknown) => Number(n)) : [];
    if (!weekdays.includes(weekday)) continue;
    const userId = String(data.userId || '');
    const title = String(data.title || '').trim();
    if (!userId || !title) continue;
    const id = `${rec.id}_${date}`;
    const ref = db.collection('assignments').doc(id);
    const existing = await ref.get();
    if (existing.exists) continue;
    const dueAfter = Math.max(0, Math.floor(Number(data.dueAfterDays) || 0));
    const dueOn = ymdAdd(date, dueAfter);
    const body = cleanRec({
      userId,
      kind: 'paid',
      templateId: data.templateId,
      specialty: data.specialty,
      title,
      story: data.story,
      deliverable: data.deliverable,
      criteria: data.criteria,
      proof: data.proof,
      size: data.size,
      reward: data.reward,
      competencies: Array.isArray(data.competencies) ? data.competencies : [],
      adult: data.adult === true ? true : undefined,
      status: 'available',
      availableOn: date,
      dueOn,
      dueAt: new Date(`${ymdAdd(dueOn, 1)}T00:00:00.000-03:00`),
      recurrenceId: rec.id,
      periodKey: date,
      createdBy: 'system',
      submissions: [],
      reviews: [],
      drops: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    try {
      await ref.create(body);
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === '6' || code === 'already-exists' || code.includes('ALREADY_EXISTS')) continue;
      throw err;
    }
    const text = `Encomenda nova na Casa: ${title}`.slice(0, 90);
    const until = typeof dueOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueOn) ? dueOn : ymdAdd(date, 2);
    await db.collection('notices').doc(`asg_${id}_new`).set({
      userId,
      type: 'recado',
      text,
      when: date,
      until,
      ackAt: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    created.push(id);
  }

  const open = await db.collection('assignments').where('status', 'in', ['available', 'accepted', 'needs_changes']).get();
  for (const item of open.docs) {
    const dueOn = item.data().dueOn;
    if (typeof dueOn !== 'string' || dueOn >= date) continue;
    const userId = String(item.data().userId || '');
    await item.ref.update({ status: 'expired', updatedAt: FieldValue.serverTimestamp() });
    if (userId) {
      const board = db.collection('assignmentBoards').doc(userId);
      const snap = await board.get();
      if (snap.exists) {
        await board.update({
          active: FieldValue.arrayRemove(item.id),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
    expired.push(item.id);
  }
  return { created, expired };
}

export const assignmentRecurrences = onSchedule(
  { region: REGION, schedule: '5 0 * * *', timeZone: 'America/Sao_Paulo' },
  async () => {
    await runAssignmentDay(nowBrazil().date);
  },
);

export const generateAssignmentsNow = onCall({ region: REGION }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Entre como o pai.');
  const user = await db.doc(`users/${request.auth.uid}`).get();
  if (user.data()?.role !== 'admin') throw new HttpsError('permission-denied', 'Só o pai gera encomendas.');
  const today = nowBrazil().date;
  const raw = request.data as { date?: string } | undefined;
  if (raw?.date && raw.date !== today) {
    throw new HttpsError('invalid-argument', 'Só gera a encomenda de hoje.');
  }
  return runAssignmentDay(today);
});
