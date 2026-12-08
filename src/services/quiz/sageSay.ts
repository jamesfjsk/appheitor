/** A fala local quando a IA aceita e não manda frase. */

export const SAGE_LOCAL_OK = 'Li sua reflexão.';

/** null = JSON quebrado. Aceite sem `say` cai na fala local. */
export function parseSageSay(raw: unknown): { ok: boolean; say: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as { ok?: unknown; say?: unknown };
  if (typeof rec.ok !== 'boolean') return null;
  const say = typeof rec.say === 'string' ? rec.say.replace(/\s+/g, ' ').trim() : '';
  if (rec.ok && !say) return { ok: true, say: SAGE_LOCAL_OK };
  return { ok: rec.ok, say };
}

/** Corta em fim de frase: antes saía "Que outras ações humanas você acha que podem". */
export function clipSage(say: string, max = 160): string {
  const clean = say.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const stop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
  if (stop >= 30) return slice.slice(0, stop + 1).trim();
  const colon = slice.lastIndexOf(': ');
  if (colon >= 30) return `${slice.slice(0, colon).trim()}.`;
  const sp = slice.lastIndexOf(' ');
  return `${(sp > 40 ? slice.slice(0, sp) : slice).trim().replace(/[,;:]$/, '')}…`;
}
