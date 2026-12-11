// Trilha CreateAI do Laboratório. Não entra nos 14 treinos nem no título.
// A ferramenta é a oficial: https://createai.microbit.org/ (Chrome ou Edge, micro:bit V2).
// Abre quando o treino 5 (dado, sensor de movimento) está aprovado.

export interface CreateAiLesson {
  n: number;
  title: string;
  /** Uma ideia. É o que a lição ensina. */
  idea: string;
  uses: string;
  /** Uma frase do que esta lição pede, na lista. */
  job: string;
  /** Um botão do site por vez. `button` é a palavra em inglês que aparece na tela. */
  beats: Array<{ button: string; say: string; hint: string }>;
  steps: string[];
  /** O que fazer quando o modelo erra. O erro é a aula. */
  whenWrong: string;
  worksWhen: string[];
  hints: string[];
  deliveryQuestion?: string;
  /** Vídeos oficiais da fundação. A voz é em inglês; a legenda pode ir para português. */
  videos: Array<{ title: string; id: string; minutes: string; lang: 'legenda' }>;
  time: string;
  xp: number;
  unlocks: number[];
  competencies: string[];
}

export const CREATE_AI_URL = 'https://createai.microbit.org/';

/** 1:44. Mostra o gesto virando ação na tela. */
const VIDEO_VER = { title: 'O que acontece', id: 'kqNy5N3WLtM', minutes: '1:44', lang: 'legenda' as const };
/** 6:24. Mostra conectar, gravar, treinar e baixar. */
const VIDEO_FAZ = { title: 'Conectar, gravar e treinar', id: 'yWl3WxDE6QI', minutes: '6:24', lang: 'legenda' as const };

/** O dado (treino 5) é a porta: ele já viu a placa sentir o chacoalho. */
export const CREATE_AI_GATE = 5;

/** O desenho de cada lição: dois gestos, duas mãos que se confundem, mão em repouso, placa sem cabo. */
export const createAiIcon = (n: number): string => `/assets/village/lab/${{ 1: 'gestos', 2: 'ia3', 3: 'parado', 4: 'ia4' }[n] ?? 'ia1'}.png`;

export const createAiTemplateId = (n: number): string => `cai-${n}`;

export function parseCreateAiTemplate(templateId: string | undefined): number | null {
  const m = /^cai-(\d+)$/.exec(templateId || '');
  if (!m) return null;
  const n = Number(m[1]);
  return CREATE_AI.some((lesson) => lesson.n === n) ? n : null;
}

/** Lição 1 abre com o dado feito. Cada aprovação abre a seguinte. */
export function createAiToOpen(trainingsDone: number[], approvedLessons: number[]): number[] {
  if (!trainingsDone.includes(CREATE_AI_GATE)) return [];
  const first = CREATE_AI[0]?.n;
  if (!first) return [];
  const open = new Set<number>([first]);
  const approved = new Set(approvedLessons);
  for (const lesson of CREATE_AI) {
    if (!approved.has(lesson.n)) continue;
    for (const next of lesson.unlocks) {
      if (CREATE_AI.some((item) => item.n === next)) open.add(next);
    }
  }
  return [...open].sort((a, b) => a - b);
}

export const CREATE_AI: CreateAiLesson[] = [
  {
    n: 1,
    title: 'Dois gestos bem diferentes',
    job: 'Grava aceno e palma.',
    idea: 'A máquina não entende o gesto. Ela compara o balanço de agora com os exemplos que você gravou.',
    uses: 'micro:bit V2, cabo USB, 2 pilhas AAA, Chrome ou Edge.',
    beats: [
      { button: 'New project', say: 'Aperta New project. O nome é Aceno. Aperta Create project.', hint: 'New project fica na primeira tela, em My projects.' },
      { button: 'Connect', say: 'Liga o cabo e aperta Connect. Reset três vezes, até o desenho do Bluetooth. O gráfico mexe quando você mexe.', hint: 'Sem o desenho do Bluetooth, aperta o reset de novo, devagar, três vezes.' },
      { button: 'Record', say: 'Em Name of action, escreve Aceno. Aperta Record e já começa a acenar. Oito vezes.', hint: 'Record é o botão redondo da ação. Exemplo gravado parado ensina errado: apaga e grava de novo.' },
      { button: 'Add action', say: 'Aperta Add action. O nome é Palma. Record, com um tranco curto. Oito vezes.', hint: 'Palma é curta. Aceno atravessa. Se os gráficos ficarem iguais, apaga e grava de novo.' },
      { button: 'Train model', say: 'Aperta Train model. Faz um gesto de cada vez. Aceno acende Aceno. Palma acende Palma.', hint: 'Se errar, volta em Record, grava mais, já em movimento, e aperta Train model de novo.' },
    ],
    steps: [
      'Aperta New project. O nome é Aceno. Aperta Create project.',
      'Liga o cabo e aperta Connect. Reset três vezes, até o desenho do Bluetooth.',
      'Grava Aceno e Palma no Record, oito vezes cada, e aperta Train model.',
    ],
    videos: [VIDEO_VER, VIDEO_FAZ],
    whenWrong: 'Aceno vai para o lado. Palma é um tranco curto. Se os dois gráficos ficarem iguais, apague e grave de novo, já em movimento.',
    worksWhen: ['na tela do CreateAI, aceno e palma, um de cada vez, acendem a ação certa.'],
    hints: [
      'A luz de trás acendeu? As pilhas estão firmes? No Bluetooth, o desenho apareceu nos LEDs?',
      'O gráfico se mexe quando você balança? Se ficar reto, a placa não está falando com o computador.',
      'Você começou o gesto no mesmo instante do Gravar? Exemplo gravado parado ensina o contrário.',
      'Tem pelo menos 3 exemplos em cada ação? Oito deixa a máquina mais firme.',
      'Aceno é longo, para o lado. Palma é curta. Se saíram iguais, apague os dois e grave de novo.',
    ],
    time: '25 min',
    xp: 20,
    unlocks: [2],
    competencies: ['ia'],
  },
  {
    n: 2,
    title: 'Quando ela confunde',
    job: 'Faz dois acenos parecidos e conserta.',
    idea: 'Gestos parecidos desenham ondas parecidas. A máquina erra, e o conserto é um exemplo mais claro.',
    uses: 'o mesmo projeto da lição 1, no Chrome ou no Edge.',
    beats: [
      { button: 'Add action', say: 'Aperta Add action. O nome é Aceno curto. Record cinco vezes, um sacode rápido.', hint: 'É o mesmo projeto da lição 1. Add action fica embaixo das ações.' },
      { button: 'Add action', say: 'Add action de novo. O nome é Aceno longo. Record cinco vezes, devagar, parecido com o curto.', hint: 'Parecido de propósito. A aula é ver a máquina errar.' },
      { button: 'Train model', say: 'Aperta Train model e faz os dois. A barra sobe no gesto errado.', hint: 'Número alto é a aposta dela. Número baixo nos dois é um "não sei", não é a placa quebrada.' },
      { button: 'Record', say: 'Apaga a amostra em que a onda ficou reta. Grava de novo: um bem rápido e um que atravessa. Train model outra vez.', hint: 'O lixo fica na amostra, não na ação inteira. Uma ação não apaga a outra.' },
    ],
    steps: [
      'Cria Aceno curto e Aceno longo, parecidos de propósito.',
      'Train model. A barra sobe no gesto errado.',
      'Apaga a amostra reta, grava os dois bem diferentes e treina de novo.',
    ],
    videos: [VIDEO_FAZ],
    whenWrong: 'Número alto na barra quer dizer que ela aposta nesse gesto. Número baixo nos dois quer dizer que ela não sabe. Isso não é a placa quebrada: os exemplos ainda parecem iguais.',
    worksWhen: ['depois do conserto, os dois acenos acertam na maior parte das vezes, e você conta qual exemplo apagou.'],
    deliveryQuestion: 'Quais dois gestos ela confundiu, e o que você mudou nos exemplos?',
    hints: [
      'As pilhas e a conexão da lição 1 ainda valem.',
      'Se as duas ações desenham a mesma onda, a máquina não tem como separar.',
      'Um exemplo parado no meio dos acenos ensina errado. Apague esse.',
      'O curto tem que ser curto de verdade, e o longo tem que atravessar. Não encolha os dois.',
      'Certeza baixa nos dois é um "não sei". Grave mais exemplos, um bem diferente do outro.',
    ],
    time: '30 min',
    xp: 25,
    unlocks: [3],
    competencies: ['ia'],
  },
  {
    n: 3,
    title: 'O gesto parado',
    job: 'Ensina o quieto, para não virar aceno.',
    idea: 'Sem uma ação para "não é nenhum desses", qualquer mexidinha vira o gesto mais parecido.',
    uses: 'o mesmo projeto, placa na mão e também parada na mesa.',
    beats: [
      { button: 'Train model', say: 'Fica quieto com a placa na mão. Vê se a tela marca Aceno mesmo assim.', hint: 'Se marcar Aceno no quieto, falta uma ação para o parado.' },
      { button: 'Add action', say: 'Aperta Add action. O nome é Parado. Record oito vezes: na mão e com a placa na mesa.', hint: 'Record no quieto de verdade. Um balanço sem querer vira aceno.' },
      { button: 'Train model', say: 'Aperta Train model. Parado fica em Parado. Aceno e palma continuam certos.', hint: 'Se o quieto ainda dispara, grava mais Parado sentado e em pé.' },
    ],
    steps: [
      'Fica quieto e vê se a tela marca Aceno.',
      'Add action, nome Parado, Record na mão e na mesa.',
      'Train model. Parado continua parado.',
    ],
    videos: [VIDEO_FAZ],
    whenWrong: 'A máquina sempre escolhe o exemplo mais parecido. Sem o Parado, o quieto parece um aceno fraco. O Parado é o gesto que segura esse alarme.',
    worksWhen: ['parado fica na ação Parado, e aceno e palma continuam certos.'],
    deliveryQuestion: 'O que a tela marcava quando você ficava parado, antes da ação Parado?',
    hints: [
      'A placa ainda está conectada? O gráfico mexe quando você mexe, e quase para quando você para?',
      'Os exemplos de Parado foram gravados quieto de verdade, ou você balançou sem querer?',
      'Parado é uma ação, igual ao aceno. Ela está na lista, com exemplos?',
      'Grave o quieto em mais de um jeito. Sentado e em pé não desenham a mesma onda.',
      'Se o aceno ficou fraco depois do Parado, grave mais acenos grandes. Uma ação não apaga a outra.',
    ],
    time: '20 min',
    xp: 25,
    unlocks: [4],
    competencies: ['ia'],
  },
  {
    n: 4,
    title: 'Levar o que ela aprendeu',
    job: 'Põe o coração na placa e tira o cabo.',
    idea: 'O modelo vira um bloco. Quando o aceno começa, a placa reage sozinha, longe do computador.',
    uses: 'micro:bit V2, pilhas, o projeto treinado. A placa V1 não roda o modelo.',
    beats: [
      { button: 'Edit in MakeCode', say: 'No CreateAI, aperta Edit in MakeCode.', hint: 'Esse botão aparece depois do Train model. Se não achar, treina de novo.' },
      { button: 'on ML', say: 'A gaveta se chama Machine Learning. No aceno, um coração. Na palma, uma nota. No parado, limpa a tela.', hint: 'on ML Aceno start quer dizer: quando o aceno começar. O nome da ação é o que você escreveu.' },
      { button: 'Download', say: 'Aperta Download. Tira o cabo e testa com as pilhas. Aceno mostra o coração.', hint: 'Baixar na mesma placa desliga ela do CreateAI. O gesto de verdade é com as pilhas, não no simulador.' },
    ],
    steps: [
      'Aperta Edit in MakeCode.',
      'Coração no aceno, nota na palma, limpar a tela no parado.',
      'Download, tira o cabo e testa com as pilhas.',
    ],
    videos: [VIDEO_FAZ],
    whenWrong: 'No simulador do MakeCode o gesto não mexe a placa: o menu "ML event" só testa o bloco. O gesto de verdade é na placa, com as pilhas.',
    worksWhen: ['longe do computador, aceno mostra o coração, palma mostra a nota, e parado apaga a tela.'],
    deliveryQuestion: 'O que a placa faz sozinha, longe do computador?',
    hints: [
      'As pilhas estão boas? Sem o cabo, elas é que alimentam.',
      'O arquivo baixou até a luz de trás parar de piscar?',
      'Os blocos estão na gaveta Machine Learning, e o nome da ação é o mesmo que você gravou?',
      'Coração dentro do aceno, nota dentro da palma, limpar tela dentro do Parado. Um bloco em cada.',
      'Se nada muda longe do cabo, o modelo não foi junto. Baixe de novo pelo botão do MakeCode, não por um projeto antigo.',
    ],
    time: '30 min',
    xp: 30,
    unlocks: [],
    competencies: ['ia'],
  },
];
