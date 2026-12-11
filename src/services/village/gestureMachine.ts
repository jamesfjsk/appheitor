// A máquina que aprende, em miniatura: ela compara o balanço de agora com os exemplos guardados e aposta no mais parecido.
// É a mesma ideia do CreateAI, sem fingir: só conhece o gesto que a criança já ensinou nas lições. Módulo puro, com teste.

export type Gesture = 'aceno' | 'palma' | 'parado';
/** Balanço da placa: 64 medidas, uma a cada 25 ms. */
export const SIZE = 64;
export const TICK_MS = 25;
/** Abaixo disto ela não tem certeza. */
export const SURE = 0.6;

const fill = (f: (i: number) => number): number[] => Array.from({ length: SIZE }, (_, i) => Math.max(-1, Math.min(1, f(i))));
/** Tranco: sobe de uma vez e treme até parar. `k` é quantas medidas passaram desde a batida. */
export const jolt = (k: number): number => (k < 0 || k > 12 ? 0 : [1, -0.85, 0.6, -0.45, 0.3, -0.22, 0.15, -0.1, 0.07, -0.05, 0.03, -0.02, 0.01][k]!);

/** Os exemplos gravados, um de cada gesto. */
export const EXAMPLES: Record<Gesture, number[]> = {
  aceno: fill((i) => 0.62 * Math.sin((i / SIZE) * Math.PI * 2 * 3)),
  palma: fill((i) => jolt(i - 24)),
  parado: fill((i) => 0.03 * Math.sin(i * 2.3)),
};

/** O que dá para medir numa onda: quanto tempo mexeu, o maior tranco e quantas vezes foi e voltou. */
export function measure(w: readonly number[]): { busy: number; peak: number; turns: number } {
  let busy = 0, peak = 0, turns = 0, side = 0;
  for (const v of w) {
    if (Math.abs(v) > 0.14) busy++;
    peak = Math.max(peak, Math.abs(v));
    const s = v > 0.2 ? 1 : v < -0.2 ? -1 : 0;
    if (s && side && s !== side) turns++;
    if (s) side = s;
  }
  return { busy: busy / SIZE, peak, turns: Math.min(1, turns / 5) };
}

const M: Record<Gesture, ReturnType<typeof measure>> = { aceno: measure(EXAMPLES.aceno), palma: measure(EXAMPLES.palma), parado: measure(EXAMPLES.parado) };

/** A aposta em cada gesto conhecido; a soma dá 1. `clear`: exemplos bem diferentes entre si deixam a máquina mais firme. */
export function compare(w: readonly number[], known: readonly Gesture[], clear: boolean): Partial<Record<Gesture, number>> {
  if (!known.length) return {};
  const a = measure(w), k = clear ? 5.5 : 3.6;
  const raw = known.map((g) => {
    const b = M[g];
    return Math.exp(-k * (1.5 * (a.busy - b.busy) ** 2 + 2.6 * (a.peak - b.peak) ** 2 + 0.4 * (a.turns - b.turns) ** 2));
  });
  const sum = raw.reduce((x, y) => x + y, 0) || 1;
  return Object.fromEntries(known.map((g, i) => [g, raw[i]! / sum]));
}

/**
 * Quando julgar. Um movimento vale do começo ao fim: julgar no meio faria o primeiro balanço do aceno parecer palma,
 * e o último também. `age` é há quanto tempo ele começou; `quiet`, há quanto tempo a mão parou.
 */
export function moment(age: number, quiet: number, judged: boolean): 'agora' | 'espera' | 'parado' {
  if (quiet >= SIZE * TICK_MS) return 'parado';
  if (quiet < 200) return age >= 550 ? 'agora' : 'espera';
  return judged ? 'espera' : 'agora';
}

/** Só as medidas deste movimento; o que veio antes dele vira silêncio. */
export const since = (w: readonly number[], ms: number): number[] => { const from = w.length - Math.ceil(ms / TICK_MS) - 1; return w.map((v, i) => (i < from ? 0 : v)); };

/** Em qual ela aposta, ou null quando não tem certeza. */
export function bet(shares: Partial<Record<Gesture, number>>): Gesture | null {
  const top = (Object.entries(shares) as Array<[Gesture, number]>).sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= SURE ? top[0] : null;
}

/** O que a máquina já sabe, pelas lições entregues. */
export function knows(lessons: readonly number[]): { gestures: Gesture[]; clear: boolean; leds: boolean } {
  return {
    gestures: [...(lessons.includes(1) ? (['aceno', 'palma'] as const) : []), ...(lessons.includes(3) ? (['parado'] as const) : [])],
    clear: lessons.includes(2),
    leds: lessons.includes(4),
  };
}

/** Os treinos que levam até o dado, na ordem: é o caminho que liga a máquina. */
export function pathTo(list: ReadonlyArray<{ n: number; unlocks: number[] }>, goal: number): number[] {
  const path = [goal];
  while (path.length <= list.length) {
    const from = list.find((t) => t.unlocks.includes(path[0]!));
    if (!from) break;
    path.unshift(from.n);
  }
  return path;
}
