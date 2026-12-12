import type { Find } from './types';

/**
 * Fatos conferidos: Etna, na Sicília, um dos vulcões mais ativos do mundo; lava acima de mil graus; solo fértil, vinhas e
 * cidades na encosta; a forja de Hefesto; a falha de San Andreas anda uns 3 cm por ano no trecho central (USGS); o Chile fica
 * no encontro das placas e o Brasil no meio da sua; pão carbonizado nos fornos de Pompeia, ano 79.
 */
export const ETNA: Find = {
  id: 'etna',
  place: 'observatorio',
  name: 'Etna',
  reveal: 'O Etna fica na Itália. Ele solta lava há milhares de anos, e mesmo assim há gente plantando uva nele.',
  mystery: {
    ask: 'Que luz é aquela lá longe?',
    options: [
      { text: 'Vulcão', art: 'med-vulcao' },
      { text: 'Cidade', art: 'med-cidade' },
      { text: 'Fogueira', art: 'med-fogueira' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'lava',
        ask: 'É um vulcão! Isso que brilha é pedra derretida. De onde ela vem?',
        right: { text: 'De dentro da Terra', art: 'terra-corte' },
        wrong: [
          { text: 'Do calor do Sol', art: 'sol', trap: 'O Sol não derrete nem a areia da praia.', show: ['sol'] },
          { text: 'De um fogo no mato', art: 'mato-fogo', trap: 'Fogo no mato queima as plantas, mas não derrete a montanha.', show: ['mato-fogo'] },
        ],
        teach: { art: ['terra-corte', '→', 'vulcao'], text: 'Lá embaixo é tão quente que a pedra derrete e sobe pela rachadura.', hint: 'Ela sobe pelo meio da montanha. O que fica embaixo da montanha?' },
      }],
      fact: 'A lava sai com mais de mil graus. É bem mais quente que um forno de pizza.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'cerca-torta', value: 17,
          ask: 'Esta cerca já está 2 cm torta e entorta mais 3 cm por ano. Quantos cm em 5 anos?',
          traps: { 15: 'Faltaram os 2 cm que ela já tinha.', 10: 'Você somou tudo. São 3 cm em cada um dos 5 anos.', 5: 'Isso é um ano só.' },
          show: { k: 'pulos', stops: ['2', '5', '8', '11', '14', '17'], jumps: ['+3', '+3', '+3', '+3', '+3'], lines: ['Ela começa em 2. Cada pulo é um ano: conte de 3 em 3.'] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 3, art: 'cerca-torta', value: 30,
          ask: 'Esta cerca já está 12 cm torta, e entorta mais 3 cm por ano. Quantos cm em 6 anos?',
          traps: { 18: '18 é só o que ela vai entortar. Ela já estava 12 cm torta.', 15: 'Isso é daqui a um ano só.', 21: 'Você somou tudo. São 3 cm em cada um dos 6 anos.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'base' }, { label: '6 × 3', size: 18, tone: 'base' }] }, line: 'Ela já está 12 cm torta.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'base' }, { label: '6 × 3', size: 18, tone: 'base' }] }, step: 1, line: 'Em 6 anos, entorta mais 6 vezes 3. Junte os dois.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'cerca-torta', value: 61,
          ask: 'A cerca entortou 3 cm por ano durante 7 anos, e um terremoto mais 40 cm. Quanto deu?',
          traps: { 21: '21 é só o dos 7 anos. Falta o terremoto.', 43: 'Você contou um ano só. Foram 7.', 50: 'Você somou tudo. São 3 cm em cada um dos 7 anos.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '7 × 3', size: 21, tone: 'base' }, { label: '40', size: 40, tone: 'base' }] }, line: 'Primeiro os 7 anos: 7 vezes 3.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '7 × 3', size: 21, tone: 'base' }, { label: '40', size: 40, tone: 'base' }] }, step: 1, line: 'Depois veio o terremoto. Junte os dois.' },
          ] },
        },
      ],
      fact: 'O chão é feito de pedaços enormes. Eles andam devagar, como unha crescendo.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3, art: 'placas',
        ask: 'O chão do Chile treme toda semana. O do Brasil, quase nunca. Por quê?',
        right: { text: 'Estamos longe das beiradas' },
        wrong: [
          { text: 'O nosso chão é mole', trap: 'O nosso chão é de pedra, e das mais velhas e duras do mundo.', show: ['pedra'] },
          { text: 'Aqui faz mais calor', art: 'sol', trap: 'O tremor vem de baixo, e não do tempo que faz. O Chile tem até deserto.', show: ['sol'] },
        ],
        teach: { art: ['placas'], text: 'Os pedaços de chão se empurram onde se encontram. O Chile fica bem ali, e o Brasil fica no meio de um pedaço.', hint: 'Os pedaços se empurram onde há rachadura. O Chile fica em cima de uma. E o Brasil, onde está?' },
      }],
      fact: 'Este vulcão está entre os que mais trabalham no mundo.',
    },
    { ask: 'volta', fact: 'Os gregos contavam que o ferreiro dos deuses trabalhava aqui dentro.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The volcano ___ melted rock inside.', pt: 'O vulcão tem pedra derretida dentro.', right: 'has',
          wrong: [
            { text: 'have', trap: '"Have" é para I, you, we e they. O vulcão é "it".' },
            { text: 'is', trap: '"Is" é ser ou estar. Aqui é ter: o vulcão tem pedra derretida.' },
          ],
          rule: { rows: [['I, you, we', 'have'], ['he, she, it', 'has']], hit: 1 },
          why: 'Com "it" (o vulcão), ter é "has".',
        },
        {
          k: 'lacuna', skill: 'ing_contrario', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The lava is not cold. It is ___.', pt: 'A lava não é fria. Ela é quente.', right: 'hot',
          wrong: [
            { text: 'cool', trap: '"Cool" é fresquinho, quase frio. A lava queima.' },
            { text: 'dark', trap: '"Dark" é escuro. Aqui é o contrário de frio.' },
          ],
          rule: { rows: [['cold', 'hot'], ['small', 'big'], ['dark', 'light']], hit: 0 },
          why: 'O contrário de "cold" é "hot".',
        },
        {
          k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
          text: 'Lava is ___ than an oven.', pt: 'A lava é mais quente que um forno.', right: 'hotter',
          wrong: [
            { text: 'hot', trap: '"Hot" é só "quente". Aqui uma coisa é comparada com a outra.' },
            { text: 'hottest', trap: '"Hottest" é o mais quente de todos. Aqui são só dois.' },
          ],
          rule: { rows: [['quente', 'hot'], ['mais quente que…', 'hotter'], ['o mais quente de todos', 'hottest']], hit: 1 },
          why: 'Para comparar dois, a palavra ganha "er" e vem "than".',
        },
      ],
      fact: 'De noite, a lava desce como um rio de luz.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'vulcao',
        ask: 'Há quase 2 mil anos, um vulcão cobriu Pompeia de cinza. Como sabemos o que comiam lá?',
        right: { text: 'Achamos a comida que ficou lá', art: 'pao-cinza' },
        wrong: [
          { text: 'Alguém filmou', art: 'claquete', trap: 'Câmera não existia. As primeiras fotos do mundo têm uns 200 anos.', show: ['claquete'] },
          { text: 'É só imaginar', trap: 'Imaginar não prova nada. É preciso achar alguma coisa daquele dia.' },
        ],
        teach: { art: ['vulcao', '→', 'pao-cinza'], text: 'A cinza cobriu tudo depressa. Dentro do forno ainda estava o pão.', hint: 'A cinza cobriu tudo de repente, até as cozinhas. O que ficou lá embaixo?' },
      }],
      fact: 'O pão virou carvão, mas ainda dá para ver os pedaços marcados.',
    },
    { ask: 'sonda', fact: 'Aquelas luzinhas são casas. Muita gente mora ao pé dele.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 3, ask: 'Como a lava vira uma plantação? Ponha na ordem.',
        items: [
          { text: 'Lava quente', art: 'lava', when: 'no primeiro dia' },
          { text: 'Pedra dura', art: 'lava-pedra', when: 'semanas depois' },
          { text: 'Terra com plantas', art: 'terra-uva', when: 'centenas de anos depois' },
        ],
        spans: ['semanas', 'centenas de anos'],
        why: 'A lava esfria e vira pedra. A chuva quebra a pedra devagar, até virar terra boa.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'A terra perto do Etna é ótima para plantar, mas a lava pode descer. Você moraria lá? Por quê?',
    sides: ['Eu moraria, porque ', 'Eu não moraria, porque '],
    title: 'Morar perto do vulcão',
    lesson: 'O Etna é um vulcão da Itália que solta lava quase todo ano. A pedra que sai dele vira terra muito boa para plantar, e por isso muita gente mora perto, mesmo com o risco.',
  },
  // Visitas. Fatos conferidos: o Brasil não tem vulcão ativo; Fernando de Noronha é o alto de um vulcão antigo que
  // subiu do fundo do mar; o Havaí nasceu de vulcões no meio do mar; a Islândia aquece quase todas as casas com o calor
  // da terra; há mais vulcões no fundo do mar que em terra; o Etna é vigiado dia e noite (INGV); cinza de vulcão já
  // fechou o céu da Europa aos aviões (2010); o Etna é o vulcão mais alto da Itália e tem pistas de esqui; o Japão fica no
  // encontro de placas. Pedra-pomes: lava com bolhas de gás, boia; obsidiana é vidro de vulcão; lava rala e lava grossa;
  // basalto que esfria devagar forma colunas de seis lados; pó de pomes vai em sabonete de oficina.
  visits: [
    {
      angle: 'vulcões do mundo e do Brasil',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o Brasil tem vulcão?',
        options: [
          { text: 'Tem, soltando lava todo ano', art: 'med-vulcao' },
          { text: 'Só vulcões apagados, bem velhos', art: 'ilha' },
          { text: 'Nunca teve nenhum', art: 'pedra' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Só apagados! Fernando de Noronha é o alto de um vulcão antigo, que subiu lá do fundo do mar.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'ilha',
            ask: 'Algumas ilhas nasceram de vulcões no fundo do mar. Como foi isso?',
            right: { text: 'A lava empilhou até sair da água' },
            wrong: [
              { text: 'A ilha boiou até em cima', trap: 'Ilha é de pedra, e quase toda pedra afunda. Ela cresceu de baixo para cima.', show: ['pedra'] },
              { text: 'O mar secou em volta', art: 'mar-fundo', trap: 'O mar continua lá, em volta da ilha. Foi a montanha que subiu.', show: ['mar-fundo'] },
            ],
            teach: { art: ['lava', '→', 'lava-pedra', '→', 'ilha'], text: 'A lava esfria e vira pedra. Camada por camada, a montanha passa da água.', hint: 'O que a lava vira quando esfria? E se isso se empilhar muitas e muitas vezes?' },
          }],
          fact: 'O Havaí inteiro nasceu assim, de vulcões no meio do mar.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'lava', value: 18,
              ask: 'Imagine uma lava lenta, que anda 3 metros por minuto. Quantos metros ela anda em 6 minutos?',
              traps: { 9: 'Você somou 3 e 6. São 3 metros em cada um dos 6 minutos.', 15: 'Isso são 5 minutos. Foram 6.', 6: '6 são os minutos. A pergunta é quantos metros.' },
              show: { k: 'pulos', stops: ['0', '3', '6', '9', '12', '15', '18'], jumps: ['+3', '+3', '+3', '+3', '+3', '+3'], lines: ['Cada pulo é um minuto de 3 metros. Dê seis pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'lava-pedra', value: 8,
              ask: 'Imagine um rio de lava de 56 metros que endureceu em 7 dias, o mesmo tanto por dia. Quantos metros por dia?',
              traps: { 49: 'Você tirou 7 de 56. É repartir os 56 em 7 dias iguais.', 63: 'Somar faz crescer. Aqui os metros são repartidos.', 7: '7 são os dias. A pergunta é quantos metros por dia.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:lava-pedra', rows: 7, cols: 8, mark: 1 }, line: 'Reparta os 56 em 7 fileiras iguais: uma para cada dia.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:lava-pedra', rows: 7, cols: 8, mark: 1 }, step: 1, line: 'Conte uma fileira só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'med-vulcao', value: 15,
              ask: 'Imagine um mapa com 60 vulcões. Três quartos deles estão apagados. Quantos ainda estão ativos?',
              traps: { 45: '45 são os apagados. A pergunta é dos ativos.', 4: '4 diz em quantas partes repartir.', 20: '20 é um terço. Aqui são quartos.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }] }, line: 'Reparta os 60 em 4 partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'win' }] }, step: 1, line: 'Três partes estão apagadas. Sobra uma ativa.' },
              ] },
            },
          ],
          fact: 'A Islândia tem tantos vulcões que usa o calor da terra para esquentar as casas.',
        },
        { ask: 'volta', fact: 'No fundo do mar há muito mais vulcões do que em terra firme.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'vulcao',
            ask: 'Antes de soltar lava, o chão treme e sai mais fumaça. Para que servem os aparelhos que medem isso?',
            right: { text: 'Para avisar o povo a tempo' },
            wrong: [
              { text: 'Para segurar a lava', art: 'lava', trap: 'Ninguém consegue segurar lava. Dá para saber antes e sair do caminho.', show: ['lava'] },
              { text: 'Para esquentar a cidade', trap: 'Os aparelhos só medem e vigiam. O que eles dão é tempo.', show: ['olho'] },
            ],
            teach: { art: ['olho', '→', 'vulcao'], text: 'Quem vigia o vulcão percebe os sinais e avisa antes. Assim dá tempo de sair.', hint: 'Ninguém segura a lava. O que dá para fazer quando se sabe antes?' },
          }],
          fact: 'O Etna é vigiado dia e noite por aparelhos que sentem o chão.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The volcano ___ very big.', pt: 'O vulcão é muito grande.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de um. O vulcão é um só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['the volcano', 'is'], ['the volcanoes', 'are']], hit: 1 },
              why: 'Uma coisa só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_there', d: 2, ask: 'Complete a placa em inglês.',
              text: 'There ___ many volcanoes under the sea.', pt: 'Há muitos vulcões debaixo do mar.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma coisa só. São muitos vulcões.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Muitos vulcões: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ is Etna? It is in Italy.', pt: 'Onde fica o Etna? Fica na Itália.', right: 'Where',
              wrong: [
                { text: 'Who', trap: '"Who" pergunta quem. A resposta fala de um lugar.' },
                { text: 'When', trap: '"When" pergunta quando. A resposta fala de um lugar.' },
              ],
              rule: { rows: [['quem', 'who'], ['onde', 'where'], ['quando', 'when']], hit: 1 },
              why: 'Para perguntar o lugar: "where".',
            },
          ],
          fact: 'A cinza de um vulcão sobe tão alto que pode até parar os aviões.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'vulcao',
            ask: 'Quando dizem que alguém "é um vulcão", essa pessoa...',
            right: { text: 'se irrita e explode fácil' },
            wrong: [
              { text: 'é muito alta', trap: 'Não é sobre tamanho. É sobre o que o vulcão faz de repente.', show: ['montanha'] },
              { text: 'gosta de calor', art: 'sol', trap: 'Não é sobre o tempo. É o jeito de ficar bravo.', show: ['sol'] },
            ],
            teach: { art: ['vulcao', '→', 'lava'], text: 'Como o vulcão, a pessoa parece calma e de repente explode.', hint: 'O que o vulcão faz de repente, sem aviso?' },
          }],
          fact: 'O Etna é o vulcão mais alto da Itália.',
        },
        { ask: 'sonda', fact: 'No inverno cai neve lá em cima. Dá até para esquiar num vulcão.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 3, art: 'placas',
            ask: 'A maioria dos vulcões aparece onde os pedaços do chão se encontram. Qual destes países tem muitos?',
            right: { text: 'Japão' },
            wrong: [
              { text: 'Brasil', trap: 'O Brasil fica no meio de um pedaço do chão, longe das beiradas. Por isso tem poucos, e todos apagados.', show: ['placas'] },
              { text: 'Uruguai', trap: 'O Uruguai também fica no meio de um pedaço do chão, longe das beiradas.', show: ['placas'] },
            ],
            teach: { art: ['placas', '→', 'vulcao'], text: 'O Japão fica bem onde pedaços do chão se empurram. Por isso tem muitos vulcões e terremotos.', hint: 'Qual deles fica numa beirada, onde o chão treme muito?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você vigiasse um vulcão e o chão começasse a tremer, o que faria primeiro?',
        title: 'Vigiar o vulcão',
        lesson: 'A maioria dos vulcões nasce onde os pedaços do chão se encontram, em terra ou no fundo do mar. O Brasil só tem vulcões apagados, como Fernando de Noronha. Quem vigia um vulcão ativo avisa o povo a tempo de sair.',
      },
    },
    {
      angle: 'a pedra que boia',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: existe pedra que boia na água?',
        options: [
          { text: 'Não: toda pedra afunda', art: 'pedra' },
          { text: 'Sim: uma pedra de vulcão', art: 'lava-pedra' },
          { text: 'Só pedra pintada', art: 'pincel-tinta' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Existe! A pedra-pomes nasce de lava cheia de bolhas de gás. Fica tão leve que boia.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'lava-pedra',
            ask: 'Por que a pedra-pomes é tão leve?',
            right: { text: 'É cheia de furinhos com ar' },
            wrong: [
              { text: 'É oca, como uma bola', trap: 'Não é um buraco grande só. São milhares de furinhos.', show: ['lava-pedra'] },
              { text: 'É feita de madeira', art: 'tora', trap: 'É pedra mesmo, de vulcão. O segredo são os furinhos.', show: ['tora'] },
            ],
            teach: { art: ['lava', '+', 'nuvem-gas', '→', 'lava-pedra'], text: 'A lava sai com gás, como refrigerante. As bolhas ficam presas quando ela endurece.', hint: 'Quando abre um refrigerante, sobem bolhas. A lava também tem gás...' },
          }],
          fact: 'Tem pedra de vulcão que parece vidro preto. Ela se chama obsidiana.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_metade', d: 1, art: 'lava-pedra', value: 15,
              ask: 'Imagine 30 pedras de vulcão numa bacia de água. Metade boiou. Quantas boiaram?',
              traps: { 60: 'Isso é o dobro. Metade é repartir em 2 partes iguais.', 28: 'Você tirou 2 de 30. Metade é repartir por 2.', 30: '30 são todas. Metade é uma das duas partes.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'win' }, { label: '15', size: 15, tone: 'base' }] }, line: 'Reparta as 30 em duas partes iguais.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 3, art: 'lava-pedra', value: 9,
              ask: 'Imagine 36 pedras de vulcão. Um quarto delas é pedra-pomes e boiou. Quantas boiaram?',
              traps: { 32: 'Você tirou 4 de 36. Um quarto é repartir em 4 partes iguais.', 4: '4 é em quantas partes repartir.', 27: '27 são três quartos: as que afundaram.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:lava-pedra', rows: 4, cols: 9, mark: 1 }, line: 'Reparta as 36 em 4 fileiras iguais.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:lava-pedra', rows: 4, cols: 9, mark: 1 }, step: 1, line: 'Uma fileira é um quarto. Conte.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_porcento', d: 4, art: 'lava-pedra', value: 48,
              ask: 'Imagine 60 pedras de vulcão. 20% delas boiaram. Quantas afundaram?',
              traps: { 12: '12 são as que boiaram. A pergunta é das que afundaram.', 40: 'Você tirou 20 de 60. 20% é uma parte de cinco.', 20: '20 é a porcentagem, não as pedras.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }] }, line: '20% é uma parte de cinco. Reparta as 60 em 5 partes.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'out' }, { label: '12', size: 12, tone: 'win' }, { label: '12', size: 12, tone: 'win' }, { label: '12', size: 12, tone: 'win' }, { label: '12', size: 12, tone: 'win' }] }, step: 1, line: 'Uma parte boiou. As outras quatro afundaram.' },
              ] },
            },
          ],
          fact: 'O chão escuro em volta do Etna é lava velha que virou pedra.',
        },
        { ask: 'volta', fact: 'Tem lava rala, que corre como mel quente, e lava grossa, que anda devagar.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'lava-pedra',
            ask: 'Perto do Etna, o povo usa pedra de lava para fazer casas e ruas. Por que é uma boa ideia?',
            right: { text: 'É dura e tem muita ali perto' },
            wrong: [
              { text: 'Brilha no escuro', trap: 'Depois de fria, ela não brilha mais. É pedra comum e escura.', show: ['lava-pedra'] },
              { text: 'Esquenta a casa no inverno', art: 'lava', trap: 'Depois de esfriar, ela fica fria como qualquer pedra.', show: ['lava', '→', 'lava-pedra'] },
            ],
            teach: { art: ['lava-pedra', '→', 'castelo'], text: 'Pedra dura e de graça, bem ao lado: a cidade de Catânia foi feita com ela.', hint: 'Se você fosse construir, buscaria pedra longe ou usaria a que tem do lado?' },
          }],
          fact: 'Lava que esfria bem devagar pode formar colunas de pedra com seis lados.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One stone, two ___.', pt: 'Uma pedra, duas pedras.', right: 'stones',
              wrong: [
                { text: 'stone', trap: '"Stone" é uma só. Para duas, ganha "s".' },
                { text: 'stonees', trap: '"Stone" já termina em "e". Basta pôr o "s".' },
              ],
              rule: { rows: [['uma', 'stone'], ['mais de uma', 'stones']], hit: 1 },
              why: 'Mais de uma: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'This stone can ___ on water.', pt: 'Esta pedra consegue boiar na água.', right: 'float',
              wrong: [
                { text: 'floats', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'floating', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['it', 'floats'], ['it can', 'float']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ this stone float? Yes, it does.', pt: 'Esta pedra boia? Sim, boia.', right: 'Does',
              wrong: [
                { text: 'Do', trap: '"Do" é para I, you, we e they. Uma pedra só é "it": "does".' },
                { text: 'Is', trap: '"Is" pede "-ing" ou um jeito de ser. A resposta diz "it does".' },
              ],
              rule: { rows: [['I · you · we · they', 'do'], ['he · she · it', 'does']], hit: 1 },
              why: 'Uma pedra só: "does".',
            },
          ],
          fact: 'Pedra-pomes tira a pele grossa do pé. Tem em muita casa.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_ha', d: 3, art: 'vulcao',
            ask: 'O Etna solta lava ___ milhares de anos.',
            right: { text: 'há' },
            wrong: [
              { text: 'a', trap: 'Este é para o que ainda vem: daqui a um ano. A lava já sai faz tempo.' },
              { text: 'à', trap: '"À" é "a" + "a": vou à escola. Tempo que já passou pede "há".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['já passou', 'há'], ['ainda vem', 'a']], hit: 0 },
            teach: { art: [], text: 'O que já passou leva "há".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Pó de pedra-pomes vai em sabonete que limpa mão suja de graxa.',
        },
        { ask: 'sonda', fact: 'A pedra-pomes pode boiar no mar por meses, levando bichinhos grudados de carona.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'vulcao',
            ask: 'Qual destes NÃO saiu de um vulcão?',
            right: { text: 'A concha', art: 'concha' },
            wrong: [
              { text: 'A lava', art: 'lava', trap: 'A lava é a pedra derretida que sai do vulcão.', show: ['vulcao', '→', 'lava'] },
              { text: 'A pedra de lava', art: 'lava-pedra', trap: 'É lava que esfriou. Também veio do vulcão.', show: ['lava', '→', 'lava-pedra'] },
            ],
            teach: { art: ['lava', '=', 'lava-pedra', '≠', 'concha'], text: 'Lava e pedra de lava saem do vulcão. A concha foi casa de um bicho do mar.', hint: 'Qual deles já foi a casa de um bicho?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'O vulcão destrói, mas também faz terra boa, ilhas e pedras úteis. Ele ajuda mais ou atrapalha mais? Por quê?',
        sides: ['Ele ajuda mais, porque ', 'Ele atrapalha mais, porque '],
        title: 'O vulcão ajuda ou atrapalha?',
        lesson: 'A lava cheia de gás vira pedra-pomes, que boia. A lava que esfria devagar vira pedra dura, boa para casas e ruas. Com o tempo, ela vira terra ótima para plantar.',
      },
    },
  ],
};
