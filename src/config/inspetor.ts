// Inspetor da Vila: o emprego de quem faz o Miner Missions melhorar (docs/LABORATORIO.md).
// Só existe para a criança que o pai contratar. Todos os valores de gold e títulos ficam aqui.

export type CaseKind = 'quebrou' | 'atalho' | 'repetitivo' | 'confuso' | 'ideia';
/** As pistas na ordem em que um analista pensa. Só a primeira é obrigatória. */
export type ClueId = 'viu' | 'devia' | 'passos' | 'porque' | 'conserto';
export type InspectorRank = 'observador' | 'inspetor' | 'chefe' | 'mestre';

export const LAB_ART = '/assets/village/lab/';

export interface KindDef {
  id: CaseKind;
  label: string;
  icon: string;
  /** O que aparece ao escolher: uma linha, para ele se reconhecer. */
  hint: string;
  /** A pergunta de cada pista muda com o tipo. Sem pergunta, a pista não aparece. */
  ask: Partial<Record<ClueId, string>>;
}

export const KINDS: KindDef[] = [
  {
    id: 'quebrou', label: 'Quebrou', icon: `${LAB_ART}quebrou.png`, hint: 'Algo não funciona',
    ask: { viu: 'O que aconteceu?', devia: 'O que devia acontecer?', passos: 'O que você fez antes, passo a passo?', porque: 'Por que você acha que quebrou?', conserto: 'Como você consertaria?' },
  },
  {
    id: 'atalho', label: 'Dá para burlar', icon: `${LAB_ART}atalho.png`, hint: 'Um jeito de ganhar sem fazer',
    ask: { viu: 'Qual é o truque?', devia: 'Como era para ganhar de verdade?', passos: 'Como se faz o truque, passo a passo?', porque: 'O que o jogo esqueceu de conferir?', conserto: 'Como fechar esse atalho?' },
  },
  {
    id: 'repetitivo', label: 'Repete demais', icon: `${LAB_ART}repetitivo.png`, hint: 'Já cansou',
    ask: { viu: 'O que repete?', passos: 'Quantas vezes e em quais dias?', porque: 'Por que isso cansa?', conserto: 'O que deixaria diferente a cada dia?' },
  },
  {
    id: 'confuso', label: 'Confunde', icon: `${LAB_ART}confuso.png`, hint: 'Ninguém entende de primeira',
    ask: { viu: 'O que confundiu?', devia: 'O que você achou que era?', porque: 'Quem mais ia se confundir? Por quê?', conserto: 'Como ficaria claro?' },
  },
  {
    id: 'ideia', label: 'Tive uma ideia', icon: `${LAB_ART}ideia.png`, hint: 'Pode ficar melhor',
    ask: { viu: 'Qual é a ideia?', porque: 'O que ela resolve? Para quem?', passos: 'Como funcionaria, passo a passo?', conserto: 'O que pode dar errado com ela?' },
  },
];
export const KIND: Record<CaseKind, KindDef> = Object.fromEntries(KINDS.map((k) => [k.id, k])) as Record<CaseKind, KindDef>;

export const CLUE_ICON: Record<ClueId, string> = {
  viu: `${LAB_ART}viu.png`, devia: `${LAB_ART}devia.png`, passos: `${LAB_ART}passos.png`, porque: `${LAB_ART}porque.png`, conserto: `${LAB_ART}conserto.png`,
};
export const CLUE_ORDER: ClueId[] = ['viu', 'devia', 'passos', 'porque', 'conserto'];

/** Com que frequência acontece: a pergunta que todo analista faz. */
export const REPEATS = [
  { id: 'sempre', label: 'Toda vez' },
  { id: 'as-vezes', label: 'Às vezes' },
  { id: 'uma', label: 'Vi uma vez' },
] as const;
export type RepeatId = (typeof REPEATS)[number]['id'];

// ---------- pagamento ----------

/** Tamanho do problema (o pai decide): 1 detalhe, 2 atrapalha, 3 estraga o jogo. */
export const IMPACT_GOLD = [0, 1, 2, 3] as const;
/** Força da explicação: 1 contou, 2 mostrou como repetir, 3 explicou a causa ou a solução. Vale mais que o tamanho. */
export const EXPLAIN_GOLD = [0, 1, 3, 5] as const;
/** Contar um atalho vale mais do que usar. */
export const SHORTCUT_EXTRA = 2;
/** A melhoria entrou no jogo de verdade. */
export const SHIPPED_GOLD = 5;
/** Teto do extra dos casos por envelope. O salário e a ronda ficam de fora. */
export const BONUS_CAP = 20;
/** Casos aprovados na semana para ganhar o salário (pai, 10/12/2026). */
export const SALARY_CASES = 2;
/** Extra da ronda da semana, uma vez por semana (pai, 10/12/2026). */
export const ROUND_GOLD = 1;

export const IMPACT_LABEL = ['', 'Detalhe', 'Atrapalha', 'Estraga o jogo'] as const;
export const EXPLAIN_LABEL = ['', 'Contou o que viu', 'Mostrou como repetir', 'Explicou a causa ou a solução'] as const;

export interface RankDef {
  id: InspectorRank;
  name: string;
  badge: string;
  /** Gold por semana com pelo menos SALARY_CASES casos aprovados. */
  salary: number;
  /** Casos aprovados, casos com explicação completa e melhorias que entraram no jogo. */
  need: { approved: number; explained: number; shipped: number };
}

export const INSPECTOR_RANKS: RankDef[] = [
  { id: 'observador', name: 'Observador', badge: `${LAB_ART}titulo-1.png`, salary: 5, need: { approved: 0, explained: 0, shipped: 0 } },
  { id: 'inspetor', name: 'Inspetor', badge: `${LAB_ART}titulo-2.png`, salary: 8, need: { approved: 4, explained: 1, shipped: 0 } },
  { id: 'chefe', name: 'Inspetor-chefe', badge: `${LAB_ART}titulo-3.png`, salary: 12, need: { approved: 10, explained: 4, shipped: 1 } },
  { id: 'mestre', name: 'Mestre dos Sistemas', badge: `${LAB_ART}titulo-4.png`, salary: 16, need: { approved: 24, explained: 10, shipped: 5 } },
];

// ---------- ronda da semana ----------

export interface RoundDef {
  id: string;
  title: string;
  /** Um pedido curto e direto: cabe num bilhete e aparece quando ele pega a lupa. */
  ask: string;
  /** O que ela treina (para o pai e para o registro). */
  trains: 'empatia' | 'limites' | 'economia' | 'probabilidade' | 'tempo' | 'linguagem' | 'excecao' | 'comparacao';
  /** O tipo já vem escolhido: na ronda ele não para para classificar. */
  kind: CaseKind;
  /** As perguntas da própria missão, nas mesmas cinco pistas. */
  clues: Partial<Record<ClueId, string>>;
}

/** Uma inspeção dirigida por semana: ensina a olhar de um jeito diferente a cada vez. */
export const ROUNDS: RoundDef[] = [
  { id: 'olhos-7', title: 'Olhos de 7 anos', ask: 'Ache um lugar em que uma criança de 7 anos ia travar.', trains: 'empatia', kind: 'confuso',
    clues: { viu: 'Onde ela ia travar?', devia: 'O que ela ia achar que era?', porque: 'Por que ela não ia entender?', conserto: 'Como ficaria fácil para ela?' } },
  { id: 'trapaceiro', title: 'O trapaceiro', ask: 'Tente ganhar algo sem fazer o trabalho.', trains: 'limites', kind: 'atalho',
    clues: { viu: 'Qual é o truque?', passos: 'Como se faz, passo a passo?', porque: 'O que o jogo esqueceu de conferir?', conserto: 'Como fechar esse atalho?' } },
  { id: 'preco-justo', title: 'Preço justo', ask: 'Compare 3 preços da Vila. Qual está errado?', trains: 'economia', kind: 'ideia',
    clues: { viu: 'O que está com o preço errado?', passos: 'Quais são os 3 preços que você comparou?', porque: 'Está caro ou barato demais? Por quê?', conserto: 'Qual seria o preço justo?' } },
  { id: 'cronometro', title: 'Cronômetro', ask: 'Ache algo que demora mais do que devia.', trains: 'tempo', kind: 'repetitivo',
    clues: { viu: 'O que demora demais?', passos: 'Quanto tempo leva? Conte os segundos.', porque: 'Por que demora tanto?', conserto: 'Como ficaria mais rápido?' } },
  { id: 'palavra-dificil', title: 'Palavra difícil', ask: 'Ache uma frase que podia ser mais simples.', trains: 'linguagem', kind: 'confuso',
    clues: { viu: 'Qual é a frase?', devia: 'O que alguém pode entender errado?', porque: 'Qual palavra atrapalha? Por quê?', conserto: 'Como você escreveria?' } },
  { id: 'dedo-nervoso', title: 'Dedo nervoso', ask: 'Aperte um botão várias vezes seguidas. Acontece algo estranho?', trains: 'excecao', kind: 'quebrou',
    clues: { viu: 'O que aconteceu?', devia: 'O que devia acontecer?', passos: 'Que botão foi e quantas vezes?', porque: 'Por que você acha que acontece?', conserto: 'Como você consertaria?' } },
  { id: 'sorte', title: 'Sorte ou conta?', ask: 'Ache algo que depende de sorte e tente 10 vezes.', trains: 'probabilidade', kind: 'ideia',
    clues: { viu: 'O que depende de sorte?', passos: 'O que saiu nas 10 tentativas?', porque: 'Parece justo? Por quê?', conserto: 'O que você mudaria?' } },
  { id: 'deja-vu', title: 'De novo?', ask: 'Ache algo que você já viu 3 vezes nesta semana e cansou.', trains: 'comparacao', kind: 'repetitivo',
    clues: { viu: 'O que você viu de novo?', passos: 'Quantas vezes e em quais dias?', porque: 'Por que isso cansa?', conserto: 'O que deixaria diferente a cada dia?' } },
  { id: 'primeiro-dia', title: 'Primeiro dia', ask: 'Finja que nunca jogou. Ache o que ninguém explicou.', trains: 'empatia', kind: 'confuso',
    clues: { viu: 'O que ninguém explicou?', devia: 'O que alguém novo ia achar que é?', porque: 'Por que faz falta saber isso?', conserto: 'Como o jogo mostraria, sem texto comprido?' } },
  { id: 'fim-do-dia', title: 'Guardião do gold', ask: 'Ache o lugar que dá mais gold por minuto.', trains: 'economia', kind: 'ideia',
    clues: { viu: 'Que lugar é esse?', passos: 'Como você contou?', porque: 'Isso é bom ou ruim? Por quê?', conserto: 'O que você mudaria?' } },
  { id: 'tela-pequena', title: 'Tela pequena', ask: 'Abra o jogo num celular. Ache o que ficou apertado.', trains: 'excecao', kind: 'quebrou',
    clues: { viu: 'O que ficou apertado?', devia: 'Como devia aparecer?', porque: 'Por que isso atrapalha?', conserto: 'Como você arrumaria?' } },
  { id: 'outro-jogo', title: 'Espião', ask: 'Ache algo que um jogo que você adora faz melhor.', trains: 'comparacao', kind: 'ideia',
    clues: { viu: 'Que jogo é, e o que ele faz melhor?', passos: 'Como funciona lá?', porque: 'Por que isso é divertido?', conserto: 'Como ficaria aqui na Vila?' } },
];
