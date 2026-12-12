import type { Find } from './types';

/**
 * Fatos conferidos: escaravelhos de faiança (quartzo moído com vidrado azul) eram o amuleto mais comum do Egito; o
 * "escaravelho do coração" ia sobre o peito do morto; Khepri, o deus-besouro que rolava o Sol; o rola-bosta enterra a bola
 * de esterco e põe um ovo nela, e a larva se alimenta dentro (Halffter & Matthews); ele se orienta pela Via Láctea à noite
 * (Dacke et al., 2013, com Scarabaeus satyrus, primo africano noturno; o S. sacer anda de dia); a cheia anual do Nilo deixava lodo fértil; "papel" vem do latim papyrus.
 */
export const ESCARAVELHO: Find = {
  id: 'escaravelho',
  place: 'sitio',
  name: 'Escaravelho',
  reveal: 'É um escaravelho do Egito, feito há uns 3 mil anos. Era um dos amuletos mais comuns de lá.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Besouro', art: 'tag-besouro' },
      { text: 'Aranha', art: 'tag-aranha' },
      { text: 'Peixe', art: 'tag-peixe' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [440, 345, 44], [600, 200, 130], [230, 440, 110], [110, 200, 130], [430, 440, 110],
    [350, 70, 110], [353, 260, 130], [350, 160, 120], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'besouro-azul',
        ask: 'É um besouro de pedra! O de verdade rola bolas de cocô de bicho. Para quê?',
        right: { text: 'Para criar os filhotes', art: 'bola-ovo' },
        wrong: [
          { text: 'Para brincar', trap: 'Ele leva a bola para um buraco e enterra. Brincadeira não precisa de buraco.' },
          { text: 'Para morar dentro', art: 'cabana', trap: 'Ele não mora na bola. Ela fica enterrada, e ele vai buscar outra.', show: ['cabana'] },
        ],
        teach: { art: ['rola-bosta', '→', 'bola-ovo'], text: 'Ele enterra a bola e põe um ovo dentro. O filhote nasce com comida em volta.', hint: 'Ele leva a bola para baixo da terra. Quem vai nascer lá dentro?' },
      }],
      fact: 'Os egípcios viam esse besouro rolar a bola e pensavam no Sol rolando pelo céu.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_ordem', d: 1, art: 'besouro-azul', value: 22,
          ask: 'Um colar tem 3 fileiras de 7 besouros, e mais 1 grande no meio. Quantos são?',
          traps: { 21: 'Faltou o grande do meio.', 24: 'Você somou 7 com 1 primeiro. O grande é um só.', 11: 'Você somou tudo. São 3 fileiras, com 7 em cada uma.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 3, cols: 7, extra: 1, extraThing: 'obj:besouro-azul' }, line: 'Primeiro as fileiras: 3 vezes 7.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 3, cols: 7, extra: 1, extraThing: 'obj:besouro-azul' }, step: 1, line: 'Depois chega o grande do meio.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_cada', d: 3, art: 'besouro-azul', value: 9,
          ask: 'Um artesão fez 72 besouros em 8 dias, o mesmo tanto por dia. Quantos por dia?',
          traps: { 64: 'Você tirou 8. É repartir em 8 dias iguais.', 80: 'Você somou 8. É repartir em 8 dias iguais.', 8: '8 são os dias. A pergunta é quantos em cada dia.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 8, cols: 9, mark: 1 }, line: 'Reparta os 72 em 8 fileiras iguais: uma para cada dia.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 8, cols: 9, mark: 1 }, step: 1, line: 'Agora conte uma fileira só.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'besouro-azul', value: 18,
          ask: 'Uma caixa tem 48 besouros de pedra. 3/8 deles são azuis. Quantos azuis?',
          traps: { 6: '6 é só um oitavo. São três oitavos.', 16: 'O 8 diz em quantas partes repartir. O 3 diz quantas pegar.', 45: 'Três oitavos não é tirar 3. É repartir em 8 partes iguais.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 8, cols: 6, mark: 3 }, line: 'Reparta os 48 em 8 fileiras iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:besouro-azul', rows: 8, cols: 6, mark: 3 }, step: 1, line: 'Agora pegue 3 fileiras e conte.' },
          ] },
        },
      ],
      fact: 'Ele é feito de areia moída, coberta de um brilho azul parecido com vidro.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3, art: 'deserto',
        ask: 'Lá quase não chove, é deserto. Como os egípcios conseguiam plantar comida?',
        right: { text: 'Com a água do rio que enchia', art: 'rio-cheia' },
        wrong: [
          { text: 'Regando com água do mar', trap: 'Água do mar tem sal demais. Ela seca as plantas.', show: ['gota'] },
          { text: 'Plantando na areia seca', trap: 'Na areia seca a semente não brota. Falta água.', show: ['deserto'] },
        ],
        teach: { art: ['rio-cheia', '→', 'trigo'], text: 'Todo ano o rio subia, cobria a beira e deixava lama boa. Ali eles plantavam.', hint: 'Uma vez por ano, a água cobria a beira do rio. O que ficava na terra depois?' },
      }],
      fact: 'O rio Nilo atravessa o deserto inteiro. Quase todo mundo morava na beira dele.',
    },
    { ask: 'volta', fact: 'Eles escreviam com desenhos. Um olho, um pássaro, uma onda: cada um valia um som ou uma ideia.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'This beetle ___ blue.', pt: 'Este besouro é azul.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para you e para mais de um. É um besouro só.' },
            { text: 'am', trap: '"Am" só anda com I: I am.' },
          ],
          rule: { rows: [['I', 'am'], ['he, she, it', 'is'], ['you, we, they', 'are']], hit: 1 },
          why: 'Um besouro só é "it": vai "is".',
        },
        {
          k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The beetle is ___ its ball.', pt: 'O besouro está em cima da bola dele.', right: 'on',
          wrong: [
            { text: 'in', trap: '"In" é dentro. Ele está em cima da bola.' },
            { text: 'under', trap: '"Under" é embaixo. Ele subiu na bola.' },
          ],
          rule: { rows: [['dentro', 'in'], ['em cima', 'on'], ['embaixo', 'under']], hit: 1 },
          why: '"On" é em cima, encostado.',
        },
        {
          k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
          text: 'Every day, the beetle ___ its ball.', pt: 'Todo dia, o besouro rola a bola dele.', right: 'rolls',
          wrong: [
            { text: 'roll', trap: 'Com he, she e it, o verbo de todo dia ganha "s".' },
            { text: 'rolling', trap: '"Rolling" é o que acontece agora, e pede "is" antes.' },
          ],
          rule: { rows: [['I, you, they', 'roll'], ['he, she, it', 'rolls']], hit: 1 },
          why: 'O besouro é "it": rolls, com s.',
        },
      ],
      fact: 'Um primo dele, que anda de noite, se guia pela faixa de estrelas do céu.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2,
        ask: 'Os egípcios escreviam numa folha feita de planta, o papiro. Que palavra vem dela?',
        right: { text: 'Papel', art: 'carta' },
        wrong: [
          { text: 'Pipa', trap: 'Pipa e papiro só têm o som parecido. Pipa não serve para escrever.' },
          { text: 'Papagaio', trap: 'Papagaio é nome de ave, e veio de outra língua.' },
        ],
        teach: { art: ['papiro', '→', 'carta'], text: 'A folha de papiro deu nome à folha onde você escreve hoje.', hint: 'Fale "papiro" devagar. Que folha da escola tem o som parecido?' },
      }],
      fact: 'O papiro é uma planta da beira do rio. Eles cortavam o caule em tiras e colavam umas nas outras.',
    },
    { ask: 'sonda', fact: 'Um besouro assim ia junto da pessoa no túmulo, em cima do coração.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'A vida do besouro que rola bola. Ponha na ordem.',
        items: [
          { text: 'Ele rola a bola', art: 'rola-bosta', when: 'primeiro' },
          { text: 'Põe um ovo dentro', art: 'bola-ovo', when: 'logo depois' },
          { text: 'O filhote sai da terra', art: 'besouro-sai', when: 'um ou dois meses depois' },
        ],
        spans: ['pouco tempo', 'um ou dois meses'],
        why: 'A mãe enterra a bola com o ovo. O filhote come a bola por dentro, cresce e sobe.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você tivesse um amuleto, que bicho ele seria? Por quê?',
    title: 'O meu amuleto',
    lesson: 'O escaravelho era um dos amuletos mais comuns do Egito. Ele lembrava o besouro que rola sua bola, como o Sol que rola no céu. Hoje sabemos que um primo dele se guia até pelas estrelas.',
  },
  // Visitas. Escrita: hieróglifos de uns 5 mil anos; os bichos olham para o começo da linha, que pode ir para os dois
  // lados; olho de Hórus (proteção); a onda é a água e o som "n"; ninguém lia por mais de mil anos até a Pedra de Roseta
  // (1799), com o mesmo texto em grego, decifrada por Champollion em 1822; centenas de sinais; nome do rei no cartucho;
  // poucos sabiam ler; "hieróglifo" = entalhe sagrado. Pirâmides: a de Gizé tem uns 4.500 anos e mais de 2 milhões de
  // blocos, a mais alta do mundo por quase 4 mil anos; feita por trabalhadores pagos, que moravam numa vila e comiam pão
  // e cerveja; múmia em uns 70 dias, secada com natrão; Tutancâmon rei aos 9 anos, túmulo achado em 1922.
  visits: [
    {
      angle: 'a escrita de desenhos',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: estes desenhos na pedra são o quê?',
        options: [
          { text: 'Enfeite, só para ficar bonito', art: 'pincel-tinta' },
          { text: 'Escrita', art: 'papiro' },
          { text: 'Mapa de um tesouro', art: 'anel-ouro' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'É escrita! Os hieróglifos: cada desenho vale um som ou uma ideia.',
      spots: [
        [330, 425, 46], [230, 440, 110], [430, 440, 110], [600, 200, 130], [110, 200, 130],
        [350, 70, 110], [353, 260, 130], [350, 160, 120], [353, 258, 900],
      ],
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'papiro',
            ask: 'Na escrita deles, os bichos desenhados olham sempre para o começo da linha. Se o pássaro olha para a direita, por onde começa a leitura?',
            right: { text: 'Pela direita' },
            wrong: [
              { text: 'Pela esquerda, como a nossa', trap: 'A nossa começa na esquerda, mas a deles seguia o olhar dos bichos.', show: ['olho'] },
              { text: 'Sempre por baixo', trap: 'Eles escreviam em linhas e colunas, mas os bichos mostram o começo.', show: ['papiro'] },
            ],
            teach: { art: ['olho', '→', 'papiro'], text: 'Os bichos olham para quem vem lendo. Dava para escrever para os dois lados!', hint: 'Os bichos olham para o começo. Para que lado ele olha?' },
          }],
          fact: 'Este olho era um sinal de proteção: o olho de Hórus.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'papiro', value: 30,
              ask: 'Um escriba escreveu 5 linhas, com 6 desenhos em cada. Quantos desenhos?',
              traps: { 11: 'Você somou 5 e 6. São 6 desenhos em cada uma das 5 linhas.', 24: 'Isso são 4 linhas. São 5.', 36: 'Isso são 6 linhas. São 5.' },
              show: { k: 'pulos', stops: ['0', '6', '12', '18', '24', '30'], jumps: ['+6', '+6', '+6', '+6', '+6'], lines: ['Cada pulo é uma linha com 6 desenhos. Dê cinco pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'papiro', value: 7,
              ask: 'O nome de um rei tem 6 desenhos. Numa parede há 42 desenhos, só desse nome. Quantas vezes o nome aparece?',
              traps: { 36: 'Você tirou 6 de 42. É quantas vezes o 6 cabe no 42.', 48: 'Somar faz crescer. Aqui o 42 é repartido.', 6: '6 são os desenhos de um nome.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:olho', rows: 7, cols: 6, mark: 1 }, line: 'Cada fileira é o nome inteiro, com 6 desenhos. Encha os 42.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:olho', rows: 7, cols: 6, mark: 1 }, step: 1, line: 'Conte as fileiras.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'papiro', value: 5,
              ask: 'Um escriba copia 9 desenhos por minuto. A carta tem 75, e ele já copiou 30. Quantos minutos faltam?',
              traps: { 45: '45 são os desenhos que faltam. A pergunta é em minutos.', 8: 'Isso seria a carta inteira, mais ou menos. Ele já copiou 30.', 3: 'Isso é o tempo que ele já gastou, mais ou menos.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '30', size: 30, tone: 'out' }, { label: '45', size: 45, tone: 'base' }] }, line: 'Faltam 75 menos 30: quarenta e cinco desenhos.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 5 }, () => ({ label: '9', size: 9, tone: 'win' as const })) }, step: 1, line: 'A cada minuto, 9. Encha os 45 de 9 em 9 e conte.' },
              ] },
            },
          ],
          fact: 'Estas ondas são o sinal da água. Na leitura, valem o som do "n".',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 3, art: 'pedra',
            ask: 'Por mais de mil anos, ninguém sabia ler hieróglifos. Aí acharam uma pedra com o mesmo texto em hieróglifos e em grego. Por que ajudou?',
            right: { text: 'O grego já se sabia ler' },
            wrong: [
              { text: 'A pedra tinha desenhos maiores', trap: 'Desenho maior não ensina a ler. O segredo era ter o mesmo texto numa escrita conhecida.', show: ['pedra'] },
              { text: 'A pedra era mágica', trap: 'Não tinha mágica nenhuma. Foi comparando com cuidado, por anos.', show: ['olho'] },
            ],
            teach: { art: ['pedra', '→', 'papiro'], text: 'Com o mesmo texto em duas escritas, dá para comparar: a conhecida ajuda a descobrir a outra.', hint: 'Se você tivesse um bilhete em português e o mesmo bilhete numa escrita secreta...' },
          }],
          fact: 'Ela se chama Pedra de Roseta. Um francês, Champollion, decifrou em 1822.',
        },
        { ask: 'volta', fact: 'Os escribas estudavam anos para aprender centenas de desenhos.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_a_an', d: 1, ask: 'Complete a placa em inglês.',
              text: 'This is ___ eye.', pt: 'Isto é um olho.', right: 'an',
              wrong: [
                { text: 'a', trap: '"A" vem antes de som de consoante. "Eye" começa com som de vogal.' },
                { text: 'on', trap: '"On" quer dizer "em cima de". Aqui falta "um".' },
              ],
              rule: { rows: [['bird, sun…', 'a'], ['eye, egg…', 'an']], hit: 1 },
              why: '"Eye" começa com som de vogal: pede "an".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'They ___ on papyrus.', pt: 'Eles escreviam no papiro.', right: 'wrote',
              wrong: [
                { text: 'write', trap: '"Write" é hoje, é sempre. Isso já passou faz tempo.' },
                { text: 'writed', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
              ],
              rule: { rows: [['hoje', 'write'], ['há muito tempo', 'wrote']], hit: 1 },
              why: 'O passado de "write" é "wrote".',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ wrote this? A scribe.', pt: 'Quem escreveu isto? Um escriba.', right: 'Who',
              wrong: [
                { text: 'What', trap: '"What" pergunta o quê. A resposta é uma pessoa.' },
                { text: 'When', trap: '"When" pergunta quando. A resposta é uma pessoa.' },
              ],
              rule: { rows: [['quem', 'who'], ['o quê', 'what'], ['quando', 'when']], hit: 0 },
              why: 'Para perguntar a pessoa: "who".',
            },
          ],
          fact: 'O círculo vermelho é o Sol, que o besouro empurra pelo céu.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 3, art: 'pedra',
            ask: '"Hieróglifo" vem do grego. O que quer dizer?',
            right: { text: 'Desenho sagrado entalhado' },
            wrong: [
              { text: 'Pássaro do rio', trap: 'Tem pássaro na pedra, mas a palavra fala do jeito de escrever.', show: ['papiro'] },
              { text: 'Papel de planta', art: 'papiro', trap: 'Papel de planta é o papiro. Hieróglifo é o desenho.', show: ['papiro'] },
            ],
            teach: { art: ['pedra', '+', 'olho'], text: '"Hiero" é sagrado, e "glifo" é o que se entalha na pedra.', hint: 'Os gregos viram esses desenhos cavados nas paredes dos templos.' },
          }],
          fact: 'O nome dos reis vinha dentro de um laço oval, o cartucho.',
        },
        { ask: 'sonda', fact: 'Pouca gente sabia ler. Quem escrevia era o escriba, um trabalho importante.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Nascem os hieróglifos', art: 'papiro', when: 'há uns 5 mil anos' },
              { text: 'Acham a Pedra de Roseta', art: 'pedra', when: '1799' },
              { text: 'Alguém volta a ler', art: 'olho', when: '1822' },
            ],
            spans: ['uns 5 mil anos', '23 anos'],
            why: 'A escrita é muito antiga. A pedra apareceu bem depois, e com ela, em 23 anos, alguém aprendeu a ler de novo.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Invente um desenho que valha uma palavra. Que palavra é, e como é o desenho?',
        title: 'O meu hieróglifo',
        lesson: 'Os egípcios escreviam com desenhos, os hieróglifos: cada um valia um som ou uma ideia. Depois de mais de mil anos esquecidos, foram lidos de novo graças à Pedra de Roseta.',
      },
    },
    {
      angle: 'as pirâmides e os faraós',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: quem construiu as pirâmides?',
        options: [
          { text: 'Gigantes de outro tempo', art: 'montanha' },
          { text: 'Milhares de trabalhadores', art: 'piramide' },
          { text: 'O próprio rei, sozinho', art: 'elmo' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Milhares de trabalhadores! Moravam numa vila ali perto, comiam pão e recebiam pelo trabalho.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 2, art: 'piramide',
            ask: 'A pirâmide era o túmulo de um rei, o faraó. O que ia lá dentro com ele?',
            right: { text: 'Coisas para a vida depois da morte', art: 'anel-ouro' },
            wrong: [
              { text: 'Nada: ela ficava vazia', trap: 'Ela era cheia de coisas: comida, joias, móveis e amuletos.', show: ['piramide'] },
              { text: 'Os trabalhadores', trap: 'Os trabalhadores voltavam para casa, na vila deles.', show: ['casa-morro'] },
            ],
            teach: { art: ['piramide', '→', 'anel-ouro'], text: 'Eles acreditavam numa vida depois da morte. Levavam comida, joias e amuletos, como este besouro.', hint: 'Este besouro também ia no túmulo. Para que levar coisas junto?' },
          }],
          fact: 'A pirâmide maior tem uns 4.500 anos e mais de 2 milhões de blocos de pedra.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'piramide', value: 36,
              ask: 'Imagine 4 equipes, cada uma puxando 9 blocos por dia. Quantos blocos por dia?',
              traps: { 13: 'Você somou 4 e 9. São 9 blocos para cada uma das 4 equipes.', 27: 'Isso são 3 equipes. São 4.', 45: 'Isso são 5 equipes. São 4.' },
              show: { k: 'pulos', stops: ['0', '9', '18', '27', '36'], jumps: ['+9', '+9', '+9', '+9'], lines: ['Cada pulo é uma equipe com 9 blocos. Dê quatro pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_area', d: 2, art: 'piramide', value: 49,
              ask: 'A base da pirâmide é um quadrado. Imagine uma de brinquedo com 7 blocos de cada lado. Quantos blocos no chão?',
              traps: { 14: 'Você somou os dois lados. Os blocos enchem o chão inteiro.', 28: '28 é a volta do quadrado. Os blocos enchem o meio também.', 42: 'Isso são 6 fileiras. São 7.' },
              show: { k: 'desenho', steps: [{ viz: { k: 'grid', steps: [], thing: 'obj:pedra', rows: 7, cols: 7 }, line: 'Ponha uma fileira de 7, depois outra. São 7 fileiras.' }] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'piramide', value: 55,
              ask: 'Imagine uma pirâmide de brinquedo: chão de 5 por 5 blocos, depois 4 por 4, 3 por 3, 2 por 2 e 1 no topo. Quantos blocos?',
              traps: { 15: 'Você somou os lados. Cada andar é um quadrado cheio: 5 vezes 5, 4 vezes 4...', 54: 'Faltou o bloco do topo.', 25: '25 é só o chão.', 41: 'Isso é só o chão e o segundo andar.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '5×5', size: 25, tone: 'base' }, { label: '4×4', size: 16, tone: 'base' }, { label: '3×3', size: 9, tone: 'base' }, { label: '2×2', size: 4, tone: 'base' }, { label: '1', size: 1, tone: 'base' }] }, line: 'Cada andar é um quadrado: 25, 16, 9, 4 e 1.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '25', size: 25, tone: 'win' }, { label: '16', size: 16, tone: 'win' }, { label: '9', size: 9, tone: 'win' }, { label: '4', size: 4, tone: 'win' }, { label: '1', size: 1, tone: 'win' }] }, step: 1, line: 'Junte os cinco andares.' },
              ] },
            },
          ],
          fact: 'Por quase 4 mil anos, ela foi a construção mais alta do mundo.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'deserto',
            ask: 'Os egípcios guardavam o corpo do rei como múmia. Por que o deserto ajudava?',
            right: { text: 'O ar seco não deixa apodrecer' },
            wrong: [
              { text: 'O sol forte cozinha o corpo', art: 'sol', trap: 'Não é cozinhar. É secar: sem água, nada apodrece.', show: ['sol'] },
              { text: 'A areia é gelada', trap: 'A areia do deserto é quente de dia. O que ajuda é ela ser seca.', show: ['deserto'] },
            ],
            teach: { art: ['gota', '≠', 'deserto'], text: 'O que apodrece precisa de água. No deserto seco, o corpo seca e dura muito.', hint: 'Por que a gente guarda biscoito em pote fechado, longe da umidade?' },
          }],
          fact: 'Fazer uma múmia levava uns 70 dias.',
        },
        { ask: 'volta', fact: 'Eles secavam o corpo com um sal do deserto, o natrão.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The pyramids ___ very old.', pt: 'As pirâmides são muito antigas.', right: 'are',
              wrong: [
                { text: 'is', trap: '"Is" é para uma só. As pirâmides são várias.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['the pyramid', 'is'], ['the pyramids', 'are']], hit: 2 },
              why: 'Para várias: "are".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The pyramid is ___ than my house.', pt: 'A pirâmide é mais alta que a minha casa.', right: 'taller',
              wrong: [
                { text: 'tall', trap: 'Para comparar duas coisas, "tall" vira "taller".' },
                { text: 'tallest', trap: '"Tallest" é a mais alta de todas. Aqui são só duas.' },
              ],
              rule: { rows: [['alta', 'tall'], ['mais alta que', 'taller than']], hit: 1 },
              why: 'Comparando duas: "taller than".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The workers ___ bread every day.', pt: 'Os trabalhadores comiam pão todo dia.', right: 'ate',
              wrong: [
                { text: 'eat', trap: '"Eat" é hoje, é sempre. Isso foi há mais de 4 mil anos.' },
                { text: 'eated', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
              ],
              rule: { rows: [['hoje', 'eat'], ['há muito tempo', 'ate']], hit: 1 },
              why: 'O passado de "eat" é "ate".',
            },
          ],
          fact: 'O faraó Tutancâmon virou rei com uns 9 anos de idade.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 2, art: 'piramide',
            ask: 'Os trabalhadores das pirâmides ___ pão todo dia.',
            right: { text: 'comiam' },
            wrong: [
              { text: 'comia', trap: '"Comia" é para um só: o trabalhador comia.' },
              { text: 'comião', trap: 'Essa palavra não existe. O som parece, mas não se escreve assim.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['o trabalhador', 'comia'], ['os trabalhadores', 'comiam']], hit: 1 },
            teach: { art: [], text: 'Os trabalhadores são vários: eles "comiam".', hint: 'Ache a linha certa.' },
          }],
          fact: 'O túmulo de Tutancâmon foi achado em 1922, quase intocado.',
        },
        { ask: 'sonda', fact: 'Um besouro como este ia no túmulo, junto com o dono.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'piramide',
            ask: 'As pirâmides do Egito ficam em que continente?',
            right: { text: 'África' },
            wrong: [
              { text: 'Ásia', trap: 'A Ásia fica logo ao lado, do outro lado do mar Vermelho. O Egito é africano.', show: ['deserto'] },
              { text: 'Europa', art: 'castelo', trap: 'A Europa fica do outro lado do mar Mediterrâneo, ao norte.', show: ['castelo'] },
            ],
            teach: { art: ['deserto', '→', 'piramide'], text: 'O Egito fica no norte da África, no deserto, na beira do rio Nilo.', hint: 'O Egito fica no mesmo continente do deserto do Saara.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'O faraó levava para o túmulo o que mais gostava. Que três coisas você guardaria numa caixa para o futuro? Por quê?',
        title: 'Minha caixa para o futuro',
        lesson: 'As pirâmides eram túmulos de reis, feitas por milhares de trabalhadores há uns 4.500 anos. O corpo do rei virava múmia, secado com um sal do deserto, o natrão, e ia junto com joias, comida e amuletos.',
      },
    },
  ],
};
