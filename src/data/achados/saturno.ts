import type { Find } from './types';

/** Fatos conferidos: volta de 29 anos; luz em cerca de 80 min; Galileu viu em 1610 e desenhou as "orelhas" em 1616, Huygens entendeu o anel entre 1655 e 1659; Pioneer 11 passou em 1979, Cassini ficou de 2004 a 2017; mais de 760 Terras de volume. */
export const SATURNO: Find = {
  id: 'saturno',
  place: 'observatorio',
  name: 'Saturno',
  reveal: 'Você focou um planeta que fica a mais de 1 bilhão de quilômetros daqui.',
  mystery: {
    ask: 'O que brilha lá longe?',
    options: [
      { text: 'Estrela', art: 'med-estrela' },
      { text: 'Planeta', art: 'med-planeta' },
      { text: 'Lua', art: 'med-lua' },
    ],
    right: 1,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2,
        ask: 'É um planeta! Planeta não tem luz própria. De onde vem o brilho dele?',
        right: { text: 'Do Sol', art: 'sol' },
        wrong: [
          { text: 'De fogo dentro dele', trap: 'Não há fogo ali. Ele é como a Lua: só devolve a luz que recebe.', show: ['saturno-anel'] },
          { text: 'Da luneta', art: 'luneta', trap: 'A luneta não acende nada. Ela só junta a luz que chega.', show: ['luneta'] },
        ],
        teach: { art: ['sol', '→', 'saturno-anel'], text: 'A luz sai do Sol, bate nele e volta até o seu olho.', hint: 'Alguma coisa muito brilhante manda luz até ele. Ele só devolve.' },
      }],
      fact: 'A luz do Sol leva mais de uma hora para chegar lá.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'sol', value: 39,
          ask: 'Ele leva 29 anos para dar uma volta no Sol. Quem tem 10 anos hoje terá quantos no fim?',
          traps: { 29: '29 é o tempo da volta. Falta somar a idade.', 19: 'O tempo passa para a frente: a idade aumenta.' },
          show: { k: 'pulos', stops: ['10', '39'], jumps: ['+29'], lines: ['A pessoa já tem 10 anos. Aí passam mais 29.'] },
        },
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'sol', value: 58,
          ask: 'Ele leva 29 anos para dar uma volta no Sol. Quantos anos leva para dar duas?',
          traps: { 31: 'São duas voltas, não 29 mais 2.', 48: 'Quase. 9 mais 9 dá 18: vai 1 para a dezena.', 29: 'Essa é só a primeira volta.' },
          show: { k: 'pulos', stops: ['0', '29', '58'], jumps: ['+29', '+29'], lines: ['A primeira volta leva 29 anos. A segunda leva mais 29.'] },
        },
        {
          k: 'rodas', skill: 'mat_falta', d: 3, art: 'sol', value: 3,
          ask: 'Ele leva 29 anos para dar uma volta no Sol. Em 87 anos, quantas voltas ele dá?',
          traps: { 58: 'Não é tirar 29 de 87. É quantas vezes o 29 cabe no 87.', 2: 'Duas voltas são 58 anos. Ainda cabe mais uma.' },
          show: { k: 'pulos', stops: ['0', '29', '58', '87'], jumps: ['1ª volta', '2ª volta', '3ª volta'], lines: ['Vá pulando de 29 em 29 até chegar em 87. Conte os pulos.'] },
        },
      ],
      fact: 'Lá, só o verão dura mais de 7 anos.',
    },
    { ask: 'volta', fact: 'Ele é tão grande que cabem setecentas Terras lá dentro.' },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'saturno-orelhas',
        ask: 'Há uns 400 anos, Galileu desenhou este planeta com duas orelhas. Por quê?',
        right: { text: 'A luneta dele era fraca', art: 'luneta' },
        wrong: [
          { text: 'O planeta tinha orelhas', trap: 'O planeta não mudou. Quem mudou foi a lente que olha para ele.', show: ['saturno-orelhas', '≠', 'saturno-anel'] },
          { text: 'Ele não sabia desenhar', trap: 'Ele desenhou certinho o que viu. A lente é que mostrava pouco.', show: ['luneta', '→', 'saturno-orelhas'] },
        ],
        teach: { art: ['telescopio', '→', 'saturno-anel'], text: 'Com uma lente melhor, as orelhas viraram outra coisa.' },
      }],
      fact: 'Uns 40 anos depois, com uma luneta melhor, Huygens entendeu: era um anel.',
    },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The planet ___ big.', pt: 'O planeta é grande.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para mais de um. Aqui é um planeta só.' },
            { text: 'am', trap: '"Am" só anda com I.' },
          ],
          rule: { rows: [['I', 'am'], ['the planet', 'is'], ['the planets', 'are']], hit: 1 },
          why: 'Um planeta só pede "is".',
        },
        {
          k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
          text: 'It ___ a big ring.', pt: 'Ele tem um anel grande.', right: 'has',
          wrong: [
            { text: 'have', trap: '"Have" anda com I, you, we e they. Um planeta é "it".' },
            { text: 'is', trap: '"Is" quer dizer "é". Aqui ele tem.' },
          ],
          rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
          why: 'Com "it", ter é "has".',
        },
        {
          k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
          text: 'It is ___ than the Earth.', pt: 'Ele é maior que a Terra.', right: 'bigger',
          wrong: [
            { text: 'big', trap: '"Big" é só "grande". Aqui um é comparado com o outro.' },
            { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois.' },
          ],
          rule: { rows: [['grande', 'big'], ['maior que…', 'bigger'], ['o maior de todos', 'biggest']], hit: 1 },
          why: 'Para comparar dois, a palavra ganha "er" e vem "than".',
        },
      ],
      fact: 'De longe o anel parece liso, como um disco.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'saturno-anel',
        ask: 'Uma nave chegou bem perto do anel. O que ela viu?',
        right: { text: 'Milhões de pedaços de gelo', art: 'gelo-rocha' },
        wrong: [
          { text: 'Um aro de metal', art: 'anel-ouro', trap: 'De longe parece um aro. Mas a nave viu estrelas brilhando através dele.', show: ['anel-ouro'] },
          { text: 'Um arco de fogo', trap: 'Lá faz um frio enorme. Nada pega fogo.', show: ['saturno-anel'] },
        ],
        teach: { art: ['saturno-anel', '→', 'gelo-rocha'], text: 'São pedaços soltos, todos girando juntos em volta dele.', hint: 'De longe ele parece inteiro. De perto, a nave viu que não é.' },
      }],
      fact: 'Tem pedaço do tamanho de um grão de areia e pedaço do tamanho de uma casa.',
    },
    { ask: 'sonda', fact: 'A nave se chamava Cassini. Ficou 13 anos girando em volta dele.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a gente foi chegando perto dele? Ponha na ordem.',
        items: [
          { text: 'Só com os olhos', art: 'olho', when: 'há milhares de anos' },
          { text: 'Com a luneta', art: 'luneta', when: '1610' },
          { text: 'Com uma nave', art: 'sonda', when: '1979' },
        ],
        spans: ['milhares de anos', '369 anos'],
        why: 'Primeiro só havia os olhos. Depois a luneta. A nave precisou de foguete, que é bem mais novo.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'E se a Terra também tivesse um anel no céu? O que mudaria no seu dia?',
    title: 'Se a Terra tivesse um anel',
    lesson: 'Saturno tem um anel feito de pedaços de gelo e pedra que refletem a luz do Sol. Um anel na Terra apareceria no céu, de dia e de noite, e faria sombra em alguns lugares.',
  },
  // Visitas. Fatos conferidos: 274 luas confirmadas (2025); Titã é maior que Mercúrio, tem ar grosso e lagos e chuva
  // de metano a uns 180 graus abaixo de zero, volta em 16 dias, achada por Huygens em 1655 com luneta que ele fez;
  // a sonda Huygens pousou lá em 2005 (o pouso mais longe da Terra); Encélado solta jatos de água de um mar sob o
  // gelo, que formam o anel E; a Dragonfly vai voar em Titã. Saturno é menos denso que a água; quase todo hidrogênio;
  // dia de umas 10 h 30; hexágono no polo norte maior que a Terra; anéis principais com uns 10 m de espessura em
  // muitos pontos; Cassini lançada em 1997, chegou em 2004, ficou 13 anos e mergulhou nele em 2017 para não sujar as
  // luas; o nome vem do deus romano e dá nome ao sábado em inglês.
  visits: [
    {
      angle: 'as luas',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: quantas luas ele tem?',
        options: [
          { text: 'Uma só, como a Terra', art: 'terra-azul' },
          { text: 'Duas, como Marte', art: 'poeira-vermelha' },
          { text: 'Mais de 200', art: 'med-lua' },
        ],
        right: 2,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Mais de 270 luas! A maior, Titã, tem nuvens, chuva e lagos.',
      spots: [],
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'med-lua',
            ask: 'A maior lua dele, Titã, tem chuva e lagos. Mas lá faz uns 180 graus abaixo de zero. Do que podem ser esses lagos?',
            right: { text: 'De um gás que lá vira líquido', art: 'gota' },
            wrong: [
              { text: 'De água, como aqui', art: 'gelo-rocha', trap: 'Com tanto frio, a água vira gelo duro como pedra. Os lagos de lá são de outra coisa.', show: ['gelo-rocha'] },
              { text: 'De lava', art: 'lava', trap: 'Lava é pedra derretida, muito quente. Lá é frio demais.', show: ['lava'] },
            ],
            teach: { art: ['nuvem-gas', '→', 'gota'], text: 'Lá o frio é tanto que um gás daqui, o metano, vira líquido e chove.', hint: 'Aqui, o vapor vira gota quando esfria. Lá é muito mais frio: até um gás vira o quê?' },
          }],
          fact: 'Titã é maior que o planeta Mercúrio.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'med-lua', value: 7,
              ask: 'Titã leva 16 dias para dar uma volta nele. Já andou 9 dias. Quantos dias faltam?',
              traps: { 25: 'Somar junta tudo. Aqui é quanto falta do 9 até o 16.', 9: '9 são os dias que ela já andou.', 16: '16 é a volta inteira.' },
              show: { k: 'pulos', stops: ['9', '10', '16'], jumps: ['+1', '+6'], lines: ['Ande do 9 até o 10, depois até o 16. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'med-lua', value: 48,
              ask: 'Titã leva 16 dias para dar uma volta nele. Quantos dias para dar 3 voltas?',
              traps: { 19: 'Você somou 16 e 3. São 3 voltas de 16 dias cada.', 32: 'Isso são 2 voltas. Falta mais uma.', 16: 'Isso é uma volta só.' },
              show: { k: 'pulos', stops: ['0', '16', '32', '48'], jumps: ['+16', '+16', '+16'], lines: ['Cada pulo é uma volta de 16 dias. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_sobra', d: 3, art: 'med-lua', value: 3,
              ask: 'Titã leva 16 dias para dar uma volta nele. Em 50 dias, quantas voltas inteiras ela dá?',
              traps: { 4: '4 voltas seriam 64 dias. Não dá tempo.', 2: 'Cabe mais uma: 3 voltas são 48 dias.', 34: 'Você tirou 16 de 50. É quantas vezes o 16 cabe no 50.', 66: 'Somar faz crescer. Aqui é quantas voltas cabem.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '16', size: 16, tone: 'win' }, { label: '16', size: 16, tone: 'win' }, { label: '16', size: 16, tone: 'win' }, { label: '2', size: 2, tone: 'out' }] }, line: 'Encha os 50 dias com voltas de 16. O pedacinho que sobra não fecha uma volta.' },
              ] },
            },
          ],
          fact: 'Titã tem um ar grosso, cheio de névoa cor de laranja.',
        },
        { ask: 'volta', fact: 'Em 2005, uma sonda desceu de paraquedas em Titã. Foi o pouso mais longe da Terra até hoje.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'gelo-rocha',
            ask: 'Da lua Encélado saem jatos de água por rachaduras no gelo do chão. O que isso mostra?',
            right: { text: 'Há água embaixo do gelo', art: 'gota' },
            wrong: [
              { text: 'Lá chove para cima', trap: 'Chuva cai das nuvens. Estes jatos saem do chão: a água vem de baixo.', show: ['nuvem-chuva'] },
              { text: 'O gelo está pegando fogo', trap: 'Gelo não pega fogo. O jato é de água, e não de fumaça.', show: ['fogueira'] },
            ],
            teach: { art: ['gelo-rocha', '→', 'gota'], text: 'Para sair jato de água pelo chão, precisa ter água lá embaixo, presa sob o gelo.', hint: 'A água sai pelas rachaduras do chão. De onde ela vem?' },
          }],
          fact: 'Os jatos de Encélado ajudam a formar um dos anéis dele.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_many', d: 1, ask: 'Complete a placa em inglês.',
              text: 'How ___ moons does it have?', pt: 'Quantas luas ele tem?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como água. Lua se conta: "many".' },
                { text: 'old', trap: '"How old" pergunta a idade. Aqui é quantas luas.' },
              ],
              rule: { rows: [['dá para contar', 'many'], ['não dá para contar', 'much']], hit: 0 },
              why: 'Lua dá para contar: "how many".',
            },
            {
              k: 'lacuna', skill: 'ing_there', d: 2, ask: 'Complete a placa em inglês.',
              text: 'There ___ a big moon called Titan.', pt: 'Há uma lua grande chamada Titã.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para muitos. Aqui é uma lua só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['há um', 'there is'], ['há muitos', 'there are']], hit: 0 },
              why: 'Para uma coisa só: "there is".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'It ___ on Titan, but the rain is not water.', pt: 'Chove em Titã, mas a chuva não é de água.', right: 'rains',
              wrong: [
                { text: 'rain', trap: 'Com "it", o verbo de sempre ganha "s".' },
                { text: 'raining', trap: '"Raining" pede "is" antes. Aqui é o de sempre.' },
              ],
              rule: { rows: [['I · you · we · they', 'rain'], ['he · she · it', 'rains']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": rains.',
            },
          ],
          fact: 'Ele tem tantas luas que ainda estão achando novas.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 2, art: 'luneta',
            ask: 'Quem achou Titã, em 1655, foi Huygens, o mesmo que entendeu o anel. Como ele conseguiu ver?',
            right: { text: 'Com uma luneta que ele fez' },
            wrong: [
              { text: 'Com uma nave', art: 'nave', trap: 'Nave só existiu uns 300 anos depois.', show: ['nave'] },
              { text: 'Só com os olhos', art: 'olho', trap: 'Titã é fraquinha demais para ver sem lente.', show: ['olho'] },
            ],
            teach: { art: ['olho', '→', 'luneta', '→', 'med-lua'], hide: 'luneta', text: 'Ele mesmo poliu as lentes e montou a luneta. Foi ela que mostrou a lua.', hint: 'Em 1655 não havia nave. O que fazia uma coisa fraquinha parecer maior?' },
          }],
          fact: 'A Cassini mergulhou nele de propósito, em 2017, para não cair numa lua e sujar com micróbios da Terra.',
        },
        { ask: 'sonda', fact: 'Uma nave nova vai voar em Titã como um helicóptero.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'med-lua',
            ask: 'Os cientistas querem saber se há vida fora da Terra. Onde é melhor procurar?',
            right: { text: 'Onde há água líquida', art: 'gota' },
            wrong: [
              { text: 'Onde é mais quente', art: 'lava', trap: 'Calor demais seca tudo. Vênus é quentíssimo e não tem água.', show: ['lava'] },
              { text: 'Onde há mais luas', trap: 'Lua não traz vida. O que todo ser vivo precisa é de água.', show: ['med-lua'] },
            ],
            teach: { art: ['gota', '→', 'muda'], text: 'Todo ser vivo que conhecemos precisa de água líquida. Por isso Encélado chama tanta atenção.', hint: 'O que toda planta e todo bicho precisam para viver?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse visitar uma lua dele, iria a Titã ou a Encélado? Por quê?',
        sides: ['Eu iria a Titã, porque ', 'Eu iria a Encélado, porque '],
        title: 'Uma lua para visitar',
        lesson: 'Saturno tem mais de 270 luas. Titã, maior que Mercúrio, tem ar grosso, chuva e lagos de metano. Encélado solta jatos de água de um mar escondido sob o gelo.',
      },
    },
    {
      angle: 'o planeta que boiaria',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: numa banheira gigante, ele afundaria ou boiaria?',
        options: [
          { text: 'Afundaria', art: 'pedra' },
          { text: 'Boiaria', art: 'tora' },
          { text: 'Derreteria', art: 'gelo-rocha' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Boiaria! Para o tamanho que tem, ele é mais leve que a água.',
      spots: [],
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'tora',
            ask: 'Ele é enorme, mas é feito quase só de gás leve. Por que uma coisa enorme pode boiar?',
            right: { text: 'Pesa pouco para o tamanho', art: 'tora' },
            wrong: [
              { text: 'Tudo que é grande boia', art: 'pedra', trap: 'Uma pedra grande afunda. Não é o tamanho: é o peso para o tamanho.', show: ['pedra'] },
              { text: 'Gás sempre afunda', trap: 'Gás é leve: a bolha de ar sobe na água.', show: ['gota'] },
            ],
            teach: { art: ['pedra', '≠', 'tora'], hide: 'tora', text: 'A pedra é pesada para o tamanho e afunda. A tora é leve para o tamanho e boia. Ele é como a tora.', hint: 'Uma pedrinha afunda, e uma tora enorme boia. O que importa?' },
          }],
          fact: 'Ele é feito quase todo de hidrogênio, o gás mais leve que existe.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'sonda', value: 7,
              ask: 'A nave Cassini saiu da Terra em 1997 e chegou nele em 2004. Quantos anos de viagem?',
              traps: { 3: 'Isso é só até 2000. Continue até 2004.', 4: 'Isso é só de 2000 até 2004. Conte desde 1997.', 13: '13 foram os anos que ela ficou lá, depois de chegar.' },
              show: { k: 'pulos', stops: ['1997', '2000', '2004'], jumps: ['+3', '+4'], lines: ['Ande de 1997 até 2000, depois até 2004. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'sonda', value: 20,
              ask: 'A Cassini viajou 7 anos e depois ficou 13 anos lá. Quantos anos durou a missão?',
              traps: { 6: 'Tirar diminui. Aqui os anos se juntam.', 13: '13 foram só os anos lá. Falta a viagem.', 7: '7 foram só os anos de viagem.' },
              show: { k: 'pulos', stops: ['7', '17', '20'], jumps: ['+10', '+3'], lines: ['Comece nos 7 anos de viagem. Ande 10, depois mais 3.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'sonda', value: 16,
              ask: 'Um menino tinha 9 anos quando a Cassini partiu, em 1997. Quantos anos ele tinha quando ela chegou lá, em 2004?',
              traps: { 7: '7 são os anos de viagem. Some com a idade dele.', 9: '9 era a idade na partida. Ele cresceu durante a viagem.', 2: 'Tirar diminui. Ele ficou mais velho.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'jumps', steps: [], stops: ['1997', '2000', '2004'], jumps: ['+3', '+4'] }, line: 'De 1997 até 2004 passaram 7 anos.' },
                { viz: { k: 'jumps', steps: [], stops: ['9', '16'], jumps: ['+7'] }, line: 'Ele tinha 9. Ande mais 7 anos. Dá dezesseis.' },
              ] },
            },
          ],
          fact: 'O anel é larguíssimo, mas fino: em muitos lugares tem só uns 10 metros de espessura.',
        },
        { ask: 'volta', fact: 'Um dia lá dura só umas 10 horas e meia.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'terra-azul',
            ask: 'Na mesma banheira gigante, a Terra, feita de pedra e ferro, boiaria?',
            right: { text: 'Não, afundaria' },
            wrong: [
              { text: 'Sim, porque é redonda', trap: 'Uma pedra redonda também afunda. Pedra é pesada para o tamanho.', show: ['pedra'] },
              { text: 'Sim, porque é grande', trap: 'Tamanho não decide. Pedra e ferro são pesados para o tamanho.', show: ['ancora'] },
            ],
            teach: { art: ['pedra', '→', 'terra-azul'], text: 'A Terra é de pedra e ferro, pesada para o tamanho. Na banheira gigante, ela afundaria.', hint: 'Do que a Terra é feita? E pedra, na água, faz o quê?' },
          }],
          fact: 'No polo norte dele, as nuvens formam uma figura de seis lados, maior que a Terra.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_contrario', d: 1, ask: 'Complete a placa em inglês.',
              text: 'It is not heavy. It is ___.', pt: 'Ele não é pesado. Ele é leve.', right: 'light',
              wrong: [
                { text: 'dark', trap: '"Dark" é escuro. O contrário de pesado é "light".' },
                { text: 'big', trap: '"Big" é grande. O contrário de pesado é "light".' },
              ],
              rule: { rows: [['pesado', 'heavy'], ['leve', 'light']], hit: 1 },
              why: 'O contrário de "heavy" é "light".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'It can ___ in water.', pt: 'Ele pode boiar na água.', right: 'float',
              wrong: [
                { text: 'floats', trap: 'Depois de "can" o verbo fica puro, sem "s".' },
                { text: 'floating', trap: 'Depois de "can" não vai "-ing". Verbo puro: "float".' },
              ],
              rule: { rows: [['can + verbo puro', 'can float'], ['nunca', 'can floats']], hit: 0 },
              why: 'Depois de "can", o verbo puro.',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Saturn is ___ than water.', pt: 'Saturno é mais leve que a água.', right: 'lighter',
              wrong: [
                { text: 'light', trap: '"Light" sozinho não compara. Para comparar, "lighter than".' },
                { text: 'lightest', trap: '"Lightest" é o mais leve de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['leve', 'light'], ['mais leve que', 'lighter than'], ['o mais leve de todos', 'the lightest']], hit: 1 },
              why: 'Comparando dois: "lighter than".',
            },
          ],
          fact: 'As nuvens dele são de gelo, e uma névoa por cima deixa tudo amarelado.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 2, art: 'planeta-listras',
            ask: 'O nome dele é de um deus da plantação, de muito tempo atrás. Quem deu esse nome?',
            right: { text: 'Os romanos', art: 'coliseu' },
            wrong: [
              { text: 'Os astronautas', art: 'cosmonauta', trap: 'Os astronautas chegaram há pouco tempo. O nome dele tem mais de 2 mil anos.', show: ['cosmonauta'] },
              { text: 'Os egípcios', art: 'piramide', trap: 'Os egípcios usavam outros nomes. O que usamos veio do latim, a língua de Roma.', show: ['piramide'] },
            ],
            teach: { art: ['coliseu', '→', 'saturno-anel'], text: 'Os romanos davam aos planetas nomes de deuses. O nome dele vem do latim.', hint: 'Lembra do chão de pedrinhas e da língua latina? Quem falava latim?' },
          }],
          fact: 'Em inglês, sábado é "Saturday": o dia dele.',
        },
        { ask: 'sonda', fact: 'Ele é o mais longe dos planetas que os povos antigos viam sem luneta.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sol',
            ask: 'Ele leva 29 anos para dar a volta no Sol. A Terra leva 1. Por que essa diferença?',
            right: { text: 'Ele está muito mais longe do Sol' },
            wrong: [
              { text: 'Ele é mais pesado', trap: 'Peso não muda a volta. Quem está longe tem um caminho enorme e anda mais devagar.', show: ['pedra'] },
              { text: 'Os anéis o seguram', trap: 'Os anéis giram em volta dele, soltos. Não seguram nem freiam nada.', show: ['saturno-anel'] },
            ],
            teach: { art: ['sol', '→', 'terra-azul', '→', 'saturno-anel'], text: 'Longe do Sol, o caminho da volta é enorme, e ele anda mais devagar.', hint: 'Pense numa pista de corrida: quem corre na raia de fora tem um caminho maior.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Seu primo não acredita que um planeta boiaria. Explique para ele com as suas palavras.',
        title: 'O planeta que boiaria',
        lesson: 'Saturno é enorme, mas é feito quase todo de hidrogênio, o gás mais leve. Para o tamanho que tem, ele pesa menos que a mesma quantidade de água; por isso boiaria numa banheira gigante.',
      },
    },
  ],
};
