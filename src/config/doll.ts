// ========================================
// Boneco em camadas, 4 direções (arte PixelLab, 09/12/2026): catálogo de corpo, cabelo, cores e peças.
// Módulo puro: sem React nem Firebase. O desenho fica em components/hero/village/paperDoll.ts.
//
// Um corpo só para menino e menina (muda a cabeça). Corpo e roupas: folha 9x3 (parado + 8 do andar; frente,
// lado, costas). Cabeça, cabelo, costas e picareta: 3 quadros (frente, lado, costas) que seguem a cabeça.
// ========================================

import type { VillageCharacter, VillageGear } from '../types/village';

export const DOLL_W = 108;
export const DOLL_H = 108;
/** Linha onde o pé pisa e linha do quadril (respirar mexe só dali para cima). */
export const DOLL_FOOT_Y = 99;
export const DOLL_HIP_Y = 79;
/** Altura do corpo em px (cabeça ao pé), para calcular a escala na cena. */
export const DOLL_BODY_H = 75;
export const DOLL_DIR = '/assets/char/doll/';

export const DOLL_DIRS = ['south', 'east', 'north'] as const;
export type DollDir = (typeof DOLL_DIRS)[number];

export type DollSex = 'menino' | 'menina';
export type DollSlot = 'top' | 'bottom' | 'shoes';

export const DOLL_SEX: Array<{ id: DollSex; label: string }> = [
  { id: 'menino', label: 'Menino' },
  { id: 'menina', label: 'Menina' },
];

/** Cabelos por sexo (pedido do pai, 09/12/2026). O primeiro de cada lista é o padrão. */
export const HAIR_STYLES: Record<DollSex, Array<{ id: string; label: string }>> = {
  menino: [
    { id: 'curto', label: 'Curto' },
    { id: 'topete', label: 'Espetado' },
    { id: 'cacheado', label: 'Cacheado' },
    { id: 'liso', label: 'Liso' },
  ],
  menina: [
    { id: 'rabo', label: 'Rabo de cavalo' },
    { id: 'longo', label: 'Longo' },
    { id: 'chiquinhas', label: 'Maria-chiquinha' },
    { id: 'coque', label: 'Coque' },
    { id: 'crespo', label: 'Crespo' },
    { id: 'chanel', label: 'Chanel' },
  ],
};

/** Rampa de 5 tons, do claro ao escuro. */
export type Ramp = [string, string, string, string, string];

export const HAIR_COLORS: Array<{ id: string; label: string; ramp: Ramp }> = [
  { id: 'preto', label: 'Preto', ramp: ['#5a5248', '#3a3630', '#2e2b26', '#1e1d1b', '#141413'] },
  { id: 'castanho', label: 'Castanho', ramp: ['#b9652a', '#8d4b14', '#783a0a', '#62300a', '#4a2406'] },
  { id: 'ruivo', label: 'Ruivo', ramp: ['#f08a3c', '#d2621e', '#b44a14', '#8c3410', '#5c200a'] },
  { id: 'loiro', label: 'Loiro', ramp: ['#ffe9a0', '#f2cc5a', '#d9a93a', '#b7862a', '#7a5518'] },
  { id: 'azul', label: 'Azul', ramp: ['#8fd0ff', '#4a9bea', '#2f72c4', '#1f4f94', '#123060'] },
  { id: 'rosa', label: 'Rosa', ramp: ['#ffc2dc', '#f28dbb', '#d9649a', '#a8426f', '#6c2446'] },
];

/** Os 5 tons de pele exatos do molde (a pele "Média" é a do desenho, sem troca). */
export const SKIN_SRC: Array<[number, number, number]> = [[252, 193, 99], [231, 130, 36], [217, 112, 23], [185, 101, 22], [156, 65, 5]];

/** Pele: os ids antigos (skin_1..4) continuam valendo. */
export const DOLL_SKINS: Array<{ id: string; label: string; swatch: string; ramp: Ramp | null }> = [
  { id: 'skin_1', label: 'Clara', swatch: '#f0b48c', ramp: ['#ffe3c8', '#f3b98f', '#e3a07a', '#c8825f', '#9a5a3c'] },
  { id: 'skin_2', label: 'Média', swatch: '#e78224', ramp: null },
  { id: 'skin_3', label: 'Morena', swatch: '#bf7a45', ramp: ['#e6a46a', '#c47e48', '#ad6a3c', '#93552e', '#673719'] },
  { id: 'skin_4', label: 'Escura', swatch: '#8a5531', ramp: ['#ad754c', '#8d5733', '#784828', '#643a1f', '#40200d'] },
];

export interface DollPiece {
  id: string;
  slot: DollSlot;
  label: string;
}

const piece = (id: string, slot: DollSlot, label: string): DollPiece => ({ id, slot, label });

export const DOLL_PIECES: DollPiece[] = [
  piece('top_camiseta', 'top', 'Camiseta'),
  piece('top_minerador', 'top', 'Camisa de minerador'),
  piece('top_moletom', 'top', 'Moletom'),
  piece('top_time', 'top', 'Camisa do time'),
  piece('top_jaqueta', 'top', 'Jaqueta de explorador'),
  piece('top_ferro', 'top', 'Armadura de ferro'),
  piece('top_diamante', 'top', 'Armadura de diamante'),
  piece('top_sueter', 'top', 'Suéter de Natal'),
  piece('top_noel', 'top', 'Casaco do Noel'),
  piece('bottom_short', 'bottom', 'Short'),
  piece('bottom_minerador', 'bottom', 'Calça de minerador'),
  piece('bottom_jeans', 'bottom', 'Calça jeans'),
  piece('bottom_cargo', 'bottom', 'Calça cargo'),
  piece('bottom_ferro', 'bottom', 'Calça de ferro'),
  piece('bottom_diamante', 'bottom', 'Calça de diamante'),
  piece('bottom_noel', 'bottom', 'Calça do Noel'),
  piece('shoes_sapato', 'shoes', 'Sapato'),
  piece('shoes_bota', 'shoes', 'Bota'),
  piece('shoes_tenis', 'shoes', 'Tênis'),
  piece('shoes_ferro', 'shoes', 'Bota de ferro'),
  piece('shoes_diamante', 'shoes', 'Bota de diamante'),
  piece('shoes_noel', 'shoes', 'Bota do Noel'),
];

export const DOLL_PIECE_BY_ID: Record<string, DollPiece> = Object.fromEntries(DOLL_PIECES.map((p) => [p.id, p]));

export const DOLL_ICON = (id: string): string => `${DOLL_DIR}icon-${id}.png`;

/** A peça antiga que já era dele e vale como a nova (sem mexer nos dados). */
export const LEGACY_ALIAS: Record<string, string> = { shirt_team: 'top_time' };

/** Já é dele: comprou a peça, ou tem a antiga que vale como ela. */
export function ownsPiece(owned: readonly string[], id: string): boolean {
  if (owned.includes(id)) return true;
  return Object.entries(LEGACY_ALIAS).some(([old, now]) => now === id && owned.includes(old));
}

/** Visual completo, já resolvido (com padrões e com os campos antigos convertidos). */
export interface DollLook {
  sex: DollSex;
  hairStyle: string;
  hairColor: string;
  skin: string;
  top: string;
  bottom: string;
  shoes: string;
  /** Nas costas: a capa vestida ou, sem capa, a mochila. */
  back: string;
  /** Picareta presa nas costas, pelo nível da Ferraria (0 = madeira). */
  pick: number;
  lamp: boolean;
}

/** Capas com arte de boneco. O cachecol é leve e deixa a mochila à mostra. */
export const DOLL_CAPES = new Set(['cape_red', 'cape_blue', 'milestone_20', 'cape_vila', 'cape_gear', 'cape_noel']);
/** A capa forjada na Ferraria (village.gear.cape), vestida como as outras. */
export const GEAR_CAPE = 'cape_gear';
const PICK_ID = ['wood', 'stone', 'iron', 'gold', 'diamond'];

/** Cor do cabelo dos ids antigos: castanho, mel, cobre e preto. */
const LEGACY_HAIR: Record<string, string> = { hair_1: 'castanho', hair_2: 'loiro', hair_3: 'ruivo', hair_4: 'preto' };

/**
 * Converte o personagem salvo no visual do boneco. Quem ainda não escolheu as peças novas
 * aparece de minerador (camisa azul, calça e bota), que é como o herói era antes.
 */
export function resolveLook(c: Partial<VillageCharacter> | null | undefined, gear?: Partial<VillageGear> | null): DollLook {
  const sex: DollSex = c?.sex === 'menina' ? 'menina' : 'menino';
  const styles = HAIR_STYLES[sex];
  const hairStyle = styles.some((s) => s.id === c?.hairStyle) ? String(c?.hairStyle) : styles[0].id;
  const hairColor = HAIR_COLORS.some((h) => h.id === c?.hairColor)
    ? String(c?.hairColor)
    : LEGACY_HAIR[String(c?.hair)] || 'castanho';
  const skin = DOLL_SKINS.some((s) => s.id === c?.skin) ? String(c?.skin) : 'skin_2';
  const pick = (slot: DollSlot, value: string | null | undefined, legacy: string | null | undefined, fallback: string): string => {
    if (value && DOLL_PIECE_BY_ID[value]?.slot === slot) return value;
    const alias = legacy ? LEGACY_ALIAS[legacy] : undefined;
    if (alias && DOLL_PIECE_BY_ID[alias]?.slot === slot) return alias;
    return fallback;
  };
  return {
    sex,
    hairStyle,
    hairColor,
    skin,
    top: pick('top', c?.top, c?.shirt, 'top_minerador'),
    bottom: pick('bottom', c?.bottom, c?.pants, 'bottom_minerador'),
    shoes: pick('shoes', c?.shoes, null, 'shoes_bota'),
    back: c?.cape && DOLL_CAPES.has(c.cape) ? c.cape : 'mochila',
    pick: Math.max(0, Math.min(4, Math.round(Number(gear?.pickaxe) || 0))),
    lamp: Number(gear?.lamp) >= 1,
  };
}

export function dollLookKey(look: DollLook): string {
  return [look.sex, look.hairStyle, look.hairColor, look.skin, look.top, look.bottom, look.shoes, look.back, look.pick, look.lamp ? 1 : 0].join('|');
}

export interface DollLayerPlan {
  src: string;
  /** true: folha 9x3 por quadro; false: 3 quadros rígidos que seguem a cabeça. */
  frames: boolean;
  tint?: 'skin' | 'hair';
  when?: 'blink' | 'open';
  z: Record<DollDir, number>;
}

const same = (z: number): Record<DollDir, number> => ({ south: z, east: z, north: z });

/** Camadas do visual, com a ordem de desenho por direção. */
export function lookLayers(look: DollLook): DollLayerPlan[] {
  const at = (n: string) => `${DOLL_DIR}${n}.png`;
  const cape = look.back !== '' && look.back !== 'mochila' && look.back !== 'cape_vila';
  const out: DollLayerPlan[] = [
    { src: at('body'), frames: true, tint: 'skin', z: same(1) },
    { src: at(`head-${look.sex}`), frames: false, tint: 'skin', when: 'open', z: same(2) },
    { src: at(`head-${look.sex}-blink`), frames: false, tint: 'skin', when: 'blink', z: same(2) },
    { src: at(look.bottom), frames: true, tint: 'skin', z: same(3) },
    { src: at(look.shoes), frames: true, tint: 'skin', z: same(4) },
    { src: at(look.top), frames: true, tint: 'skin', z: same(5) },
    { src: at(`hair-${look.hairStyle}`), frames: false, tint: 'hair', z: same(11) },
  ];
  if (look.back) out.push({ src: at(`back-${cape ? look.back : 'mochila'}`), frames: false, z: same(8) });
  // de frente a picareta fica atrás do corpo; de lado e de costas, entre o corpo e a mochila (ou por cima da capa)
  if (look.pick >= 0) out.push({ src: at(`pick-${PICK_ID[look.pick]}`), frames: false, z: cape ? { south: 0, east: 9, north: 9 } : { south: 0, east: 7, north: 7 } });
  if (look.lamp) out.push({ src: at('lamp'), frames: false, z: same(6) });
  if (look.back === 'cape_vila') out.push({ src: at('back-cape_vila'), frames: false, z: same(10) });
  return out;
}
