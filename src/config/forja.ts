// Arte da Ferraria jogada na forja. Fontes e recorte: design/forja-2026-12/.
const DIR = '/assets/village/forja/';
export const FORJA = {
  martelo: `${DIR}martelo.png`,
  livro: `${DIR}livro.png`,
  volta: `${DIR}volta.png`,
} as const;

/** Uma barra do dia: na fila, na bigorna, certa de primeira, rachada, consertada depois. */
export type BarState = 'vazio' | 'quente' | 'pronto' | 'trincado' | 'remendado';
export const lingote = (s: BarState): string => `${DIR}l-${s}.png`;
export const FORJA_ALL = ['barra', 'barra-pronta', 'peca-fria', 'peca-quente', 'peca-pronta', 'vaga', 'brasa0', 'brasa1', 'l-vazio', 'l-quente', 'l-pronto', 'l-trincado', 'l-remendado', 'martelo', 'livro', 'volta'].map((n) => `${DIR}${n}.png`);
