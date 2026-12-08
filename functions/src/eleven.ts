/**
 * Dublagem de verdade (ElevenLabs). Decisão do pai em 08/12/2026: plano Starter.
 *
 * Cada papel tem uma voz. A chave do cache é `ELEVEN_PROFILE|papel|ritmo|texto`, e o app
 * (src/services/englishTts.ts) monta a mesma: trocar uma voz exige subir ELEVEN_PROFILE,
 * senão o cache devolve a voz antiga. Sem crédito ou com erro, a função cai na voz da OpenAI.
 */

export const ELEVEN_PROFILE = 'el1';
/** Flash v2.5: na conta Starter sai 0,2 crédito por caractere (medido em 08/12, cabeçalho character-cost). */
export const ELEVEN_MODEL = 'eleven_flash_v2_5';
/** Multilingual v2: 0,4 crédito por caractere, mais natural. Só o Sábio (escolha do teste cego, 08/12). */
export const ELEVEN_MODEL_HQ = 'eleven_multilingual_v2';

export type VoiceRole = 'sabio' | 'comerciante' | 'narradora' | 'en';
export const VOICE_ROLES: readonly VoiceRole[] = ['sabio', 'comerciante', 'narradora', 'en'];

/** Teste cego do pai e do Heitor (08/12/2026): Sábio A, narração C, inglês A. Comerciante ainda provisório. */
export const ELEVEN_VOICES: Record<VoiceRole, string> = {
  sabio: 'YNOujSUmHtgN6anjqXPf', // Victor Power: sábio, grave e calmo (pt-BR)
  comerciante: 'czvzJwIVS2asEKnthV40', // Daniel: conversa, confiante (pt-BR), provisório
  narradora: 'oJebhZNaPllxk6W0LSBA', // Carla: narradora de histórias infantis (pt-BR)
  en: 'XrExE9yKIg1WjnnlVkGX', // Matilda: inglês americano, educativo
};

export function modelOf(role: VoiceRole): string {
  return role === 'sabio' ? ELEVEN_MODEL_HQ : ELEVEN_MODEL;
}

export type SpeedTag = 'slow' | 'base' | 'talk';

/** Os três ritmos do app viram etiqueta: a ElevenLabs fala no ritmo certo, sem esticar o áudio depois. */
export function speedTagOf(speed: number): SpeedTag {
  if (speed === 0.75) return 'slow';
  if (speed === 1.05) return 'talk';
  return 'base';
}

/** Velocidade nativa da ElevenLabs (0,7 a 1,2). */
export function elevenSpeedOf(tag: SpeedTag, role: VoiceRole): number {
  if (tag === 'slow') return 0.8;
  if (role === 'en' && tag === 'base') return 0.95;
  return 1;
}

export function roleOf(raw: unknown, lang: 'en' | 'pt'): VoiceRole {
  if (lang === 'en') return 'en';
  const r = String(raw || '');
  if (r === 'sabio' || r === 'comerciante' || r === 'narradora') return r;
  return 'narradora';
}

export function elevenCacheKey(role: VoiceRole, tag: SpeedTag, text: string): string {
  return `${ELEVEN_PROFILE}|${role}|${tag}|${text}`;
}

/** Sem crédito, a função para de tentar por um tempo (por instância) e usa a OpenAI. */
let blockedUntil = 0;
export function elevenBlocked(now = Date.now()): boolean {
  return now < blockedUntil;
}
export function blockEleven(ms: number, now = Date.now()): void {
  blockedUntil = Math.max(blockedUntil, now + ms);
}

export class ElevenError extends Error {
  constructor(public status: number, public detail: string) {
    super(`ElevenLabs ${status}: ${detail.slice(0, 180)}`);
  }
}

/** "Ocupado" (mais de 3 pedidos ao mesmo tempo no plano): espera e tenta de novo, sem parar a dublagem. */
export function isBusy(status: number, detail: string): boolean {
  return status === 429 && /concurrent/i.test(detail);
}

/** Quanto tempo parar depois de um erro: sem crédito, 30 min; limite de ritmo, 1 min; ocupado ou outro, nada. */
export function blockMsFor(status: number, detail: string): number {
  if (isBusy(status, detail)) return 0;
  if (/quota_exceeded|insufficient|credits?/i.test(detail)) return 30 * 60_000;
  if (status === 429) return 60_000;
  if (status === 401 && /invalid_api_key|unauthorized/i.test(detail)) return 30 * 60_000;
  return 0;
}

// No máximo 2 pedidos à ElevenLabs por vez nesta instância (o plano aceita 3).
const ELEVEN_SLOTS = 2;
let elevenActive = 0;
const elevenWaiting: (() => void)[] = [];
async function takeSlot(): Promise<void> {
  if (elevenActive < ELEVEN_SLOTS) { elevenActive++; return; }
  await new Promise<void>((res) => elevenWaiting.push(res));
  elevenActive++;
}
function freeSlot(): void {
  elevenActive--;
  elevenWaiting.shift()?.();
}

/** Igual a elevenSynth, mas na fila e com até 4 tentativas quando a ElevenLabs diz "ocupado". */
export async function elevenSynthQueued(
  apiKey: string,
  role: VoiceRole,
  tag: SpeedTag,
  text: string,
): Promise<{ buf: Buffer; credits: number }> {
  for (let attempt = 0; ; attempt++) {
    await takeSlot();
    try {
      return await elevenSynth(apiKey, role, tag, text);
    } catch (e) {
      if (!(e instanceof ElevenError) || !isBusy(e.status, e.detail) || attempt >= 3) throw e;
    } finally {
      freeSlot();
    }
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1) + Math.floor(Math.random() * 400)));
  }
}

export async function elevenSynth(
  apiKey: string,
  role: VoiceRole,
  tag: SpeedTag,
  text: string,
): Promise<{ buf: Buffer; credits: number }> {
  const voice = ELEVEN_VOICES[role];
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json; charset=utf-8', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text,
      model_id: modelOf(role),
      // language_code só vale nos modelos v2.5; o Multilingual v2 detecta a língua sozinho.
      ...(modelOf(role) === ELEVEN_MODEL ? { language_code: role === 'en' ? 'en' : 'pt' } : {}),
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: elevenSpeedOf(tag, role) },
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new ElevenError(res.status, detail);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const credits = Number(res.headers.get('character-cost')) || Math.ceil(text.length * (modelOf(role) === ELEVEN_MODEL ? 0.2 : 0.4));
  return { buf, credits };
}
