// Andar livre na Fazenda (pai, 17/12/2026): onde o herói pode pisar e o caminho até um ponto.
// Grade de 8 px do mundo; prédios, lago, cercas e a terra dos canteiros são parede. Puro: sem React.
import type { Pt } from './farmLayout';

export interface Rect { x0: number; y0: number; x1: number; y1: number }

export const CELL = 8;

export interface WalkMap {
  cols: number;
  rows: number;
  /** 1 = dá para pisar. */
  free: Uint8Array;
}

/**
 * Monta a grade: livre é o que está dentro de alguma área de chão e fora de todo obstáculo.
 * Os obstáculos crescem `pad` px (o corpo do herói não encosta na parede).
 */
export function buildWalkMap(w: number, h: number, floors: Rect[], walls: Rect[], pad = 8): WalkMap {
  const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
  const free = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
      const inFloor = floors.some((f) => x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1);
      const hit = walls.some((b) => x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad / 2 && y <= b.y1 + pad / 2);
      free[r * cols + c] = inFloor && !hit ? 1 : 0;
    }
  }
  return { cols, rows, free };
}

/** Só o chão ligado a este ponto continua livre: bolsões sem saída (atrás do poço, por exemplo) viram parede. */
export function keepReachable(m: WalkMap, from: Pt): WalkMap {
  const [c0, r0] = cellOf(m, from);
  const seen = new Uint8Array(m.free.length);
  const stack = [r0 * m.cols + c0];
  if (!m.free[stack[0]!]) return m;
  seen[stack[0]!] = 1;
  while (stack.length) {
    const k = stack.pop()!;
    const c = k % m.cols, r = (k - c) / m.cols;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= m.cols || nr >= m.rows) continue;
      const n = nr * m.cols + nc;
      if (m.free[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
    }
  }
  return { cols: m.cols, rows: m.rows, free: seen };
}

/** Fila de prioridade (heap) para o A*. */
class Heap {
  private k: number[] = [];
  private v: number[] = [];
  get size(): number { return this.k.length; }
  push(key: number, val: number): void {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (v[p]! <= v[i]!) break;
      [k[p], k[i]] = [k[i]!, k[p]!]; [v[p], v[i]] = [v[i]!, v[p]!];
      i = p;
    }
  }
  pop(): number {
    const k = this.k, v = this.v;
    const top = k[0]!;
    const lk = k.pop()!, lv = v.pop()!;
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const a = 2 * i + 1, b = a + 1;
        let m = i;
        if (a < k.length && v[a]! < v[m]!) m = a;
        if (b < k.length && v[b]! < v[m]!) m = b;
        if (m === i) break;
        [k[m], k[i]] = [k[i]!, k[m]!]; [v[m], v[i]] = [v[i]!, v[m]!];
        i = m;
      }
    }
    return top;
  }
}

const cellOf = (m: WalkMap, p: Pt): [number, number] => [
  Math.max(0, Math.min(m.cols - 1, Math.floor(p.x / CELL))),
  Math.max(0, Math.min(m.rows - 1, Math.floor(p.y / CELL))),
];
const isFree = (m: WalkMap, c: number, r: number): boolean => c >= 0 && r >= 0 && c < m.cols && r < m.rows && m.free[r * m.cols + c] === 1;
const centerOf = (c: number, r: number): Pt => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });

/** Dá para pisar neste ponto? */
export function walkable(m: WalkMap, p: Pt): boolean {
  if (p.x < 0 || p.y < 0) return false;
  const c = Math.floor(p.x / CELL), r = Math.floor(p.y / CELL);
  return isFree(m, c, r);
}

/** O ponto livre mais perto (tocou num prédio: ele vai até a porta mais próxima). */
export function nearestFree(m: WalkMap, p: Pt): Pt | null {
  const [c0, r0] = cellOf(m, p);
  if (isFree(m, c0, r0)) return p;
  for (let d = 1; d < Math.max(m.cols, m.rows); d++) {
    let best: Pt | null = null, bestD = Infinity;
    for (let dc = -d; dc <= d; dc++) {
      for (const dr of [-d, d]) {
        for (const [c, r] of [[c0 + dc, r0 + dr], [c0 + dr, r0 + dc]] as const) {
          if (!isFree(m, c, r)) continue;
          const q = centerOf(c, r), dd = Math.hypot(q.x - p.x, q.y - p.y);
          if (dd < bestD) { bestD = dd; best = q; }
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/** Linha reta livre entre dois pontos (amostra a cada meia célula). */
export function clearLine(m: WalkMap, a: Pt, b: Pt): boolean {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(d / (CELL / 2)));
  for (let k = 0; k <= n; k++) {
    if (!walkable(m, { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })) return false;
  }
  return true;
}

/**
 * Caminho de a até b (A* em 8 direções, sem cortar quina, depois esticado em retas).
 * Devolve os pontos a visitar, sem o ponto de partida; o último é b (ou o livre mais perto dele). Vazio se não há caminho.
 */
export function findPath(m: WalkMap, a: Pt, b: Pt): Pt[] {
  const goal = nearestFree(m, b);
  if (!goal) return [];
  const start = walkable(m, a) ? a : nearestFree(m, a) ?? a;
  if (clearLine(m, start, goal)) return start === a ? [goal] : [start, goal];
  const [sc, sr] = cellOf(m, start), [gc, gr] = cellOf(m, goal);
  const N = m.cols * m.rows;
  const g = new Float64Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const open = new Heap();
  const h = (c: number, r: number): number => {
    const dx = Math.abs(c - gc), dy = Math.abs(r - gr);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const s = sr * m.cols + sc, t = gr * m.cols + gc;
  g[s] = 0; open.push(s, h(sc, sr));
  while (open.size) {
    const cur = open.pop();
    if (cur === t) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cc = cur % m.cols, cr = (cur - cc) / m.cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = cc + dc, nr = cr + dr;
        if (!isFree(m, nc, nr)) continue;
        if (dc && dr && (!isFree(m, cc + dc, cr) || !isFree(m, cc, cr + dr))) continue; // não corta quina
        const n = nr * m.cols + nc;
        if (closed[n]) continue;
        const ng = g[cur]! + (dc && dr ? Math.SQRT2 : 1);
        if (ng < g[n]!) { g[n] = ng; from[n] = cur; open.push(n, ng + h(nc, nr)); }
      }
    }
  }
  if (from[t] === -1 && t !== s) return [];
  const cells: Pt[] = [];
  for (let k = t; k !== -1 && k !== s; k = from[k]!) cells.push(centerOf(k % m.cols, Math.floor(k / m.cols)));
  cells.reverse();
  cells[cells.length - 1] = goal;
  // estica: de cada ponto, pula para o mais longe que se vê em linha reta
  const out: Pt[] = start === a ? [] : [start];
  let at = start, k = 0;
  while (k < cells.length) {
    let far = k;
    for (let j = cells.length - 1; j > k; j--) if (clearLine(m, at, cells[j]!)) { far = j; break; }
    at = cells[far]!;
    out.push(at);
    k = far + 1;
  }
  return out;
}

/**
 * Um passo do teclado: anda (vx, vy) e, se bater, escorrega pela parede no eixo que dá.
 * Devolve o ponto novo (ou o mesmo, se não dá para ir).
 */
export function slide(m: WalkMap, p: Pt, vx: number, vy: number): Pt {
  const full = { x: p.x + vx, y: p.y + vy };
  if (walkable(m, full)) return full;
  const onlyX = { x: p.x + vx, y: p.y };
  if (vx && walkable(m, onlyX)) return onlyX;
  const onlyY = { x: p.x, y: p.y + vy };
  if (vy && walkable(m, onlyY)) return onlyY;
  return p;
}
