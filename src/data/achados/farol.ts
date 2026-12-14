import type { Find } from './types';

/**
 * Fatos conferidos: o farol ficava na ilha de Faros, no porto de Alexandria (Egito), cidade fundada por Alexandre, o
 * Grande, em 331 a.C.; ficou pronto por volta de 280 a.C. (Ptolomeu II); tinha mais de 100 metros; era uma das Sete
 * Maravilhas do Mundo Antigo; três andares (base quadrada, meio de oito lados, topo redondo), descritos por Ibn al-Shaykh
 * no século XII com uns 56, 27 e 7 metros; fogo no alto à noite; terremotos de 1303 e 1323 derrubaram a torre; em 1477 o
 * sultão Qaitbay fez um forte no mesmo lugar com as pedras dela; em 1994 arqueólogos acharam blocos no fundo do porto;
 * "farol" (e faro, phare) vem do nome da ilha. "Farinha" vem do latim farina e "faraó", do egípcio "casa grande".
 * Quanto mais alto o fogo, mais longe ele aparece por cima da curva do mar.
 */
export const FAROL: Find = {
  id: 'farol',
  place: 'ruinas',
  name: 'Farol de Alexandria',
  reveal: 'É o Farol de Alexandria, no Egito. Foi uma das sete maravilhas do mundo antigo.',
  mystery: {
    ask: 'O que essas pedras escondem?',
    options: [
      { text: 'Uma torre de luz', art: 'tag-farol' },
      { text: 'Um castelo', art: 'tag-castelo' },
      { text: 'Um templo', art: 'tag-templo' },
    ],
    right: 0,
    bet: 'Seu palpite fica pendurado aqui. Vamos tirar as pedras para ver.',
  },
  // ladrilhos: 0 a 3 em cima, 4 a 7 no meio, 8 a 11 embaixo (medidas da imagem dos ladrilhos)
  spots: [
    [545, 424, 10], [79, 424, 10], [236, 424, 10], [393, 424, 10], [236, 253, 10],
    [393, 253, 10], [236, 85, 10], [79, 253, 10], [310, 255, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 2, art: 'tag-navio',
        ask: 'Era uma torre altíssima na beira do mar, com fogo lá em cima. Para que servia?',
        right: { text: 'Para os navios acharem o porto', art: 'tag-navio' },
        wrong: [
          { text: 'Para morar lá em cima', art: 'cabana', trap: 'Ninguém morava lá. O fogo ficava aceso a noite toda para quem estava no mar.', show: ['cabana'] },
          { text: 'Para esquentar a cidade', art: 'fogueira', trap: 'Um fogo lá no alto não esquenta a cidade. Ele foi feito para ser visto de longe.', show: ['fogueira'] },
        ],
        teach: { art: ['farol', '→', 'tag-navio'], text: 'De noite, no mar escuro, o fogo no alto mostrava o caminho até o porto, longe das pedras.', hint: 'Pense em quem estava no mar, de noite, sem ver nada. O que o fogo mostrava?' },
      }],
      fact: 'O porto era cheio de pedras escondidas na água. Sem luz, o navio batia.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'farol', value: 83,
          ask: 'O andar de baixo da torre tinha uns 56 metros e o do meio, uns 27. Quantos metros os dois juntos?',
          traps: { 73: 'Quase. 6 mais 7 dá 13: vai 1 para a dezena.', 29: 'Você tirou. Juntar os dois andares é somar.', 76: 'Você somou só o 20. Faltou o 7 do 27.' },
          show: { k: 'pulos', stops: ['56', '76', '83'], jumps: ['+20', '+7'], lines: ['Comece no 56. Pule 20, e depois mais 7.'] },
        },
        {
          k: 'rodas', skill: 'mat_falta', d: 3, art: 'farol', value: 70,
          ask: 'Com a estátua lá no alto, a torre chegava a uns 100 metros. Um prédio de 10 andares tem uns 30. Quantos metros a torre tinha a mais?',
          traps: { 7: 'Você contou as dezenas, mas a pergunta é em metros. Cada dezena vale 10 metros.', 60: 'Quase. Faltou o pulo do 30 até o 40.' },
          show: { k: 'pulos', stops: ['30', '40', '100'], jumps: ['+10', '+60'], lines: ['Ande do 30 até o 40, e depois até o 100. Junte os pulos.'] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'farol', value: 90,
          ask: 'Os três andares tinham uns 56, 27 e 7 metros. Quantos metros a torre toda, sem a estátua?',
          traps: { 83: 'Esses são só os dois de baixo. Falta o de cima, com 7.', 70: 'Você somou 56 com os dois 7 e esqueceu as 2 dezenas do 27.', 80: 'Quase. 6 mais 7 mais 7 dá 20: são 2 dezenas, e não 1.', 63: 'Você deixou de fora o andar do meio, com 27.' },
          show: { k: 'pulos', stops: ['56', '83', '90'], jumps: ['+27', '+7'], lines: ['Comece no andar de baixo, 56. Some o do meio, e depois o de cima.'] },
        },
      ],
      fact: 'Com a estátua, ela passava de 100 metros. Por muito tempo, poucas coisas feitas por gente foram tão altas.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2, art: 'ilha',
        ask: 'A torre ficava numa ilha chamada Faros. Que palavra nossa veio desse nome?',
        right: { text: 'Farol', art: 'farol' },
        wrong: [
          { text: 'Farinha', art: 'trigo', trap: 'Parece, mas "farinha" vem de outra palavra antiga, de grão moído.', show: ['trigo'] },
          { text: 'Faraó', art: 'piramide', trap: 'Faraó é o rei do Egito. A palavra vem da língua egípcia, e não da ilha.', show: ['piramide'] },
        ],
        teach: { art: ['ilha', '→', 'farol'], text: 'A torre da ilha Faros ficou tão famosa que toda torre de luz no mar ganhou o nome dela.', hint: 'Pense numa torre com luz na beira do mar. Como a gente chama?' },
      }],
      fact: 'Em espanhol é "faro" e em francês, "phare". Todos vêm da mesma ilha.',
    },
    { ask: 'volta', fact: 'A cidade de Alexandria tinha o nome de quem a fundou: o rei Alexandre.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There ___ a fire at the top.', pt: 'Há um fogo no alto.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para mais de um. Aqui é um fogo só.' },
            { text: 'has', trap: '"Has" é ter. Para dizer "há", o inglês começa com "there".' },
          ],
          rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 0 },
          why: 'Um fogo só: "there is".',
        },
        {
          k: 'lacuna', skill: 'ing_todo_dia', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The ships ___ the light at night.', pt: 'Os navios veem a luz à noite.', right: 'see',
          wrong: [
            { text: 'sees', trap: 'O "s" vai com he, she e it. "The ships" são vários: they.' },
            { text: 'seeing', trap: '"Seeing" pede "are" antes. Aqui é o que acontece sempre.' },
          ],
          rule: { rows: [['he, she, it', 'sees'], ['I, you, we, they', 'see']], hit: 1 },
          why: 'Os navios são "they": see, sem s.',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'The tower ___ very tall.', pt: 'A torre era muito alta.', right: 'was',
          wrong: [
            { text: 'is', trap: '"Is" é hoje. A torre caiu há muito tempo.' },
            { text: 'were', trap: '"Were" é para vários. A torre é uma só: it.' },
          ],
          rule: { rows: [['um só, já passou', 'was'], ['vários, já passou', 'were']], hit: 0 },
          why: 'Uma torre, no passado: "was".',
        },
      ],
      fact: 'O andar de baixo era quadrado, o do meio tinha oito lados e o de cima era redondo.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'farol',
        ask: 'Por que puseram o fogo tão alto, e não na areia da praia?',
        right: { text: 'Lá de cima, a luz passa por cima da curva do mar', art: 'farol' },
        wrong: [
          { text: 'No alto, o fogo fica mais forte', art: 'fogueira', trap: 'O fogo é o mesmo em cima ou embaixo. O que muda é de onde dá para ver.', show: ['fogueira'] },
          { text: 'Para o vento apagar menos', trap: 'Lá em cima venta mais, e não menos. A altura era para a luz ir longe.' },
        ],
        teach: { art: ['tag-navio', '→', 'farol'], text: 'O mar é curvo como uma bola enorme. Uma luz baixa some atrás da curva; uma luz alta aparece de muito longe.', hint: 'O mar parece reto, mas não é: ele é curvo como uma bola enorme. O que some primeiro atrás de uma bola?' },
      }],
      fact: 'Os navios viam a luz de muito longe, bem antes de enxergar a costa.',
    },
    { ask: 'sonda', fact: 'Era uma das sete maravilhas do mundo antigo. Das sete, só a Grande Pirâmide do Egito continua de pé.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que aconteceu com ela? Ponha na ordem.',
        items: [
          { text: 'A torre fica pronta', art: 'farol', when: 'há uns 2.300 anos' },
          { text: 'Terremotos derrubam a torre', art: 'farol-caido', when: 'há uns 700 anos' },
          { text: 'Mergulhadores acham as pedras no mar', art: 'pedras-mar', when: 'em 1994' },
        ],
        spans: ['uns 1.600 anos', 'uns 700 anos'],
        why: 'Ela ficou de pé por mais de mil anos. Depois caiu, e as pedras foram parar no fundo do porto, onde estão até hoje.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você construísse uma torre de luz hoje, onde ela ficaria e quem ela ajudaria?',
    title: 'A minha torre de luz',
    lesson: 'O Farol de Alexandria era uma torre de mais de 100 metros, com fogo no alto, que guiava os navios até o porto. Durou mais de mil anos, e o nome da ilha dele virou a palavra "farol".',
  },
};
