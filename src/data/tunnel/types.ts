/** Perguntas do Túnel (docs/JOGO_TUNEL.md). Módulo puro. */
export type TunnelSubject = 'matematica' | 'logica' | 'ingles' | 'portugues' | 'mundo';
export type TunnelDifficulty = 1 | 2 | 3 | 4 | 5;

/** Objeto do mundo que conta a história da conta (assets/village/tunnel/fx/obj-*.png). */
export type TunnelThing = 'gema' | 'ouro' | 'moeda' | 'pedra' | 'tocha';
/** Desenho de um achado (assets/village/achado/obj/*.png), para a conta usar o que está na cena. */
export type FindThing = `obj:${string}`;

/**
 * A lição desenhada: o que aparece na terra quando ele erra. Cada item de `steps` é um momento da
 * animação, com a conta daquele momento (sem frase). Quem desenha é TunnelLesson.tsx.
 */
export type TunnelViz =
  /** Fileiras iguais. `extra` chega depois (ou vai embora, com `leave`); `mark` = fileiras que contam; `first` = as que já existem no começo. */
  | { k: 'grid'; steps: string[]; thing: TunnelThing | FindThing; rows: number; cols: number; extra?: number; extraThing?: FindThing; leave?: boolean; mark?: number; first?: number }
  /** Uma barra em pedaços: o que é do caminho, o que sai e o que é a resposta. */
  | { k: 'bar'; steps: string[]; parts: Array<{ label: string; size: number; tone: 'base' | 'out' | 'win' }> }
  | { k: 'crates'; steps: string[]; full: number; per: number; rest: number }
  /** Pulos numa trilha: o último ponto é a resposta. */
  | { k: 'jumps'; steps: string[]; stops: string[]; jumps: string[] }
  | { k: 'rect'; steps: string[]; w: number; h: number; mode: 'volta' | 'chao' }
  | { k: 'fractions'; steps: string[]; bars: Array<{ n: number; d: number; win?: boolean }> }
  /** Pilhas de alturas diferentes; com `level`, elas se igualam (média). */
  | { k: 'pillars'; steps: string[]; items: Array<{ label: string; v: number; win?: boolean }>; level?: number }
  /** Conta armada, vírgula embaixo de vírgula. */
  | { k: 'stack'; steps: string[]; a: string; b: string; sum: string }
  | { k: 'queue'; steps: string[]; names: string[]; win: number }
  /** Dois iguais e um diferente: x + x + y. */
  | { k: 'balance'; steps: string[]; x: number; y: number }
  /** Testa cada suspeito: quem falou a verdade se foi ele. */
  | { k: 'truth'; steps: string[]; heads: string[]; rows: Array<{ label: string; marks: boolean[]; win?: boolean }> }
  /** A regra em pares (I → am). `hit` = a linha que vale agora. */
  | { k: 'pairs'; steps: string[]; rows: Array<[string, string]>; hit: number }
  /** Onde a pedra está em relação à caixa (in, on, under...). */
  | { k: 'place'; steps: string[]; where: string }
  /** A palavra certa em pedras, com a parte que muda acesa. */
  | { k: 'letters'; steps: string[]; word: string; from: number; to: number };

/** Pergunta escrita à mão (ou por molde), antes de embaralhar. */
export interface TunnelSeed {
  subject: TunnelSubject;
  /** Nome da regra, em português: aparece no resultado ("para treinar"). */
  rule: string;
  d: TunnelDifficulty;
  prompt: string;
  right: string;
  /** [opção errada, por que ela é uma armadilha] */
  wrong: Array<[string, string]>;
  /** Por que a certa está certa: uma frase. */
  why: string;
  /** Cena em português, quando a frase em inglês sozinha não decide. */
  hint?: string;
  /** Frase em inglês para falar depois do acerto. */
  say?: string;
  /** Sem ela, tunnelViz.ts monta uma pela regra (inglês e português). */
  viz?: TunnelViz;
}

export interface TunnelOption {
  text: string;
  trap?: string;
}

export interface TunnelQuestion {
  /** Estável para a mesma pergunta: evita repetir. */
  id: string;
  subject: TunnelSubject;
  rule: string;
  d: TunnelDifficulty;
  prompt: string;
  hint?: string;
  options: TunnelOption[];
  answer: number;
  why: string;
  say?: string;
  viz?: TunnelViz;
  /** Revanche: a regra que ele errou voltou; acertando, recupera um coração. */
  comeback?: boolean;
}
