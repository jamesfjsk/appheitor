import type { Find } from './types';

/**
 * Fatos conferidos: núcleo de gelo e poeira de ~15 x 8 km (sonda Giotto, 1986); período de 75 a 76 anos; passou em 1986 e
 * volta em 2061; Edmond Halley previu a volta de 1758; a cauda aponta para longe do Sol (vento solar); em maio de 1910 a
 * Terra passou pela cauda e venderam "pílulas anticometa"; aparece na Tapeçaria de Bayeux (1066); "cometa" vem do grego
 * kométes, "cabeludo"; estrela cadente é um grão que queima na atmosfera.
 */
export const HALLEY: Find = {
  id: 'halley',
  place: 'observatorio',
  name: 'Cometa Halley',
  reveal: 'É o cometa Halley. Ele passa perto da Terra mais ou menos a cada 76 anos.',
  mystery: {
    ask: 'O que é aquela luz com rabo?',
    options: [
      { text: 'Cometa', art: 'med-cometa' },
      { text: 'Estrela cadente', art: 'med-cadente' },
      { text: 'Avião', art: 'med-aviao' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'gelo-rocha',
        ask: 'Ele é uma bola de gelo e poeira. De onde vem esse rabo enorme?',
        right: { text: 'O gelo vira gás perto do Sol', art: 'sol' },
        wrong: [
          { text: 'É fogo saindo dele', art: 'fogueira', trap: 'Lá não há ar para ter fogo. O brilho vem da luz do Sol.', show: ['fogueira'] },
          { text: 'É fumaça de motor', art: 'nave', trap: 'Ele não tem motor. Ninguém construiu esse cometa.', show: ['nave'] },
        ],
        teach: { art: ['gelo-rocha', '+', 'sol', '→', 'cometa'], text: 'Perto do Sol, o gelo vira gás e solta poeira. O vento do Sol empurra tudo para trás.', hint: 'Ele é feito de gelo. O que acontece com o gelo quando chega perto de uma coisa quente?' },
      }],
      fact: 'O rabo aponta sempre para longe do Sol, mesmo quando ele está indo embora.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'cometa', value: 84,
          ask: 'Uma menina de 8 anos viu ele passar. Ele volta 76 anos depois. Que idade ela terá?',
          traps: { 68: 'Você tirou. Os anos passam e a idade aumenta.', 76: '76 é o tempo que passa. Ela já tinha 8 anos.', 74: 'Quase. 6 mais 8 dá 14: vai 1 para a dezena.' },
          show: { k: 'pulos', stops: ['8', '78', '84'], jumps: ['+70', '+6'], lines: ['Comece no 8. Pule 70, e depois mais 6.'] },
        },
        {
          k: 'rodas', skill: 'mat_falta', d: 3, art: 'cometa', value: 75,
          ask: 'Ele passou em 1986 e volta em 2061. Quantos anos fica longe?',
          traps: { 76: 'Ele costuma levar uns 76 anos, mas desta vez a conta dá outro número. Conte de 1986 até 2061.', 85: 'Quase. Do 1986 até o 2000 são 14, e não 24.', 65: 'Quase. Faltou o pulo do 1990 até o 2000: mais 10.' },
          show: { k: 'pulos', stops: ['1986', '1990', '2000', '2061'], jumps: ['+4', '+10', '+61'], lines: ['Ande do 1986 até o 1990, depois até o 2000, depois até o 2061. Junte os pulos.'] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'cometa', value: 45,
          ask: 'Ele volta em 2061. Quem tem 10 anos em 2026 terá quantos anos?',
          traps: { 35: '35 é o tempo que falta. A pessoa já tem 10 anos hoje.', 25: 'Você tirou os 10. A idade aumenta com o tempo.', 55: 'Quase. Do 2026 até o 2061 são 35 anos, e não 45.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '2026 → 2061', size: 35, tone: 'base' }] }, line: 'Hoje ela tem 10.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '2026 → 2061', size: 35, tone: 'base' }] }, step: 1, line: 'Conte os anos do 2026 até o 2061, e junte com os 10.' },
          ] },
        },
      ],
      fact: 'Ele dá uma volta enorme em torno do Sol. Quase o tempo todo, está longe e escuro.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3, art: 'remedio',
        ask: 'Em 1910, muita gente comprou remédio "contra o cometa". Por que não servia?',
        right: { text: 'Ele não fazia mal a ninguém' },
        wrong: [
          { text: 'O remédio era fraco', trap: 'Não era questão de força. Não havia doença nenhuma para curar.' },
          { text: 'Tomaram tarde demais', trap: 'A hora não importava. O cometa passou e não fez nada.' },
        ],
        teach: { art: ['remedio', '≠', 'cometa'], text: 'A Terra passou pelo rabo dele, e nada aconteceu. O rabo é fininho, quase vazio.', hint: 'O que o cometa fez com as pessoas quando passou? Alguém precisou de remédio?' },
      }],
      fact: 'Por milhares de anos, cometa dava medo. Achavam que era aviso de coisa ruim.',
    },
    { ask: 'volta', fact: 'Um cientista inglês percebeu que era sempre o mesmo, voltando. E acertou quando ele voltaria.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The comet ___ a long tail.', pt: 'O cometa tem um rabo comprido.', right: 'has',
          wrong: [
            { text: 'have', trap: '"Have" é para I, you, we e they. O cometa é "it".' },
            { text: 'is', trap: '"Is" é ser ou estar. Aqui é ter: o cometa tem rabo.' },
          ],
          rule: { rows: [['I, you, we', 'have'], ['he, she, it', 'has']], hit: 1 },
          why: 'Com "it", ter é "has".',
        },
        {
          k: 'lacuna', skill: 'ing_todo_dia', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The comet ___ back every 76 years.', pt: 'O cometa volta a cada 76 anos.', right: 'comes',
          wrong: [
            { text: 'come', trap: 'Com he, she e it, o verbo de sempre ganha "s".' },
            { text: 'coming', trap: '"Coming" é o que acontece agora, e pede "is" antes.' },
          ],
          rule: { rows: [['I, you, they', 'come'], ['he, she, it', 'comes']], hit: 1 },
          why: 'O cometa é "it": comes, com s.',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'People ___ it in 1986.', pt: 'As pessoas o viram em 1986.', right: 'saw',
          wrong: [
            { text: 'see', trap: '"See" é hoje. 1986 já passou.' },
            { text: 'seed', trap: 'Muitos verbos ganham "ed" no passado. "See" muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'see'], ['já passou', 'saw']], hit: 1 },
          why: 'O passado de "see" é "saw".',
        },
      ],
      fact: 'O pedaço do meio é pequeno: uns 15 km, menos que uma cidade grande.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2, art: 'cometa',
        ask: '"Cometa" vem do grego e quer dizer "cabeludo". Por que esse nome?',
        right: { text: 'O rabo parece cabelo' },
        wrong: [
          { text: 'Ele é peludo de verdade', trap: 'Ele é gelo e poeira. Não tem pelo nenhum.' },
          { text: 'Quem viu era careca', trap: 'O nome não fala de quem viu. Fala do jeito dele no céu.' },
        ],
        teach: { art: ['cometa'], text: 'Para os gregos, o rabo de luz parecia uma cabeleira solta ao vento.', hint: 'Olhe a luz que sai dele, comprida e solta. Com o que parece?' },
      }],
      fact: 'Ele aparece até num pano bordado de quase mil anos, na França.',
    },
    { ask: 'sonda', fact: 'Estrela cadente é outra coisa: é uma pedrinha que queima no ar num segundo.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Quando ele passou? Ponha na ordem.',
        items: [
          { text: 'Ele aparece num pano bordado', art: 'pano-bordado', when: 'em 1066' },
          { text: 'Gente com medo compra remédio', art: 'remedio', when: 'em 1910' },
          { text: 'Uma nave chega perto dele', art: 'sonda', when: 'em 1986' },
        ],
        spans: ['844 anos', '76 anos'],
        why: 'Ele volta de tempos em tempos. Em 1986, uma nave chegou perto e fotografou o meio dele.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Ele volta em 2061. Quantos anos você vai ter, e o que quer estar fazendo?',
    title: 'Quando ele voltar',
    lesson: 'O cometa Halley é uma bola de gelo e poeira que volta a cada 76 anos. Perto do Sol, o gelo vira um rabo de luz. Já deu muito medo; hoje sabemos até quando ele volta: em 2061.',
  },
  // Visitas. Poeira: a do Halley faz as chuvas de meteoros de maio (Eta Aquáridas) e outubro (Oriônidas); o grão brilha
  // porque entra rapidíssimo e esquenta o ar; pedra que chega ao chão é meteorito; o Bendegó (Bahia, achado em 1784,
  // mais de 5 t, de ferro e níquel) foi levado ao Rio em 1887-88 e resistiu ao incêndio do Museu Nacional (2018); caem
  // toneladas de poeira do espaço por ano. Sondas: Giotto passou pelo Halley em 1986, com escudo contra a poeira, e
  // depois seguiu até outro cometa em 1992; o nome vem do pintor que pintou um cometa por volta de 1305; o núcleo é
  // escuro como carvão, em forma de amendoim, com jatos de gás; a cabeleira pode ser maior que a Terra; a Rosetta pousou
  // o robô Philae num cometa em 2014; Halley publicou a previsão em 1705; cometas podem ter trazido parte da água da Terra.
  visits: [
    {
      angle: 'a poeira que ele deixa',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o Halley deixa alguma coisa no caminho?',
        options: [
          { text: 'Nada: passa limpinho', art: 'cometa' },
          { text: 'Poeira que vira estrela cadente', art: 'med-cadente' },
          { text: 'Gelo que cai como neve', art: 'gelo-rocha' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Poeira! Em maio e em outubro, a Terra passa pela poeira dele, e o céu ganha chuva de estrelas cadentes.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'med-cadente',
            ask: 'Um grão de poeira, menor que um grão de areia, entra no ar da Terra muito rápido. Por que ele brilha?',
            right: { text: 'Esquenta raspando no ar e queima', art: 'fogueira' },
            wrong: [
              { text: 'Ele tem luz própria', trap: 'É só um grão de poeira, sem luz nenhuma. A luz nasce no caminho.', show: ['pedra'] },
              { text: 'A Lua ilumina ele', art: 'lua-cheia', trap: 'Estrela cadente aparece até em noite sem Lua.', show: ['lua-cheia'] },
            ],
            teach: { art: ['med-cadente', '→', 'fogueira'], text: 'Ele chega tão rápido que o ar em volta esquenta até brilhar, e o grão queima num segundo.', hint: 'Esfregue as mãos bem rápido. O que você sente?' },
          }],
          fact: 'A chuva de estrelas cadentes de outubro se chama Oriônidas.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'med-cadente', value: 21,
              ask: 'Numa chuva de estrelas cadentes, você viu 7 por hora. Quantas em 3 horas?',
              traps: { 10: 'Você somou 7 e 3. São 7 em cada uma das 3 horas.', 14: 'Isso são 2 horas. Foram 3.', 7: '7 é uma hora só.' },
              show: { k: 'pulos', stops: ['0', '7', '14', '21'], jumps: ['+7', '+7', '+7'], lines: ['Cada pulo é uma hora com 7 estrelas cadentes. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'med-cadente', value: 8,
              ask: 'Imagine 48 estrelas cadentes em 6 horas, o mesmo tanto em cada hora. Quantas por hora?',
              traps: { 42: 'Você tirou 6 de 48. É repartir em 6 partes iguais.', 54: 'Somar faz crescer. Aqui as estrelas são repartidas.', 6: '6 são as horas. A pergunta é quantas em cada uma.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:estrela-nova', rows: 6, cols: 8, mark: 1 }, line: 'Uma fileira para cada hora. Reparta as 48.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:estrela-nova', rows: 6, cols: 8, mark: 1 }, step: 1, line: 'Conte as estrelas de uma hora só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'med-cadente', value: 20,
              ask: 'Imagine uma chuva com 20 estrelas cadentes por hora. Você olhou 2 horas, mas as nuvens taparam metade do tempo. Quantas viu?',
              traps: { 40: 'Faltou tirar o tempo das nuvens. Metade dele ficou tapado.', 10: 'Você repartiu duas vezes. Viu uma hora inteira de céu limpo.', 22: 'Você somou 20 e 2. São 20 em cada hora de céu limpo.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '1 hora', size: 1, tone: 'win' }, { label: 'nuvem', size: 1, tone: 'out' }] }, line: 'Duas horas, mas metade com nuvem: sobra uma hora de céu limpo.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '1 hora', size: 1, tone: 'win' }, { label: 'nuvem', size: 1, tone: 'out' }] }, step: 1, line: 'Numa hora de céu limpo passam quantas?' },
              ] },
            },
          ],
          fact: 'Quando uma pedra do espaço chega inteira ao chão, ela se chama meteorito.',
        },
        { ask: 'volta', fact: 'O maior meteorito achado no Brasil é o Bendegó, da Bahia, com mais de 5 toneladas.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'prego',
            ask: 'O Bendegó estava no Museu Nacional, no Rio, que pegou fogo em 2018. O que aconteceu com ele?',
            right: { text: 'Ficou inteiro' },
            wrong: [
              { text: 'Derreteu todo', art: 'lava', trap: 'Ele é de ferro e já atravessou o céu pegando fogo. Um incêndio de prédio não derrete isso.', show: ['lava'] },
              { text: 'Virou cinza', trap: 'Cinza é o que sobra de madeira e papel. Ferro não vira cinza.', show: ['fogueira'] },
            ],
            teach: { art: ['prego', '+', 'fogueira'], text: 'Ele é um bloco de ferro e níquel que já entrou no ar em chamas. O incêndio não deu conta dele.', hint: 'Ele atravessou o céu pegando fogo. Um incêndio de prédio é mais forte que isso?' },
          }],
          fact: 'Levar o Bendegó até o Rio, em 1888, deu trabalho: foi de carro de boi, trem e navio.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ many shooting stars tonight.', pt: 'Há muitas estrelas cadentes hoje à noite.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma coisa só. São muitas estrelas.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Muitas estrelas: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'You can ___ them without a telescope.', pt: 'Você consegue vê-las sem telescópio.', right: 'see',
              wrong: [
                { text: 'sees', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'seeing', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['she', 'sees'], ['she can', 'see']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ does the dust come from? From the comet.', pt: 'De onde vem a poeira? Do cometa.', right: 'Where',
              wrong: [
                { text: 'Who', trap: '"Who" pergunta quem. A resposta fala de um lugar.' },
                { text: 'When', trap: '"When" pergunta quando. A resposta diz de onde.' },
              ],
              rule: { rows: [['quem', 'who'], ['onde, de onde', 'where'], ['quando', 'when']], hit: 1 },
              why: 'Para perguntar o lugar: "where".',
            },
          ],
          fact: 'Para ver estrela cadente não precisa de luneta: o olho basta.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'cometa',
            ask: 'Quando dizem que alguém "passou como um cometa", essa pessoa...',
            right: { text: 'apareceu rápido e foi embora' },
            wrong: [
              { text: 'ficou muito tempo', trap: 'O cometa brilha umas semanas e some por anos. É o contrário.', show: ['cometa'] },
              { text: 'chegou pegando fogo', art: 'fogueira', trap: 'Não é sobre fogo. É sobre a pressa da visita.', show: ['fogueira'] },
            ],
            teach: { art: ['cometa'], text: 'Como o cometa, que brilha umas semanas e some por muitos anos.', hint: 'Quanto tempo o cometa fica no nosso céu, e quanto tempo some?' },
          }],
          fact: 'Todo ano caem na Terra toneladas de poeira do espaço, sem ninguém perceber.',
        },
        { ask: 'sonda', fact: 'Em maio, a Terra passa de novo pela poeira dele, em outra chuva de estrelas cadentes.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'med-cadente',
            ask: 'Qual destes NÃO vem do espaço?',
            right: { text: 'A nuvem de chuva', art: 'nuvem-chuva' },
            wrong: [
              { text: 'A estrela cadente', art: 'med-cadente', trap: 'Ela é um grão do espaço queimando no ar.', show: ['med-cadente'] },
              { text: 'O meteorito', art: 'pedra', trap: 'Ele é uma pedra do espaço que chegou inteira ao chão.', show: ['pedra'] },
            ],
            teach: { art: ['med-cadente', '=', 'pedra', '≠', 'nuvem-chuva'], text: 'Estrela cadente e meteorito vêm de fora. A nuvem nasce aqui, da água da Terra.', hint: 'Qual deles é feito de água que subiu do chão da Terra?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você visse uma chuva de estrelas cadentes, para quem contaria primeiro? O que diria?',
        title: 'A chuva de estrelas',
        lesson: 'O Halley deixa poeira pelo caminho. Quando a Terra passa por ela, em maio e outubro, os grãos entram no ar muito rápido e queimam: são as estrelas cadentes. Pedras maiores, vindas de asteroides, às vezes chegam ao chão: são os meteoritos, como o Bendegó.',
      },
    },
    {
      angle: 'as sondas que foram ver',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: de perto, de que cor é o meio do Halley?',
        options: [
          { text: 'Branco como neve', art: 'gelo-rocha' },
          { text: 'Preto como carvão', art: 'lava-pedra' },
          { text: 'Azul brilhante', art: 'estrela-azul' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Preto como carvão! O gelo fica escondido debaixo de uma casca de poeira escura.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sonda',
            ask: 'Em 1986, uma sonda passou pertinho do Halley e foi atingida pela poeira. Por que um grão fazia estrago?',
            right: { text: 'Ele batia rápido demais' },
            wrong: [
              { text: 'A poeira era quente', art: 'fogueira', trap: 'Lá longe a poeira é fria. O perigo era outro.', show: ['fogueira'] },
              { text: 'A poeira era grudenta', trap: 'Grudar não estraga. O problema era a pancada.', show: ['sonda'] },
            ],
            teach: { art: ['med-cadente', '→', 'sonda'], text: 'Até um grão bate forte se vier rapidíssimo. Por isso a sonda tinha um escudo na frente.', hint: 'Uma pedrinha jogada devagar não machuca. E se viesse muito, muito rápido?' },
          }],
          fact: 'A sonda se chamava Giotto, o nome de um pintor que pintou um cometa há uns 700 anos.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'cometa', value: 35,
              ask: 'O Halley leva uns 75 anos para voltar. Desde 1986 já se passaram 40. Quantos anos faltam?',
              traps: { 45: 'Do 40 ao 70 são 30, e não 40.', 30: 'Do 40 ao 70 são 30. Falta do 70 ao 75.', 5: '5 é só do 70 ao 75.' },
              show: { k: 'pulos', stops: ['40', '70', '75'], jumps: ['+30', '+5'], lines: ['Ande do 40 até o 70, e depois até o 75. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 3, art: 'cometa', value: 45,
              ask: 'Imagine um cometa de 60 metros. Um quarto do gelo aparece; o resto está coberto de poeira. Quantos metros estão cobertos?',
              traps: { 15: '15 é a parte que aparece. A pergunta é da coberta.', 56: 'Você tirou 4. Um quarto é repartir em 4 partes iguais.', 30: '30 é a metade. Aqui são quartos.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 4 }, () => ({ label: '15', size: 15, tone: 'base' as const })) }, line: 'Reparta os 60 em 4 partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'out' }, ...Array.from({ length: 3 }, () => ({ label: '15', size: 15, tone: 'win' as const }))] }, step: 1, line: 'Uma parte aparece. As outras três estão cobertas.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'sonda', value: 84,
              ask: 'A sonda viajou 8 meses até o Halley. Depois seguiu mais 6 anos e 4 meses até outro cometa. Quantos meses viajou ao todo?',
              traps: { 18: 'Você somou 8, 6 e 4. Os 6 são anos, e cada ano tem 12 meses.', 80: 'Faltaram os 4 meses do fim.', 76: 'Faltaram os 8 primeiros meses.', 72: 'Cada ano tem 12 meses: 6 anos são 72. Depois some os 8 do começo e os 4 do fim.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, ...Array.from({ length: 6 }, () => ({ label: '12', size: 12, tone: 'win' as const })), { label: '4', size: 4, tone: 'base' }] }, line: 'Primeiro 8 meses. Depois 6 anos de 12 meses, e mais 4.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, { label: '6 × 12', size: 72, tone: 'win' }, { label: '4', size: 4, tone: 'base' }] }, step: 1, line: '6 vezes 12 dá 72. Junte com os 8 e os 4.' },
              ] },
            },
          ],
          fact: 'O meio do Halley tem forma de amendoim.',
        },
        { ask: 'volta', fact: 'De perto, ele solta jatos de gás e poeira, como chafarizes.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'cometa',
            ask: 'O meio do Halley é preto como carvão. Então por que ele brilha tanto no céu?',
            right: { text: 'O gás e a poeira em volta refletem o Sol' },
            wrong: [
              { text: 'O meio é uma lâmpada', trap: 'O meio é escuro e não acende. A luz vem do Sol.', show: ['lava-pedra'] },
              { text: 'A Lua ilumina ele', art: 'lua-cheia', trap: 'A Lua não tem luz própria, e a luz que ela rebate é fraquinha demais para isso.', show: ['lua-cheia'] },
            ],
            teach: { art: ['sol', '→', 'cometa'], text: 'O meio é escuro, mas a nuvem de gás e poeira em volta é enorme e espalha a luz do Sol.', hint: 'O que é maior: o meio de 15 km, ou a cabeleira e o rabo?' },
          }],
          fact: 'A cabeleira em volta do meio pode ficar maior que a Terra.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The comet ___ dark.', pt: 'O cometa é escuro.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de um. O cometa é um só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['the comet', 'is'], ['the comets', 'are']], hit: 1 },
              why: 'Um só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'A probe ___ to the comet in 1986.', pt: 'Uma sonda foi até o cometa em 1986.', right: 'went',
              wrong: [
                { text: 'go', trap: '"Go" é hoje, é sempre. 1986 já passou.' },
                { text: 'goed', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
              ],
              rule: { rows: [['hoje', 'go'], ['em 1986', 'went']], hit: 1 },
              why: 'O passado de "go" é "went".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The tail is ___ than the Earth.', pt: 'O rabo é mais comprido que a Terra.', right: 'longer',
              wrong: [
                { text: 'long', trap: 'Para comparar duas coisas, "long" vira "longer".' },
                { text: 'longest', trap: '"Longest" é o mais comprido de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['comprido', 'long'], ['mais comprido que', 'longer than']], hit: 1 },
              why: 'Comparando dois: "longer than".',
            },
          ],
          fact: 'Outra sonda, a Rosetta, pousou um robozinho num cometa em 2014.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_ha', d: 3, art: 'pincel-tinta',
            ask: 'O pintor Giotto pintou um cometa ___ uns 700 anos.',
            right: { text: 'há' },
            wrong: [
              { text: 'a', trap: 'Este é para o que ainda vem: daqui a um ano. A pintura já foi feita.' },
              { text: 'à', trap: '"À" é "a" + "a": vou à escola. Tempo que já passou pede "há".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['já passou', 'há'], ['ainda vem', 'a']], hit: 0 },
            teach: { art: [], text: 'O que já passou leva "há".', hint: 'Ache a linha certa.' },
          }],
          fact: 'O rabo de um cometa pode ter milhões de quilômetros.',
        },
        { ask: 'sonda', fact: 'Os cientistas acham que cometas trouxeram um pouco da água da Terra, há muito tempo.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Giotto pinta um cometa', art: 'pincel-tinta', when: 'por volta de 1305' },
              { text: 'Halley diz quando ele volta', art: 'luneta', when: 'em 1705' },
              { text: 'A sonda Giotto chega perto', art: 'sonda', when: 'em 1986' },
            ],
            spans: ['uns 400 anos', 'uns 280 anos'],
            why: 'Primeiro um pintor, depois um cientista que fez a conta, e por fim uma sonda que foi lá ver.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse pousar um robô num cometa, o que gostaria de descobrir? Por quê?',
        title: 'O meu robô no cometa',
        lesson: 'Em 1986, a sonda Giotto chegou pertinho do Halley e viu o meio dele: preto como carvão, em forma de amendoim, soltando jatos de gás. O brilho vem da nuvem de gás e poeira que reflete o Sol.',
      },
    },
  ],
};
