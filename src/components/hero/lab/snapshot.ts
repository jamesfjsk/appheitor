// A foto da lupa: a tela como ele estava vendo, sem a própria lupa, pequena o bastante para guardar.
import { getAppVersion } from '../../../services/observability';
import type { CaseWhere } from '../../../services/village/cases';

const errors: string[] = [];
let listening = false;
/** Guarda os últimos erros do jogo para ajudar quem for consertar. */
export function watchErrors(): void {
  if (listening) return;
  listening = true;
  const keep = (m: unknown): void => { errors.push(String(m instanceof Error ? m.message : m).slice(0, 160)); if (errors.length > 3) errors.shift(); };
  window.addEventListener('error', (e) => keep(e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => keep(e.reason));
}

/** Do lugar mais específico para o mais geral. */
const PLACES: Array<[string, string]> = [
  ['.tn', 'O Túnel'],
  ['.lb-room', 'Laboratório'],
  ['.ar-scene', 'Arena'],
  ['[data-testid^="quiz"]', 'Prova do Dia'],
];

export function placeNow(): string {
  for (const [sel, name] of PLACES) if (document.querySelector(sel)) return name;
  const heads = [...document.querySelectorAll<HTMLElement>('.mn-wood-head .mc-title, .mn-wood-head h2, [role="dialog"] h2')].filter((h) => h.offsetParent);
  const t = heads[heads.length - 1]?.innerText.trim().split('\n')[0];
  return t && t.length <= 28 ? t : 'Vila';
}

export function whereNow(x: number, y: number, place: string): CaseWhere {
  return {
    place, x: Math.round((x / innerWidth) * 1000) / 1000, y: Math.round((y / innerHeight) * 1000) / 1000,
    version: getAppVersion(), screen: `${innerWidth}x${innerHeight}`, ...(errors.length ? { errors: [...errors] } : {}),
  };
}

/** No máximo 4 segundos: se a tela for pesada demais, o caso segue sem foto. */
export async function takeShot(): Promise<Blob | null> {
  try {
    const { domToCanvas } = await import('modern-screenshot');
    const shot = domToCanvas(document.body, {
      width: innerWidth, height: innerHeight, scale: Math.min(1, 1100 / innerWidth), backgroundColor: '#1a0e05', timeout: 4000,
      filter: (n) => !(n instanceof Element && (n.classList.contains('lb-lupa-raiz') || n.matches('[data-testid^="test-bench"]'))),
    });
    const c = await Promise.race([shot, new Promise<null>((ok) => { setTimeout(() => ok(null), 4000); })]);
    return c ? await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.82); }) : null;
  } catch (e) {
    console.warn('lupa: foto', e);
    return null;
  }
}
