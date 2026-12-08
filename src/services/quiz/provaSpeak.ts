import { playText, prefetchAudio, stopAudio, TTS_SPEED_TALK } from '../englishTts';
import { lessonSpeakText, speakChunks, speakVerdict } from './provaRules';

/** Português falado: voz da Mina, ritmo de conversa. Prova, Recado e Comerciante. */
export const PT_TALK = { lang: 'pt' as const, speed: TTS_SPEED_TALK, voice: 'nova' as const };
/** Dublagem: cada personagem com a sua voz (functions/src/eleven.ts). */
export const PT_SABIO = { ...PT_TALK, role: 'sabio' as const };
export const PT_COMERCIANTE = { ...PT_TALK, role: 'comerciante' as const };
/** Voz C do teste cego (Carla). Narra a ideia do dia (pedido do pai, 08/12/2026). */
export const PT_NARRADORA = { ...PT_TALK, role: 'narradora' as const };

/** Vereditos e conversa da prova: o Sábio. A ideia do dia é narrada pela narradora. */
const PROVA_VOICE = PT_SABIO;
const LESSON_VOICE = PT_NARRADORA;

export { stopAudio as stopProvaVoice };

export function prefetchVerdicts(explanation: string): void {
  const line = speakVerdict(explanation);
  if (!line) return;
  prefetchAudio([line], PROVA_VOICE);
}

export function prefetchLesson(theme: { title?: string; lesson?: string; whyItMatters?: string; curiosity?: string }): void {
  const parts = speakChunks(lessonSpeakText(theme));
  if (parts.length === 0) return;
  prefetchAudio(parts, LESSON_VOICE);
}

export async function speakProvaVerdict(explanation: string, soundOn: boolean): Promise<void> {
  if (!soundOn) return;
  const line = speakVerdict(explanation);
  if (!line) return;
  await playText(line, PROVA_VOICE);
}

/** Narra a ideia do dia inteira, fatia a fatia. Para se `stopped` virar true. */
export async function speakProvaLesson(
  theme: { title?: string; lesson?: string; whyItMatters?: string; curiosity?: string },
  soundOn: boolean,
  stopped?: () => boolean,
): Promise<void> {
  if (!soundOn) return;
  for (const part of speakChunks(lessonSpeakText(theme))) {
    if (stopped?.()) return;
    await playText(part, LESSON_VOICE);
  }
}
