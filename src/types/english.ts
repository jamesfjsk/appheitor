// ========================================
// Arena de Inglês, "A Base" (Etapa 1): modelo de dados
// Espelha a seção 3 de docs/ARENA_INGLES_ETAPA1.md. Sem imports de Firebase:
// datas viajam como string ISO para que os módulos puros rodem em Node.
// ========================================

import type { EnglishGameId } from './index';

export type Material = 'madeira' | 'pedra' | 'ferro' | 'redstone';
/** 'dilema' entrou no lugar da Carta em 12/12/2026; 'letter' fica para os planos antigos. */
export type ContractType = 'merchant' | 'letter' | 'note' | 'forge' | 'dilema';
export type BuildingId = 'fornalha' | 'bau' | 'cerca' | 'torre' | 'mesa' | 'campinho' | 'arena' | 'cofre' | 'agenda' | 'mercado';
export type Relation = 'on' | 'in' | 'under' | 'next_to';
export type ContractStatus = 'open' | 'done';
export type LetterGenre = 'letter' | 'scout_report' | 'dialogue' | 'notice' | 'list';
export type LetterQuestionKind = 'decision' | 'comprehension' | 'inference';
export type NoteErrorTag = 'plural' | 'article' | 'verb' | 'spelling' | 'word_order' | 'preposition' | 'other';
export type ScaffoldStage = 0 | 1 | 2;
export type MaterialCount = 0 | 1 | 2 | 3;

/** `englishSessions.game` aceita os jogos antigos e os contratos novos */
export type EnglishSessionGame = EnglishGameId | ContractType | 'redstone';

// ---------- Comerciante ----------

export interface MerchantSpot {
  id: string;
  label: string;
  image: string;
  relations: Relation[];
}

export interface MerchantItem {
  id: string;
  label: string;
  plural: string;
  image: string;
}

export interface MerchantStep {
  item: string;
  qty: 1 | 2 | 3;
  relation: Relation;
  spot: string;
}

/** Estado final de um item na sala, como a tela entrega para avaliação */
export interface MerchantPlacement {
  item: string;
  qty: number;
  relation: Relation;
  spot: string;
}

export interface MerchantContent {
  /** 4-6 lugares sorteados por código a partir de MERCHANT_SPOTS */
  spots: MerchantSpot[];
  /** Bandeja: um item a mais que os passos, como distrator */
  items: { id: string; stock: number }[];
  /** 2 (n1) a 4 (n3) passos gerados por código; item nunca repete; spot repete só no n3 */
  steps: MerchantStep[];
  /** Uma frase por passo (a IA reescreve a frase de reserva com variação) */
  sentences: string[];
  /** Mesma frase com item e lugar trocados por ___ (gerado por código) */
  gapped: string[];
  translation: string[];
}

// ---------- Carta ----------

export interface LetterQuestion {
  kind: LetterQuestionKind;
  /** Inglês, dentro de maxWords e da gramática do nível */
  question: string;
  /** 4 opções em inglês, mesma forma gramatical; embaralhadas em código */
  options: string[];
  answer: number;
  /** Trecho literal do texto que justifica (validado como substring) */
  evidence: string;
  /** Português, 1 linha */
  explanation: string;
}

export interface LetterContent {
  genre: LetterGenre;
  title: string;
  sender: string;
  text: string;
  /** Só palavras fora do vocabulário conhecido e presentes no texto */
  glossary: { en: string; pt: string }[];
  questions: LetterQuestion[];
  translation: string;
}

// ---------- Recado ----------

/** pt = como a dica descreve a informação; en = variantes aceitas na pré-checagem */
export interface NoteInfo {
  pt: string;
  en: string[];
}

export interface NoteContent {
  /** Cena do posto do Olheiro (config/recados.ts). Sem ela, o Recado abre no quadro antigo. */
  scene?: string;
  /** Português */
  brief: string;
  /** 3 informações obrigatórias */
  mustInclude: NoteInfo[];
  /** Moldes do nível (a tela mostra um, conforme scaffoldStage) */
  templates: string[];
  /** 10-14 palavras em forma base (sem números, sem plural), com 3 distratoras */
  wordBank: string[];
  /** Resposta-modelo escondida (vai ao juiz e ao painel) */
  model: string;
  /** Dica de estrutura em PT (nível 3); '' nos outros */
  hint: string;
}

// ---------- Ferraria ----------

/** Barra de um assunto antigo, no fim da Ferraria. Com `key`, é uma que ele errou e está na fila; sem, é a barra da medalha. */
export interface ForgeOld {
  unit: string;
  key?: string;
}

export type ForgeItem = (
  /** `decoy`: peça errada que fica na brasa junto com as certas. */
  | { kind: 'scramble'; words: string[]; decoy?: string; answer: string; rule: string; audio?: string }
  | { kind: 'gap'; sentence: string; options: string[]; answer: number; rule: string }
  | { kind: 'typed'; prompt: string; sentence: string; accepted: string[]; rule: string }
) & {
  old?: ForgeOld;
  /** Tradução, mostrada quando a barra fica pronta. */
  pt?: string;
  /** Palavras da frase que acendem no erro. Sem isto, quem escolhe é clue.ts. */
  clue?: number[];
  /** Ferraria misturada: de que assunto veio. Vale material e mexe na medalha. */
  from?: string;
};

/** As formas de uma barra, da mais fácil para a mais difícil: escolher entre 2, entre 3, montar, escrever. */
export type ForgeKind = 'choose' | 'gap' | 'build' | 'type';
export type ForgeStep = 1 | 2 | 3 | 4;
/** A mesma frase nas formas que ela sabe ter. */
export interface ForgeSlot {
  choose: ForgeItem;
  gap: ForgeItem;
  build?: ForgeItem;
  type?: ForgeItem;
}

export type ForgeItemKind = ForgeItem['kind'];

/** Alvo gramatical da Ferraria: ordem gera scramble; forma gera gap/typed */
export interface ForgeTarget {
  id: string;
  label: string;
  kind: 'order' | 'form';
}

export interface ForgeLesson {
  name: string;
  text: string;
  examples: { en: string; pt: string }[];
  wrong: string;
  right: string;
}

export interface ForgeContent {
  target: string;
  /** 6 itens da unidade, que valem o material e o selo, e até 2 de assuntos antigos no fim */
  items: ForgeItem[];
  unitId?: string;
  dayInUnit?: number;
  lesson?: ForgeLesson;
  /** A escada: as 6 frases do dia em todas as formas. Sem isto (plano antigo), valem as barras de `items`. */
  ladder?: ForgeSlot[];
  /** Passo em que a escada começa hoje. */
  start?: ForgeStep;
  /** Abre com a lição: assunto novo, ou o último dia foi ruim. */
  lessonFirst?: boolean;
}

// ---------- Dilema do Sábio ----------

export type DilemaLado = 'a' | 'b';

/** Cópia do dilema do banco (data/dilemas) no dia em que entrou no plano: o plano não muda se o banco mudar. */
export interface DilemaContent {
  dilemaId: string;
  titulo: string;
  conta: string;
  lados: Record<DilemaLado, string>;
  ese: Record<DilemaLado, string>;
  pistas: Record<DilemaLado, string[]>;
}

/** O que ele fez no Dilema: o lado e o motivo antes e depois do "e se...?". */
export interface DilemaAnswer {
  lado1: DilemaLado;
  motivo1: string;
  lado2: DilemaLado;
  motivo2: string;
}

/** A leitura do Sábio. Não existe lado certo: vale se o motivo faz sentido e se ele pensou no "e se...?". */
export interface DilemaJudgement {
  /** O motivo 1 explica a escolha (não é "sei lá", nem só repetir o lado). */
  motivo1: boolean;
  /** O motivo 2 responde ao "e se...?" (mantendo ou mudando de lado). */
  motivo2: boolean;
  /** Fala final do Sábio para ESTA resposta: curta, sem dar lição de moral. */
  fala: string;
  /** false quando a IA não respondeu e a leitura foi feita em código. */
  ia: boolean;
}

// ---------- Contratos ----------

export interface ContractBase {
  id: string;
  type: ContractType;
  /** Nível usado neste contrato. O plano guarda o teto do painel. */
  level?: number;
  material: Material;
  theme: string;
  title: string;
  version: number;
  status: ContractStatus;
  result: ContractResult | null;
  retryUsed: boolean;
}

export type Contract = ContractBase &
  (
    | { type: 'merchant'; content: MerchantContent }
    | { type: 'letter'; content: LetterContent }
    | { type: 'note'; content: NoteContent }
    | { type: 'forge'; content: ForgeContent }
    | { type: 'dilema'; content: DilemaContent }
  );

export interface NoteError {
  wrong: string;
  fix: string;
  tag: NoteErrorTag;
  /** true só quando o leitor não entende. Falta de "to" ou de artigo nunca fica true. */
  meaningLost?: boolean;
}

/** Ideia do pedido, julgada pelo sentido, com qualquer palavra e em qualquer ordem. */
export interface NoteIdea {
  pt: string;
  ok: boolean;
}

export interface NoteLesson {
  pt: string;
  say: string;
}

export interface NoteJudgement {
  isEnglish: boolean;
  errors: NoteError[];
  /** Uma entrada por ideia do pedido. Ausente só no julgamento antigo. */
  ideas?: NoteIdea[];
  /** Informações (pt) que faltaram. Com a IA no ar, sai de `ideas`; o `missingInfos` local só entra se a IA falhar. */
  missing: string[];
  /** Edição mínima do texto da criança */
  corrected: string;
  /** Explicação do professor para ESTE recado e ESTE erro */
  note: string;
  /** Uma fala por informação do pedido */
  lessons?: NoteLesson[];
  /** Calculado em código (scoring.noteScore) */
  score: 0 | 1 | 2 | 3;
  /** A IA não leu (fora do ar, sem chave, demorou): a nota veio da conferência local e não decide se o recado vale. */
  offline?: true;
}

export interface ContractOutcome {
  score: number;
  max: number;
  materialEarned: MaterialCount;
  answer?: string;
  correction?: NoteJudgement;
  /** Dilema do Sábio: o que ele escolheu e escreveu, e a leitura do Sábio. */
  dilema?: DilemaAnswer & { leitura: DilemaJudgement };
  /** listens, textShown, glossaryHovers, evidenceHits... */
  details?: Record<string, unknown>;
}

export interface ContractResult extends ContractOutcome {
  rewarded: boolean;
  xp: number;
  gold: number;
  durationSec: number;
  /** ISO */
  finishedAt: string;
}

// ---------- Plano do dia e base ----------

export type PlanSource = 'ai' | 'offline' | 'mixed';

export interface DailyPlan {
  id: string;
  userId: string;
  date: string;
  level: number;
  status: 'generating' | 'ready';
  /** ISO; lease de 3 min */
  generatingAt: string | null;
  /** ids na ordem do quadro */
  order: string[];
  /** Atualizações por caminho contracts.c2.result */
  contracts: Record<string, Contract>;
  /** Preenchido na transação de conclusão */
  rewardedIds: string[];
  generatedAt: string | null;
  source: PlanSource;
  reviewedByParent: boolean;
  /** Pedido feito ontem pela Mesa */
  themeRequest: string | null;
}

export interface BaseDoc {
  userId: string;
  level: number;
  materials: Record<Material, number>;
  buildings: Record<BuildingId, number>;
  /** 0 molde+banco; 1 só banco; 2 o banco fica na dica grátis, depois da primeira tentativa */
  scaffoldStage: ScaffoldStage;
  /** Notas 3 seguidas no Recado (retira o andaime) */
  noteStreak3: number;
  /** Lemas vistos (glossário lido, itens do Comerciante, substantivos do Recado) */
  vocab: Record<string, { seen: number; lastDate: string }>;
  /** C1–C3 da Carta. Sem o campo, começa na C1. */
  letterLevel?: 1 | 2 | 3;
  letterPerfectStreak?: number;
  letterWeakStreak?: number;
  /** Unidade aberta. Sem o campo, a próxima Ferraria começa na U1. */
  unit?: { id: string; startedOn: string; forges: { date: string; first: number; max: number }[] };
  /** `review`: passou sem selo. `dull`: errou na revisão e a medalha perdeu o brilho. `last`: última revisão. `hits`: acertos na revisão de quem passou sem selo. `quick`: ganhou no primeiro dia, e a primeira revisão vem em 3 dias. */
  units?: Record<string, { sealedOn?: string; review?: true; dull?: true; last?: string; hits?: number; quick?: true }>;
  /** Nível do Comerciante. Sem o campo, começa pelo desempenho, sob o teto do painel. */
  merchantLevel?: number;
  merchantWeakStreak?: number;
  /** Barras erradas, que voltam em 1, 3 e 7 dias. */
  reviewQueue?: { key: string; unit?: string; box: 1 | 3 | 7; due: string; item: ForgeItem }[];
  contractsDone: number;
  /** Entregas do Comerciante concluídas (sobe o nível da Mina pelo desempenho) */
  merchantDone: number;
  /** Entregas do Comerciante com todos os pedidos de primeira */
  merchantPerfect: number;
  daysPlayed: number;
  streakDays: number;
  lastPlayedDate: string;
  /** Escolhido na Mesa para amanhã */
  themeRequest: string | null;
  updatedAt: string;
}
