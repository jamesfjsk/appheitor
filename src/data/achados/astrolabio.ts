import type { Find } from './types';

/**
 * Fatos conferidos: o astrolábio náutico media a altura do Sol ao meio-dia (ou de uma estrela) para achar a latitude; o
 * mais antigo conhecido veio do naufrágio do Esmeralda, da frota de Vasco da Gama (1503, achado em 2014); a frota de Cabral
 * saiu de Lisboa em 9 de março de 1500, passou por São Nicolau, em Cabo Verde, em 22 de março e avistou o Monte Pascoal em
 * 22 de abril (Carta de Caminha); escorbuto por falta de vitamina C; redes de dormir aprendidas com os indígenas; a
 * velocidade em nós vem da barquinha, uma corda com nós.
 */
export const ASTROLABIO: Find = {
  id: 'astrolabio',
  place: 'sitio',
  name: 'Astrolábio',
  reveal: 'É um astrolábio. Com ele, os marinheiros mediam o Sol para saber onde estavam no mar.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Navio', art: 'tag-navio' },
      { text: 'Carroça', art: 'tag-carroca' },
      { text: 'Casa', art: 'tag-casa' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [330, 120, 50], [600, 370, 140], [60, 440, 100], [520, 150, 130], [185, 265, 140],
    [230, 470, 90], [380, 300, 130], [120, 90, 120], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 2, art: 'ancora',
        ask: 'É um navio afundado! No mar não há placa nem estrada. Como sabiam onde estavam?',
        right: { text: 'Olhando o Sol e as estrelas', art: 'sol' },
        wrong: [
          { text: 'Pelo celular', trap: 'Celular só existe há uns 40 anos. Este navio tem mais de 500.' },
          { text: 'Seguindo os peixes', art: 'peixe', trap: 'Peixe vai para todo lado. Ele não mostra o caminho.', show: ['peixe'] },
        ],
        teach: { art: ['sol', '→', 'astrolabio'], text: 'Ao meio-dia, eles mediam a altura do Sol. Isso dizia se estavam mais ao norte ou ao sul.', hint: 'Sem mapa no celular, o que eles podiam ver todo dia lá em cima?' },
      }],
      fact: 'A âncora é de ferro e desce até o fundo. Ela segura o navio parado no lugar.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_falta', d: 1, art: 'caravela', value: 14,
          ask: 'A viagem de Portugal ao Brasil levou 44 dias. Já passaram 30. Quantos faltam?',
          traps: { 74: 'Você somou. A pergunta é quanto falta do 30 até o 44.', 4: '4 é só do 40 até o 44. Faltou o pulo do 30 até o 40.', 10: 'Do 30 só até o 40. A viagem vai até o 44.' },
          show: { k: 'pulos', stops: ['30', '40', '44'], jumps: ['+10', '+4'], lines: ['Ande do 30 até o 44: primeiro até o 40, depois até o 44. Junte os pulos.'] },
        },
        {
          k: 'rodas', skill: 'mat_sobra', d: 3, art: 'caravela', value: 6,
          ask: 'A viagem levou 44 dias. Quantas semanas inteiras são?',
          traps: { 7: '7 semanas são 49 dias. A viagem foi mais curta.', 2: '2 são os dias que sobram. A pergunta é das semanas inteiras.', 37: 'Você tirou 7. É ver quantas vezes o 7 cabe no 44.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 6, cols: 7, extra: 2, extraThing: 'obj:sol' }, line: 'Cada fileira é uma semana: 7 dias.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 6, cols: 7, extra: 2, extraThing: 'obj:sol' }, step: 1, line: 'Os 2 dias do fim não fecham uma semana. Conte as fileiras cheias.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'biscoito', value: 54,
          ask: 'Cada um comia 3 biscoitos por dia. Quantos biscoitos 9 marinheiros comem em 2 dias?',
          traps: { 27: 'Isso é um dia só. São 2 dias.', 18: 'Faltou contar os 3 biscoitos de cada um.', 14: 'Você somou tudo. É vezes.', 6: 'Isso é de um marinheiro só. São 9.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:biscoito', rows: 9, cols: 3 }, line: 'Num dia: 9 marinheiros com 3 biscoitos cada.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '1º dia', size: 1, tone: 'base' }, { label: '2º dia', size: 1, tone: 'base' }] }, step: 1, line: 'No outro dia, tudo de novo. Junte os dois dias.' },
          ] },
        },
      ],
      fact: 'No porão iam biscoito duro, carne com sal e barris de água para meses.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'biscoito',
        ask: 'Na viagem, a gengiva de muitos marinheiros sangrava. O que faltava na comida?',
        right: { text: 'Fruta fresca', art: 'laranja' },
        wrong: [
          { text: 'Carne', trap: 'Eles levavam carne com sal. Faltava o que estraga rápido.' },
          { text: 'Água do mar', trap: 'Água do mar tem sal demais. Beber faz mal.' },
        ],
        teach: { art: ['laranja', '→', 'dente'], text: 'Fruta fresca tem vitamina C. Sem ela por semanas, o corpo adoece.', hint: 'Biscoito e carne com sal duram meses. O que estraga logo e por isso não ia?' },
      }],
      fact: 'Depois, os navios passaram a levar limão e laranja.',
    },
    { ask: 'volta', fact: 'Este navio é de uns 500 anos atrás. Afundou perto de uma praia, e a areia cobriu tudo.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The ship has two ___.', pt: 'O navio tem duas âncoras.', right: 'anchors',
          wrong: [
            { text: 'anchor', trap: 'Com "two", são duas: a palavra ganha s.' },
            { text: 'an anchor', trap: '"An anchor" é uma só. Aqui são duas.' },
          ],
          rule: { rows: [['uma', 'anchor'], ['duas ou mais', 'anchors']], hit: 1 },
          why: 'Mais de uma: põe s no fim.',
        },
        {
          k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
          text: 'Look! The sailors ___ looking at the stars.', pt: 'Olhe! Os marinheiros estão olhando as estrelas.', right: 'are',
          wrong: [
            { text: 'is', trap: '"Is" é para um só. Os marinheiros são vários.' },
            { text: 'do', trap: 'Para dizer "estão fazendo", o inglês usa is ou are com "ing".' },
          ],
          rule: { rows: [['he, she, it', 'is + ing'], ['we, you, they', 'are + ing']], hit: 1 },
          why: 'Vários marinheiros: "are looking".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'In 1500, the ships ___ to Brazil.', pt: 'Em 1500, os navios vieram para o Brasil.', right: 'came',
          wrong: [
            { text: 'come', trap: '"Come" é hoje. 1500 já passou faz tempo.' },
            { text: 'comed', trap: 'Muitos verbos ganham "ed" no passado. Este muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'come'], ['já passou', 'came']], hit: 1 },
          why: 'O passado de "come" é "came".',
        },
      ],
      fact: 'Mais tarde, os marinheiros passaram a dormir em redes, um jeito que aprenderam com os indígenas.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2,
        ask: 'O marinheiro gritou: "Terra à vista!". O que quer dizer "à vista"?',
        right: { text: 'Dá para ver' },
        wrong: [
          { text: 'Está perto do olho', trap: 'Não é encostada no olho. A terra estava longe, mas apareceu.' },
          { text: 'Está escondida', trap: 'É o contrário: a terra apareceu lá no fundo.' },
        ],
        teach: { art: ['caravela', '→', 'monte'], text: 'Quando a terra aparece lá longe, ela está "à vista": os olhos já alcançam.', hint: 'Ele estava no alto do mastro, olhando longe. O que aconteceu com a terra?' },
      }],
      fact: 'A primeira terra que eles viram aqui foi um morro na Bahia, o Monte Pascoal.',
    },
    { ask: 'sonda', fact: 'A velocidade de um navio, até hoje, se mede em nós. Vem de uma corda com nós que jogavam na água.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_geografia', d: 2, ask: 'Por onde passou a viagem de 1500? Ponha na ordem.',
        items: [
          { text: 'Lisboa, em Portugal', art: 'caravela', when: '9 de março' },
          { text: 'Ilhas de Cabo Verde', art: 'ilha', when: '22 de março' },
          { text: 'Bahia, no Brasil', art: 'monte', when: '22 de abril' },
        ],
        spans: ['13 dias', '31 dias'],
        why: 'Eles desceram pelo mar ao lado da África, passaram pelas ilhas e depois cruzaram o oceano até aqui.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Você viajaria 44 dias num navio daqueles para chegar a uma terra nova? Por quê?',
    sides: ['Eu iria, porque ', 'Eu não iria, porque '],
    title: 'Viajar para o desconhecido',
    lesson: 'Em 1500, os navios de Portugal levaram 44 dias até a Bahia. Sem mapa pronto, os marinheiros mediam o Sol com o astrolábio para saber onde estavam.',
  },
  // Visitas. Medir: o astrolábio náutico era pesado, vazado para o vento passar, e ficava pendurado pela argola para ficar
  // de prumo; media a altura do Sol ao meio-dia (o mais alto do dia) e dizia a latitude; a Estrela Polar desce indo para
  // o sul e some depois do Equador, e por isso os portugueses passaram a usar o Sol; Mestre João, da frota de Cabral,
  // desenhou o Cruzeiro do Sul numa carta ao rei em 1º de maio de 1500; frestas calafetadas com estopa e piche. Esmeralda:
  // nau da segunda viagem de Vasco da Gama, afundou em 1503 em Omã; o astrolábio saiu da água em 2014, é de bronze, tem as
  // armas de Portugal e a esfera de D. Manuel I (rei de 1495 a 1521); em 2017 um escâner a laser revelou a escala gravada;
  // no sítio havia balas de canhão de pedra; arqueólogos anotam onde cada peça estava antes de tirar.
  visits: [
    {
      angle: 'como se media o Sol',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: em que hora do dia o marinheiro media o Sol?',
        options: [
          { text: 'Quando o Sol nascia', art: 'med-sol-fraco' },
          { text: 'Ao meio-dia', art: 'sol' },
          { text: 'À meia-noite', art: 'med-lua' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Ao meio-dia! É quando o Sol fica mais alto no céu. A altura dele dizia onde o navio estava.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'astrolabio',
            ask: 'O astrolábio tem uma argola em cima, e o marinheiro o segurava pendurado. Por quê?',
            right: { text: 'Pendurado, ele fica de pé, bem reto' },
            wrong: [
              { text: 'Para enfeitar', trap: 'Era ferramenta de trabalho, não enfeite. A argola tinha um motivo.', show: ['astrolabio'] },
              { text: 'Para não cair no mar', trap: 'Cuidado, eles tinham. Mas a argola servia para a medida sair certa.', show: ['mar-fundo'] },
            ],
            teach: { art: ['astrolabio', '→', 'sol'], text: 'Pendurado pela argola, ele fica sempre de pé, mesmo com o navio balançando. Só assim a medida sai certa.', hint: 'Pendure uma chave num barbante. Para onde ela aponta?' },
          }],
          fact: 'O astrolábio de navio era pesado e cheio de buracos, para o vento passar sem balançá-lo.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'astrolabio', value: 7,
              ask: 'Ontem a setinha marcou 40 risquinhos. Hoje marcou 47. Quantos a mais?',
              traps: { 87: 'Você somou. A pergunta é quanto vai do 40 até o 47.', 17: 'Do 40 até o 47 não chega nem a 10.', 5: 'Do 40 só até o 45. Faltam mais 2.' },
              show: { k: 'pulos', stops: ['40', '45', '47'], jumps: ['+5', '+2'], lines: ['Ande do 40 até o 47: primeiro até o 45, depois até o 47. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_metade', d: 2, art: 'astrolabio', value: 45,
              ask: 'Um quarto da roda do astrolábio tem 90 risquinhos. Quantos tem a metade desse quarto?',
              traps: { 88: 'Você tirou 2. Metade é cortar em 2 partes iguais.', 30: '30 é a terça parte. Metade é cortar em 2.', 9: 'Isso é cortar em 10 partes. Metade é em 2.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'metade', size: 45, tone: 'win' }, { label: 'metade', size: 45, tone: 'base' }] }, line: 'Os 90 cortados em duas partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: 'metade', size: 45, tone: 'win' }, { label: 'metade', size: 45, tone: 'base' }] }, step: 1, line: '40 e 40 dão 80. Sobram 10 para repartir.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'caravela', value: 42,
              ask: 'Imagine que, a cada dia indo para o sul, o Sol do meio-dia mudava 2 risquinhos. Em 3 semanas, quanto mudou?',
              traps: { 6: 'Você fez 3 vezes 2. Primeiro, conte os dias de 3 semanas.', 21: '21 são os dias. Cada dia muda 2 risquinhos.', 14: 'Isso é uma semana só. São 3.', 23: 'Você somou 21 e 2. São 2 risquinhos em cada dia.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 3, cols: 7 }, line: '3 semanas: 3 fileiras de 7 dias.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '21', size: 21, tone: 'base' }, { label: '21', size: 21, tone: 'base' }] }, step: 1, line: 'Cada dia vale 2 risquinhos: 21 e mais 21.' },
              ] },
            },
          ],
          fact: 'Nos barris ia a água doce da viagem, e cada um recebia só a sua parte.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'astrolabio',
            ask: 'Indo para o sul, a Estrela do Norte desce um pouco no céu a cada dia. Depois da linha do Equador, o que acontece com ela?',
            right: { text: 'Ela some, escondida atrás do mar' },
            wrong: [
              { text: 'Fica bem no alto', trap: 'É o contrário: indo para o sul, ela desce.', show: ['estrela-nova'] },
              { text: 'Muda de cor', trap: 'A cor não muda. O que muda é a altura dela no céu.', show: ['estrela-nova'] },
            ],
            teach: { art: ['estrela-nova', '→', 'mar-fundo'], text: 'Ela desce até encostar no mar e depois some. Por isso, aqui no sul, eles passaram a medir o Sol.', hint: 'Se ela desce um pouco todo dia, onde vai parar?' },
          }],
          fact: 'As frestas entre as tábuas eram tapadas com estopa e piche, para a água não entrar.',
        },
        { ask: 'volta', fact: 'A borda do astrolábio tem risquinhos, como uma régua redonda. A setinha apontava a altura do Sol.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The astrolabe ___ heavy.', pt: 'O astrolábio é pesado.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para vários. O astrolábio é um só.' },
                { text: 'am', trap: '"Am" só anda com I: I am.' },
              ],
              rule: { rows: [['I', 'am'], ['he, she, it', 'is'], ['you, we, they', 'are']], hit: 1 },
              why: 'Uma coisa só, "it": vai "is".',
            },
            {
              k: 'lacuna', skill: 'ing_there', d: 2, ask: 'Complete a placa em inglês.',
              text: 'There ___ many stars in the sky.', pt: 'Há muitas estrelas no céu.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma só. Estrelas são muitas.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Muitas estrelas: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'At noon, the Sun is ___ than in the morning.', pt: 'Ao meio-dia, o Sol está mais alto que de manhã.', right: 'higher',
              wrong: [
                { text: 'high', trap: '"High" é só alto. Aqui a frase compara com a manhã.' },
                { text: 'highest', trap: '"Highest" é o mais alto de todos. Aqui só se comparam duas horas.' },
              ],
              rule: { rows: [['alto', 'high'], ['mais alto que…', 'higher'], ['o mais alto de todos', 'highest']], hit: 1 },
              why: 'Comparando dois: "higher".',
            },
          ],
          fact: 'Estas bolas são balas de canhão. Os navios levavam canhões para se defender.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'bussola',
            ask: 'O piloto disse: "Estamos no rumo certo." O que é "rumo"?',
            right: { text: 'A direção do caminho' },
            wrong: [
              { text: 'A velocidade', trap: 'Velocidade é ir rápido ou devagar. Rumo é para onde se vai.' },
              { text: 'O dono do navio', trap: 'Quem manda no navio é o capitão. Rumo é para onde o navio vai.' },
            ],
            teach: { art: ['bussola', '→', 'caravela'], text: 'Rumo é a direção. A bússola mostrava o rumo, e o astrolábio dizia onde o navio estava.', hint: 'Se o navio está no rumo certo, ele chega aonde queria?' },
          }],
          fact: 'O piloto era quem cuidava do caminho e fazia as medidas com o astrolábio.',
        },
        { ask: 'sonda', fact: 'Estas costelas de madeira eram o esqueleto do navio. As tábuas eram pregadas por fora delas.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 3, art: 'caravela',
            ask: 'Aqui no sul, a Estrela do Norte não aparece. Que estrelas ajudaram os marinheiros a achar o sul?',
            right: { text: 'O Cruzeiro do Sul', art: 'cruz-estrelas' },
            wrong: [
              { text: 'A Lua', art: 'lua-cheia', trap: 'A Lua muda de forma e de lugar toda noite. Eles queriam estrelas que apontassem o sul.', show: ['lua-cheia'] },
              { text: 'O Sol', art: 'sol', trap: 'O Sol eles mediam de dia. De noite, precisavam de estrelas.', show: ['sol'] },
            ],
            teach: { art: ['cruz-estrelas', '→', 'caravela'], text: 'Em 1500, Mestre João, que media os astros na frota de Cabral, desenhou o Cruzeiro do Sul numa carta ao rei.', hint: 'Que grupo de estrelas está até na bandeira do Brasil?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você estivesse num barco, sem celular e sem mapa, como acharia o caminho de casa?',
        title: 'Achar o caminho sem celular',
        lesson: 'Ao meio-dia, o marinheiro pendurava o astrolábio pela argola e media a altura do Sol. Essa altura dizia se o navio estava mais ao norte ou mais ao sul.',
      },
    },
    {
      angle: 'o navio do fundo do mar',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: onde foi achado o astrolábio de navio mais antigo do mundo?',
        options: [
          { text: 'No fundo do mar', art: 'mar-fundo' },
          { text: 'Num castelo', art: 'castelo' },
          { text: 'Numa pirâmide', art: 'piramide' },
        ],
        right: 0,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'No fundo do mar! Ele estava no navio Esmeralda, que afundou em 1503. Mergulhadores o tiraram da água em 2014.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 2, art: 'ancora',
            ask: 'Os mergulhadores acharam o navio. Por que eles não puxam tudo para cima de uma vez?',
            right: { text: 'Antes, anotam onde cada peça estava' },
            wrong: [
              { text: 'Porque é pesado demais', trap: 'Peso eles resolvem com cordas e balões. O cuidado é com outra coisa.', show: ['ancora'] },
              { text: 'Porque os peixes atacam', trap: 'Os peixes não atrapalham. O cuidado é com a história das peças.', show: ['peixe'] },
            ],
            teach: { art: ['mar-fundo', '→', 'mapa-americas'], text: 'O lugar de cada peça conta a história do navio. Tirando tudo de qualquer jeito, essa história se perde.', hint: 'Se você misturar as peças de um quebra-cabeça, ainda sabe onde cada uma ia?' },
          }],
          fact: 'Uma âncora no fundo do mar muitas vezes é a primeira pista de um navio afundado.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'caixa', value: 12,
              ask: 'Imagine que os mergulhadores tiraram 26 peças em 2 dias. No primeiro dia foram 14. Quantas no segundo?',
              traps: { 40: 'Você somou. Das 26, tire as 14 do primeiro dia.', 10: 'Do 14 só até o 24. Faltam mais 2 até o 26.', 2: '2 é só do 24 até o 26. Faltou o pulo do 14 até o 24.' },
              show: { k: 'pulos', stops: ['14', '24', '26'], jumps: ['+10', '+2'], lines: ['Ande do 14 até o 26: primeiro até o 24, depois até o 26. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'mar-fundo', value: 4,
              ask: 'Imagine que cada mergulho dura 30 minutos. Quantos mergulhos cabem em 2 horas?',
              traps: { 2: '2 são as horas. Em cada hora cabem 2 mergulhos.', 15: 'Você cortou o 30 no meio. Primeiro, pense: 2 horas são quantos minutos?', 60: '60 minutos é 1 hora só. São 2 horas.' },
              show: { k: 'pulos', stops: ['0', '30', '60', '90', '120'], jumps: ['+30', '+30', '+30', '+30'], lines: ['Cada pulo é um mergulho de 30 minutos. 2 horas são 120 minutos. Conte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'caixa', value: 9,
              ask: 'Imagine 96 balas de canhão guardadas em caixas, 8 em cada. Depois, 3 caixas foram para outro museu. Quantas caixas ficaram?',
              traps: { 12: '12 são todas as caixas. Faltou tirar as 3 que foram embora.', 15: 'Você somou as 3 caixas. Elas foram embora.', 93: 'Você tirou 3 balas. Foram 3 caixas.', 85: 'Você tirou 8 e 3 das balas. Primeiro, conte as caixas.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:caixa', rows: 3, cols: 4 }, line: 'De 8 em 8, as 96 balas enchem 12 caixas.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: 'ficaram', size: 9, tone: 'win' }, { label: '3 saíram', size: 3, tone: 'out' }] }, step: 1, line: 'Agora tire as 3 caixas que foram embora.' },
              ] },
            },
          ],
          fact: 'No fundo do mar, a madeira dos barris quase sempre apodrece. Às vezes sobram só as cintas de metal.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 3, art: 'astrolabio',
            ask: 'No astrolábio havia o símbolo do rei Dom Manuel, de Portugal. O que esse desenho ajudou a descobrir?',
            right: { text: 'De onde e de quando ele era' },
            wrong: [
              { text: 'Quanto ouro valia', art: 'anel-ouro', trap: 'O desenho não diz preço. Ele conta quem era o rei naquele tempo.', show: ['anel-ouro'] },
              { text: 'Quem afundou o navio', trap: 'Foi uma tempestade que afundou. O desenho conta o país e o tempo dele.', show: ['mar-fundo'] },
            ],
            teach: { art: ['astrolabio', '→', 'castelo'], text: 'Dom Manuel foi rei de Portugal de 1495 a 1521. Então o astrolábio era português e daquele tempo.', hint: 'Um rei só manda por um tempo. O que o símbolo dele conta?' },
          }],
          fact: 'Da madeira do Esmeralda não sobrou nada. Ficaram só as coisas duras: balas de canhão, moedas, potes e o astrolábio.',
        },
        { ask: 'volta', fact: 'Com um aparelho de laser, cientistas acharam na borda dele riscos que os olhos já não viam.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_ontem', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The divers ___ for many days.', pt: 'Os mergulhadores trabalharam por muitos dias.', right: 'worked',
              wrong: [
                { text: 'work', trap: '"Work" é de hoje. Esse trabalho já passou.' },
                { text: 'works', trap: '"Works" é de agora, e de um só. Eles eram vários, e isso já passou.' },
              ],
              rule: { rows: [['hoje', 'work'], ['já passou', 'worked']], hit: 1 },
              why: 'Já passou: "work" ganha "ed".',
            },
            {
              k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The astrolabe was ___ the sand.', pt: 'O astrolábio estava debaixo da areia.', right: 'under',
              wrong: [
                { text: 'on', trap: '"On" é em cima, encostado. A areia o cobria.' },
                { text: 'over', trap: '"Over" é por cima. Ele estava embaixo da areia.' },
              ],
              rule: { rows: [['em cima', 'on'], ['por cima', 'over'], ['embaixo', 'under']], hit: 2 },
              why: 'Embaixo é "under".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Today we ___ read its marks with a laser.', pt: 'Hoje conseguimos ler as marcas dele com um laser.', right: 'can',
              wrong: [
                { text: 'cans', trap: '"Can" nunca ganha "s", com ninguém.' },
                { text: 'can to', trap: 'Depois de "can", o verbo vem direto, sem "to".' },
              ],
              rule: { rows: [['consegue', 'can + verbo'], ['não consegue', "can't + verbo"]], hit: 0 },
              why: '"Can", e o verbo logo depois, sem "to".',
            },
          ],
          fact: 'No naufrágio também acharam balas de canhão feitas de pedra.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_escreve', d: 3, art: 'caravela',
            ask: 'Quando um navio afunda, é um…?',
            right: { text: 'naufrágio' },
            wrong: [
              { text: 'naufrájio', trap: 'Antes do "io", aqui vai "g", como em "relógio".' },
              { text: 'naufragio', trap: 'Falta o acento. Sem ele, a parte forte da palavra muda de lugar.' },
            ],
            teach: { art: ['caravela', '→', 'mar-fundo'], text: 'Navio que afunda é um naufrágio: com "g" e acento no "á".', hint: 'Pense em "relógio": que letra vem antes do "io"?' },
          }],
          fact: 'O navio se chamava Esmeralda, como a pedra verde.',
        },
        { ask: 'sonda', fact: 'O astrolábio era de bronze, um metal que quase não enferruja. Por isso aguentou mais de 500 anos no mar.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Cabral chega à Bahia', art: 'monte', when: 'em 1500' },
              { text: 'O navio Esmeralda afunda', art: 'caravela', when: 'em 1503' },
              { text: 'O astrolábio sai da água', art: 'astrolabio', when: 'em 2014' },
            ],
            spans: ['3 anos', '511 anos'],
            why: 'O navio afundou poucos anos depois da viagem de Cabral. O astrolábio esperou mais de 500 anos no fundo do mar.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você achasse um navio antigo no fundo do mar, levaria uma peça para casa ou deixaria para o museu? Por quê?',
        sides: ['Eu levaria, porque ', 'Eu deixaria para o museu, porque '],
        title: 'O tesouro do fundo do mar',
        lesson: 'O astrolábio de navio mais antigo do mundo é português. Estava no navio Esmeralda, que afundou em 1503, e saiu da água em 2014. O símbolo do rei contou de quando ele era.',
      },
    },
  ],
};
