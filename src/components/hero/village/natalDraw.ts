// Natal na Vila: luzes da noite, neve caindo e a árvore que acende com as missões.
import { ARVORE, ARVORE_ENFEITES, type ArvoreEnfeite } from '../../../config/natal';
import { sfxTone, withSfx } from '../../../services/village/uiSfx';
import { paintGlow } from './drawAmbient';

export type NatalLayer = {
  /** só a silhueta, sem sombra: tapa as luzes de quem está atrás */
  corpo?: (c: CanvasRenderingContext2D) => void;
  luz?: (c: CanvasRenderingContext2D, a: number, b: number) => void;
};

/** Dois grupos de lâmpadas que se alternam devagar, como pisca-pisca de verdade. */
export function piscaPisca(elapsed: number, reduced: boolean): [number, number] {
  if (reduced) return [1, 1];
  const k = Math.max(-1, Math.min(1, Math.sin(elapsed * 2.1) * 2.4));
  return [0.68 + 0.32 * k, 0.68 - 0.32 * k];
}

/** Folha de luzes: três quadros empilhados (pisca A, pisca B, janelas e fogo). */
export function drawLuz(c: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number, w: number, h: number, a: number, b: number, rows = 3): void {
  const sh = sheet.naturalHeight / rows;
  [a, b, 1].slice(0, rows).forEach((alpha, i) => {
    c.globalAlpha = alpha;
    c.drawImage(sheet, 0, sh * i, sheet.naturalWidth, sh, x, y, w, h);
  });
  c.globalAlpha = 1;
}

let luzCanvas: HTMLCanvasElement | null = null;

/** Acende tudo por cima do escuro da noite, respeitando quem passa na frente. */
export function paintNatalLuzes(
  ctx: CanvasRenderingContext2D,
  layers: NatalLayer[],
  fundo: HTMLImageElement | null,
  W: number,
  H: number,
  elapsed: number,
  reduced: boolean,
): void {
  const { width, height } = ctx.canvas;
  if (!luzCanvas) luzCanvas = document.createElement('canvas');
  if (luzCanvas.width !== width || luzCanvas.height !== height) {
    luzCanvas.width = width;
    luzCanvas.height = height;
  }
  const e = luzCanvas.getContext('2d');
  if (!e) return;
  e.setTransform(1, 0, 0, 1, 0, 0);
  e.clearRect(0, 0, width, height);
  e.setTransform(ctx.getTransform());
  e.imageSmoothingEnabled = false;
  const [a, b] = piscaPisca(elapsed, reduced);
  if (fundo) drawLuz(e, fundo, 0, 0, W, H, a, b, 2);
  layers.forEach((layer) => {
    if (layer.corpo) {
      e.save();
      e.globalCompositeOperation = 'destination-out';
      layer.corpo(e);
      e.restore();
    }
    layer.luz?.(e, a, b);
  });
  ctx.drawImage(luzCanvas, 0, 0, width, height, 0, 0, W, H);
}

/** Neve leve: flocos de um ou dois pixels, cada um no seu ritmo. */
export function paintNeve(ctx: CanvasRenderingContext2D, W: number, H: number, elapsed: number, night: boolean, reduced: boolean): void {
  if (reduced) return;
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const perto = i % 3 === 0;
    const v = (perto ? 34 : 20) + (i % 7) * 2;
    const y = (elapsed * v + i * 97.3) % (H + 20) - 10;
    const x = (i * 211.7 + elapsed * (6 + (i % 4) * 2) + Math.sin(elapsed * 0.9 + i) * 9) % (W + 20) - 10;
    ctx.globalAlpha = perto ? 0.9 : 0.6;
    ctx.fillStyle = night ? '#c9d8ff' : '#ffffff';
    const s = perto ? 3 : 2;
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
  ctx.restore();
}

// ── Árvore das missões ────────────────────────────────────────────────────
export interface ArvoreState {
  /** dia a que o estado pertence */
  dia: string;
  acesos: number;
  /** quando o último enfeite acendeu */
  at: number;
  /** quando a criança tocou na árvore */
  toque: number;
}

const PASSO_MS = 300;
const chave = (dia: string) => `mm_arvore:${dia}`;

export function arvoreInicio(dia: string, alvo: number): ArvoreState {
  let visto = 0;
  try { visto = Number(localStorage.getItem(chave(dia)) || 0); } catch { /* sem armazenamento */ }
  return { dia, acesos: Math.max(0, Math.min(alvo, Number.isFinite(visto) ? visto : 0)), at: -1e9, toque: -1e9 };
}

/** Acende um por vez até o alvo. Devolve o enfeite que acabou de acender. */
export function arvorePasso(st: ArvoreState, alvo: number, now: number, pode: boolean, reduced: boolean): ArvoreEnfeite | null {
  if (st.acesos > alvo) { st.acesos = alvo; return null; }
  if (st.acesos === alvo || !pode) return null;
  if (reduced) st.acesos = alvo;
  else {
    // a estrela espera um pouco mais: é o fim da festa
    const espera = st.acesos === ARVORE_ENFEITES.length - 1 ? PASSO_MS * 2.4 : PASSO_MS;
    if (now - st.at < espera) return null;
    st.acesos += 1;
  }
  st.at = now;
  try { localStorage.setItem(chave(st.dia), String(st.acesos)); } catch { /* sem armazenamento */ }
  return ARVORE_ENFEITES[st.acesos - 1] || null;
}

const X0 = ARVORE.x - ARVORE.w / 2;
const Y0 = ARVORE.y - ARVORE.h;

/** Enfeite de número i está aceso neste instante? No toque, o próximo a acender pisca e mostra o que falta. */
function ligado(st: ArvoreState, i: number, now: number, reduced: boolean): boolean {
  if (i < st.acesos) return true;
  const t = now - st.toque;
  return i === st.acesos && t < 1500 && (reduced || Math.floor(t / 190) % 2 === 0);
}

export function drawArvore(c: CanvasRenderingContext2D, base: HTMLImageElement, luz: HTMLImageElement | null, st: ArvoreState, now: number, reduced: boolean): void {
  c.drawImage(base, X0, Y0);
  if (luz) drawArvoreLuz(c, luz, st, now, reduced);
}

export function drawArvoreLuz(c: CanvasRenderingContext2D, luz: HTMLImageElement, st: ArvoreState, now: number, reduced: boolean): void {
  ARVORE_ENFEITES.forEach((e, i) => {
    if (ligado(st, i, now, reduced)) c.drawImage(luz, e.col * ARVORE.w, 0, ARVORE.w, ARVORE.h, X0, Y0, ARVORE.w, ARVORE.h);
  });
}

/** Brilho em volta do que está aceso e faíscas em quem acabou de acender. */
export function paintArvoreBrilho(c: CanvasRenderingContext2D, st: ArvoreState, now: number, night: boolean, reduced: boolean): void {
  const festa = !reduced && now - st.toque < 1200;
  ARVORE_ENFEITES.forEach((e, i) => {
    if (!ligado(st, i, now, reduced)) return;
    const onda = reduced ? 1 : 0.82 + 0.18 * Math.sin(now / (festa ? 90 : 620) + i * 1.9);
    const a = (night ? 0.5 : 0.26) * onda;
    if (e.luzes) e.luzes.forEach(([x, y]) => paintGlow(c, X0 + x, Y0 + y, e.r, e.rgb, a));
    else paintGlow(c, X0 + e.x, Y0 + e.y, e.r, e.rgb, i === ARVORE_ENFEITES.length - 1 ? a * 1.25 : a);
  });
  const novo = ARVORE_ENFEITES[st.acesos - 1];
  const t = (now - st.at) / 700;
  if (!novo || reduced || t < 0 || t > 1) return;
  const estrela = st.acesos === ARVORE_ENFEITES.length;
  const pontos: Array<[number, number]> = novo.luzes || [[novo.x, novo.y]];
  const raios = novo.luzes ? 4 : estrela ? 16 : 10;
  c.save();
  c.globalAlpha = 1 - t * t;
  pontos.forEach(([px, py]) => {
    for (let k = 0; k < raios; k++) {
      const ang = (k / raios) * Math.PI * 2 + px;
      const d = (estrela ? 58 : novo.luzes ? 12 : 24) * (1 - (1 - t) ** 2);
      c.fillStyle = k % 2 ? '#fff6cf' : `rgb(${novo.rgb.join(',')})`;
      const s = estrela && k % 2 ? 4 : 3;
      c.fillRect(Math.round(X0 + px + Math.cos(ang) * d - s / 2), Math.round(Y0 + py + Math.sin(ang) * d + t * 6 - s / 2), s, s);
    }
  });
  c.restore();
}

let audio: AudioContext | null = null;
const som = (): AudioContext | null => {
  try { audio ??= new AudioContext(); } catch { /* sem áudio */ }
  return audio;
};
const ESCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];
const sino = (c: AudioContext, f: number, t: number, v: number) => {
  sfxTone(c, f, t, 0.5, v, { lp: 5200, atk: 0.003 });
  sfxTone(c, f * 2.76, t, 0.16, v * 0.28, { lp: 7000, atk: 0.002 });
};

/** Um sininho por enfeite, subindo a escala; a estrela fecha com o acorde. */
export function somEnfeite(on: boolean, n: number): void {
  withSfx(som(), on, (c, t) => {
    if (n >= ARVORE_ENFEITES.length) [523.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => sino(c, f, t + i * 0.075, 0.075));
    else sino(c, ESCALA[(n - 1) % ESCALA.length]!, t, 0.07);
  });
}
export function somArvore(on: boolean): void {
  // três toques de guizo
  withSfx(som(), on, (c, t) => [0, 0.15, 0.3].forEach((d) => sino(c, 1318.51, t + d, 0.05)));
}
