import type { Find } from './types';

/**
 * Fatos conferidos (NASA): poeira rica em óxido de ferro; temperatura média perto de −60 °C; gravidade 0,38 da Terra
 * (3/8 ≈ 0,375); dia (sol) de 24 h 37 min; Olympus Mons ~22 km, uns 2,5 Everests, cresce porque não há placas andando;
 * luas Fobos e Deimos; tempestades de poeira globais; sinal leva de 3 a 22 minutos; leitos de rios antigos e gelo nos
 * polos; Viking 1 pousou e mandou fotos do chão em 1976, Sojourner em 1997, o helicóptero Ingenuity voou em 2021; rovers
 * andam poucos metros por minuto.
 */
export const MARTE: Find = {
  id: 'marte',
  place: 'observatorio',
  name: 'Marte',
  reveal: 'É Marte, o planeta vermelho. Robôs andam lá agora, procurando sinal de vida antiga.',
  mystery: {
    ask: 'Que ponto vermelho é aquele?',
    options: [
      { text: 'Planeta', art: 'med-planeta' },
      { text: 'Estrela', art: 'med-estrela' },
      { text: 'Avião', art: 'med-aviao' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2,
        ask: 'É um planeta vermelho! A cor vem da poeira do chão. O que deixa essa poeira assim?',
        right: { text: 'Ferro enferrujado', art: 'poeira-vermelha' },
        wrong: [
          { text: 'Fogo', art: 'fogueira', trap: 'Lá faz muito frio, e quase não há ar para ter fogo.', show: ['fogueira'] },
          { text: 'Tinta', trap: 'Ninguém pintou um planeta. A cor é do próprio chão.' },
        ],
        teach: { art: ['prego-ferrugem', '=', 'poeira-vermelha'], text: 'O chão de lá tem muito ferro. O ferro enferrujou, e a poeira ficou vermelha.', hint: 'Lembra o que acontece com um prego que fica na chuva? O chão de lá tem o mesmo metal.' },
      }],
      fact: 'Lá faz muito frio: em média, uns 60 graus abaixo de zero.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'robo-rodas', value: 26,
          ask: 'O robô já andou 10 metros, e anda 2 por minuto. Quantos metros terá em 8 minutos?',
          traps: { 16: 'Faltaram os 10 metros que ele já tinha andado.', 20: 'Você fez 10 vezes 2. Os 10 já foram andados; são 8 minutos.', 96: 'Você somou 10 com 2 primeiro. Os 10 ele já tinha.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '8 × 2', size: 16, tone: 'base' }] }, line: 'Ele já tinha andado 10.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '8 × 2', size: 16, tone: 'base' }] }, step: 1, line: 'Em 8 minutos, anda 8 vezes 2. Junte os dois.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 3, art: 'robo-rodas', value: 39,
          ask: 'O robô anda 3 metros por minuto. Andou 8 minutos, parou e andou mais 5. Quantos metros?',
          traps: { 24: 'Isso são só os primeiros 8 minutos. Depois andou mais 5.', 16: 'Você somou tudo. São 3 metros em cada minuto.', 13: '13 são os minutos. Cada minuto vale 3 metros.', 15: 'Isso são só os últimos 5 minutos.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '8 × 3', size: 24, tone: 'base' }, { label: '5 × 3', size: 15, tone: 'base' }] }, line: 'Primeiro, 8 minutos de 3 metros.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '8 × 3', size: 24, tone: 'base' }, { label: '5 × 3', size: 15, tone: 'base' }] }, step: 1, line: 'Depois da parada, mais 5 minutos. Junte os dois.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'halter', value: 15,
          ask: 'Lá, tudo pesa só 3/8 do que pesa aqui. 40 quilos aqui marcam quanto lá?',
          traps: { 5: '5 é só um oitavo. Lá pesa três oitavos.', 37: 'Três oitavos não é tirar 3. Reparta em 8 partes iguais.', 25: '25 é o que deixa de pesar. A pergunta é quanto marca lá.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 8, cols: 5, mark: 3 }, line: 'Reparta os 40 em 8 partes iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 8, cols: 5, mark: 3 }, step: 1, line: 'A balança de lá só sente 3 das partes.' },
          ] },
        },
      ],
      fact: 'Um dia lá dura quase igual ao nosso: 24 horas e mais 37 minutos.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'vulcao',
        ask: 'Lá está o maior vulcão que conhecemos. Por que ele cresceu tanto?',
        right: { text: 'O chão de lá não anda' },
        wrong: [
          { text: 'Lá chove lava', trap: 'Não chove lava em lugar nenhum. A lava vem de dentro do chão.' },
          { text: 'Alguém juntou pedras', trap: 'Ninguém mora lá. Ele foi crescendo sozinho, por milhões de anos.' },
        ],
        teach: { art: ['lava', '→', 'vulcao'], text: 'Aqui o chão anda, e o vulcão sai de cima da lava. Lá, a lava subiu no mesmo lugar por milhões de anos.', hint: 'Aqui, os pedaços de chão andam devagar. Lá é diferente. O que isso faz com o vulcão?' },
      }],
      fact: 'Ele é duas vezes e meia mais alto que o Everest, a maior montanha daqui.',
    },
    { ask: 'volta', fact: 'Ele tem duas luas pequenas, com forma de batata: Fobos e Deimos.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_a_an', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There is ___ ice cap at the north pole.', pt: 'Há uma capa de gelo no polo norte.', right: 'an',
          wrong: [
            { text: 'a', trap: '"Ice" começa com som de vogal. Antes dela vai "an".' },
            { text: 'many', trap: '"Many" é muitos. Aqui é uma capa só.' },
          ],
          rule: { rows: [['red, cold, big…', 'a'], ['ice, old, egg…', 'an']], hit: 1 },
          why: '"Ice" começa com som de vogal: pede "an".',
        },
        {
          k: 'lacuna', skill: 'ing_many', d: 2, ask: 'Complete a placa em inglês.',
          text: "There isn't ___ water there.", pt: 'Lá não há muita água.', right: 'much',
          wrong: [
            { text: 'many', trap: '"Many" é para o que se conta: uma, duas… Água não se conta.' },
            { text: 'a', trap: '"A" é um só, e água não se conta.' },
          ],
          rule: { rows: [['dá para contar', 'many'], ['não dá para contar', 'much']], hit: 1 },
          why: 'Água não se conta: "much".',
        },
        {
          k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
          text: '___ moons does it have? Two.', pt: 'Quantas luas ele tem? Duas.', right: 'How many',
          wrong: [
            { text: 'What', trap: '"What" pergunta o quê. Para quantos, é "how many".' },
            { text: 'How old', trap: '"How old" pergunta a idade. Aqui é quantos.' },
          ],
          rule: { rows: [['quantos', 'how many'], ['que idade', 'how old'], ['o quê', 'what']], hit: 0 },
          why: 'Para contar: "how many".',
        },
      ],
      fact: 'Uma mensagem daqui leva de 3 a 22 minutos até lá. Não dá para guiar o robô na hora, como um carrinho.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3,
        ask: 'Os robôs procuram pedras que se formaram na água. Por que isso importa?',
        right: { text: 'Onde teve água, pode ter tido vida', art: 'gota' },
        wrong: [
          { text: 'Para beber depois', trap: 'A pedra está seca há bilhões de anos. Não dá para beber.' },
          { text: 'Pedra de água brilha', trap: 'Não é pelo brilho. É pelo que a água pode ter deixado lá.' },
        ],
        teach: { art: ['gota', '→', 'muda'], text: 'Todo ser vivo que conhecemos precisa de água. Se teve água, vale procurar sinal de vida antiga.', hint: 'O que todo bicho e toda planta precisam para viver?' },
      }],
      fact: 'Lá já correram rios. Hoje, a água que sobrou é gelo, nas pontas do planeta e embaixo do chão.',
    },
    { ask: 'sonda', fact: 'Lá há tempestades de poeira que cobrem o planeta inteiro por semanas.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que chegou lá primeiro? Ponha na ordem.',
        items: [
          { text: 'Um robô parado tira foto do chão', art: 'pousador', when: 'em 1976' },
          { text: 'O primeiro carrinho-robô', art: 'robo-rodas', when: 'em 1997' },
          { text: 'O primeiro voo de helicóptero', art: 'helicoptero', when: 'em 2021' },
        ],
        spans: ['21 anos', '24 anos'],
        why: 'Primeiro um robô parado, depois um carrinho, e mais tarde até um helicóptero.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você pudesse mandar uma coisa sua para lá num robô, o que seria? Por quê?',
    title: 'O que eu mandaria',
    lesson: 'Marte é o planeta vermelho: a poeira dele tem ferro enferrujado. Já teve rios, e robôs andam lá procurando sinal de vida antiga.',
  },
  // Visitas (NASA). Céu e viagem: céu cor de caramelo de dia e pôr do sol azulado; ar fino de gás carbônico, sem dar
  // para respirar; Marte tem uns 53% da largura da Terra; o ano de lá dura 687 dias, quase dois anos daqui; viagem de uns
  // 7 meses; janelas de lançamento a cada 26 meses; nunca foi gente, só robôs; gelo nos polos que cresce no inverno de
  // lá; o nome vem do deus romano da guerra, e março também; entre Marte e Júpiter fica o cinturão de asteroides. Vida:
  // Perseverance (2021) guarda amostras em tubos para trazer à Terra; Curiosity anda lá desde 2012; meteoritos de Marte
  // caem na Terra; naves montadas em salas limpas para não levar micróbios; Valles Marineris tem uns 4 mil km.
  visits: [
    {
      angle: 'o céu e a viagem',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: de que cor é o pôr do sol em Marte?',
        options: [
          { text: 'Laranja, como aqui', art: 'sol' },
          { text: 'Azul', art: 'ceu-terra' },
          { text: 'Verde', art: 'planeta-verde' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Azul! Lá é o contrário: de dia o céu é cor de caramelo, e o pôr do sol fica azulado.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'poeira-vermelha',
            ask: 'Por que o céu de Marte tem cor de caramelo durante o dia?',
            right: { text: 'A poeira fina fica no ar' },
            wrong: [
              { text: 'O chão se reflete no céu', trap: 'O céu não é espelho. A cor está no próprio ar.', show: ['poeira-vermelha'] },
              { text: 'O Sol de lá é vermelho', art: 'sol', trap: 'É o mesmo Sol daqui. A cor vem do que flutua no ar de lá.', show: ['sol'] },
            ],
            teach: { art: ['poeira-vermelha', '→', 'ceu-lua'], text: 'Depois das tempestades, a poeira vermelha fica flutuando no ar fino e tinge o céu.', hint: 'O que sobe do chão e fica flutuando depois das tempestades de lá?' },
          }],
          fact: 'O ar de Marte é muito fino, e não dá para respirar lá.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'nave', value: 14,
              ask: 'A viagem até Marte leva uns 7 meses. Ida e volta, quantos meses?',
              traps: { 9: 'Você somou 7 e 2. São duas viagens de 7 meses.', 7: '7 é só a ida. Falta a volta.' },
              show: { k: 'pulos', stops: ['0', '7', '14'], jumps: ['+7', '+7'], lines: ['Um pulo para ir, outro para voltar.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 3, art: 'poeira-vermelha', value: 74,
              ask: 'O dia de Marte tem 24 horas e 37 minutos: 37 minutos a mais que o nosso. Em 2 dias de lá, quantos minutos a mais?',
              traps: { 37: 'Isso é um dia só. São 2.', 39: 'Você somou 37 e 2. São 37 minutos em cada dia.', 64: 'Quase: 7 mais 7 dá 14, vai 1 para a dezena.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '37', size: 37, tone: 'base' }, { label: '37', size: 37, tone: 'win' }] }, line: 'Cada dia de lá tem 37 minutos a mais. Junte os dois dias.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'nave', value: 78,
              ask: 'A cada 26 meses abre uma janela boa para viajar a Marte. Quantos meses da 1ª até a 4ª janela?',
              traps: { 104: 'Da 1ª até a 4ª janela são 3 esperas, e não 4.', 52: 'Isso é da 1ª até a 3ª. Vá até a 4ª.', 26: '26 é só de uma janela para a outra.', 30: 'Você somou 26 e 4. Conte as esperas entre as janelas.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 3 }, () => ({ label: '26', size: 26, tone: 'base' as const })) }, line: 'Da 1ª até a 4ª janela há 3 esperas, e não 4.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 3 }, () => ({ label: '26', size: 26, tone: 'win' as const })) }, step: 1, line: 'Três esperas de 26 meses. Junte.' },
              ] },
            },
          ],
          fact: 'Marte é bem menor que a Terra: tem mais ou menos a metade da largura.',
        },
        { ask: 'volta', fact: 'Um ano de Marte dura quase dois anos daqui.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'nave',
            ask: 'Marte anda em volta do Sol, e a nave leva 7 meses para chegar. Para onde a nave deve mirar?',
            right: { text: 'Para onde Marte vai estar' },
            wrong: [
              { text: 'Para onde Marte está agora', trap: 'Em 7 meses, Marte vai longe. A nave chegaria num lugar vazio.', show: ['poeira-vermelha'] },
              { text: 'Direto para o Sol', art: 'sol', trap: 'Marte não está no Sol. A nave iria para o lugar errado, e quente demais.', show: ['sol'] },
            ],
            teach: { art: ['terra-azul', '→', 'poeira-vermelha'], text: 'É como passar a bola para um amigo que corre: você joga onde ele vai estar.', hint: 'Você passa a bola para um amigo correndo. Joga onde ele está ou onde ele vai estar?' },
          }],
          fact: 'Até hoje, nenhuma pessoa foi a Marte. Só robôs.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'Mars ___ red.', pt: 'Marte é vermelho.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de um. Marte é um planeta só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['Mars', 'is'], ['the planets', 'are']], hit: 1 },
              why: 'Um só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 2, ask: 'Complete a placa em inglês.',
              text: 'Mars is ___ than the Earth.', pt: 'Marte é menor que a Terra.', right: 'smaller',
              wrong: [
                { text: 'small', trap: 'Para comparar duas coisas, "small" vira "smaller".' },
                { text: 'smallest', trap: '"Smallest" é o menor de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['pequeno', 'small'], ['menor que', 'smaller than']], hit: 1 },
              why: 'Comparando dois: "smaller than".',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Does Mars ___ moons? Yes, it has two.', pt: 'Marte tem luas? Sim, tem duas.', right: 'have',
              wrong: [
                { text: 'has', trap: 'Depois de "does", o verbo volta puro: "have".' },
                { text: 'having', trap: 'O "ing" não anda com "does". Depois dele, o verbo vem puro.' },
              ],
              rule: { rows: [['it', 'has'], ['does it…?', 'have']], hit: 1 },
              why: 'Depois de "does", o verbo vem puro.',
            },
          ],
          fact: 'Nos polos de Marte há gelo, que cresce no inverno de lá.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'poeira-vermelha',
            ask: 'Marte era o deus da guerra dos romanos. Por que deram o nome dele ao planeta?',
            right: { text: 'Por causa da cor vermelha' },
            wrong: [
              { text: 'Porque ele é o maior', trap: 'Marte é pequeno, menor que a Terra. O nome veio da cor.', show: ['terra-azul', '≠', 'poeira-vermelha'] },
              { text: 'Porque ele briga com a Terra', trap: 'Planeta não briga. O nome veio do jeito que ele aparece no céu.', show: ['poeira-vermelha'] },
            ],
            teach: { art: ['poeira-vermelha', '→', 'fogueira'], text: 'O vermelho lembrava fogo e luta. Por isso ele ganhou o nome do deus da guerra.', hint: 'Como Marte aparece no céu? Que cor lembra briga e fogo?' },
          }],
          fact: 'O mês de março também ganhou o nome desse deus.',
        },
        { ask: 'sonda', fact: 'Lá, perto do Sol poente, a poeira espalha a luz azul. Por isso o pôr do sol é azulado.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'Ponha do mais perto para o mais longe do Sol.',
            items: [
              { text: 'Terra', art: 'terra-azul', when: 'o 3º planeta' },
              { text: 'Marte', art: 'poeira-vermelha', when: 'o 4º planeta' },
              { text: 'Júpiter', art: 'planeta-listras', when: 'o 5º planeta' },
            ],
            spans: ['vizinho de porta', 'depois de um cinturão de pedras'],
            why: 'Depois da Terra vem Marte. Depois de um cinturão de pedras, vem o gigante Júpiter.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'A viagem até Marte leva 7 meses, só de ida. Você iria? O que levaria para não ficar entediado?',
        sides: ['Eu iria, e levaria ', 'Eu não iria, porque '],
        title: 'Sete meses de viagem',
        lesson: 'Marte tem metade da largura da Terra, ar fino e céu cor de caramelo, com pôr do sol azulado. A viagem leva uns 7 meses, e é preciso mirar onde Marte vai estar. Até hoje, só robôs foram até lá.',
      },
    },
    {
      angle: 'procurando vida',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: os robôs já acharam vida em Marte?',
        options: [
          { text: 'Sim, homenzinhos verdes', art: 'planeta-verde' },
          { text: 'Ainda não: procuram pistas antigas', art: 'robo-rodas' },
          { text: 'Sim, árvores', art: 'muda' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Ainda não! Os robôs procuram pistas de seres minúsculos que podem ter vivido lá, no tempo dos rios.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'robo-rodas',
            ask: 'O robô guarda pedrinhas em tubos para trazer à Terra um dia. Por que não estudar tudo lá mesmo?',
            right: { text: 'Os laboratórios daqui são bem maiores' },
            wrong: [
              { text: 'Lá não tem luz', art: 'sol', trap: 'Lá tem Sol, sim. O problema é o tamanho das máquinas.', show: ['sol'] },
              { text: 'O robô não enxerga', art: 'olho', trap: 'Ele tem câmeras e até microscópio. Mas não cabe tudo dentro dele.', show: ['robo-rodas'] },
            ],
            teach: { art: ['robo-rodas', '→', 'terra-azul'], text: 'O robô leva poucas ferramentas. Aqui, cientistas do mundo todo estudam com máquinas enormes.', hint: 'O que cabe dentro de um robô do tamanho de um carro?' },
          }],
          fact: 'O robô Perseverance chegou em 2021 e guarda amostras em tubinhos.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'robo-rodas', value: 18,
              ask: 'Imagine: o robô guardou 3 tubos por mês. Quantos tubos em 6 meses?',
              traps: { 9: 'Você somou 3 e 6. São 3 tubos em cada um dos 6 meses.', 15: 'Isso são 5 meses. São 6.', 6: '6 são os meses. A pergunta é quantos tubos.' },
              show: { k: 'pulos', stops: ['0', '3', '6', '9', '12', '15', '18'], jumps: ['+3', '+3', '+3', '+3', '+3', '+3'], lines: ['Cada pulo é um mês com 3 tubos. Dê seis pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'robo-rodas', value: 8,
              ask: 'Imagine 40 pedrinhas repartidas igual em 5 caixas. Quantas em cada caixa?',
              traps: { 35: 'Você tirou 5 de 40. É repartir em 5 partes iguais.', 45: 'Somar faz crescer. Aqui as pedrinhas são repartidas.', 5: '5 são as caixas. A pergunta é quantas pedrinhas em cada uma.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:pedra', rows: 5, cols: 8, mark: 1 }, line: 'Uma fileira para cada caixa. Ponha uma pedrinha de cada vez.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:pedra', rows: 5, cols: 8, mark: 1 }, step: 1, line: 'Conte as pedrinhas de uma caixa só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'robo-rodas', value: 60,
              ask: 'Imagine: o robô anda 4 metros por minuto, mas a cada 5 minutos andando para 1 minuto. Em 18 minutos, quantos metros anda?',
              traps: { 72: 'Você esqueceu as paradas. Nelas ele não anda.', 15: '15 são os minutos andando. A pergunta é em metros.', 68: 'Ele para 3 vezes, e não 1. Conte as paradas.', 64: 'Ele para 3 minutos, e não 2.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '5', size: 5, tone: 'win' }, { label: 'para', size: 1, tone: 'out' }, { label: '5', size: 5, tone: 'win' }, { label: 'para', size: 1, tone: 'out' }, { label: '5', size: 5, tone: 'win' }, { label: 'para', size: 1, tone: 'out' }] }, line: 'Em 18 minutos: 5 andando, 1 parado, três vezes. Ele anda 15 minutos.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 3 }, () => ({ label: '5 × 4', size: 20, tone: 'win' as const })) }, step: 1, line: 'Cada trecho de 5 minutos vale 5 vezes 4 metros. Junte os três.' },
              ] },
            },
          ],
          fact: 'O robô Curiosity anda por lá desde 2012.',
        },
        { ask: 'volta', fact: 'Já caíram na Terra pedras vindas de Marte, arrancadas de lá por batidas de asteroides.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'robo-rodas',
            ask: 'Antes de mandar um robô, os cientistas limpam tudo muito bem. Para quê?',
            right: { text: 'Para não levar micróbios da Terra' },
            wrong: [
              { text: 'Para sair bonito nas fotos', trap: 'Lá ele se enche de poeira em poucos dias. O motivo é outro.', show: ['poeira-vermelha'] },
              { text: 'Para ficar mais leve', trap: 'Sujeira quase não pesa. O cuidado é com o que pode pegar carona.', show: ['robo-rodas'] },
            ],
            teach: { art: ['terra-azul', '≠', 'poeira-vermelha'], text: 'Se um micróbio daqui pegar carona, os cientistas podem achar "vida" que veio da própria Terra.', hint: 'Se você achasse um bichinho lá, como saberia que não foi você que levou?' },
          }],
          fact: 'As naves são montadas em salas superlimpas, por gente de roupa especial.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ no rivers on Mars now.', pt: 'Não há rios em Marte agora.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma coisa só. Rios são vários.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Vários rios: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'There ___ rivers on Mars long ago.', pt: 'Havia rios em Marte há muito tempo.', right: 'were',
              wrong: [
                { text: 'are', trap: '"Are" é agora. Os rios foram há muito tempo.' },
                { text: 'was', trap: '"Was" é para uma coisa só. Rios são vários.' },
              ],
              rule: { rows: [['agora', 'there are'], ['há muito tempo', 'there were']], hit: 1 },
              why: 'Vários, no passado: "there were".',
            },
            {
              k: 'lacuna', skill: 'ing_agora', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The robot is ___ for life.', pt: 'O robô está procurando vida.', right: 'looking',
              wrong: [
                { text: 'look', trap: 'Sem o "ing", a frase não mostra que é agora.' },
                { text: 'looks', trap: '"Looks" é o que acontece sempre. E não anda junto com "is".' },
              ],
              rule: { rows: [['sempre', 'looks'], ['agora', 'is looking']], hit: 1 },
              why: 'O que acontece agora leva "is" e "ing".',
            },
          ],
          fact: 'Marte tem um cânion tão comprido quanto o Brasil é largo.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_mas', d: 2,
            ask: 'Marte já teve rios, ___ hoje é um deserto gelado.',
            right: { text: 'mas' },
            wrong: [
              { text: 'mais', trap: '"Mais" é de quantidade: mais água, mais um. Aqui é uma ideia contra a outra.' },
              { text: 'más', trap: '"Más" é o contrário de "boas".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['= porém', 'mas'], ['+ quantidade', 'mais']], hit: 0 },
            teach: { art: [], text: 'Se dá para trocar por "porém", é "mas".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Se um dia formos para lá, vamos precisar de casa fechada, com ar para respirar.',
        },
        { ask: 'sonda', fact: 'Alguns cientistas acham que seres minúsculos poderiam viver embaixo do chão, longe do frio.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'poeira-vermelha',
            ask: 'Qual destes NÃO está em Marte agora?',
            right: { text: 'Uma pessoa', art: 'cosmonauta' },
            wrong: [
              { text: 'Um robô', art: 'robo-rodas', trap: 'Há robôs andando lá agora mesmo.', show: ['robo-rodas'] },
              { text: 'Poeira vermelha', art: 'poeira-vermelha', trap: 'Marte está coberto de poeira vermelha.', show: ['poeira-vermelha'] },
            ],
            teach: { art: ['robo-rodas', '=', 'poeira-vermelha', '≠', 'cosmonauta'], text: 'Em Marte há robôs e poeira. Gente, ainda não foi.', hint: 'Quem os cientistas mandaram até agora: gente ou máquina?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se os robôs acharem sinal de vida antiga em Marte, o que muda para nós? Por quê?',
        title: 'E se acharem vida?',
        lesson: 'Os robôs procuram em Marte pistas de seres minúsculos do tempo em que havia rios. Guardam pedrinhas para trazer à Terra e são limpos com cuidado para não levar micróbios daqui. Até agora, nenhuma vida foi achada.',
      },
    },
  ],
};
