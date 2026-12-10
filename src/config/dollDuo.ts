// Gerado por design/pets-2026-12/v2/duo/montar-duo.cjs. Não editar à mão.
// Gestos do herói com o pet (de lado): folhas de 128 px em public/assets/char/doll/duo/.
// Colunas: 0-7 ajoelhar e fazer carinho, 8-12 arremesso, 13-17 braço estendido.
/** Onde a folha de 108 px do boneco cai dentro do quadro de 128. */
export const DUO_ORIGIN: [number, number] = [10, 10];
/** Deslocamento da cabeça (e de cabelo, capa, mochila e picareta) em cada quadro. */
export const DUO_MOTION: Array<[number, number]> = [[0, 1], [-7, 13], [-7, 13], [-7, 13], [-7, 13], [-7, 13], [-7, 13], [-7, 13], [-4, 0], [-5, 0], [5, 0], [4, 0], [1, 0], [0, 0], [0, 0], [-2, 0], [-3, 0], [-4, 0]];
/** Daqui em diante as pernas são as do boneco parado. */
export const DUO_STAND_FROM = 8;
/** Braço que passa por cima da mochila, por coluna. */
export const DUO_ARM: Record<number, Array<[number, number]>> = {8: [[34, 90], [34, 76], [44, 70], [54, 64.5], [58, 64], [59, 72], [50, 78], [48, 88]], 9: [[26, 58], [46, 62], [54, 62], [59, 64], [60, 72], [54, 72], [40, 68], [28, 67]]};
