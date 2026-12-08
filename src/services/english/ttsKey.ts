/** Chave da dublagem: igual à de functions/src/eleven.ts (teste em english/__tests__/ttsKey.test.ts). */

/** Quem fala. O inglês é sempre 'en'; em português, sem papel, fala a narradora. */
export type VoiceRole = 'sabio' | 'comerciante' | 'narradora' | 'en';
/** Igual a ELEVEN_PROFILE em functions/src/eleven.ts. Trocar voz lá = subir aqui também. */
export const ELEVEN_PROFILE = 'el1';
export function roleOf(raw: VoiceRole | undefined, lang: 'en' | 'pt'): VoiceRole {
  if (lang === 'en') return 'en';
  return raw === 'sabio' || raw === 'comerciante' ? raw : 'narradora';
}
export function speedTagOf(speed: number): 'slow' | 'base' | 'talk' {
  if (speed === 0.75) return 'slow';
  if (speed === 1.05) return 'talk';
  return 'base';
}
export const elevenKey = (role: VoiceRole, speed: number, normalized: string): string =>
  `${ELEVEN_PROFILE}|${role}|${speedTagOf(speed)}|${normalized}`;
