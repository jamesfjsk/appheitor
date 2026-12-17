// Dicionário visual: cada coisa que se repete no jogo tem UM desenho, e o endereço dele mora aqui (docs/DICIONARIO_VISUAL.md).
// Nunca escreva o caminho da imagem na tela: importe daqui. O teste arteUnica.test.ts barra quem tentar.

const OFICIAL = '/assets/ui/oficial/';

/** Gold: a moeda do Túnel. */
export const GOLD = `${OFICIAL}gold.png`;
/** A mesma moeda girando, para quando ela voa: 6 quadros de 40x40. */
export const GOLD_GIRO = `${OFICIAL}gold-giro.png`;
/** Cobre: a moeda da Fazenda (10 cobre = 1 gold na troca). Sai do gold: mesmo desenho, cor de cobre e uma semente gravada. */
export const COBRE = `${OFICIAL}cobre.png`;
/** XP, nota e meta. */
export const ESTRELA = `${OFICIAL}estrela.png`;
export const DIAMANTE = `${OFICIAL}diamante.png`;
/** Ainda não abriu. */
export const CADEADO = `${OFICIAL}cadeado.png`;
export const TROFEU = `${OFICIAL}trofeu.png`;
/** Hora e prazo. Esperar alguém é a ampulheta. */
export const RELOGIO = `${OFICIAL}relogio.png`;
/** Esperando: o pai, o dia, a vez. */
export const AMPULHETA = `${OFICIAL}ampulheta.png`;
/** Dias seguidos. */
export const TOCHA = `${OFICIAL}tocha.png`;
/** Pronto, certo, aprovado. */
export const FEITO = `${OFICIAL}feito.png`;
export const CORACAO = `${OFICIAL}coracao.png`;
/** Golpe forte. */
export const RAIO = `${OFICIAL}raio.png`;
/** A Mina e o trabalho. As picaretas de cada material continuam em config/village.ts. */
export const PICARETA = `${OFICIAL}picareta.png`;
