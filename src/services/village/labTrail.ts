// Trilha da bancada, pura: o próximo treino abre quando o anterior é entregue, e não quando o pai aprova.

/** O primeiro está sempre aberto; os outros abrem quando algum treino entregue leva até eles. */
export function openTrainings(list: ReadonlyArray<{ n: number; unlocks: number[] }>, sent: readonly number[]): number[] {
  const open = new Set<number>([list[0]?.n ?? 1, ...sent]);
  for (const t of list) if (sent.includes(t.n)) t.unlocks.filter((u) => list.some((x) => x.n === u)).forEach((u) => open.add(u));
  return [...open].sort((a, b) => a - b);
}

/** Embaralha sempre do mesmo jeito para a mesma semente: voltar à ficha não troca as opções de lugar. */
export function seeded<T>(list: readonly T[], seed: number): T[] {
  const out = [...list];
  let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = (s >>> 16) % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
