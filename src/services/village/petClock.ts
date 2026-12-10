// Tempo de cada animação do pet. Usado pela vida dele (petLife.ts) e pelas cenas com o herói (petDuo.ts).
import { PET_SHEETS } from '../../config/petMotion';

const ACT_MS: Record<string, number> = {
  feliz: 90, rabo: 75, cava: 85, uiva: 130, lava: 130, espreguica: 130, bote: 95, danca: 105, penas: 115, canta: 120, deita: 150, dorme: 280, decola: 45,
  carinho: 105, pega: 85, entrega: 85, espera: 95, tapa: 90,
  salta: 85, neve: 110, gira: 80, come: 115,
};

export const petActMs = (act: string) => ACT_MS[act.split('-')[0]!] ?? 110;
export const petRow = (id: string, act: string) => PET_SHEETS[id]?.rows[act];
export const petActLen = (id: string, act: string) => (petRow(id, act)?.[1] ?? 1) * petActMs(act);
