// Ordem das alternativas da prova do dia (08/12/2026).
// A IA escreve a certa quase sempre primeiro: de outubro a dezembro, 92% a 96% das certas estavam na A.
// Aqui a posição da certa é distribuída por igual dentro da prova (8 perguntas de 4 opções: 2 vezes
// em cada letra, em ordem sorteada) e as erradas são embaralhadas. Tudo determinístico pela semente:
// a mesma prova aparece na mesma ordem em qualquer aparelho e depois de recarregar.
// Módulo puro: a conferência é pelo texto da opção, então a ordem não muda pontuação nem retomada.

import { mixSeed, seededShuffle, seedFromString } from '../english/shuffle';

type WithOptions = { options: string[]; answer: string; question?: string };

/** Alvo da certa para cada pergunta: cada posição usada por igual, em ordem sorteada. */
function balancedTargets(sizes: number[], seed: number): number[] {
  const width = Math.max(1, ...sizes);
  const pool: number[] = [];
  while (pool.length < sizes.length) for (let p = 0; p < width; p++) pool.push(p);
  // sorteia ciclos inteiros e só depois corta: cortar antes favorecia A e B em provas de 6 ou 7
  return seededShuffle(pool, seed).slice(0, sizes.length);
}

export function arrangeQuizOptions<T extends WithOptions>(questions: readonly T[], seedKey: string): T[] {
  const seed = seedFromString(`prova-opcoes|${seedKey}`);
  const sizes = questions.map((q) => (Array.isArray(q.options) ? q.options.length : 0));
  const targets = balancedTargets(sizes, seed);
  return questions.map((q, i) => {
    const options = Array.isArray(q.options) ? q.options : [];
    const at = options.indexOf(q.answer);
    // Sem a certa entre as opções (doc estragado) ou com 1 opção só: fica como veio
    if (at < 0 || options.length < 2) return q;
    const wrong = seededShuffle(options.filter((_, k) => k !== at), mixSeed(seed, `${i}|${q.question ?? ''}`));
    const target = targets[i] % options.length;
    const arranged = [...wrong.slice(0, target), q.answer, ...wrong.slice(target)];
    return { ...q, options: arranged };
  });
}
