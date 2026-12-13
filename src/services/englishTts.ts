// ========================================
// Arena de Inglês: voz das frases (seção 4.7)
// Chave = sha256("gpt-4o-mini-tts|nova|velocidade|instructions|texto normalizado");
// índice em englishAudio/{hash} com a URL do mp3 em english/tts/{hash}.mp3 (Storage).
// Sem cache: gera na OpenAI, sobe o mp3 e grava o índice. Sem fala do
// navegador. Sem URL, silêncio.
// Dublagem (08/12/2026): primeiro a voz da ElevenLabs, chave "el1|papel|ritmo|texto"
// (a mesma de functions/src/eleven.ts). Se ainda não existe, toca o mp3 antigo na hora e
// pede a versão nova em segundo plano: o áudio antigo vira dublagem quando volta a tocar.
// ========================================

import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { functions, db } from '../config/firebase';
import { DEFAULT_MODULES } from '../config/village';
import { getSettings } from './settingsService';
import type { ModuleSettings } from '../types/village';
import { playbackCounts, type PlaybackReason } from './english/playback';
import { ELEVEN_PROFILE, elevenKey, roleOf, speedTagOf, type VoiceRole } from './english/ttsKey';

const TTS_MODEL = 'gpt-4o-mini-tts';
const TTS_VOICE = 'nova';
const TTS_VOICE_SAGE = 'sage';
/** Mesmo texto da função (`functions/src/index.ts`). O hash inclui isto. */
export const TTS_INSTRUCTIONS =
  'fale devagar e com clareza, tom acolhedor, para uma criança de 10 anos aprendendo inglês, pausa curta entre as palavras';
/** Mesmo texto da função para a voz sage (prova do dia). */
export const TTS_INSTRUCTIONS_PT =
  'Português do Brasil, conversa natural com um menino de 10 anos. Tom de professor paciente. Ritmo de fala normal, não arrastado e não de locutor.';
export const TTS_SPEED = 0.9;
export const TTS_SPEED_SLOW = 0.75;
export const TTS_SPEED_TALK = 1.05;

export type PlayTextOpts = { speed?: number; voice?: 'nova' | 'sage'; lang?: 'en' | 'pt'; role?: VoiceRole };
export { ELEVEN_PROFILE, elevenKey, roleOf, speedTagOf, type VoiceRole };
/** Nenhuma reprodução segura a tela por mais que isso */
const PLAY_GUARD_MS = 60_000;
/** Pré-busca: quantas gerações ao mesmo tempo */
// O plano da ElevenLabs aceita 3 pedidos ao mesmo tempo; 2 deixa folga para a fala que a criança pediu agora.
const PREFETCH_CONCURRENCY = 2;
/** Quanto esperar a dublagem nova quando só existe o mp3 antigo da OpenAI (voz de robô). */
const UPGRADE_WAIT_MS = 7000;

const hasSubtle = (): boolean => typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined';
const hasSpeech = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** URL (ou null) por hash; a promessa é compartilhada entre quem pedir o mesmo texto */
const urlCache = new Map<string, Promise<string | null>>();
const audioCache = new Map<string, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;
let currentSettle: (() => void) | null = null;
/** Sobe a cada fala pedida e a cada parada: a fala que ainda buscava o mp3 e ficou para trás não toca mais. */
let turn = 0;

/** Espaços únicos e aspas retas: o mesmo texto com formatação diferente vira o mesmo áudio */
function normalizeText(text: string | null | undefined): string {
  return String(text ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
}

async function sha256Hex(s: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const clampSpeed = (n: number | undefined): number => {
  if (n === TTS_SPEED_SLOW) return TTS_SPEED_SLOW;
  if (n === TTS_SPEED_TALK) return TTS_SPEED_TALK;
  return TTS_SPEED;
};
const clampVoice = (v: PlayTextOpts['voice']): 'nova' | 'sage' => (v === TTS_VOICE_SAGE ? TTS_VOICE_SAGE : TTS_VOICE);
const clampLang = (l: PlayTextOpts['lang']): 'en' | 'pt' => (l === 'pt' ? 'pt' : 'en');
const instructionsOf = (lang: 'en' | 'pt'): string => (lang === 'pt' ? TTS_INSTRUCTIONS_PT : TTS_INSTRUCTIONS);

const cacheKey = (normalized: string, speed: number, voice: 'nova' | 'sage', lang: 'en' | 'pt'): string =>
  `${TTS_MODEL}|${voice}|${speed}|${instructionsOf(lang)}|${normalized}`;

const memKey = (normalized: string, speed: number, voice: 'nova' | 'sage', lang: 'en' | 'pt', role: VoiceRole = roleOf(undefined, lang)): string =>
  `${lang}|${voice}|${speed}|${role}|${normalized}`;

/** Pedidos de troca para a dublagem já feitos nesta sessão (um por texto). */
const upgraded = new Set<string>();

async function urlAt(hash: string): Promise<string | null> {
  const snap = await getDoc(doc(db, 'englishAudio', hash));
  const url = snap.exists() ? snap.data().url : null;
  return typeof url === 'string' && url ? url : null;
}

/** Lê o índice; sem entrada, gera, sobe e grava. Devolve null quando não dá para ter o mp3. */
async function resolveUrl(hash: string, normalized: string, speed: number, voice: 'nova' | 'sage', lang: 'en' | 'pt', role: VoiceRole): Promise<string | null> {
  const modules = await getSettings('modules', DEFAULT_MODULES as unknown as Record<string, unknown>) as unknown as ModuleSettings;
  const premium = modules.ttsPremium !== false;
  const call = () => httpsCallable(functions, 'openai')({ kind: 'tts', voice, lang, role, input: normalized, model: TTS_MODEL, speed });
  if (premium) {
    const dubbed = await urlAt(await sha256Hex(elevenKey(role, speed, normalized)));
    if (dubbed) return dubbed;
  }
  const old = await urlAt(hash);
  if (old) {
    const up = memKey(normalized, speed, voice, lang, role);
    if (premium && modules.tts !== false && !upgraded.has(up)) {
      upgraded.add(up);
      // Espera a dublagem (até UPGRADE_WAIT_MS) em vez de tocar a voz antiga e só trocar na próxima vez.
      const fresh = await Promise.race([
        call()
          .then((r) => {
            const d = r.data as { url?: string; provider?: string };
            return d.provider === 'eleven' && typeof d.url === 'string' && d.url ? d.url : null;
          })
          .catch(() => null),
        new Promise<null>((res) => setTimeout(() => res(null), UPGRADE_WAIT_MS)),
      ]);
      if (fresh) return fresh;
    }
    return old;
  }
  if (modules.tts === false) return null;
  const result = await call();
  const data = result.data as { url?: string };
  return typeof data.url === 'string' && data.url ? data.url : null;
}

export function audioUrlFor(text: string, opts?: PlayTextOpts): Promise<string | null> {
  const normalized = normalizeText(text);
  const speed = clampSpeed(opts?.speed);
  const voice = clampVoice(opts?.voice);
  const lang = clampLang(opts?.lang);
  const role = roleOf(opts?.role, lang);
  if (!normalized || !hasSubtle()) return Promise.resolve(null);
  const key = memKey(normalized, speed, voice, lang, role);
  const existing = urlCache.get(key);
  if (existing) return existing;
  const task = (async () => {
    const hash = await sha256Hex(cacheKey(normalized, speed, voice, lang));
    return resolveUrl(hash, normalized, speed, voice, lang, role);
  })();
  const guarded = task.catch((error: unknown) => {
    console.warn('englishTts: sem áudio para o texto', error);
    urlCache.delete(key);
    return null;
  });
  urlCache.set(key, guarded);
  return guarded;
}

function audioFor(url: string): HTMLAudioElement {
  let el = audioCache.get(url);
  if (!el) {
    // Sem crossOrigin: a URL do Storage toca direto e não precisa de CORS
    el = new Audio(url);
    el.preload = 'auto';
    audioCache.set(url, el);
  }
  return el;
}

/** Para o áudio atual e a fala do navegador */
export function stopAudio(): void {
  turn += 1;
  if (current) {
    current.pause();
    current.currentTime = 0;
    current = null;
  }
  const settle = currentSettle;
  currentSettle = null;
  settle?.();
  if (hasSpeech()) window.speechSynthesis.cancel();
}

function playUrl(url: string): Promise<boolean> {
  const el = audioFor(url);
  return new Promise<boolean>((resolve) => {
    let settled = false;
    let guard = 0;
    const detach = () => {
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
    };
    const finish = (reason: PlaybackReason) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      detach();
      if (current === el) current = null;
      if (currentSettle === onStop) currentSettle = null;
      resolve(playbackCounts(reason));
    };
    const onStop = () => finish('stopped');
    const onEnded = () => finish('ended');
    const onError = () => finish('error');
    guard = window.setTimeout(() => finish('timeout'), PLAY_GUARD_MS);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);
    currentSettle = onStop;
    current = el;
    el.currentTime = 0;
    el.play().catch(onError);
  });
}

/** Toca o mp3 da voz nova. Sem URL, silêncio. Nunca rejeita. false = não saiu, foi cortado ou estourou o tempo. */
export async function playText(text: string, opts?: PlayTextOpts): Promise<boolean> {
  stopAudio();
  const mine = turn;
  const normalized = normalizeText(text);
  if (!normalized) return true;
  const speed = clampSpeed(opts?.speed);
  const voice = clampVoice(opts?.voice);
  const lang = clampLang(opts?.lang);
  const role = roleOf(opts?.role, lang);
  let url = await audioUrlFor(normalized, opts);
  // a segunda busca pode gerar um áudio pago: só vale se esta fala ainda é a da vez
  if (!url && mine === turn) {
    urlCache.delete(memKey(normalized, speed, voice, lang, role));
    url = await audioUrlFor(normalized, opts);
  }
  // outra fala (ou uma parada) chegou enquanto este mp3 era buscado: esta não toca por cima
  if (!url || mine !== turn) return false;
  return playUrl(url);
}

// ---------- Pré-busca ----------

const prefetchQueue: { text: string; speed: number; voice: 'nova' | 'sage'; lang: 'en' | 'pt'; role: VoiceRole }[] = [];
const queued = new Set<string>();
let prefetchRunning = 0;

function pumpPrefetch(): void {
  while (prefetchRunning < PREFETCH_CONCURRENCY && prefetchQueue.length > 0) {
    const job = prefetchQueue.shift();
    if (!job) break;
    prefetchRunning++;
    void audioUrlFor(job.text, { speed: job.speed, voice: job.voice, lang: job.lang, role: job.role }).finally(() => {
      prefetchRunning--;
      queued.delete(memKey(job.text, job.speed, job.voice, job.lang, job.role));
      pumpPrefetch();
    });
  }
}

export function prefetchAudio(texts: string[], opts?: PlayTextOpts): void {
  const speed = clampSpeed(opts?.speed);
  const voice = clampVoice(opts?.voice);
  const lang = clampLang(opts?.lang);
  const role = roleOf(opts?.role, lang);
  for (const raw of texts) {
    const text = normalizeText(raw);
    const key = memKey(text, speed, voice, lang, role);
    if (!text || queued.has(key) || urlCache.has(key)) continue;
    queued.add(key);
    prefetchQueue.push({ text, speed, voice, lang, role });
  }
  pumpPrefetch();
}
