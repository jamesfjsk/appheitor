// As cenas do Recado (posto do Olheiro): o que a luneta mostra, o que a criança conta em inglês e o que o pintor entende.
// Cada cena é um recado de verdade, com cara própria: um bilhete (pedir, avisar, combinar) ou a resposta a uma pergunta
// que o falcão traz (`ask`). Nada de fôrma repetida: o assunto aparece onde cabe. Uma frase por coisa da cena. Arte em public/assets/village/recado/cenas
// (design/recado-2026-12/cenas.cjs, vazio.cjs, monta.cjs). Frase nova passa pelo pai antes.
import type { NoteContent } from '../types/english';
import { RECADOS_GERADOS, type RecadoGerado } from '../data/recados/estoque';
import lugares from '../data/recados/lugares.json';
import { umSo, type Objeto } from '../services/english/recadoRegras';

/** x, y, largura e altura, em 800 avos do quadro. */
export type Zone = [number, number, number, number];

export interface NoteIdeaScene {
  /** O que ele conta, em português: aparece embaixo da luneta, uma por vez. */
  pt: string;
  /** Como o inglês pode aparecer no texto (confere sem IA). */
  keys: string[];
  /** A peça que completa a frase e as que não servem. */
  chunk: string;
  decoys: string[];
  zone: Zone;
  /** O que o pintor faz quando falta o plural: a parte da zona que fica vazia, ou o quadro pronto com um só. */
  um?: 'arte' | Zone;
  /** O que a voz do selo diz, quando a regra do assunto não é só tirar o to (recados da fábrica). */
  hear?: string;
}

export interface NoteScene {
  id: string;
  unit: string;
  to: string;
  /** Conversa: a pergunta (em inglês) que o falcão traz antes; ele responde olhando a cena. Sem ela, é um bilhete. */
  ask?: string;
  /** O que a voz diz ao abrir: só a situação, nunca as três coisas. */
  voz: string;
  /** O pedido inteiro, em português: vai para o juiz e para o painel do pai. */
  brief: string;
  /** Três frases, na ordem das ideias. */
  say: [string, string, string];
  ideas: [NoteIdeaScene, NoteIdeaScene, NoteIdeaScene];
  /** Palavras a mais na mesa, no degrau do meio. */
  extra: string[];
  /** A arte (public/assets/village/recado/cenas/<arte>.png), quando vários recados dividem a mesma cena. Sem ela, é o id. */
  arte?: string;
  /** Nível (1 a 3) dos recados da fábrica. Os feitos à mão servem para todos. */
  level?: number;
}

export const NOTE_SCENES: NoteScene[] = [
  {
    // bilhete: um pedido
    id: 'noite', unit: 'u5', to: 'Mom',
    voz: 'Hora de dormir. Faça um pedido para a mamãe.',
    brief: 'Peça para a mamãe: posso ler um livro na cama? Preciso do meu abajur, por favor. Antes preciso escovar os dentes.',
    say: ['Can I read a book in bed?', 'I need my lamp, please.', 'First I need to brush my teeth.'],
    ideas: [
      { pt: 'posso ler um livro na cama?', keys: ['read book'], chunk: 'read a book', decoys: ['to read a book', 'reads a book'], zone: [138, 280, 252, 136] },
      { pt: 'preciso do meu abajur', keys: ['lamp'], chunk: 'my lamp', decoys: ['to my lamp', 'my lamps'], zone: [545, 195, 135, 185] },
      { pt: 'antes preciso escovar os dentes', keys: ['brush teeth'], chunk: 'to brush my teeth', decoys: ['brush my teeth', 'to my teeth'], zone: [258, 495, 310, 172] },
    ],
    extra: ['want', 'a', 'water'],
  },
  {
    // conversa: a vovó pergunta, ele responde olhando a cena
    id: 'bolo', unit: 'u5', to: 'Grandma',
    ask: 'Do you want to make a cake with me? What do we need?',
    voz: 'A vovó mandou uma pergunta. Responda para ela.',
    brief: 'Responda à vovó, que perguntou se você quer fazer um bolo com ela e do que precisam: sim, um bolo rosa! Precisamos de três ovos. E eu preciso lavar as mãos.',
    say: ['Yes! A pink cake, please.', 'We need three eggs.', 'And I need to wash my hands.'],
    ideas: [
      { pt: 'sim, um bolo rosa!', keys: ['cake'], chunk: 'A pink cake', decoys: ['An pink cake', 'A pink cakes'], zone: [200, 66, 442, 220] },
      { pt: 'precisamos de três ovos', keys: ['three eggs', '3 eggs'], chunk: 'three eggs', decoys: ['three egg', 'to three eggs'], zone: [106, 432, 280, 168], um: 'arte' },
      { pt: 'e eu preciso lavar as mãos', keys: ['wash hands'], chunk: 'to wash my hands', decoys: ['wash my hands', 'to my hands'], zone: [412, 390, 292, 212] },
    ],
    extra: ['water', 'two', 'can'],
  },
  {
    // bilhete: um pedido com combinado
    id: 'bola', unit: 'u5', to: 'Dad',
    voz: 'Os amigos chamaram para o futebol. Mande um recado para o papai.',
    brief: 'Mande um recado para o papai: meus amigos querem jogar bola. Eu posso fazer a lição antes. Onde está o meu lápis?',
    say: ['My friends want to play soccer.', 'I can do my homework first.', 'Where is my pencil?'],
    ideas: [
      { pt: 'meus amigos querem jogar bola', keys: ['play soccer', 'play football', 'play ball'], chunk: 'to play soccer', decoys: ['play soccer', 'to soccer'], zone: [148, 102, 230, 244] },
      { pt: 'eu posso fazer a lição antes', keys: ['homework'], chunk: 'do my homework', decoys: ['to do my homework', 'does my homework'], zone: [104, 428, 334, 162] },
      { pt: 'onde está o meu lápis?', keys: ['pencil'], chunk: 'my pencil', decoys: ['my pencils', 'to my pencil'], zone: [460, 442, 220, 142] },
    ],
    extra: ['need', 'book', 'the'],
  },
  {
    // conversa: o papai pergunta
    id: 'cachorro', unit: 'u5', to: 'Dad',
    ask: 'Can you walk the dog today?',
    voz: 'O papai mandou uma pergunta. Responda para ele.',
    brief: 'Responda ao papai, que perguntou se você pode passear com o cachorro hoje: sim! O cachorro quer sair. Mas eu preciso das minhas botas. Posso levar um guarda-chuva?',
    say: ['Yes! The dog wants to go out.', 'But I need my boots.', 'Can I take an umbrella?'],
    ideas: [
      { pt: 'sim! o cachorro quer sair', keys: ['dog go out', 'dog out'], chunk: 'wants to go out', decoys: ['want to go out', 'wants go out'], zone: [96, 344, 318, 388] },
      { pt: 'mas eu preciso das minhas botas', keys: ['boots'], chunk: 'my boots', decoys: ['to my boots', 'my boot'], zone: [448, 512, 254, 206], um: [448, 512, 134, 206] },
      { pt: 'posso levar um guarda-chuva?', keys: ['take umbrella'], chunk: 'take an umbrella', decoys: ['to take an umbrella', 'take a umbrella'], zone: [486, 80, 182, 396] },
    ],
    extra: ['walk', 'a', 'rain'],
  },
];

/** O que a voz diz quando ele toca no selo: o pedaço inteiro daquela coisa, sempre sem o que o assunto ensina. Nunca a frase. */
export const hearOf = (idea: NoteIdeaScene): string => idea.hear ?? idea.chunk.replace(/^to /, '');

type LugarZonas = Record<string, { objetos: Record<string, Objeto & { zone: Zone; um?: 'arte' | Zone }> }>;
/** Um recado da fábrica no formato de cena: as zonas vêm do lugar, as peças erradas e a voz vêm prontas. */
export function sceneFromStock(r: RecadoGerado): NoteScene | null {
  const objs = (lugares as unknown as LugarZonas)[r.lugar]?.objetos;
  if (!objs || r.say.length !== 3 || r.ideas.length !== 3) return null;
  const ideas = r.ideas.map((i): NoteIdeaScene | null => {
    const o = objs[i.obj];
    if (!o || i.decoys?.length !== 2) return null;
    // "a red apple" de quatro maçãs: o quadro pinta só uma, que é o que o recado pede
    if (Array.isArray(o.um) && umSo(i.chunk, o)) return { pt: i.pt, keys: i.keys, chunk: i.chunk, decoys: i.decoys, zone: o.um, ...(i.ouvir ? { hear: i.ouvir } : {}) };
    return { pt: i.pt, keys: i.keys, chunk: i.chunk, decoys: i.decoys, zone: o.zone, ...(o.um ? { um: o.um } : {}), ...(i.ouvir ? { hear: i.ouvir } : {}) };
  });
  if (ideas.some((i) => !i)) return null;
  return {
    id: r.id, unit: r.unit, to: r.to, ...(r.ask ? { ask: r.ask } : {}), voz: r.voz, brief: r.brief,
    say: [r.say[0]!, r.say[1]!, r.say[2]!], ideas: ideas as [NoteIdeaScene, NoteIdeaScene, NoteIdeaScene],
    extra: r.extra, arte: r.lugar, level: r.level,
  };
}

const STOCK = RECADOS_GERADOS.map((r) => ({ r, s: sceneFromStock(r) })).filter((x): x is { r: RecadoGerado; s: NoteScene } => !!x.s);
/** Os recados da fábrica que o pai aprovou: entram no jogo junto com os feitos à mão. */
export const STOCK_SCENES: NoteScene[] = STOCK.filter((x) => x.r.aprovado).map((x) => x.s);
/** Os que ainda esperam o pai: só aparecem no painel de Teste, para ele jogar antes de aprovar. */
export const DRAFT_SCENES: NoteScene[] = STOCK.filter((x) => !x.r.aprovado).map((x) => x.s);

const PLAYABLE = [...NOTE_SCENES, ...STOCK_SCENES];
// Rascunhos entram na busca por id para o Teste abrir; nunca entram em scenesOf.
const BY_ID = new Map([...PLAYABLE, ...DRAFT_SCENES].map((s) => [s.id, s]));
export const noteScene = (id: string | undefined): NoteScene | null => (id ? BY_ID.get(id) ?? null : null);
export const scenesOf = (unit: string): NoteScene[] => PLAYABLE.filter((s) => s.unit === unit);

/** Nomes ficam com maiúscula no banco de palavras: "Mom", não "mom". */
const NOMES = new Set(['Mom', 'Dad', 'Grandma', 'Grandpa', 'Friend']);

/** O contrato do dia, no formato que o quadro, o juiz e o painel do pai já usam. */
export function noteFromScene(s: NoteScene): NoteContent {
  const model = s.say.join(' ');
  const bank = [...new Set([...model.replace(/[.,!?]/g, '').split(' ').map((w) => (/^I('|$)/.test(w) || NOMES.has(w) ? w : w.toLowerCase())), ...s.extra])];
  return {
    scene: s.id,
    brief: s.brief,
    mustInclude: s.ideas.map((i) => ({ pt: i.pt, en: i.keys })),
    templates: [s.say.map((line, i) => line.replace(s.ideas[i]!.chunk, '___')).join(' ')],
    wordBank: bank,
    model,
    hint: '',
  };
}

const DIR = '/assets/village/recado/';
export const POSTO = {
  fundo: `${DIR}posto.webp`, aro: `${DIR}aro.png`, quadro: `${DIR}quadro.png`, papel: `${DIR}papel.png`, retalho: `${DIR}retalho.png`, tinteiro: `${DIR}tinteiro.png`,
  rolo: `${DIR}rolo.png`, pincel: `${DIR}pincel.png`, mancha: [0, 1, 2].map((i) => `${DIR}mancha-${i}.png`),
} as const;
export const sceneArt = (s: NoteScene | string, v: '' | '-vazia' | '-um' = ''): string => `${DIR}cenas/${typeof s === 'string' ? s : s.arte ?? s.id}${v}.png`;

/** Folhas do falcão: quadros de 96 px, de lado, olhando para a esquerda. */
const ave = (n: string, ms: number[], loop = false) => ({ src: `${DIR}falcao-${n}.png`, w: 96, h: 96, cols: ms.length, rows: 1, ms, loop });
export const FALCAO = {
  quieto: ave('quieto', [2600, 120, 120, 110, 900, 600, 700, 160, 160, 130, 120, 110, 1800], true),
  pega: ave('pega', [60, 130, 100, 90, 110, 90, 80, 80, 160]),
  decola: ave('decola', [70, 80, 90, 80, 90, 90, 80, 80, 70, 70, 70, 70, 70]),
  voa: ave('voa', [70, 60, 70, 80, 80, 70, 60, 70], true),
  volta: ave('volta', [80, 70, 70, 80, 80, 70, 70, 70], true),
  pousa: ave('pousa', [70, 70, 70, 70, 80, 80, 80, 90, 90, 90, 100, 100, 200]),
  bolsa: ave('bolsa', [90, 80, 90, 80], true),
  entrega: ave('entrega', [70, 70, 70, 70, 80, 80, 80, 90, 90, 90, 100, 100, 200]),
} as const;
export type FalcaoAct = keyof typeof FALCAO;
