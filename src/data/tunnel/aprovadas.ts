// Perguntas da fábrica do Túnel que o pai aprovou (scripts/tunel/aprova.mts as tira do estoque e põe aqui).
// Só este arquivo entra no jogo: o estoque que ainda espera a prancha nem vai para o código do app. Módulo puro.
import aprovadas from './aprovadas.json';
import type { TunnelDifficulty, TunnelSeed, TunnelSubject } from './types';

/** Uma pergunta escrita pela fábrica, no estoque ou já aprovada. */
export interface PerguntaGerada {
  id: string;
  subject: TunnelSubject;
  rule: string;
  d: number;
  prompt: string;
  right: string;
  wrong: string[][];
  why: string;
  hint?: string;
}

/** No formato das escritas à mão. Inglês fala a frase certa depois do acerto, como as outras. */
export function seedDaFabrica(g: PerguntaGerada): TunnelSeed {
  return {
    subject: g.subject, rule: g.rule, d: g.d as TunnelDifficulty, prompt: g.prompt, right: g.right,
    wrong: g.wrong.map(([t, trap]) => [t ?? '', trap ?? ''] as [string, string]), why: g.why,
    ...(g.hint ? { hint: g.hint } : {}),
    ...(g.subject === 'ingles' ? { say: g.prompt.replace(/— /g, '').replace('___', g.right) } : {}),
  };
}

export const TUNNEL_APROVADAS_BRUTAS: PerguntaGerada[] = aprovadas as PerguntaGerada[];
export const TUNNEL_APROVADAS: TunnelSeed[] = TUNNEL_APROVADAS_BRUTAS.map(seedDaFabrica);
