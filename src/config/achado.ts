// Achado do Dia no lugar da prova, e o Museu no lugar do Armazém (docs/ACHADO_DO_DIA.md).
// Enquanto o pai não libera a troca, só liga no computador de quem desenvolve, com ?museu=1. No jogo publicado é sempre falso.

const asked = (): boolean => {
  if (!import.meta.env?.DEV || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('museu');
};

export const ACHADO_ON: boolean = asked();

/**
 * Onde o dia fica: no banco, sempre, a não ser no ensaio. Ensaio é só no computador de quem desenvolve, com
 * ?museu=1 (ou qualquer valor que não seja "banco"): o dia fica neste navegador e nada é pago. Com ?museu=banco
 * o ensaio usa o banco de verdade, com pagamento: só na conta de teste e com o OK do pai.
 */
const rehearsing = (): boolean => {
  if (!import.meta.env?.DEV || typeof window === 'undefined') return false;
  const v = new URLSearchParams(window.location.search).get('museu');
  return v !== null && v !== 'banco';
};
export const ACHADO_BANK: boolean = ACHADO_ON && !rehearsing();

/** O `id` da construção continua `bau`: ninguém perde o nível que já construiu. */
export const BAU_NAME = ACHADO_ON ? 'Museu' : 'Armazém';
/** Como a Vila chama a tarefa do dia. */
export const DAY_NAME = ACHADO_ON ? 'Achado' : 'Prova';
export const DAY_CALL = ACHADO_ON ? 'Abra o achado do dia' : 'Faça a prova do dia';

/** Onde ele para na Vila ao entrar no Museu. */
export const MUSEUM_STAND = { x: 128, y: 444 };
/** Largura da fachada na cena, por nível: um pixel do desenho é um pixel da Vila. */
export const MUSEUM_W: Record<number, number> = { 1: 90, 2: 104, 3: 140 };

/**
 * Quem lê a placa que ele escreve no Museu. Teste de 12/12/2026 com 14 respostas inventadas (design/prova-2026-12/juiz-placa.mts):
 * o gpt-4o-mini de antes recusou quem pensou mas errou um fato; Haiku, Sonnet, Opus e GPT-5.6 acertaram as 14.
 * O Sonnet ficou com a fala mais certeira pelo preço (uns US$ 0,003 por placa), em cerca de 1 segundo.
 */
export const SAGE_MODEL = 'claude-sonnet-5-5';
