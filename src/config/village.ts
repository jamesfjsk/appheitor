// ========================================
// Vila: catálogo, preços, efeitos, loot e documento inicial
// Módulo puro.
// ========================================

import { ACHADO_ON, BAU_NAME } from './achado';
import type { BuildingId, Material } from '../types/english';
import { DOLL_ICON, DOLL_PIECE_BY_ID } from './doll';
import type {
  CosmeticItem,
  EconomySettings,
  GearDef,
  HabitDef,
  ModuleSettings,
  NpcId,
  NpcState,
  Period,
  PickaxeLevel,
  PriceBand,
  VillageCharacter,
  VillageDoc,
  VillageGear,
  VillageRare,
  VillageSettings,
} from '../types/village';
import { buildingSprite as baseBuildingSprite } from './englishBase';
import { PICARETA, RELOGIO } from './arte';

export const CATALOG_VERSION = 1;

export const MATERIAL_BY_PERIOD: Record<Period, Material> = {
  morning: 'madeira',
  afternoon: 'pedra',
  evening: 'ferro',
};

export const DEFAULT_VILLAGE_SETTINGS: VillageSettings = {
  shopEnabled: true,
  effectsEnabled: true,
  goldPriceMultiplier: 1,
  team: { name: '', color1: '#5b9b3a', color2: '#ffffff' },
};

export const DEFAULT_ECONOMY: EconomySettings = {
  materialsPerTask: 0, // decisão 41 (pai, 22/09): missão diária paga só XP e gold; material vem do jogo (Baú, Mina, Comerciante, fundição). A picareta ainda soma o bônus dela.
  dailyChestGold: [5, 8], // metade (decisão do pai em 18/09: gold pela metade)
  rareEveryNDays: 3,
  gameGoldDailyCap: 18,
  gameGoldWeeklyCap: 50,
  redeemMinTasks: 5,
  taskDefaultXp: 10,
  taskDefaultGold: 3,
  periodStartHours: { afternoon: 12, evening: 18 },
  periodGating: false,
  chestOpenHour: 18,
  minDueForChest: 3,
  incomeDayGold: 23,
  quizGoldPerHit: 1,
  quizXpPerHit: 6,
  challengeGoldWeeklyCap: 30,
  achievementGoldCap: 20,
  buildCostMultiplier: 3, // 2 -> 3 em 08/12/2026: proteção contra o excesso de materiais (não é a solução; ver AUDITORIA_2026-12)
  merchantBuy: { materials: 10, gold: 2, dailyCap: 2 }, // decisão 42 (22/09): a criança paga 2 gold por 10 de um material, 2x por dia; não vende material
  savingsTargetPct: 20,
  interestRatePct: 10, // legado no painel; a criança usa vaultInterestPct (10/20/30)
  interestCapGold: 0, // sem teto de paciência (decisão 27)
  maxOpenGoals: 8,
  lateMissionUntilHour: 12,
  lateMissionGoldPct: 50,
  repairRefundPct: 50,
  seasonWeeks: 13,
  levelCap: 100,
  assignmentBands: {
    pequena: { minDays: 0.1, maxDays: 0.2, xp: 10 },
    normal: { minDays: 0.2, maxDays: 0.3, xp: 15 },
    sabado: { minDays: 0.4, maxDays: 0.65, xp: 25 },
    projeto: { minDays: 1, maxDays: 2, xp: 50 },
    grande: { minDays: 2, maxDays: 3, xp: 80 },
  },
  assignmentWeeklyCapDays: 2,
  assignmentActiveMax: 3,
  assignmentProjectMax: 1,
};

export const PRICE_BANDS: PriceBand[] = [
  { id: 'mimo', days: 0.5 },
  { id: 'pequeno', days: 1 },
  { id: 'medio', days: 3 },
  { id: 'grande', days: 7 },
  { id: 'enorme', days: 20, onlyGoal: true },
  { id: 'temporada', days: 50, onlyGoal: true },
];

export const LEVEL_REWARDS: Record<number, { rare?: 'esmeralda' | 'diamante'; cosmeticId?: string }> = {
  5: { rare: 'esmeralda' },
  10: { rare: 'diamante', cosmeticId: 'milestone_10' },
  15: { rare: 'esmeralda' },
  20: { rare: 'diamante', cosmeticId: 'milestone_20' },
  25: { rare: 'esmeralda' },
  30: { rare: 'diamante', cosmeticId: 'milestone_30' },
  35: { rare: 'esmeralda' },
  40: { rare: 'diamante', cosmeticId: 'milestone_40' },
};

export function emptyNpcState(): NpcState {
  return { points: 0, tier: 0, lastTalkDate: null, seen: [], quest: { chapter: 0, progress: 0, doneAt: null } };
}

export function emptyNpcs(): Record<NpcId, NpcState> {
  return {
    sabio: emptyNpcState(),
    comerciante: emptyNpcState(),
    ferreiro: emptyNpcState(),
    olheiro: emptyNpcState(),
  };
}

export const DEFAULT_MODULES: ModuleSettings = {
  shop: true,
  effects: true,
  bank: true,
  interest: true,
  logic: true,
  tunnel: true,
  lines: false,
  dilemmas: false,
  mineShift: false,
  football: false,
  chat: false,
  tts: true,
  ttsPremium: true,
  aiGeneration: true,
  music: true,
  contractsV2: true,
  farm: false,
};

export const EMPTY_GEAR: VillageGear = {
  pickaxe: 0,
  helmet: 0,
  boots: 0,
  lamp: 0,
  cape: 0,
};

export const DEFAULT_CHARACTER: VillageCharacter = {
  skin: 'skin_1',
  hair: 'hair_1',
  shirt: 'shirt_1',
  pants: 'pants_1',
  hat: null,
  cape: null,
  pet: null,
};

export function initialVillageDoc(userId: string, nowIso: string): VillageDoc {
  return {
    userId,
    createdAt: nowIso,
    updatedAt: nowIso,
    name: 'Vila do Heitor',
    characterName: 'Heitor',
    onboardedAt: null,
    rare: { diamante: 0, esmeralda: 0 },
    gear: { ...EMPTY_GEAR },
    character: { ...DEFAULT_CHARACTER },
    owned: [],
    claimed: {},
    shield: { helmetWeek: null },
    fullDays: 0,
    fullDaysStart: null,
    records: {},
    decor: [],
    noticesDismissed: [],
    habits: {},
    season: 0,
    npcs: emptyNpcs(),
    cracks: [],
    stars: [],
    trophies: {},
    plan: { date: '', order: [], focusTaskId: null },
    newItems: [],
    stats: {},
    achievementsUnlocked: {},
    newAchievements: [],
  };
}

// Custos x2 em 08/12/2026 (proteção contra o excesso de materiais; a saída de verdade são drenos recorrentes)
export const GEAR: GearDef[] = [
  {
    id: 'pickaxe_stone',
    slot: 'pickaxe',
    level: 1,
    label: 'Picareta de pedra',
    effect: '+1 na primeira missão do dia · na Mina começa na Pedra',
    cost: { pedra: 12, madeira: 4 },
    rare: {},
    minLevel: 5,
  },
  {
    id: 'pickaxe_iron',
    slot: 'pickaxe',
    level: 2,
    label: 'Picareta de ferro',
    effect: '+1 na primeira de cada turno · na Mina começa no Ferro',
    cost: { ferro: 20, pedra: 12 },
    rare: {},
    minLevel: 12,
  },
  {
    id: 'pickaxe_gold',
    slot: 'pickaxe',
    level: 3,
    label: 'Picareta de ouro',
    effect: '+1 em toda missão · Baú do Dia farto · na Mina começa no Ouro',
    cost: { ferro: 28, redstone: 20 },
    rare: { esmeralda: 2 },
    minLevel: 22,
  },
  {
    id: 'pickaxe_diamond',
    slot: 'pickaxe',
    level: 4,
    label: 'Picareta de diamante',
    effect: '+2 em toda missão · Baú ainda mais farto · na Mina começa no Diamante',
    cost: { ferro: 36, redstone: 28 },
    rare: { diamante: 3 },
    minLevel: 32,
  },
  {
    id: 'boots',
    slot: 'boots',
    level: 1,
    label: 'Botas',
    effect: '+20% XP nas missões (arredondado)',
    cost: { madeira: 10, ferro: 6 },
    rare: {},
    minLevel: 10,
  },
  {
    id: 'helmet',
    slot: 'helmet',
    level: 1,
    label: 'Capacete',
    effect: 'Absorve 1 missão perdida por semana',
    cost: { ferro: 12, pedra: 6 },
    rare: {},
    minLevel: 15,
  },
  {
    id: 'lamp',
    slot: 'lamp',
    level: 1,
    label: 'Lanterna',
    effect: ACHADO_ON ? 'Mostra os contratos de amanhã; 1 dica grátis por dia' : 'Mostra contratos e prova de amanhã; 1 dica grátis por dia',
    cost: { redstone: 8, ferro: 4 },
    rare: {},
    minLevel: 15,
  },
  {
    id: 'cape',
    slot: 'cape',
    level: 1,
    label: 'Capa',
    effect: 'Visual (estilo conta)',
    cost: { madeira: 12, redstone: 8 },
    rare: { esmeralda: 1 },
    minLevel: 25,
  },
];

export const GEAR_BY_ID: Record<string, GearDef> = Object.fromEntries(GEAR.map((g) => [g.id, g]));

/**
 * Preço dos cosméticos em materiais (08/12/2026, pedido do pai): o Heitor tinha 571 materiais parados e
 * pouco onde gastar, enquanto o gold é o dinheiro dos prêmios da vida real. Madeira e pedra pesam mais,
 * redstone pouco (é a mais escassa); raros só nas peças especiais.
 */
export const COSMETIC_PRICE: Record<string, { cost: Partial<Record<Material, number>>; rare?: Partial<VillageRare> }> = {
  shirt_team: { cost: { madeira: 20, pedra: 10 } },
  hat_cap: { cost: { madeira: 20, pedra: 10 } },
  hat_deco: { cost: { ferro: 30, pedra: 20 }, rare: { esmeralda: 2 } },
  hat_crown: { cost: { ferro: 50, redstone: 10 }, rare: { diamante: 2 } },
  cape_red: { cost: { madeira: 40, redstone: 6 } },
  cape_blue: { cost: { madeira: 50, redstone: 8 }, rare: { esmeralda: 3 } },
  pet_wolf: { cost: { madeira: 60, pedra: 40 }, rare: { esmeralda: 3 } },
  pet_cat: { cost: { madeira: 60, pedra: 40 }, rare: { esmeralda: 3 } },
  pet_parrot: { cost: { madeira: 50, ferro: 40 }, rare: { esmeralda: 4 } },
  hair_2: { cost: { madeira: 10, pedra: 6 } },
  hair_3: { cost: { madeira: 10, pedra: 6 } },
  hair_4: { cost: { madeira: 10, pedra: 6 } },
  // Boneco em camadas (09/12/2026): peças vendidas separadas; preço sobe com a raridade.
  top_moletom: { cost: { madeira: 20, pedra: 10 } },
  top_time: { cost: { madeira: 20, pedra: 10 } },
  bottom_jeans: { cost: { madeira: 16, pedra: 8 } },
  shoes_tenis: { cost: { madeira: 14, pedra: 8 } },
  top_jaqueta: { cost: { madeira: 40, ferro: 15 } },
  bottom_cargo: { cost: { madeira: 30, ferro: 12 } },
  top_ferro: { cost: { ferro: 45, pedra: 25 }, rare: { esmeralda: 2 } },
  bottom_ferro: { cost: { ferro: 35, pedra: 20 }, rare: { esmeralda: 1 } },
  top_diamante: { cost: { ferro: 55, redstone: 12 }, rare: { diamante: 3 } },
  bottom_diamante: { cost: { ferro: 45, redstone: 10 }, rare: { diamante: 2 } },
  shoes_ferro: { cost: { ferro: 25, pedra: 15 }, rare: { esmeralda: 1 } },
  shoes_diamante: { cost: { ferro: 35, redstone: 8 }, rare: { diamante: 1 } },
  // Natal: só em dezembro (config/natal.ts), sem nível mínimo, para dar tempo de usar.
  top_sueter: { cost: { madeira: 20, pedra: 10 } },
  shoes_noel: { cost: { madeira: 14, pedra: 8 } },
  bottom_noel: { cost: { pedra: 25, ferro: 10 } },
  top_noel: { cost: { pedra: 35, ferro: 15 } },
  cape_noel: { cost: { madeira: 40, redstone: 6 } },
  pet_reindeer: { cost: { madeira: 50, pedra: 40 }, rare: { esmeralda: 2 } },
};

const cosmetic = (
  id: string,
  slot: CosmeticItem['slot'],
  label: string,
  basePrice: number,
  free = false,
  premium = false,
  minLevel = 0
): CosmeticItem => ({
  id,
  slot,
  label,
  basePrice,
  free,
  premium,
  minLevel: free ? 0 : minLevel,
  ...(COSMETIC_PRICE[id] ? { cost: COSMETIC_PRICE[id].cost, rare: COSMETIC_PRICE[id].rare } : {}),
});

export const COSMETICS: CosmeticItem[] = [
  cosmetic('skin_1', 'skin', 'Pele clara', 0, true),
  cosmetic('skin_2', 'skin', 'Pele média', 0, true),
  cosmetic('skin_3', 'skin', 'Pele morena', 0, true),
  cosmetic('skin_4', 'skin', 'Pele escura', 0, true),
  cosmetic('hair_1', 'hair', 'Cabelo castanho', 0, true),
  cosmetic('hair_2', 'hair', 'Cabelo mel', 20, false, false, 5),
  cosmetic('hair_3', 'hair', 'Cabelo cobre', 20, false, false, 5),
  cosmetic('hair_4', 'hair', 'Cabelo preto', 20, false, false, 5),
  cosmetic('shirt_1', 'shirt', 'Camisa marrom', 0, true),
  cosmetic('shirt_2', 'shirt', 'Camisa verde', 0, true),
  cosmetic('shirt_3', 'shirt', 'Camisa azul', 0, true),
  cosmetic('shirt_4', 'shirt', 'Camisa vermelha', 0, true),
  cosmetic('shirt_5', 'shirt', 'Camisa cinza', 0, true),
  cosmetic('shirt_6', 'shirt', 'Camisa amarela', 0, true),
  cosmetic('shirt_7', 'shirt', 'Camisa branca', 0, true),
  cosmetic('shirt_8', 'shirt', 'Camisa preta', 0, true),
  cosmetic('shirt_team', 'shirt', 'Camisa do time', 40, false, false, 5),
  cosmetic('pants_1', 'pants', 'Calça marrom', 0, true),
  cosmetic('pants_2', 'pants', 'Calça azul', 0, true),
  cosmetic('pants_3', 'pants', 'Calça verde', 0, true),
  cosmetic('pants_4', 'pants', 'Calça cinza', 0, true),
  cosmetic('pants_5', 'pants', 'Calça preta', 0, true),
  cosmetic('pants_6', 'pants', 'Calça bege', 0, true),
  cosmetic('pants_7', 'pants', 'Calça vermelha', 0, true),
  cosmetic('pants_8', 'pants', 'Calça branca', 0, true),
  cosmetic('hat_cap', 'hat', 'Boné', 30, false, false, 5),
  cosmetic('hat_deco', 'hat', 'Capacete decorativo', 60, false, false, 10),
  cosmetic('hat_crown', 'hat', 'Coroa', 200, false, true, 25),
  cosmetic('cape_red', 'cape', 'Capa vermelha', 80, false, false, 20),
  cosmetic('cape_blue', 'cape', 'Capa azul', 120, false, true, 25),
  cosmetic('pet_wolf', 'pet', 'Lobo', 120, false, false, 15),
  cosmetic('pet_cat', 'pet', 'Gato', 120, false, false, 15),
  cosmetic('pet_parrot', 'pet', 'Papagaio', 150, false, false, 15),
  cosmetic('milestone_10', 'hat', 'Capacete da Forja', 0, false, true, 10),
  cosmetic('milestone_20', 'cape', 'Capa da Mina', 0, false, true, 20),
  cosmetic('milestone_30', 'hat', 'Coroa de Diamante', 0, false, true, 30),
  cosmetic('milestone_40', 'hat', 'Coroa de Lenda', 0, false, true, 40),
  cosmetic('hat_mestre_obras', 'hat', 'Capacete de mestre de obras', 0, false, true, 1),
  cosmetic('cape_vila', 'cape', 'Cachecol da vila', 0, false, true, 1),
  // Boneco em camadas (09/12/2026). As peças iniciais são de graça; as outras se compram no Mercado.
  cosmetic('top_camiseta', 'top', 'Camiseta', 0, true),
  cosmetic('top_minerador', 'top', 'Camisa de minerador', 0, true),
  cosmetic('top_moletom', 'top', 'Moletom', 40, false, false, 5),
  cosmetic('top_time', 'top', 'Camisa do time', 40, false, false, 5),
  cosmetic('top_jaqueta', 'top', 'Jaqueta de explorador', 80, false, false, 10),
  cosmetic('top_ferro', 'top', 'Armadura de ferro', 150, false, true, 20),
  cosmetic('top_diamante', 'top', 'Armadura de diamante', 250, false, true, 30),
  cosmetic('bottom_short', 'bottom', 'Short', 0, true),
  cosmetic('bottom_minerador', 'bottom', 'Calça de minerador', 0, true),
  cosmetic('bottom_jeans', 'bottom', 'Calça jeans', 30, false, false, 5),
  cosmetic('bottom_cargo', 'bottom', 'Calça cargo', 60, false, false, 10),
  cosmetic('bottom_ferro', 'bottom', 'Calça de ferro', 120, false, true, 20),
  cosmetic('bottom_diamante', 'bottom', 'Calça de diamante', 200, false, true, 30),
  cosmetic('shoes_sapato', 'shoes', 'Sapato', 0, true),
  cosmetic('shoes_bota', 'shoes', 'Bota', 0, true),
  cosmetic('shoes_tenis', 'shoes', 'Tênis', 30, false, false, 5),
  cosmetic('shoes_ferro', 'shoes', 'Bota de ferro', 100, false, true, 20),
  cosmetic('shoes_diamante', 'shoes', 'Bota de diamante', 160, false, true, 30),
  cosmetic('top_sueter', 'top', 'Suéter de Natal', 40),
  cosmetic('top_noel', 'top', 'Casaco do Noel', 80),
  cosmetic('bottom_noel', 'bottom', 'Calça do Noel', 60),
  cosmetic('shoes_noel', 'shoes', 'Bota do Noel', 30),
  cosmetic('cape_noel', 'cape', 'Capa de Natal', 80),
  cosmetic('pet_reindeer', 'pet', 'Rena', 120),
];

export const COSMETIC_BY_ID: Record<string, CosmeticItem> = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));

export const FREE_COSMETIC_IDS: string[] = COSMETICS.filter((c) => c.free).map((c) => c.id);

/** Retrato iso (HUD, teaser, ícone da Vila). Câmera canônica do minerador. */
export const ISO_MINER = '/assets/char/doll/hero.png';
/** Folha 8×64: walk cycle (PixelLab). Grama do chão removida. */
export const ISO_MINER_WALK = '/assets/village/char/miner-walk.png?v=2';
/** Folha 4×64: idle (pisca / peso). */
export const ISO_MINER_IDLE = '/assets/village/char/miner-idle.png?v=1';
export const ISO_NPC: Record<string, string> = {
  sabio: '/assets/village/npc/sabio-iso.png',
  comerciante: '/assets/village/npc/comerciante-iso.png',
  ferreiro: '/assets/village/npc/ferreiro-iso.png',
  olheiro: '/assets/village/npc/olheiro-iso.png',
};
/** Folha de quadros do NPC na Vila (parado, acenar, andar, trabalhar, sentar); ver services/village/npcPose.ts. */
export const NPC_SHEET: Record<string, string> = {
  sabio: '/assets/char/npc/sabio.png',
  comerciante: '/assets/char/npc/comerciante.png',
  ferreiro: '/assets/char/npc/ferreiro.png',
  olheiro: '/assets/char/npc/olheiro.png',
};

export const NPC_LABEL: Record<string, string> = {
  sabio: 'Sábio',
  comerciante: 'Comerciante',
  ferreiro: 'Ferreiro',
  olheiro: 'Olheiro',
};

/** Sprite de pele (inpaint no rosto, vista lateral — só fallback). */
export const SKIN_SPRITE: Record<string, string> = {
  skin_1: '/assets/village/char/miner-skin-4.png',
  skin_2: '/assets/village/char/miner-base.png',
  skin_3: '/assets/village/char/miner-skin-2.png',
  skin_4: '/assets/village/char/miner-skin-3.png',
};

export const SKIN_HEX: Record<string, string> = {
  skin_1: '#F0C49A',
  skin_2: '#D4A06A',
  skin_3: '#A0673A',
  skin_4: '#6B3D22',
};

export const SHIRT_HEX: Record<string, string> = {
  shirt_1: '#8B5A2B',
  shirt_2: '#5B9B3A',
  shirt_3: '#3D6EA8',
  shirt_4: '#B33A2B',
  shirt_5: '#7A7A7A',
  shirt_6: '#D4B03A',
  shirt_7: '#E8E0D4',
  shirt_8: '#2A2420',
  shirt_team: '#2E6B38',
};

export const HAIR_HEX: Record<string, string> = {
  hair_1: '#3D2918',
  hair_2: '#6B4423',
  hair_3: '#8B5A2B',
  hair_4: '#1A120C',
};

export const HAT_HEX: Record<string, string> = {
  hat_cap: '#3D6EA8',
  hat_deco: '#8B8B8B',
  hat_crown: '#E8B923',
  milestone_10: '#8B8B8B',
  milestone_30: '#E8B923',
  milestone_40: '#E8B923',
  hat_mestre_obras: '#8B8B8B',
};

export const CAPE_HEX: Record<string, string> = {
  cape_red: '#B33A2B',
  cape_noel: '#E0202A',
  cape_blue: '#3D6EA8',
  cape_vila: '#5B9B3A',
  milestone_20: '#3D6B2A',
};

export const PANTS_HEX: Record<string, string> = {
  pants_1: '#6B4A2B',
  pants_2: '#2F4F8A',
  pants_3: '#3D6B2A',
  pants_4: '#6A6A6A',
  pants_5: '#1E1A18',
  pants_6: '#C4A574',
  pants_7: '#A33A32',
  pants_8: '#EDE6D9',
};

export function cosmeticSwatchHex(id: string): string | null {
  return SKIN_HEX[id] || SHIRT_HEX[id] || PANTS_HEX[id] || HAIR_HEX[id] || CAPE_HEX[id] || null;
}

export const HAT_SPRITE: Record<string, string> = {
  hat_cap: '/assets/village/char/miner-iso-cap.png',
  hat_deco: '/assets/village/char/miner-iso-iron.png',
  hat_crown: '/assets/village/char/miner-iso-crown.png',
  milestone_10: '/assets/village/char/miner-iso-iron.png',
  milestone_30: '/assets/village/char/miner-iso-crown.png',
  milestone_40: '/assets/village/char/miner-iso-crown.png',
  hat_mestre_obras: '/assets/village/char/miner-iso-iron.png',
};

export const CAPE_SPRITE: Record<string, string> = {
  cape_red: '/assets/village/char/miner-iso-cape.png',
  cape_blue: '/assets/village/char/miner-iso-cape.png',
  milestone_20: '/assets/village/char/miner-iso-cape.png',
};

export function lookBodySrc(character: VillageCharacter): string {
  if (character.hat && HAT_SPRITE[character.hat]) return HAT_SPRITE[character.hat];
  // A capa é pano por cima da folha de passos. Trocar o corpo pelo PNG parado
  // desliga a caminhada e o passo vira o esmaga-e-sobe (parece pulo).
  return ISO_MINER;
}

export const PET_SPRITE: Record<string, string> = {
  pet_wolf: '/assets/village/pets/lobo.png',
  pet_cat: '/assets/village/pets/gato.png',
  pet_parrot: '/assets/village/pets/papagaio.png',
  pet_reindeer: '/assets/village/pets/rena.png',
};

export const NPC_PORTRAIT: Record<string, string> = {
  ferreiro: ISO_NPC.ferreiro,
  comerciante: ISO_NPC.comerciante,
  sabio: ISO_NPC.sabio,
  olheiro: ISO_NPC.olheiro,
};

export const WOOD_PICKAXE_SPRITE = '/assets/village/items/pickaxe-madeira.png?v=3';

export const GEAR_SPRITE: Record<string, string> = {
  pickaxe_wood: WOOD_PICKAXE_SPRITE,
  pickaxe_stone: '/assets/village/items/pickaxe-pedra.png?v=3',
  pickaxe_iron: '/assets/village/items/pickaxe-ferro.png?v=3',
  pickaxe_gold: '/assets/village/items/pickaxe-ouro.png?v=3',
  pickaxe_diamond: PICARETA,
  boots: '/assets/village/items/boots.png',
  helmet: '/assets/village/items/iron-helmet.png',
  lamp: '/assets/village/items/lantern.png',
  cape: DOLL_ICON('cape_gear'),
};

export const PICK_OVERLAY: Record<number, string> = {
  0: '/assets/village/char/pick-wood.png?v=10',
  1: '/assets/village/char/pick-stone.png?v=10',
  2: '/assets/village/char/pick-iron.png?v=10',
  3: '/assets/village/char/pick-gold.png?v=10',
  4: '/assets/village/char/pick-diamond.png?v=10',
};

export function pickaxeInfo(level: number): { level: PickaxeLevel; label: string; sprite: string } {
  const lv = Math.max(0, Math.min(4, Math.round(level || 0))) as PickaxeLevel;
  if (lv <= 0) return { level: 0, label: 'Picareta de madeira', sprite: WOOD_PICKAXE_SPRITE };
  const g = GEAR.find((x) => x.slot === 'pickaxe' && x.level === lv);
  return {
    level: lv,
    label: g?.label || 'Picareta',
    sprite: (g && GEAR_SPRITE[g.id]) || WOOD_PICKAXE_SPRITE,
  };
}

export const COSMETIC_ICON: Record<string, string> = {
  // ícone do boneco em camadas: recorte da própria camada (igual ao que aparece no boneco)
  ...Object.fromEntries(Object.keys(DOLL_PIECE_BY_ID).map((id) => [id, DOLL_ICON(id)])),
  hat_cap: '/assets/village/items/cap.png',
  hat_deco: '/assets/village/items/helmet-deco.png',
  hat_crown: '/assets/village/items/crown.png',
  cape_red: DOLL_ICON('cape_red'),
  cape_noel: DOLL_ICON('cape_noel'),
  cape_blue: DOLL_ICON('cape_blue'),
  pet_wolf: '/assets/village/pets/lobo.png',
  pet_cat: '/assets/village/pets/gato.png',
  pet_parrot: '/assets/village/pets/papagaio.png',
  pet_reindeer: '/assets/village/pets/rena.png',
  // Prêmios de marco com ícone próprio (antes repetiam o capacete, a capa e a coroa comuns).
  milestone_10: '/assets/village/items/milestone_10.png',
  milestone_20: DOLL_ICON('milestone_20'),
  milestone_30: '/assets/village/items/milestone_30.png',
  milestone_40: '/assets/village/items/milestone_40.png',
  hat_mestre_obras: '/assets/village/items/iron-helmet.png',
  cape_vila: DOLL_ICON('cape_vila'),
};

export const DISTRICT_ICONS: Record<string, string> = {
  mine: '/assets/village/items/lantern.png',
  library: '/assets/village/rewards/livro.png',
  workshop: '/assets/village/items/iron-helmet.png',
  market: '/assets/village/buildings/mercado-1.png',
  tower: '/assets/village/buildings/torre-1.png',
  bank: '/assets/village/buildings/cofre-1.png',
  pack: '/assets/village/items/mochila.png',
  agenda: RELOGIO,
  house: '/assets/village/buildings/casa-1.png',
  chest: '/assets/village/items/chest_daily.png',
  arena: '/assets/village/buildings/arena-1.png',
};

export function houseTier(season: number): 1 | 2 | 3 {
  const n = Math.max(1, Math.floor(Number(season) || 1));
  return (n >= 3 ? 3 : n) as 1 | 2 | 3;
}

export function houseSprite(season: number): string {
  return `/assets/village/buildings/casa-${houseTier(season)}.png`;
}

export function houseTitle(season: number): string {
  const t = houseTier(season);
  return t === 1 ? 'Cabana' : t === 2 ? 'Casa' : 'Sobrado';
}

const PLACEHOLDER_KID = /^(teste|test|conta de teste|user|jogador)$/i;
const PLACEHOLDER_VILLAGE = /^(vila do )?teste$/i;

export function kidName(raw?: string | null): string {
  const n = String(raw || '').trim();
  return !n || PLACEHOLDER_KID.test(n) ? 'Heitor' : n;
}

export function villageLabel(raw?: string | null): string {
  const n = String(raw || '').trim();
  return !n || PLACEHOLDER_VILLAGE.test(n) ? 'Vila do Heitor' : n;
}

export function houseWelcome(season: number, rawName?: string | null, allDone = false): string {
  const rest = allDone ? 'A chaminé está acesa: o dia está completo.' : 'Aqui ficam as missões de hoje.';
  return `${houseTitle(season)} do ${kidName(rawName)}. ${rest}`;
}

export const HOTBAR_ICONS: Record<string, string> = {
  Vila: ISO_MINER,
  Missões: '/assets/village/buildings/casa-1.png',
  Mina: '/assets/village/items/lantern.png',
  Oficina: '/assets/village/items/iron-helmet.png',
  Mercado: '/assets/village/buildings/mercado-1.png',
  Mochila: '/assets/village/items/mochila.png',
  Ferraria: '/assets/village/items/iron-helmet.png',
};

/** Cosméticos sem sprite próprio não entram na Loja nem no editor. */
export function cosmeticHasSprite(id: string): boolean {
  if (DOLL_PIECE_BY_ID[id]) return true;
  if (SKIN_SPRITE[id] || SHIRT_HEX[id] || PANTS_HEX[id] || HAT_SPRITE[id] || PET_SPRITE[id]) return true;
  if (HAIR_HEX[id] || CAPE_HEX[id] || HAT_HEX[id]) return true;
  if (id === 'shirt_team') return true;
  return false;
}

export function characterBaseSrc(character: VillageCharacter, gear?: VillageGear): string {
  if (character.hat && HAT_SPRITE[character.hat]) return HAT_SPRITE[character.hat];
  if (character.cape && CAPE_SPRITE[character.cape]) return CAPE_SPRITE[character.cape];
  if (gear && gear.pickaxe >= 4) return '/assets/village/char/miner-diamond-pickaxe.png';
  if (gear && gear.helmet === 1) return '/assets/village/char/miner-iron-helmet.png';
  if (character.shirt === 'shirt_team') return '/assets/village/char/miner-football.png';
  return SKIN_SPRITE[character.skin] || '/assets/village/char/miner-base.png';
}

export const HABITS: HabitDef[] = [
  { id: 'agua', label: 'Água', period: 'any', confirmLabel: 'Bebi', npc: 'ferreiro' },
  { id: 'postura', label: 'Postura', period: 'any', confirmLabel: 'Ajeitei', npc: 'ferreiro' },
  { id: 'alongar', label: 'Alongar', period: 'morning', confirmLabel: 'Alonguei', npc: 'ferreiro' },
  { id: 'tela', label: 'Tela', period: 'evening', confirmLabel: 'Desliguei', npc: 'sabio' },
  { id: 'arrumar', label: 'Arrumar', period: 'afternoon', confirmLabel: 'Arrumei', npc: 'comerciante' },
  { id: 'sono', label: 'Sono', period: 'evening', confirmLabel: 'Vou dormir', npc: 'sabio' },
  { id: 'gentileza', label: 'Gentileza', period: 'any', confirmLabel: 'Fiz', npc: 'olheiro' },
];

export const HABIT_BY_ID: Record<string, HabitDef> = Object.fromEntries(HABITS.map((h) => [h.id, h]));

export const PLACA_SPRITE = '/assets/village/buildings/placa.png';

export function buildingSprite(id: BuildingId, level: number): string {
  return baseBuildingSprite(id, level);
}

export function characterSpriteSrc(gear: VillageGear, shirt: string, skin = 'skin_2'): string {
  return characterBaseSrc({ ...DEFAULT_CHARACTER, shirt, skin }, gear);
}

export const DISTRICT_LABELS: Record<string, string> = {
  mine: 'Mina',
  library: 'Biblioteca',
  workshop: 'Ferraria',
  market: 'Mercado',
  tower: 'Torre',
  bank: 'Banco',
  pack: 'Mochila',
  agenda: 'Agenda',
  house: 'Casa',
  chest: 'Baú do Dia',
  arena: 'Arena',
};

/** Nome na cena: o mesmo da antiga grade, no lugar certo. */
export const LOT_SCENE_LABEL: Record<string, string> = {
  fornalha: 'Fornalha',
  bau: BAU_NAME,
  cerca: 'Cerca',
  torre: 'Torre',
  mesa: 'Biblioteca',
  campinho: 'Campinho',
  arena: 'Arena',
  cofre: 'Cofre',
  agenda: 'Agenda',
  mercado: 'Mercado',
};

const CRACK_FEM: Record<string, true> = {
  fornalha: true,
  cerca: true,
  torre: true,
  mesa: true,
  agenda: true,
  arena: true,
};

export function crackedLabel(id: string, name = LOT_SCENE_LABEL[id] || 'lote'): string {
  return `${name} em ruínas`;
}

export function crackedSentence(id: string): string {
  const name = LOT_SCENE_LABEL[id] || 'lote';
  return CRACK_FEM[id] ? `A ${name} caiu.` : `O ${name} caiu.`;
}

export function crackedListSentence(ids: string[]): string {
  const clean = ids.filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return crackedSentence(clean[0]);
  return `${clean.length} obras cairam.`;
}

/** Host âncora: só `localhost` ou `127.0.0.1`, não substring. */
export function previewLevelFrom(id: string, level: number, hostname: string, search: string): number {
  if (id !== 'torre') return level;
  const host = hostname.split(':')[0].toLowerCase();
  if (host !== 'localhost' && host !== '127.0.0.1') return level;
  try {
    const q = search.startsWith('?') ? search.slice(1) : search;
    const raw = new URLSearchParams(q).get('torre');
    if (raw == null || raw === '') return level;
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n)) return level;
    return Math.max(0, Math.min(3, n));
  } catch {
    return level;
  }
}

const PREVIEW_HOST = typeof window === 'undefined' ? '' : window.location.hostname;
const PREVIEW_SEARCH = typeof window === 'undefined' ? '' : window.location.search;

/** Em localhost, `?torre=2` mostra o sprite do nível sem gravar no save. */
export function previewBuildingLevel(id: string, level: number): number {
  return previewLevelFrom(id, level, PREVIEW_HOST, PREVIEW_SEARCH);
}

/** Em localhost, `?crack=fornalha` na primeira carga mostra o dano sem gravar no save. */
const DEV_CRACK: string[] = (() => {
  if (typeof window === 'undefined') return [];
  if (!/localhost|127\.0\.0\.1/.test(window.location.hostname)) return [];
  try {
    const extra = new URLSearchParams(window.location.search).get('crack');
    if (!extra || extra === '0' || extra === 'none') return [];
    return extra.split(',').map((s) => s.trim()).filter(Boolean);
  } catch {
    return [];
  }
})();

const DEV_CRACK_CLEARED = new Set<string>();

/** Só a prévia `?crack=`; o save real não entra. */
export function dismissDevCrack(id: string): void {
  if (!id) return;
  DEV_CRACK_CLEARED.add(id);
}

export function visibleCracks(cracks: string[] | undefined): string[] {
  const base = cracks || [];
  const extra = DEV_CRACK.filter((id) => !DEV_CRACK_CLEARED.has(id) && !base.includes(id));
  if (!extra.length) return base;
  return [...base, ...extra];
}

export type SceneProp = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sprite: string;
  label: string;
  badge?: string;
  door?: { x: number; y: number };
};

export const CHEST_DAILY = '/assets/village/items/chest_daily.png';
export const CHEST_DAILY_OPEN = '/assets/village/items/chest_daily_open.png';

export const SCENE_PROPS: SceneProp[] = [
  { id: 'pack', x: 430, y: 278, w: 48, h: 48, sprite: '/assets/village/items/mochila.png', label: 'Mochila', door: { x: 448, y: 348 } },
];

