// ========================================
// Achado do Dia (docs/ACHADO_DO_DIA.md): uma peça por dia, com várias matérias dentro.
// Cada achado é escrito aqui. Quem escolhe a versão pelo nível dele é services/achado/session.ts.
// Módulo puro.
// ========================================

import type { TunnelDifficulty, TunnelViz } from '../tunnel/types';

/** Cada lugar tem o seu jeito de descobrir. */
export type FindPlace = 'sitio' | 'observatorio' | 'ruinas' | 'invencoes' | 'misturas' | 'fogueira';

/** Um quadro da explicação: objetos do mundo e uma frase curta. `=` `→` `≠` entram como sinal. */
export interface Frame {
  art: string[];
  text: string;
  /** No primeiro erro, no lugar de `text`: aponta a pista sem dizer a resposta. */
  hint?: string;
  /** Desenho que fica na sombra no primeiro erro. Sem isto, o da resposta certa. */
  hide?: string;
}

export interface Wrong {
  text: string;
  /** Por que esta não serve, dito a ele. */
  trap: string;
  art?: string;
  /** O que aparece junto da frase. Sem isto, só a escolha dele. */
  show?: string[];
}

interface Ask {
  /** Código de SKILLS: é por aqui que a resposta conta para o nível. */
  skill: string;
  d: TunnelDifficulty;
  ask: string;
  /** Objeto que faz parte da pergunta. */
  art?: string;
}

/** Escolher uma placa. */
export interface Choose extends Ask {
  k: 'escolha';
  right: { text: string; art?: string };
  wrong: Wrong[];
  /** O caminho certo, mostrado depois do erro. */
  teach: Frame;
  /** Desenho do Túnel, quando a pergunta veio de lá. */
  viz?: TunnelViz;
  /** Frases do Sábio para cada momento do desenho do Túnel. */
  lines?: string[];
}

/** Girar as rodas de número. Não há opção para chutar. */
export interface Dial extends Ask {
  k: 'rodas';
  value: number;
  /** Erros que já sabemos explicar. */
  traps?: Record<number, string>;
  show: DialShow;
}
export type DialShow =
  /** Guardar dentes em caixas: o desenho usa o número que ELE pôs. */
  | { k: 'caixas'; total: number; per: number; before?: string; /** O que vai nas caixas. Sem isto, dente. */ thing?: string }
  /** Pulos iguais numa trilha. */
  | { k: 'pulos'; stops: string[]; jumps: string[]; lines: string[] }
  /** Um desenho do Túnel por momento. `step` = momento daquele desenho. */
  | { k: 'desenho'; steps: Array<{ viz: TunnelViz; step?: number; line: string }> };

/** Encaixar a palavra na frase em inglês. */
export interface Gap extends Ask {
  k: 'lacuna';
  /** Frase com ___. */
  text: string;
  /** A mesma ideia em português, para a frase não ser adivinhação. */
  pt: string;
  right: string;
  wrong: Wrong[];
  rule: { rows: Array<[string, string]>; hit: number };
  why: string;
}

/** Pôr na ordem do tempo. `items` já na ordem certa. */
export interface Order extends Ask {
  k: 'ordem';
  items: Array<{ text: string; art: string; when: string }>;
  /** O que há entre um e outro, na linha do tempo. */
  spans: string[];
  why: string;
}

export type FindAsk = Choose | Dial | Gap | Order;

/** Um pedaço do dia. `volta` e `sonda` pegam a pergunta do banco do Túnel. */
export interface Beat {
  ask: FindAsk[] | 'volta' | 'sonda';
  /** A lição em pedacinho: aparece quando a peça abre. */
  fact: string;
}

export interface Find {
  id: string;
  place: FindPlace;
  /** Só aparece no fim: durante o dia é "ele". */
  name: string;
  reveal: string;
  mystery: {
    ask: string;
    options: Array<{ text: string; art: string }>;
    right: number;
    /** O Sábio aceita o palpite sem dizer se está certo. */
    bet: string;
  };
  beats: Beat[];
  /** Onde a peça abre, na imagem dela. O primeiro é a dica do mistério. */
  spots: Array<[x: number, y: number, r: number]>;
  /**
   * Oficina: as partes, na ordem em que descem (a primeira é a dica). Retângulos na imagem da peça; um quadradinho
   * que cai em mais de um vai para o menor, e o que não cabe em nenhum vai para o mais perto. São 9: a dica, 7 e a última.
   */
  boxes?: Array<[x: number, y: number, w: number, h: number]>;
  /** Fogueira: a sombra no pano só vai até esta altura da peça, para não entregar o palpite. O resto aparece com a cor. */
  shadowTo?: number;
  plaque: {
    ask: string;
    /** Dois lados para começar a frase. Vazio quando a pergunta é aberta. */
    sides?: [string, string];
    title: string;
    lesson: string;
  };
  /**
   * As outras vezes que ele volta (cerca de 3 semanas depois): a mesma arte, outra pergunta grande, outras
   * matérias e outra placa. A 1ª visita é o próprio achado; depois da última, o ciclo recomeça.
   */
  visits?: Visit[];
}

/** Outra visita ao mesmo achado. Ele já sabe o que é: o mistério vira a pergunta do dia sobre ele. */
export interface Visit {
  /** Nome curto do ângulo, para o pai e para o registro ("tamanho e crescimento"). */
  angle: string;
  mystery: Find['mystery'];
  /** A resposta do mistério, dita no fim junto do nome. */
  reveal: string;
  beats: Beat[];
  /** Onde a terra abre nesta visita. Sem isto, as aberturas da 1ª visita. */
  spots?: Find['spots'];
  plaque: Find['plaque'];
}
