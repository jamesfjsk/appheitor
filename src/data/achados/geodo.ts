import type { Find } from './types';

/**
 * Fatos conferidos: os geodos de ametista do Rio Grande do Sul (região de Ametista do Sul) estão nas rochas de lava
 * (basalto) da Serra Geral, de uns 130 milhões de anos; o buraco veio de bolhas de gás na lava; depois a água entrou
 * levando sílica dissolvida, e o quartzo cresceu devagar nas paredes; a ametista é quartzo, roxo por causa de um
 * pouco de ferro (e da radiação natural das rochas); esquentada, ela fica amarelada; quartzo tem dureza 7 e risca o
 * vidro (uns 5,5); muita areia de praia é quase toda de quartzo; sal dissolvido some da vista e volta em cristais
 * quando a água seca.
 */
export const GEODO: Find = {
  id: 'geodo',
  place: 'misturas',
  name: 'Geodo de ametista',
  reveal: 'É um geodo de ametista: uma pedra oca, cheia de cristais roxos que cresceram devagar, por muito, muito tempo.',
  mystery: {
    ask: 'O que está escondido na névoa?',
    options: [
      { text: 'Uma pedra com cristais', art: 'tag-cristal' },
      { text: 'Um ovo de dinossauro', art: 'tag-ovo' },
      { text: 'Um bloco de gelo', art: 'tag-gelo' },
    ],
    right: 0,
    bet: 'Seu palpite fica pendurado aqui. Vamos tirar a névoa para ver.',
  },
  // na imagem da peça: onde a névoa sai a cada passo
  spots: [
    [60, 400, 75], [200, 330, 85], [370, 260, 75], [140, 170, 75], [200, 240, 75],
    [300, 300, 75], [210, 40, 85], [330, 420, 75], [205, 235, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'pedra-oca',
        ask: 'Era uma pedra oca, fechada, com um buraco por dentro. De onde veio o material desses cristais?',
        right: { text: 'Da água que entrava com pedra dissolvida', art: 'copo-agua' },
        wrong: [
          { text: 'Alguém colou um por um', trap: 'Ninguém colou. Eles cresceram lá dentro, escondidos, por muito tempo.' },
          { text: 'Nasceram de uma semente', art: 'muda', trap: 'Cristal não é planta e não tem semente. Ele cresce juntando pedacinhos de pedra que vinham na água.', show: ['muda'] },
        ],
        teach: { art: ['pedra-oca', '+', 'copo-agua'], text: 'A água passava pela pedra levando pedacinhos tão pequenos que nem se viam. Lá dentro, eles foram se juntando em cristais.', hint: 'Os cristais são feitos de pedra. Como a pedra chegou lá dentro, se o buraco era fechado?' },
      }],
      fact: 'Os geodos do Sul do Brasil nasceram de bolhas de gás numa lava que esfriou, há uns 130 milhões de anos.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_metade', d: 1, art: 'pedra-fechada', value: 24,
          ask: 'Uma pedra dessas pesa 48 quilos. Cortaram ao meio. Quanto pesa cada metade?',
          traps: { 96: 'Isso é o dobro. Cortar ao meio é dividir por 2.', 28: 'Você dividiu o 40, mas esqueceu de dividir o 8.', 22: 'Quase. 22 mais 22 dá 44, e não 48.' },
          show: { k: 'pulos', stops: ['0', '24', '48'], jumps: ['+24', '+24'], lines: ['As duas metades são iguais e juntas dão 48. Divida o 40 e o 8 em dois.'] },
        },
        {
          k: 'rodas', skill: 'mat_cada', d: 3, art: 'pedra-fechada', value: 8,
          ask: 'Acharam 48 pedras redondas. Elas vão em caixas de 6. Quantas caixas?',
          traps: { 42: 'Você tirou 6. A pergunta é quantas caixas de 6 enchem com 48.', 54: 'Você somou. A pergunta é quantas caixas de 6 enchem com 48.', 7: 'Quase. 7 caixas de 6 levam 42. Sobram 6 pedras.', 9: 'Passou. 9 caixas de 6 levam 54.' },
          show: { k: 'caixas', total: 48, per: 6, thing: 'pedra-fechada' },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'pedra-fechada', value: 9,
          ask: 'De 50 pedras redondas, 14 estavam vazias. As outras vão em caixas de 4. Quantas caixas?',
          traps: { 36: 'Essas são as pedras com cristal. Falta pôr em caixas de 4.', 12: 'Você pôs as 50 nas caixas, e ainda sobravam 2. Antes, tire as 14 vazias.', 16: 'Você juntou as vazias. Elas ficam de fora.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '14 vazias', size: 14, tone: 'out' }, { label: 'com cristal', size: 36, tone: 'base' }] }, line: 'Primeiro tire as 14 vazias das 50.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:pedra-fechada', rows: 9, cols: 4 }, line: 'Cada fileira é uma caixa de 4. Conte as fileiras.' },
          ] },
        },
      ],
      fact: 'Os cristais crescem devagar, muito devagar. Muito mais devagar que uma unha.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'sal',
        ask: 'Você mexe uma colher de sal num copo de água e ele some. Para onde foi o sal?',
        right: { text: 'Está na água, em pedaços pequenos demais para ver' },
        wrong: [
          { text: 'Sumiu de vez', trap: 'Prove a água: ela está salgada. O sal continua lá.' },
          { text: 'Foi para o fundo do copo', trap: 'Olhe o fundo: está limpo. O sal se espalhou pela água toda.' },
        ],
        teach: { art: ['sal', '+', 'copo-agua', '→', 'cristal-sal'], text: 'O sal se desfaz em pedacinhos invisíveis. Se a água secar, eles se juntam de novo em cristais.', hint: 'Prove a água depois de mexer. Que gosto ela tem?' },
      }],
      fact: 'No geodo foi parecido: a água levava a pedra dissolvida, e ela virava cristal nas paredes do buraco.',
    },
    { ask: 'volta', fact: 'O roxo vem de um pouquinho de ferro dentro do cristal, mudado pela energia natural das rochas em volta.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The crystals ___ purple.', pt: 'Os cristais são roxos.', right: 'are',
          wrong: [
            { text: 'is', trap: '"Is" é para um só. Aqui são vários cristais.' },
            { text: 'am', trap: '"Am" só vai com "I", eu.' },
          ],
          rule: { rows: [['um só', 'is'], ['vários', 'are']], hit: 1 },
          why: 'Vários cristais: "are".',
        },
        {
          k: 'lacuna', skill: 'ing_there', d: 2, ask: 'Complete a placa em inglês.',
          text: 'There ___ many crystals inside.', pt: 'Há muitos cristais dentro.', right: 'are',
          wrong: [
            { text: 'is', trap: '"There is" é para uma coisa só. Aqui são muitos.' },
            { text: 'have', trap: '"Have" é ter. Para dizer "há", o inglês começa com "there".' },
          ],
          rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
          why: 'Muitos cristais: "there are".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'The water ___ into the rock.', pt: 'A água entrou na pedra.', right: 'went',
          wrong: [
            { text: 'go', trap: '"Go" não mostra passado. E isso aconteceu há milhões de anos.' },
            { text: 'goed', trap: 'Muitos verbos ganham "ed" no passado. "Go" muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'go'], ['já passou', 'went']], hit: 1 },
          why: 'O passado de "go" é "went".',
        },
      ],
      fact: 'Esses cristais são de quartzo, o mesmo material de muita areia branca de praia.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'vidro',
        ask: 'O cristal roxo risca o vidro, mas o vidro não risca o cristal. O que isso mostra?',
        right: { text: 'O cristal é mais duro que o vidro' },
        wrong: [
          { text: 'O vidro é mais duro', trap: 'Quem é mais duro é quem deixa a marca. O vidro não conseguiu riscar.' },
          { text: 'O cristal é mais pesado', trap: 'Peso não risca. Uma pedra leve e dura risca uma pesada e mole.' },
        ],
        teach: { art: ['vidro'], text: 'Quem risca é mais duro. Os cientistas comparam as pedras assim: uma riscando a outra.', hint: 'Quem conseguiu deixar marca no outro?' },
      }],
      fact: 'Se ele for esquentado demais, o roxo pode sumir, e muitos ficam amarelados.',
    },
    { ask: 'sonda', fact: 'Muitas pedras assim saem do Rio Grande do Sul. Uma cidade de lá se chama Ametista do Sul.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'Como ele se formou? Ponha na ordem.',
        items: [
          { text: 'A lava esfria com bolhas de gás dentro', art: 'lava', when: 'há uns 130 milhões de anos' },
          { text: 'A água entra levando pedra dissolvida', art: 'gota', when: 'depois' },
          { text: 'Os cristais crescem no buraco', art: 'cristal-roxo', when: 'por muito tempo' },
          { text: 'Alguém quebra a pedra e acha os cristais', art: 'cinzel', when: 'hoje' },
        ],
        spans: ['muito tempo', 'muito tempo', 'milhões de anos'],
        why: 'Primeiro a bolha, depois a água, depois os cristais. Só no fim alguém abre e vê o que cresceu escondido.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você achasse uma pedra dessas ainda fechada, abriria ou guardaria fechada?',
    sides: ['Eu abriria, porque', 'Eu guardaria fechada, porque'],
    title: 'Abrir ou guardar',
    lesson: 'O geodo é uma pedra oca. Por muito tempo, a água entrou levando pedra dissolvida, e lá dentro cresceram cristais de ametista, roxos por causa de um pouco de ferro.',
  },
  // 2ª visita. Fatos conferidos: quartzo puro é incolor (cristal de rocha); ametista (roxo, ferro + radiação
  // natural), citrino (amarelo) e quartzo rosa são o mesmo mineral; boa parte do citrino vendido é ametista aquecida;
  // a ametista desbota com sol forte por muito tempo; Minas Gerais (Sudeste) é o grande produtor de pedras coloridas do
  // Brasil, e o topázio imperial mais famoso vem da região de Ouro Preto; turmalina "melancia" (rosa dentro, verde
  // fora); topázio tem dureza 8 e quartzo 7; o quartzo é um dos minerais mais comuns da crosta da Terra.
  visits: [{
    angle: 'as cores das pedras',
    mystery: {
      ask: 'Ele voltou! Hoje a pergunta é: como esse cristal fica quando não tem nada misturado nele?',
      options: [
        { text: 'Transparente, como vidro', art: 'vidro' },
        { text: 'Roxo, como este', art: 'cristal-roxo' },
        { text: 'Cinza, como pedra', art: 'pedra' },
      ],
      right: 0,
      bet: 'Seu palpite fica pendurado aqui. Vamos tirar a névoa e descobrir.',
    },
    reveal: 'Transparente! Sem nada misturado, esse cristal é claro como vidro. O roxo vem de um pouquinho de ferro dentro dele, mudado pela energia natural das rochas.',
    beats: [
      {
        ask: [{
          k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'terra-uva',
          ask: 'Umas gotas de suco de uva caem num copo de água, e a água toda fica roxinha. Com o cristal foi parecido. O que isso quer dizer?',
          right: { text: 'Um pouquinho de outra coisa muda a cor toda' },
          wrong: [
            { text: 'Alguém pintou o cristal', trap: 'Ninguém pintou. A cor está até no meio do cristal, onde pincel nenhum chega.' },
            { text: 'Ele ficou roxo de frio', trap: 'Frio não pinta pedra. Uma pedra gelada continua da mesma cor.' },
          ],
          teach: { art: ['terra-uva', '+', 'copo-agua', '→', 'cristal-roxo'], hide: 'cristal-roxo', text: 'Umas gotas de suco colorem o copo todo. No cristal, um pouquinho de ferro, junto com a energia natural das rochas, deixou tudo roxo.', hint: 'Quanto suco caiu no copo? E quanta água mudou de cor?' },
        }],
        fact: 'Sem nada misturado, esse cristal tem um nome bonito: cristal de rocha.',
      },
      {
        ask: [
          {
            k: 'rodas', skill: 'mat_fracao_de', d: 2, art: 'cristal-roxo', value: 6,
            ask: 'Numa banca há 24 pedras. Um quarto delas é amarelo. Quantas são amarelas?',
            traps: { 12: 'Isso é a metade. Um quarto é a metade da metade.', 8: 'Isso é um terço: dividir por 3. Um quarto é dividir em 4 partes.', 20: 'Você tirou 4 das 24. Um quarto é dividir as 24 em 4 partes iguais.', 96: 'Você multiplicou. Um quarto é uma parte de 4 partes iguais.' },
            show: { k: 'pulos', stops: ['0', '6', '12', '18', '24'], jumps: ['+6', '+6', '+6', '+6'], lines: ['Divida as 24 em 4 partes iguais. Cada pulo é uma parte.'] },
          },
          {
            k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'pedra', value: 7,
            ask: 'Uma pedra cortada tem 3 centímetros de rosa no meio e 2 centímetros de verde em cada lado. Qual é a largura toda?',
            traps: { 5: 'Você somou o verde de um lado só. Ele aparece dos dois lados.', 6: 'Você fez 3 vezes 2. São 3 do rosa, mais 2 de um lado, mais 2 do outro.', 12: 'Você multiplicou tudo. Aqui é só juntar os pedaços: verde, rosa e verde.' },
            show: { k: 'pulos', stops: ['0', '2', '5', '7'], jumps: ['+2', '+3', '+2'], lines: ['Verde, rosa e verde de novo: some os três pedaços.'] },
          },
          {
            k: 'rodas', skill: 'mat_prova', d: 4, art: 'cristal-roxo', value: 12,
            ask: 'Um vendedor tinha 60 pedras roxas. Esquentou uma de cada 3, e elas ficaram amarelas. Depois vendeu 8 amarelas. Quantas amarelas sobraram?',
            traps: { 20: 'Essas são as que ficaram amarelas. Faltou tirar as 8 vendidas.', 52: 'Você tirou as 8 das 60. Primeiro ache quantas ficaram amarelas.', 40: 'Essas são as que continuaram roxas.', 32: 'Você tirou as 8 das roxas. Ele vendeu amarelas.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'bar', steps: [], parts: [{ label: 'amarelas', size: 20, tone: 'base' }, { label: 'roxas', size: 40, tone: 'out' }] }, line: 'Uma de cada 3 ficou amarela: divida as 60 em 3 partes iguais.' },
              { viz: { k: 'bar', steps: [], parts: [{ label: 'vendidas', size: 8, tone: 'out' }, { label: 'sobraram', size: 12, tone: 'base' }] }, line: 'Das amarelas, tire as 8 que ele vendeu.' },
            ] },
          },
        ],
        fact: 'Muito do cristal amarelo vendido nas lojas é cristal roxo que foi esquentado.',
      },
      { ask: 'volta', fact: 'O mesmo cristal pode ser roxo, amarelo, rosa ou cinza, conforme o que se misturou nele, as mudanças naturais dentro dele e o calor que ele recebeu.' },
      {
        ask: [{
          k: 'escolha', skill: 'mun_geografia', d: 2, art: 'mapa-americas',
          ask: 'Muitas pedras coloridas do Brasil saem de Minas Gerais. Em que região do Brasil fica esse estado?',
          right: { text: 'Sudeste' },
          wrong: [
            { text: 'Norte', trap: 'No Norte ficam o Amazonas e o Pará, lá em cima no mapa. Minas fica bem mais para baixo.' },
            { text: 'Sul', trap: 'No Sul ficam o Paraná, Santa Catarina e o Rio Grande do Sul. Minas fica acima deles.' },
          ],
          teach: { art: ['mapa-americas'], text: 'Minas Gerais fica no Sudeste, junto com São Paulo, Rio de Janeiro e Espírito Santo.', hint: 'Minas é vizinha de São Paulo e do Rio de Janeiro. Em que região esses dois ficam?' },
        }],
        fact: 'A região de Ouro Preto, em Minas, é famosa por uma pedra rara: o topázio imperial.',
      },
      {
        ask: [
          {
            k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
            text: 'This stone ___ yellow.', pt: 'Esta pedra é amarela.', right: 'is',
            wrong: [
              { text: 'are', trap: '"Are" é para várias coisas. Aqui é uma pedra só.' },
              { text: 'am', trap: '"Am" só vai com "I", que quer dizer eu.' },
            ],
            rule: { rows: [['uma coisa', 'is'], ['várias', 'are']], hit: 0 },
            why: 'Uma pedra só: "is".',
          },
          {
            k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
            text: 'The geode ___ many crystals inside.', pt: 'O geodo tem muitos cristais dentro.', right: 'has',
            wrong: [
              { text: 'have', trap: '"Have" vai com I, you, we e they. Para um geodo só, é outra forma.' },
              { text: 'is', trap: '"Is" é ser ou estar. Aqui a ideia é ter.' },
            ],
            rule: { rows: [['eu tenho', 'I have'], ['ele tem', 'it has']], hit: 1 },
            why: 'Uma coisa só tem: "has".',
          },
          {
            k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
            text: 'Topaz is ___ than quartz.', pt: 'O topázio é mais duro que o quartzo.', right: 'harder',
            wrong: [
              { text: 'hard', trap: '"Hard" sozinho não compara. Para comparar dois, a palavra muda.' },
              { text: 'hardest', trap: '"Hardest" é o mais duro de todos. Aqui são só dois.' },
            ],
            rule: { rows: [['duro', 'hard'], ['mais duro que', 'harder than'], ['o mais duro de todos', 'the hardest']], hit: 1 },
            why: 'Comparando dois: "harder than".',
          },
        ],
        fact: 'Uma pedra chamada turmalina pode ter duas cores: rosa por dentro e verde por fora, como uma melancia.',
      },
      {
        ask: [{
          k: 'escolha', skill: 'lei_aplica', d: 3, art: 'sol',
          ask: 'Uma senhora deixou a pedra roxa dela na janela, no sol forte, o ano inteiro. O que deve ter acontecido?',
          right: { text: 'O roxo ficou mais fraco' },
          wrong: [
            { text: 'Ficou ainda mais roxa', trap: 'A luz do sol não põe cor nas coisas. Pense numa roupa colorida no varal.' },
            { text: 'Derreteu um pouco', trap: 'Para derreter esse cristal é preciso um calor enorme, muito mais que o sol da janela.' },
          ],
          teach: { art: ['sol', '+', 'cristal-roxo'], text: 'Sol forte por muito tempo desbota a pedra roxa, como desbota uma roupa no varal. Por isso ela fica longe da janela.', hint: 'Pense numa camiseta colorida que fica no varal o verão inteiro. Como ela fica?' },
        }],
        fact: 'Por isso os museus guardam essas pedras longe do sol forte.',
      },
      { ask: 'sonda', fact: 'Esse cristal é um dos minerais mais comuns da Terra. Ele está em muitas rochas e na areia.' },
      {
        ask: [{
          k: 'escolha', skill: 'por_mas', d: 2, art: 'cristal-roxo',
          ask: 'A pedra roxa é dura, ___ pode desbotar no sol.',
          right: { text: 'mas' },
          wrong: [
            { text: 'mais', trap: '"Mais" fala de quantidade, o contrário de menos. Aqui duas ideias brigam.' },
            { text: 'porque', trap: '"Porque" dá o motivo. Ser dura não é o motivo de desbotar.' },
          ],
          viz: { k: 'pairs', steps: [], rows: [['ideias que brigam', 'mas'], ['quantidade', 'mais'], ['o motivo', 'porque']], hit: 0 },
          teach: { art: [], text: 'Para juntar duas ideias que brigam, use "mas".', hint: 'Ser dura é bom. Desbotar é ruim. As duas ideias combinam ou brigam?' },
        }],
        fact: '',
      },
    ],
    plaque: {
      ask: 'Se você tivesse uma pedra dessas, ia querer ela roxa ou amarela? Por quê?',
      sides: ['Eu ia querer roxa, porque ', 'Eu ia querer amarela, porque '],
      title: 'Roxo ou amarelo',
      lesson: 'Sem nada misturado, esse cristal é transparente. Um pouquinho de ferro e a energia natural das rochas deixam a ametista roxa. Esquentada em fornos especiais, ela pode ficar amarela, e o sol forte desbota o roxo com o tempo.',
    },
  }],
};
