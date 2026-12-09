// Gerado por design/itens-2026-12/boneco/monta.cjs. Não editar à mão.
// Deslocamento da cabeça (e do que é rígido) em cada quadro: [0] parado, [1..8] andando.
import type { DollDir } from './doll';

export const DOLL_MOTION: Record<DollDir, Array<[number, number]>> = {
  south: [[0, 0], [0, 2], [0, 1], [-1, 0], [0, 0], [2, 2], [2, 2], [2, 0], [2, 0]],
  east: [[0, 0], [0, 1], [0, 0], [1, 0], [1, 0], [1, 1], [1, 0], [1, 0], [0, 0]],
  north: [[0, 0], [0, 0], [0, -1], [0, -3], [0, -3], [0, 0], [0, -1], [0, -3], [0, -3]],
};
