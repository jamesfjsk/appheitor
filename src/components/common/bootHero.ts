// O herói da abertura é o da criança: a Vila guarda neste aparelho os 3 quadros de lado (parado, respirando,
// piscando) e o index.html usa essa folha antes de o jogo carregar. Sem ela, vale /assets/boot/heroi.png.
import { DOLL_DIRS, DOLL_H, DOLL_W } from '../../config/doll';

const KEY = 'mm_boot_hero';
const KEY_LOOK = 'mm_boot_hero_look';
/** Altura usada na abertura (styles/boot.css, .mn-boot-heroi). */
const CELL_H = 100;

export function bootHeroStrip(sheet: HTMLCanvasElement): string | null {
  const c = document.createElement('canvas');
  c.width = DOLL_W * 3;
  c.height = CELL_H;
  const x = c.getContext('2d');
  if (!x) return null;
  x.drawImage(sheet, 0, DOLL_DIRS.indexOf('east') * DOLL_H, c.width, CELL_H, 0, 0, c.width, CELL_H);
  return c.toDataURL('image/png');
}

export function saveBootHero(lookKey: string, sheet: HTMLCanvasElement) {
  try {
    if (localStorage.getItem(KEY_LOOK) === lookKey) return;
    const url = bootHeroStrip(sheet);
    if (!url) return;
    localStorage.setItem(KEY, url);
    localStorage.setItem(KEY_LOOK, lookKey);
  } catch {
    /* sem espaço ou sem permissão: fica o herói padrão */
  }
}
