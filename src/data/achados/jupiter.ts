import type { Find } from './types';

/**
 * Fatos conferidos (NASA): o maior planeta, cabem ~1.300 Terras; feito quase só de hidrogênio e hélio, sem chão; gravidade
 * nas nuvens ~2,5 vezes a da Terra; dia de 9 h 56 min, e por isso é achatado; a Grande Mancha Vermelha é observada sem
 * parar desde pelo menos 1830 e é maior que a Terra; mais de 90 luas conhecidas; Galileu viu as quatro grandes em 1610; a
 * sonda da Galileo desceu de paraquedas em 1995 e mandou dados por 58 minutos; Pioneer 10 passou em 1973; a Galileo foi a primeira a
 * orbitar, em 1995 (a Juno, desde 2016); Europa tem um oceano sob o gelo; Eratóstenes mediu a Terra redonda por volta de 240 a.C.
 */
export const JUPITER: Find = {
  id: 'jupiter',
  place: 'observatorio',
  name: 'Júpiter',
  reveal: 'É Júpiter, o maior planeta que gira em volta do Sol. Ele tem uma tempestade maior que a Terra.',
  mystery: {
    ask: 'Que bola listrada é aquela?',
    options: [
      { text: 'Planeta', art: 'med-planeta' },
      { text: 'Lua', art: 'med-lua' },
      { text: 'Nuvem de gás', art: 'med-gas' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'planeta-listras',
        ask: 'É um planeta feito quase só de gás. Se uma nave fosse pousar, o que aconteceria?',
        right: { text: 'Ia afundando, sem chão' },
        wrong: [
          { text: 'Pousava na areia', trap: 'Lá não há areia nem pedra por cima. É gás que vai ficando grosso.' },
          { text: 'Ficava boiando em cima', trap: 'Gás não segura nave. Ela ia descer até ser esmagada.' },
        ],
        teach: { art: ['nave', '→', 'planeta-listras'], text: 'Não há chão para pousar. Quanto mais fundo, mais o gás aperta, até esmagar.', hint: 'Ele é feito de gás, como o ar. Dá para pisar no ar?' },
      }],
      fact: 'Caberiam mais de mil Terras dentro dele.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_horas', d: 1, art: 'planeta-listras', value: 30,
          ask: 'Um dia lá dura umas 10 horas. Quantas horas em 3 dias de lá?',
          traps: { 13: 'Você somou. São 3 dias, com 10 horas cada.', 20: 'Isso são 2 dias. Conte os 3.', 40: 'Isso são 4 dias. Conte os 3.' },
          show: { k: 'pulos', stops: ['0', '10', '20', '30'], jumps: ['+10', '+10', '+10'], lines: ['Cada pulo é um dia de lá: 10 horas. Dê 3 pulos.'] },
        },
        {
          k: 'rodas', skill: 'mat_metade', d: 3, art: 'halter', value: 20,
          ask: 'Lá, tudo pesa duas vezes e meia. Uma mochila de 8 quilos marcaria quanto?',
          traps: { 16: '16 é duas vezes. Falta a meia vez: a metade de 8.', 12: '12 é uma vez e meia. São duas vezes e meia.', 4: 'Lá tudo fica mais pesado, e não mais leve.', 24: '24 é três vezes. São duas vezes e meia.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '4', size: 4, tone: 'base' }] }, line: 'Duas vezes 8, e mais meia vez.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '4', size: 4, tone: 'base' }] }, step: 1, line: 'Meia vez é a metade de 8. Junte tudo.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'halter', value: 90,
          ask: 'Lá, tudo pesa duas vezes e meia. Quem marca 36 quilos aqui marca quanto lá?',
          traps: { 72: '72 é duas vezes. Falta a metade de 36.', 54: '54 é uma vez e meia. São duas vezes e meia.', 18: '18 é a metade. Lá fica mais pesado.', 80: 'Quase. 72 mais 18: o 2 com o 8 dá 10, e vai 1 para a dezena.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '36', size: 36, tone: 'base' }, { label: '36', size: 36, tone: 'base' }, { label: '18', size: 18, tone: 'base' }] }, line: 'Duas vezes 36, e mais meia vez.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '36', size: 36, tone: 'base' }, { label: '36', size: 36, tone: 'base' }, { label: '18', size: 18, tone: 'base' }] }, step: 1, line: 'Meia vez é a metade de 36. Junte tudo.' },
          ] },
        },
      ],
      fact: 'Ele é o planeta que mais puxa. Lá, você pesaria mais que o dobro.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3, art: 'luneta',
        ask: 'Em 1610, Galileu viu 4 luas girando em volta dele. Por que isso foi tão importante?',
        right: { text: 'Nem tudo gira em volta da Terra' },
        wrong: [
          { text: 'Ninguém conhecia lua', art: 'lua-cheia', trap: 'A nossa Lua todo mundo conhecia. A novidade foi outra.', show: ['lua-cheia'] },
          { text: 'Mostrou que a Terra é plana', trap: 'A Terra é redonda, e os gregos já sabiam disso fazia quase 2 mil anos.' },
        ],
        teach: { art: ['luneta', '→', 'planeta-listras'], text: 'Muita gente achava que tudo girava em volta da Terra. Aquelas luas giravam em volta de outro.', hint: 'Aquelas luas giravam em volta de quem? E o que o povo achava naquela época?' },
      }],
      fact: 'Até hoje já contaram mais de 90 luas em volta dele.',
    },
    { ask: 'volta', fact: 'A mancha vermelha é uma tempestade maior que a Terra inteira. Ela é vista girando há quase 200 anos.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
          text: 'It has a lot of ___.', pt: 'Ele tem muitas luas.', right: 'moons',
          wrong: [
            { text: 'moon', trap: 'Com "a lot of", são muitas: a palavra ganha s.' },
            { text: 'moones', trap: 'É só pôr s no fim: moons.' },
          ],
          rule: { rows: [['uma', 'moon'], ['muitas', 'moons']], hit: 1 },
          why: 'Mais de uma: põe s no fim.',
        },
        {
          k: 'lacuna', skill: 'ing_be', d: 2, ask: 'Complete a placa em inglês.',
          text: 'Its storms ___ very big.', pt: 'As tempestades dele são muito grandes.', right: 'are',
          wrong: [
            { text: 'is', trap: '"Is" é para uma coisa só. As tempestades são várias.' },
            { text: 'am', trap: '"Am" só anda com I: I am.' },
          ],
          rule: { rows: [['I', 'am'], ['he, she, it', 'is'], ['you, we, they', 'are']], hit: 2 },
          why: 'Várias tempestades são "they": vai "are".',
        },
        {
          k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
          text: 'It is the ___ planet of all.', pt: 'Ele é o maior planeta de todos.', right: 'biggest',
          wrong: [
            { text: 'bigger', trap: '"Bigger" compara dois. Aqui é o maior de todos.' },
            { text: 'big', trap: '"Big" é só grande. Aqui é o maior de todos.' },
          ],
          rule: { rows: [['grande', 'big'], ['maior que…', 'bigger'], ['o maior de todos', 'biggest']], hit: 2 },
          why: 'O maior de todos: "the biggest".',
        },
      ],
      fact: 'As listras são nuvens, levadas por ventos mais fortes que um furacão.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_mas', d: 2, art: 'planeta-listras',
        ask: 'Qual palavra completa? "Ele é enorme, ___ gira bem depressa."',
        right: { text: 'mas' },
        wrong: [
          { text: 'mais', trap: '"Mais" é de quantidade, o contrário de menos. Aqui a frase muda de rumo.' },
          { text: 'más', trap: '"Más" é o contrário de boas: pessoas más. Não cabe aqui.' },
        ],
        teach: { art: ['planeta-listras'], text: 'Quem é grande costuma ser lento. A palavra "mas" avisa que vem o contrário.', hint: 'A frase vira no meio: é grande e, mesmo assim, rápido. Que palavra faz essa virada?' },
      }],
      fact: 'Ele gira tão depressa que fica um pouco achatado, como uma bola apertada.',
    },
    { ask: 'sonda', fact: 'Uma das luas dele, Europa, tem um mar escondido debaixo do gelo.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a gente foi conhecendo esse planeta? Ponha na ordem.',
        items: [
          { text: 'Galileu vê as 4 luas', art: 'luneta', when: 'em 1610' },
          { text: 'A primeira nave passa perto', art: 'sonda', when: 'em 1973' },
          { text: 'Uma nave fica girando em volta', art: 'sonda-juno', when: 'em 1995' },
        ],
        spans: ['363 anos', '22 anos'],
        why: 'Primeiro só de longe, com a luneta. Depois as naves foram até lá.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você pudesse dar nome a uma das luas dele, que nome daria? Por quê?',
    title: 'A lua que eu batizaria',
    lesson: 'Júpiter é o maior planeta do nosso Sistema Solar, feito quase só de gás, sem chão para pisar. Galileu viu quatro luas dele em 1610, e isso mostrou que nem tudo gira em volta da Terra.',
  },
  // Visitas (NASA, ESA). Luas de Galileu: Ganimedes é a maior lua do Sistema Solar, maior que Mercúrio, e a única com
  // campo magnético próprio; Io tem centenas de vulcões ativos; Europa, gelo rachado sobre um oceano; Calisto, cheia de
  // crateras; Io, Europa e Ganimedes dão voltas na razão 4:2:1; Galileu as chamou de "estrelas" no começo; dá para vê-las
  // de binóculo; JUICE (2023) e Europa Clipper (2024) devem chegar por volta de 2030. Shoemaker-Levy 9: partido pela força
  // de Júpiter em 21 pedaços, que caíram de 16 a 22 de julho de 1994; marcas do tamanho da Terra, vistas por meses; nome
  // de Carolyn e Eugene Shoemaker e David Levy; a Galileo mergulhou em Júpiter em 2003 para não contaminar Europa; a Juno
  // chegou em 2016; choques de 2009 e 2010 vistos primeiro por amadores; um ano de Júpiter dura quase 12 dos nossos.
  visits: [
    {
      angle: 'as quatro luas de Galileu',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: de quem é a maior lua de todas?',
        options: [
          { text: 'Da Terra', art: 'med-lua' },
          { text: 'De Júpiter', art: 'med-planeta' },
          { text: 'De uma estrela', art: 'med-estrela' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'De Júpiter! A lua Ganimedes é maior até que o planeta Mercúrio.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'planeta-listras',
            ask: 'Ganimedes é maior que o planeta Mercúrio. Então por que ela é lua, e não planeta?',
            right: { text: 'Ela gira em volta de um planeta' },
            wrong: [
              { text: 'Porque não brilha sozinha', trap: 'Planeta também não brilha sozinho. Só as estrelas têm luz própria.', show: ['sol'] },
              { text: 'Porque é pequena', trap: 'Ela é maior que Mercúrio, e Mercúrio é planeta. Não é o tamanho que decide.', show: ['lua-cheia'] },
            ],
            teach: { art: ['lua-cheia', '→', 'planeta-listras'], text: 'Quem gira em volta de um planeta é lua, mesmo sendo grande. Quem gira em volta do Sol é planeta.', hint: 'Em volta de quem a Ganimedes dá voltas?' },
          }],
          fact: 'Io, outra dessas luas, tem centenas de vulcões soltando lava.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'luneta', value: 20,
              ask: 'Imagine Galileu desenhando as 4 luas toda noite. Em 5 noites, quantos pontinhos ele desenhou?',
              traps: { 9: 'Você somou 4 e 5. São 4 pontinhos em cada uma das 5 noites.', 16: 'Isso são 4 noites. São 5.', 24: 'Isso são 6 noites. São 5.' },
              show: { k: 'pulos', stops: ['0', '4', '8', '12', '16', '20'], jumps: ['+4', '+4', '+4', '+4', '+4'], lines: ['Cada pulo é uma noite com 4 pontinhos. Dê 5 pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'lua-cheia', value: 7,
              ask: 'Imagine que Io dá uma volta em Júpiter a cada 2 dias. Quantas voltas ela dá em 14 dias?',
              traps: { 12: 'Você tirou 2 de 14. É ver quantas vezes o 2 cabe no 14.', 16: 'Somar faz crescer. Aqui é repartir o 14 em pedaços de 2.', 28: 'Você multiplicou. É ver quantas vezes o 2 cabe no 14.' },
              show: { k: 'pulos', stops: ['0', '2', '4', '6', '8', '10', '12', '14'], jumps: ['+2', '+2', '+2', '+2', '+2', '+2', '+2'], lines: ['Cada pulo é uma volta de 2 dias. Conte os pulos até o 14.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'lua-cheia', value: 54,
              ask: 'Enquanto Ganimedes dá 1 volta em Júpiter, Europa dá 2 e Io dá 4. Em 9 voltas de Ganimedes, quantas voltas Io e Europa dão juntas?',
              traps: { 36: '36 são só as voltas de Io. Falta somar as de Europa.', 18: '18 são só as voltas de Europa. Falta somar as de Io.', 15: 'Você somou 9, 4 e 2. São 4 voltas de Io e 2 de Europa a cada volta de Ganimedes.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '9 × 4', size: 36, tone: 'base' }, { label: '9 × 2', size: 18, tone: 'base' }] }, line: 'Io dá 9 vezes 4 voltas. Europa dá 9 vezes 2.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '36', size: 36, tone: 'base' }, { label: '18', size: 18, tone: 'base' }] }, line: 'Agora junte as voltas das duas.' },
              ] },
            },
          ],
          fact: 'Calisto, a quarta lua, é toda furada de crateras.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'planeta-listras',
            ask: 'Qual destas luas NÃO gira em volta de Júpiter?',
            right: { text: 'Titã', art: 'saturno-anel' },
            wrong: [
              { text: 'Io', art: 'lua-cheia', trap: 'Io é uma das quatro luas que Galileu viu em Júpiter.', show: ['planeta-listras'] },
              { text: 'Europa', art: 'gelo-rocha', trap: 'Europa é a lua de gelo de Júpiter.', show: ['planeta-listras'] },
            ],
            teach: { art: ['saturno-anel', '≠', 'planeta-listras'], text: 'Titã é a maior lua de Saturno, o planeta dos anéis. Io e Europa giram em volta de Júpiter.', hint: 'Uma delas mora em outro planeta: o dos anéis.' },
          }],
          fact: 'Europa é lisinha, coberta de gelo todo rachado.',
        },
        { ask: 'volta', fact: 'No começo, Galileu achou que eram estrelinhas. Em poucas noites, viu que elas andavam em volta de Júpiter.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
              text: 'Jupiter ___ four big moons.', pt: 'Júpiter tem quatro luas grandes.', right: 'has',
              wrong: [
                { text: 'have', trap: 'Júpiter é um só, "it". Com "it", "have" vira "has".' },
                { text: 'is', trap: '"Is" quer dizer "é". Para dizer "tem", vai "has".' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Com "it", "have" vira "has".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'You ___ see them with binoculars.', pt: 'Você consegue vê-las com binóculo.', right: 'can',
              wrong: [
                { text: 'cans', trap: '"Can" nunca ganha "s". É igual para todo mundo.' },
                { text: 'are', trap: '"Are" quer dizer "é" ou "está". Para "consegue", vai "can".' },
              ],
              rule: { rows: [['consegue', 'can'], ['não consegue', "can't"]], hit: 0 },
              why: 'Conseguir é "can", sem "s" nunca.',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ is the biggest moon? Ganymede.', pt: 'Qual é a maior lua? Ganimedes.', right: 'What',
              wrong: [
                { text: 'Who', trap: '"Who" pergunta quem, para pessoa. Lua é coisa.' },
                { text: 'Where', trap: '"Where" pergunta onde. A resposta é o nome da lua.' },
              ],
              rule: { rows: [['quem', 'who'], ['o quê, qual', 'what'], ['onde', 'where']], hit: 1 },
              why: 'Para perguntar qual coisa: "what".',
            },
          ],
          fact: 'Com um binóculo firme, dá para ver as quatro como pontinhos ao lado de Júpiter.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_porque', d: 3, art: 'lua-cheia',
            ask: 'Ganimedes é lua ___ gira em volta de Júpiter.',
            right: { text: 'porque' },
            wrong: [
              { text: 'por que', trap: 'Separado é para perguntar. Esta frase dá o motivo.' },
              { text: 'por quê', trap: 'Este só aparece no fim da frase, logo antes do ponto.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['pergunta', 'por que'], ['dá o motivo', 'porque'], ['fim da frase', 'por quê']], hit: 1 },
            teach: { art: [], text: 'Para dar o motivo, é tudo junto: "porque".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Ganimedes é a única lua que tem um ímã próprio, como uma bússola gigante.',
        },
        { ask: 'sonda', fact: 'Duas naves já estão a caminho dessas luas. Elas devem chegar em 2030 e 2031.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'gelo-rocha',
            ask: 'Debaixo do gelo de Europa há um mar. Por que os cientistas querem tanto ir lá?',
            right: { text: 'Onde há água, pode haver vida' },
            wrong: [
              { text: 'Para buscar gelo para a Terra', trap: 'Aqui já tem gelo de sobra. O que interessa lá é outra coisa.', show: ['gelo-rocha'] },
              { text: 'Para nadar no mar de lá', trap: 'Lá faz um frio terrível, e o mar fica debaixo de muito gelo. Ninguém vai nadar.', show: ['mar-fundo'] },
            ],
            teach: { art: ['gota', '→', 'muda'], text: 'Todo ser vivo que conhecemos precisa de água. Um mar escondido pode ter vida.', hint: 'Do que todo ser vivo precisa?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse visitar uma dessas quatro luas, qual escolheria? Por quê?',
        title: 'A lua que eu visitaria',
        lesson: 'Galileu viu quatro grandes luas em Júpiter: Io, cheia de vulcões; Europa, com um mar debaixo do gelo; Ganimedes, a maior lua de todas; e Calisto, cheia de crateras.',
      },
    },
    {
      angle: 'o dia em que um cometa bateu',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: em 1994, o que aconteceu com ele que o mundo inteiro parou para ver?',
        options: [
          { text: 'Um cometa bateu nele', art: 'med-cometa' },
          { text: 'Ele perdeu uma lua', art: 'med-lua' },
          { text: 'Ele pegou fogo', art: 'med-fogueira' },
        ],
        right: 0,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Um cometa bateu nele! Partido em mais de 20 pedaços, deixou marcas do tamanho da Terra.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 2, art: 'cometa',
            ask: 'Quanto mais pesado o planeta, mais forte ele puxa. O cometa passou perto e se partiu. Quem fez isso?',
            right: { text: 'A força de Júpiter, que puxa tudo' },
            wrong: [
              { text: 'O vento do espaço', trap: 'O vento do Sol é fraquinho demais para partir um cometa. Foi a força que puxa, a mesma que segura você no chão.', show: ['nuvem-gas'] },
              { text: 'Um ímã gigante', trap: 'Cometa é gelo e poeira, não é ferro. Quem puxou foi o próprio peso do planeta.', show: ['bussola'] },
            ],
            teach: { art: ['cometa', '→', 'planeta-listras'], text: 'Júpiter é o mais pesado de todos, então é o que puxa mais forte. Ele puxou o cometa até partir.', hint: 'O que faz uma bola jogada para cima cair de volta?' },
          }],
          fact: 'Foram mais de 20 pedaços, caindo um atrás do outro durante 6 dias.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'cometa', value: 15,
              ask: 'Eram 21 pedaços. 6 já tinham caído. Quantos ainda faltavam cair?',
              traps: { 27: 'Você somou. Dos 21, tire os 6 que já caíram.', 16: 'Quase. Do 6 até o 20 são 14, e mais 1 até o 21.', 14: 'Do 6 só até o 20. Faltou o pulinho até o 21.' },
              show: { k: 'pulos', stops: ['6', '10', '20', '21'], jumps: ['+4', '+10', '+1'], lines: ['Ande do 6 até o 21 e junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 2, art: 'sonda', value: 2,
              ask: 'Uma sondinha mergulhou em Júpiter e mandou mensagens por 58 minutos. Quantos minutos faltaram para dar 1 hora?',
              traps: { 42: 'Você tirou 58 de 100. Uma hora tem 60 minutos, não 100.', 58: '58 foi quanto ela durou. A pergunta é quanto faltou.', 12: 'Uma hora tem 60 minutos. Do 58 até o 60 é pertinho.' },
              show: { k: 'pulos', stops: ['58', '59', '60'], jumps: ['+1', '+1'], lines: ['Uma hora tem 60 minutos. Conte os pulos do 58 até o 60.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 4, art: 'planeta-listras', value: 7,
              ask: 'Júpiter leva uns 12 anos para dar uma volta no Sol. Quantas voltas ele dá enquanto alguém vive 84 anos?',
              traps: { 72: 'Você tirou 12 de 84. É ver quantas vezes o 12 cabe no 84.', 96: 'Somar faz crescer. Aqui é repartir o 84 em pedaços de 12.', 6: '6 voltas são 72 anos. Ainda faltam 12.', 8: '8 voltas seriam 96 anos. Passou.' },
              show: { k: 'pulos', stops: ['0', '12', '24', '36', '48', '60', '72', '84'], jumps: ['+12', '+12', '+12', '+12', '+12', '+12', '+12'], lines: ['Cada pulo é uma volta de 12 anos. Conte os pulos até o 84.'] },
            },
          ],
          fact: 'As marcas escuras dos choques ficaram lá por meses.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sonda',
            ask: 'Em 2003, a nave Galileo foi jogada de propósito dentro de Júpiter. Por quê?',
            right: { text: 'Para não levar micróbios à lua Europa' },
            wrong: [
              { text: 'Para ver se ele tinha chão', trap: 'Já se sabia que ele não tem chão. O motivo foi proteger outro lugar.', show: ['planeta-listras'] },
              { text: 'Porque ela estava quebrada', trap: 'Ela ainda funcionava. Mas o combustível estava no fim, e ela podia cair onde não devia.', show: ['sonda'] },
            ],
            teach: { art: ['sonda', '→', 'planeta-listras'], text: 'Se a nave caísse em Europa, podia levar bichinhos da Terra para o mar de lá. Então ela mergulhou em Júpiter.', hint: 'Qual lua tem um mar que pode ter vida?' },
          }],
          fact: 'A Juno chegou em 2016 e passou anos dando voltas em Júpiter.',
        },
        { ask: 'volta', fact: 'Júpiter puxa muitos cometas e pedras do espaço. Alguns acabam caindo nele.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_ontem', d: 1, ask: 'Complete a placa em inglês.',
              text: 'In 1994, people ___ the crash.', pt: 'Em 1994, as pessoas assistiram ao choque.', right: 'watched',
              wrong: [
                { text: 'watch', trap: '"Watch" é de hoje. 1994 já passou.' },
                { text: 'watches', trap: '"Watches" é de agora, e de um só. Isso foi em 1994.' },
              ],
              rule: { rows: [['hoje', 'watch'], ['em 1994', 'watched']], hit: 1 },
              why: 'Já passou: "watch" ganha "ed".',
            },
            {
              k: 'lacuna', skill: 'ing_many', d: 2, ask: 'Complete a placa em inglês.',
              text: 'How ___ pieces hit Jupiter?', pt: 'Quantos pedaços bateram em Júpiter?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como água. Pedaço se conta.' },
                { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quantos".' },
              ],
              rule: { rows: [['1, 2, 3 pieces', 'many'], ['water, time', 'much']], hit: 0 },
              why: 'Pedaço dá para contar: "many".',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ comets hit planets? Yes, sometimes.', pt: 'Cometas batem em planetas? Sim, às vezes.', right: 'Do',
              wrong: [
                { text: 'Does', trap: '"Does" é para um só. "Comets" são vários: "do".' },
                { text: 'Are', trap: 'Com o verbo "hit", a pergunta começa com "do" ou "does".' },
              ],
              rule: { rows: [['I, you, we, they', 'do'], ['he, she, it', 'does']], hit: 0 },
              why: 'Vários cometas são "they": a pergunta começa com "do".',
            },
          ],
          fact: 'O cometa ganhou o nome de quem o achou: o casal Shoemaker e o amigo Levy.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_ha', d: 3, art: 'cometa',
            ask: 'O cometa bateu em Júpiter ___ mais de 30 anos.',
            right: { text: 'há' },
            wrong: [
              { text: 'a', trap: 'Este é para o que ainda vem: daqui a um ano. O choque já foi.' },
              { text: 'à', trap: '"À" é "a" + "a": vou à escola. Tempo que já passou pede "há".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['já passou', 'há'], ['ainda vem', 'a']], hit: 0 },
            teach: { art: [], text: 'O que já passou leva "há".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Foi a primeira vez que se viu, pela luneta, um choque entre duas coisas do espaço.',
        },
        { ask: 'sonda', fact: 'Em 2009 e 2010, outras pedras bateram nele, e quem viu primeiro foram pessoas olhando de casa, com a própria luneta.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Um cometa bate em Júpiter', art: 'cometa', when: 'em 1994' },
              { text: 'A nave Galileo mergulha nele', art: 'sonda', when: 'em 2003' },
              { text: 'A nave Juno chega lá', art: 'sonda-juno', when: 'em 2016' },
            ],
            spans: ['9 anos', '13 anos'],
            why: 'Primeiro o choque do cometa. Depois a Galileo terminou a viagem, e a Juno chegou para continuar.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você visse um choque desses pela luneta, para quem contaria primeiro? Por quê?',
        title: 'O choque que eu veria',
        lesson: 'Em 1994, um cometa partido em mais de 20 pedaços bateu em Júpiter, e o mundo todo viu pela luneta. Júpiter é tão grande que puxa cometas e pedras com a sua força.',
      },
    },
  ],
};
