import type { Find } from './types';

/**
 * Fatos conferidos: espadas europeias dos séculos XII e XIII, de ferro forjado; ferro com água e oxigênio vira ferrugem, o
 * ouro não oxida; no século XIII, cota de malha de 10 a 15 kg (armadura de placas só nos séculos XIV e XV); castelos no alto para vigiar e dificultar o ataque,
 * muitos com fosso; o escudeiro cuidava do cavalo e das armas; plástico sintético desde a década de 1860 (parkesina).
 */
export const ESPADA: Find = {
  id: 'espada',
  place: 'sitio',
  name: 'Espada do cavaleiro',
  reveal: 'É a espada de um cavaleiro de uns 800 anos atrás. O ferro enferrujou, mas o anel de ouro ficou como novo.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Espada', art: 'tag-espada' },
      { text: 'Chave', art: 'tag-chave' },
      { text: 'Remo', art: 'tag-remo' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [200, 320, 44], [130, 170, 110], [600, 160, 90], [560, 340, 140], [260, 300, 120],
    [420, 150, 120], [90, 390, 110], [580, 70, 110], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'elmo',
        ask: 'É uma espada! Era de ferro, e agora está laranja e esfarelando. O que houve?',
        right: { text: 'Enferrujou na terra úmida', art: 'prego-ferrugem' },
        wrong: [
          { text: 'Pegou fogo', art: 'fogueira', trap: 'O fogo deixa o metal preto. Este laranja vem de outra coisa.', show: ['fogueira'] },
          { text: 'Foi pintada', trap: 'Tinta não come o metal. Aqui o próprio ferro está virando pó.' },
        ],
        teach: { art: ['prego', '+', 'gota', '→', 'prego-ferrugem'], text: 'Ferro com água e ar, com o tempo, vira ferrugem e se desfaz.', hint: 'Debaixo da terra tem umidade e um pouco de ar. O que isso faz com o ferro?' },
      }],
      fact: 'Ela tem uns 800 anos. Quem lutava com ela era um cavaleiro.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_horas', d: 1, art: 'castelo', value: 12,
          ask: 'O guarda subiu na torre às 7 horas e ficou 5 horas lá. Que horas desceu?',
          traps: { 2: 'Isso é 7 menos 5. O tempo anda para a frente.', 11: 'Você contou 4 horas. Foram 5.', 13: 'Você contou 6 horas. Foram 5.' },
          show: { k: 'pulos', stops: ['7', '8', '9', '10', '11', '12'], jumps: ['+1', '+1', '+1', '+1', '+1'], lines: ['Ande uma hora de cada vez, a partir das 7.'] },
        },
        {
          k: 'rodas', skill: 'mat_horas', d: 3, art: 'castelo', value: 2,
          ask: 'O guarda subiu na torre às 20 horas e ficou 6 horas lá. Que horas desceu?',
          traps: { 26: 'O dia só tem 24 horas. Depois da meia-noite, a conta começa do zero.', 14: 'Isso é 20 menos 6. O tempo anda para a frente.' },
          show: { k: 'pulos', stops: ['20', '22', '0', '2'], jumps: ['+2', '+2', '+2'], lines: ['Ande de 2 em 2 horas. À meia-noite, o relógio volta para o zero.'] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'elmo', value: 45,
          ask: 'O castelo tem 60 soldados. Um quarto deles está na muralha. Quantos não estão?',
          traps: { 15: '15 estão na muralha. A pergunta é quantos não estão.', 56: 'Um quarto não é tirar 4. É repartir em 4 partes iguais.', 40: 'Você tirou 20. Um quarto é repartir em 4, e não em 3.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:elmo', rows: 4, cols: 15, mark: 3 }, line: 'Reparta os 60 em 4 fileiras iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:elmo', rows: 4, cols: 15, mark: 3 }, step: 1, line: 'Uma fileira está na muralha. Conte as outras 3.' },
          ] },
        },
      ],
      fact: 'A roupa de metal dele era feita de milhares de aneizinhos de ferro e pesava uns 15 quilos.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3, art: 'castelo',
        ask: 'Por que os castelos eram feitos em cima dos morros?',
        right: { text: 'Para ver quem vinha de longe' },
        wrong: [
          { text: 'Para ficar perto das nuvens', art: 'nuvem-chuva', trap: 'Nuvem não protege ninguém. O alto ajudava em outra coisa.', show: ['nuvem-chuva'] },
          { text: 'Porque lá era mais quente', trap: 'No alto venta mais e faz até mais frio.' },
        ],
        teach: { art: ['castelo'], text: 'Lá de cima se vê quem vem chegando. E quem sobe o morro chega cansado.', hint: 'Imagine que você está no alto da torre. O que dá para fazer lá de cima?' },
      }],
      fact: 'Em volta, muitos castelos tinham um fosso: uma vala funda, muitas vezes cheia de água.',
    },
    { ask: 'volta', fact: 'A espada nascia na forja: o ferro quente era batido, dobrado e esfriado na água.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_can', d: 1, ask: 'Complete a placa em inglês.',
          text: 'A knight ___ ride a horse.', pt: 'Um cavaleiro sabe andar a cavalo.', right: 'can',
          wrong: [
            { text: 'cans', trap: '"Can" nunca ganha s, nem com he ou she.' },
            { text: 'is', trap: '"Is" é ser ou estar. Aqui é saber fazer.' },
          ],
          rule: { rows: [['sabe fazer', 'can'], ['não sabe', "can't"]], hit: 0 },
          why: '"Can" e o verbo puro: can ride.',
        },
        {
          k: 'lacuna', skill: 'ing_wh', d: 2, ask: 'Complete a placa em inglês.',
          text: '___ is the knight? He is in the castle.', pt: 'Onde está o cavaleiro? Está no castelo.', right: 'Where',
          wrong: [
            { text: 'Who', trap: '"Who" pergunta quem. A resposta fala de um lugar.' },
            { text: 'When', trap: '"When" pergunta quando. A resposta fala de um lugar.' },
          ],
          rule: { rows: [['quem', 'who'], ['onde', 'where'], ['quando', 'when']], hit: 1 },
          why: 'Para perguntar o lugar: "where".',
        },
        {
          k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
          text: '___ the knight have a horse?', pt: 'O cavaleiro tem um cavalo?', right: 'Does',
          wrong: [
            { text: 'Do', trap: '"Do" é para I, you, we e they. O cavaleiro é "he".' },
            { text: 'Is', trap: 'Com "have", a pergunta começa com "do" ou "does".' },
          ],
          rule: { rows: [['I, you, we, they', 'do'], ['he, she, it', 'does']], hit: 1 },
          why: 'Com he, a pergunta começa com "does".',
        },
      ],
      fact: 'O escudo tinha desenhos e cores. Era assim que se sabia de que lado cada um estava.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'anel-ouro',
        ask: 'Do lado dela havia um anel de ouro, brilhando como novo. Por que não enferrujou?',
        right: { text: 'Ouro não enferruja' },
        wrong: [
          { text: 'Alguém limpou', trap: 'Ninguém viu o anel por 800 anos. Ele ficou enterrado junto com o ferro.' },
          { text: 'É de plástico', trap: 'O plástico só apareceu há uns 160 anos. O anel é muito mais velho.' },
        ],
        teach: { art: ['anel-ouro', '≠', 'prego-ferrugem'], text: 'A ferrugem é coisa do ferro. O ouro fica igual por milhares de anos.', hint: 'A ferrugem só ataca um metal. Este anel é de outro.' },
      }],
      fact: 'Por isso se acham joias de ouro de reis antigos, ainda brilhando.',
    },
    { ask: 'sonda', fact: 'Quem cuidava do cavalo e da armadura era um ajudante, o escudeiro. Muitos eram garotos de uns 14 anos.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 3, ask: 'Ponha na ordem do tempo.',
        items: [
          { text: 'Os romanos', art: 'coliseu', when: 'há uns 2 mil anos' },
          { text: 'Este cavaleiro', art: 'elmo', when: 'há uns 800 anos' },
          { text: 'Os navios de Portugal', art: 'caravela', when: 'em 1500' },
        ],
        spans: ['uns 1.200 anos', 'quase 300 anos'],
        why: 'Roma acabou, e muito depois vieram os castelos. Os navios de Portugal saíram no fim dessa época.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Você preferia morar num castelo daquele tempo ou na sua casa de hoje? Por quê?',
    sides: ['Eu preferia o castelo, porque ', 'Eu preferia a minha casa, porque '],
    title: 'Castelo ou casa?',
    lesson: 'Há uns 800 anos, os cavaleiros lutavam com espadas de ferro, e os castelos ficavam no alto para ver quem chegava. Na terra, o ferro enferruja; o ouro, não.',
  },
  // Visitas. Forja: espada de uma mão pesava entre 1 e 1,5 kg; ferro em brasa fica mole para bater; mergulhar na água
  // endurece o aço; aço é ferro com um pouco de carbono; elos de corrente fechados à mão; o elmo fechado pesava uns 2 a
  // 3 kg; a guarda protege a mão e o pomo equilibra a espada. Mesa: milho, batata, tomate e chocolate só chegaram à
  // Europa depois de 1492; garfo era raro; carne guardada com sal ou fumaça; velas e tochas; livros copiados à mão;
  // pimenta tão cara que valia como dinheiro.
  visits: [
    {
      angle: 'a forja do ferreiro',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: quanto pesava uma espada como esta?',
        options: [
          { text: 'Uns 20 quilos', art: 'halter' },
          { text: 'Mais ou menos 1 quilo e meio', art: 'tag-espada' },
          { text: 'Leve como um lápis', art: 'pincel-tinta' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Mais ou menos 1 quilo e meio! Leve o bastante para girar rápido com uma mão só.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'fogueira',
            ask: 'O ferreiro esquenta o ferro até ficar laranja antes de bater. Por quê?',
            right: { text: 'Quente, o ferro fica mole para moldar' },
            wrong: [
              { text: 'Para ficar bonito', trap: 'A cor some quando esfria. O fogo serve para outra coisa.', show: ['prego'] },
              { text: 'Para ficar mais leve', trap: 'O fogo não tira peso do ferro. Ele muda outra coisa.', show: ['halter'] },
            ],
            teach: { art: ['fogueira', '→', 'prego'], text: 'Frio, o ferro é duro demais. Bem quente, fica mole como massinha e aceita a forma do martelo.', hint: 'Por que a gente esquenta a massinha na mão antes de modelar?' },
          }],
          fact: 'Para fazer uma corrente, o ferreiro fechava cada elo à mão, um por um.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'fogueira', value: 20,
              ask: 'O ferreiro dá 5 marteladas cada vez que esquenta o ferro. Esquentou 4 vezes. Quantas marteladas?',
              traps: { 9: 'Você somou 5 e 4. São 5 marteladas em cada uma das 4 vezes.', 15: 'Isso são 3 vezes. Foram 4.', 25: 'Isso são 5 vezes. Foram 4.' },
              show: { k: 'pulos', stops: ['0', '5', '10', '15', '20'], jumps: ['+5', '+5', '+5', '+5'], lines: ['Cada pulo é uma esquentada com 5 marteladas. Dê quatro pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 3, art: 'prego', value: 8,
              ask: 'Imagine: o ferreiro tinha 24 quilos de ferro e usou um terço em espadas. Quantos quilos?',
              traps: { 21: 'Você tirou 3 de 24. Um terço é repartir em 3 partes iguais.', 3: '3 diz em quantas partes repartir.', 16: '16 são dois terços. Aqui é uma parte só.', 12: '12 é a metade. Aqui são terços.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:prego', rows: 3, cols: 8, mark: 1 }, line: 'Reparta os 24 em 3 fileiras iguais.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:prego', rows: 3, cols: 8, mark: 1 }, step: 1, line: 'Uma fileira é um terço. Conte.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'tag-espada', value: 8,
              ask: 'Cada espada pesa 1 quilo e meio. Quantas espadas juntas pesam 12 quilos?',
              traps: { 18: 'Você multiplicou. A pergunta é quantas espadas cabem nos 12 quilos.', 6: '6 seria com 2 quilos cada. Elas pesam 1 e meio.', 12: '12 seria com 1 quilo cada. Elas pesam 1 e meio.', 10: '10 espadas pesam 15 quilos. Passou.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '1 e meio', size: 1.5, tone: 'win' }, { label: '1 e meio', size: 1.5, tone: 'win' }] }, line: 'Duas espadas pesam 3 quilos.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 4 }, () => ({ label: '3 kg', size: 3, tone: 'base' as const })) }, step: 1, line: '12 quilos são quatro vezes 3. E cada 3 quilos são duas espadas.' },
              ] },
            },
          ],
          fact: 'O ouro é mole demais para espada, mas ótimo para anel: não enferruja.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'elmo',
            ask: 'O elmo do cavaleiro tem só umas frestas finas na frente. Para quê?',
            right: { text: 'Para ver e respirar, protegendo o rosto' },
            wrong: [
              { text: 'Para deixar mais leve', trap: 'Umas frestas quase não tiram peso. Servem para outra coisa.', show: ['elmo'] },
              { text: 'Só para enfeitar', trap: 'Na batalha, nada era só enfeite. Sem elas, ele ficava cego.', show: ['olho'] },
            ],
            teach: { art: ['elmo', '→', 'olho'], text: 'A fresta deixa ver e respirar, mas é estreita demais para uma espada entrar.', hint: 'Com a cabeça toda fechada em ferro, o que o cavaleiro ainda precisa fazer?' },
          }],
          fact: 'Um elmo assim pesava uns 2 a 3 quilos.',
        },
        { ask: 'volta', fact: 'Ferro com um tiquinho de carvão misturado vira aço, mais duro e mais forte.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The knight ___ a sword.', pt: 'O cavaleiro tem uma espada.', right: 'has',
              wrong: [
                { text: 'have', trap: '"Have" anda com I, you, we e they. O cavaleiro é "he".' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui ele tem.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Com "he": "has".',
            },
            {
              k: 'lacuna', skill: 'ing_contrario', d: 2, ask: 'Complete a placa em inglês.',
              text: 'Cold iron is not soft. It is ___.', pt: 'O ferro frio não é mole. É duro.', right: 'hard',
              wrong: [
                { text: 'hot', trap: '"Hot" é quente. O contrário de mole é outra palavra.' },
                { text: 'heavy', trap: '"Heavy" é pesado. O contrário de "soft" é outra palavra.' },
              ],
              rule: { rows: [['soft', 'hard'], ['hot', 'cold'], ['light', 'heavy']], hit: 0 },
              why: 'O contrário de "soft" é "hard".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Yesterday the smith ___ the iron.', pt: 'Ontem o ferreiro bateu no ferro.', right: 'hit',
              wrong: [
                { text: 'hitted', trap: '"Hit" fica igual no passado: não ganha "ed".' },
                { text: 'hits', trap: '"Hits" é de todo dia. "Yesterday" pede o passado.' },
              ],
              rule: { rows: [['todo dia', 'hits'], ['ontem', 'hit']], hit: 1 },
              why: '"Hit" é igual no presente e no passado.',
            },
          ],
          fact: 'A barra que cruza a espada protegia a mão de quem lutava.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'gota',
            ask: 'Depois de bater, o ferreiro mergulha a espada quente na água. O que acontece?',
            right: { text: 'Esfria de repente e fica mais dura' },
            wrong: [
              { text: 'Ela derrete', art: 'lava', trap: 'Água não derrete ferro. Ela esfria.', show: ['lava'] },
              { text: 'Ela fica mole de novo', trap: 'Mole ela fica no fogo. Na água, o contrário.', show: ['fogueira'] },
            ],
            teach: { art: ['fogueira', '→', 'gota'], text: 'A espada chia na água, e o choque de frio deixa o aço duro.', hint: 'No fogo o ferro amolece. E na água fria, o que acontece?' },
          }],
          fact: 'O ferreiro era um dos trabalhos mais importantes do povoado.',
        },
        { ask: 'sonda', fact: 'A bola no fim do cabo equilibra a espada, para ela não pesar só na ponta.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'Como o ferro vira espada? Ponha na ordem.',
            items: [
              { text: 'Ferro frio e duro', art: 'prego', when: 'no começo' },
              { text: 'Ferro em brasa, batido', art: 'fogueira', when: 'no fogo e no martelo' },
              { text: 'Espada pronta', art: 'tag-espada', when: 'depois de esfriar na água' },
            ],
            spans: ['muitas esquentadas', 'um mergulho'],
            why: 'O fogo amolece, o martelo dá a forma, e a água deixa a espada dura.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você fosse ferreiro, que objeto forjaria primeiro? Por quê?',
        title: 'O que eu forjaria',
        lesson: 'O ferreiro esquentava o ferro até ficar mole, batia com o martelo e mergulhava na água para endurecer. Uma espada assim pesava só cerca de um quilo e meio, e o aço é ferro com um tiquinho de carbono, que vem do carvão.',
      },
    },
    {
      angle: 'a mesa do cavaleiro',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o que este cavaleiro NUNCA comeu?',
        options: [
          { text: 'Pão', art: 'trigo' },
          { text: 'Milho', art: 'milho' },
          { text: 'Carne', art: 'carne' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Milho! Ele só chegou à Europa depois de 1492, vindo da América, como a batata e o tomate.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 2, art: 'milho',
            ask: 'Milho, batata e tomate nasceram aqui na América. Como chegaram à Europa?',
            right: { text: 'Nos navios, depois de 1492', art: 'caravela' },
            wrong: [
              { text: 'Sempre estiveram lá', trap: 'Os europeus só conheceram essas plantas quando cruzaram o mar.', show: ['mapa-americas'] },
              { text: 'O vento levou as sementes', trap: 'O mar é largo demais para o vento levar sementes tão longe.', show: ['mar-fundo'] },
            ],
            teach: { art: ['milho', '→', 'caravela'], text: 'Os navios que cruzaram o mar levaram plantas daqui para lá, e de lá para cá.', hint: 'Antes de 1492, quase nenhum europeu sabia que a América existia.' },
          }],
          fact: 'Há uns 800 anos, na mesa do castelo, comia-se muito pão, carne e sopa.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'trigo', value: 27,
              ask: 'Imagine a festa do castelo: 3 mesas, com 9 pessoas em cada. Quantas pessoas?',
              traps: { 12: 'Você somou 3 e 9. São 9 pessoas em cada uma das 3 mesas.', 18: 'Isso são 2 mesas. São 3.', 9: '9 é uma mesa só.' },
              show: { k: 'pulos', stops: ['0', '9', '18', '27'], jumps: ['+9', '+9', '+9'], lines: ['Cada pulo é uma mesa com 9 pessoas. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'trigo', value: 7,
              ask: 'Imagine 56 pães repartidos igual entre 8 mesas. Quantos pães em cada mesa?',
              traps: { 48: 'Você tirou 8 de 56. É repartir em 8 partes iguais.', 64: 'Somar faz crescer. Aqui os pães são repartidos.', 8: '8 são as mesas. A pergunta é quantos pães em cada uma.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:trigo', rows: 8, cols: 7, mark: 1 }, line: 'Uma fileira para cada mesa. Dê um pão de cada vez.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:trigo', rows: 8, cols: 7, mark: 1 }, step: 1, line: 'Conte os pães de uma mesa só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_sobra', d: 4, art: 'trigo', value: 9,
              ask: 'Imagine 50 convidados e bancos de 6 lugares. Quantos bancos são precisos para ninguém ficar em pé?',
              traps: { 8: '8 bancos sentam só 48. Ficariam 2 em pé.', 2: '2 são os que sobrariam em pé. A pergunta é de bancos.', 44: 'Você tirou 6 uma vez só. É quantas vezes o 6 cabe no 50.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [...Array.from({ length: 8 }, () => ({ label: '6', size: 6, tone: 'base' as const })), { label: '2', size: 2, tone: 'out' }] }, line: 'Oito bancos cheios sentam 48. Sobram 2 em pé.' },
                { viz: { k: 'bar', steps: [], parts: [...Array.from({ length: 8 }, () => ({ label: '6', size: 6, tone: 'base' as const })), { label: '2', size: 6, tone: 'win' }] }, step: 1, line: 'Esses 2 também precisam de banco. Mais um.' },
              ] },
            },
          ],
          fact: 'Garfo era raro: comia-se com faca, colher e com as mãos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'carne',
            ask: 'Não havia geladeira. Como eles guardavam a carne por meses?',
            right: { text: 'Com muito sal, ou defumada' },
            wrong: [
              { text: 'Num baú bem fechado', trap: 'Fechada, a carne apodrece igual. O segredo é tirar a água dela.', show: ['caixa'] },
              { text: 'Enterrada na terra molhada', trap: 'Na terra molhada ela apodrece mais depressa.', show: ['gota'] },
            ],
            teach: { art: ['carne', '≠', 'gota'], text: 'O sal e a fumaça tiram a água da carne. Sem água, ela não apodrece.', hint: 'O que faz a comida estragar? Como tirar isso da carne?' },
          }],
          fact: 'Castelos e casas eram iluminados com velas e tochas.',
        },
        { ask: 'volta', fact: 'Livros eram copiados à mão, letra por letra. Um só podia levar meses.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_like', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The knight ___ bread.', pt: 'O cavaleiro gosta de pão.', right: 'likes',
              wrong: [
                { text: 'like', trap: 'Com "he" (o cavaleiro), o verbo ganha "s".' },
                { text: 'liking', trap: 'O "ing" é para o que está acontecendo agora. Gostar, o inglês diz sem ele.' },
              ],
              rule: { rows: [['I', 'like'], ['he', 'likes']], hit: 1 },
              why: 'Com "he", o verbo ganha "s": likes.',
            },
            {
              k: 'lacuna', skill: 'ing_many', d: 2, ask: 'Complete a placa em inglês.',
              text: 'How ___ people are at the table?', pt: 'Quantas pessoas há na mesa?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como sopa. Gente se conta.' },
                { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quantas".' },
              ],
              rule: { rows: [['1, 2, 3 people', 'many'], ['soup, time', 'much']], hit: 0 },
              why: 'Pessoas dá para contar: "many".',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ knights eat potatoes? No, they don\'t.', pt: 'Os cavaleiros comem batata? Não, não comem.', right: 'Do',
              wrong: [
                { text: 'Does', trap: '"Does" é para um só. Knights são vários: "do".' },
                { text: 'Are', trap: '"Are" pede "-ing" ou um jeito de ser. A resposta diz "they don\'t".' },
              ],
              rule: { rows: [['I · you · we · they', 'do'], ['he · she · it', 'does']], hit: 0 },
              why: 'Vários cavaleiros: "do".',
            },
          ],
          fact: 'Os nobres usavam temperos que vinham de muito longe, como a pimenta.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'elmo',
            ask: '"Cavaleiro" vem de "cavalo". O que isso mostra?',
            right: { text: 'Ele lutava montado a cavalo' },
            wrong: [
              { text: 'Ele vendia cavalos', trap: 'Não era comerciante. O nome fala de como ele lutava.', show: ['elmo'] },
              { text: 'Ele corria como cavalo', trap: 'Ninguém corre como cavalo. Ele ia em cima de um.', show: ['tag-carroca'] },
            ],
            teach: { art: ['elmo'], text: 'Cavaleiro é quem anda a cavalo: era o soldado montado.', hint: 'Como ele chegava rápido à batalha?' },
          }],
          fact: 'A pimenta era tão cara que chegou a ser usada como dinheiro.',
        },
        { ask: 'sonda', fact: 'Este cavaleiro nunca viu batata, tomate nem chocolate.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Este cavaleiro come pão', art: 'trigo', when: 'há uns 800 anos' },
              { text: 'Os navios chegam à América', art: 'caravela', when: 'em 1492' },
              { text: 'O milho chega à Europa', art: 'milho', when: 'pouco depois' },
            ],
            spans: ['quase 300 anos', 'poucos anos'],
            why: 'O cavaleiro viveu bem antes. Só depois dos navios o milho atravessou o mar.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse levar uma comida de hoje para o cavaleiro provar, qual levaria? Por quê?',
        title: 'Um prato para o cavaleiro',
        lesson: 'Na mesa do cavaleiro havia pão, carne salgada e sopa, comidos quase sem garfo. Milho, batata e tomate só chegaram à Europa depois de 1492, vindos da América.',
      },
    },
  ],
};
