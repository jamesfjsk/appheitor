// Baú do Dia de 3 cadeados (pai, 11/12/2026). Peças em public/assets/village/bau/, recortadas por
// design/bau-2026-12/pecas.cjs na mesma grade de pixel: o baú e os cadeados se encaixam sem esticar.
// 12/12/2026: o baú ficou sem as garras (pés de madeira); fechado, aberto e vazio vêm de design/bau-2026-12/v2/.
import type { ChestLockId } from '../services/village/chest';

const DIR = '/assets/village/bau';

export const BAU_FECHADO = `${DIR}/bau-fechado.png`;
export const BAU_ABERTO = `${DIR}/bau-aberto.png`;
/** Depois que o prêmio voou: aberto e vazio, no mesmo quadro. */
export const BAU_VAZIO = `${DIR}/bau-vazio.png`;

/** Quadro das duas artes do baú, em pixels da arte. */
export const BAU_W = 144;
export const BAU_H = 152;
/** Chão do baú (ponta dos pés), em pixels da arte. */
export const BAU_CHAO = 148;
/** Topo da tampa fechada, em pixels da arte. */
export const BAU_TOPO = 29;

export interface BauCadeado {
  id: ChestLockId;
  inteiro: string;
  quebrado: string;
  /** Tamanho da arte do cadeado inteiro e do quebrado. */
  w: number;
  h: number;
  wq: number;
  /** Centro da argola onde ele pendura; o topo do cadeado fica em y. */
  x: number;
  y: number;
}

export const BAU_CADEADOS: readonly BauCadeado[] = [
  { id: 'mina', inteiro: `${DIR}/cadeado-mina.png`, quebrado: `${DIR}/quebrado-mina.png`, w: 21, h: 28, wq: 22, x: 45.8, y: 87 },
  { id: 'jogos', inteiro: `${DIR}/cadeado-jogos.png`, quebrado: `${DIR}/quebrado-jogos.png`, w: 21, h: 28, wq: 22, x: 75.2, y: 87 },
  { id: 'missoes', inteiro: `${DIR}/cadeado-missoes.png`, quebrado: `${DIR}/quebrado-missoes.png`, w: 21, h: 28, wq: 23, x: 115.8, y: 87 },
];

/** O nome na placa de cada cadeado (pai, 12/12/2026: a cena precisa explicar o que falta). */
export const BAU_NOME: Record<ChestLockId, string> = {
  mina: 'Mina',
  jogos: 'Jogos',
  missoes: 'Missões',
};

export const BAU_ROTULO: Record<ChestLockId, string> = {
  mina: 'Mina: os contratos do dia',
  jogos: 'Jogos: uma partida de cada',
  missoes: 'Missões do dia',
};
