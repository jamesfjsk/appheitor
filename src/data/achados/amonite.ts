import type { Find } from './types';

/**
 * Fatos conferidos: amonites, moluscos cefalópodes (parentes de polvos e lulas) que viveram de ~400 a 66 milhões de anos
 * atrás; concha em câmaras, o animal na última e as outras com gás para boiar; na Idade Média eram tidas como "pedras de
 * cobra"; fósseis marinhos no alto do Himalaia e do Everest (calcário da Formação Qomolangma); o mar cobre ~71% da Terra; a
 * Fossa das Marianas (~11 km) é mais funda que o Everest é alto (~8,8 km); fossilização por troca de minerais.
 */
export const AMONITE: Find = {
  id: 'amonite',
  place: 'sitio',
  name: 'Amonite',
  reveal: 'É uma amonite, um bicho do mar do tempo dos dinossauros. Ela estava no alto de uma montanha.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Concha', art: 'tag-caracol' },
      { text: 'Cobra', art: 'tag-cobra' },
      { text: 'Roda', art: 'tag-roda' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [150, 330, 48], [65, 75, 90], [650, 320, 90], [450, 100, 140], [230, 180, 140],
    [430, 240, 120], [300, 420, 140], [600, 440, 110], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'montanha',
        ask: 'É uma concha de bicho do mar! Mas ela estava no alto de uma montanha. Como?',
        right: { text: 'Ali já foi fundo do mar', art: 'mar-fundo' },
        wrong: [
          { text: 'Uma ave levou', trap: 'Ave não carrega pedra tão pesada. E ali há milhares de conchas.' },
          { text: 'Uma onda gigante jogou', trap: 'Nenhuma onda sobe uma montanha. E as conchas estão dentro da pedra.' },
        ],
        teach: { art: ['mar-fundo', '→', 'montanha'], text: 'O chão do mar foi empurrado para cima, bem devagar, durante milhões de anos.', hint: 'O chão anda devagar, sabia? O que havia ali muito antes da montanha?' },
      }],
      fact: 'Ela viveu há uns 150 milhões de anos, no tempo dos dinossauros.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'concha', value: 19,
          ask: 'Imagine que ela tem 9 salinhas e faz 2 novas por mês. Quantas terá em 5 meses?',
          traps: { 10: 'Faltaram as 9 que ela já tinha.', 16: 'Você somou tudo. São 2 salinhas em cada um dos 5 meses.', 11: 'Isso é um mês só.', 55: 'Você somou 9 com 2 primeiro. As 9 ela já tinha.' },
          show: { k: 'pulos', stops: ['9', '11', '13', '15', '17', '19'], jumps: ['+2', '+2', '+2', '+2', '+2'], lines: ['Ela começa com 9. Cada pulo é um mês: conte de 2 em 2.'] },
        },
        {
          k: 'rodas', skill: 'mat_sobra', d: 3, art: 'concha', value: 4,
          ask: 'Achamos 40 conchas. Cada caixa leva 6. Enchemos 6 caixas. Quantas ficaram fora?',
          traps: { 36: '36 couberam nas caixas. A pergunta é quantas ficaram fora.', 6: '6 é o que cabe em cada caixa.', 34: 'Você tirou 6 do 40. São 6 caixas, com 6 em cada.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:concha', rows: 6, cols: 6, extra: 4, extraThing: 'obj:concha' }, line: 'As 6 caixas cheias: 6 vezes 6.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:concha', rows: 6, cols: 6, extra: 4, extraThing: 'obj:concha' }, step: 1, line: 'Do que coube até o 40, quantas sobraram?' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'pedra-concha', value: 37,
          ask: 'Achamos 7 pedras com 8 conchas cada. 19 quebraram ao tirar. Quantas ficaram inteiras?',
          traps: { 56: '56 foi o que achamos. Agora tire as 19 que quebraram.', 75: 'As 19 quebraram: a conta é de tirar.', 47: 'Quase. Tire 10 e depois tire mais 9.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:concha', rows: 7, cols: 8 }, line: 'Achamos 7 vezes 8. Conte de 8 em 8.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '37', size: 37, tone: 'win' }, { label: '19', size: 19, tone: 'out' }] }, step: 1, line: 'Dessas 56, 19 quebraram.' },
          ] },
        },
      ],
      fact: 'A concha é dividida em salinhas. O bicho morava na última e enchia as outras de gás para boiar.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3, art: 'terra-azul',
        ask: 'Vista de longe, a Terra é quase toda azul. Por quê?',
        right: { text: 'A maior parte dela é mar' },
        wrong: [
          { text: 'As nuvens são azuis', trap: 'As nuvens são brancas. Elas até tapam um pouco do azul.' },
          { text: 'Tem muito gelo', art: 'gelo-rocha', trap: 'O gelo é branco, e fica quase só nas duas pontas da Terra.', show: ['gelo-rocha'] },
        ],
        teach: { art: ['terra-azul'], text: 'De cada 10 pedaços da Terra, 7 são de mar. A terra seca é bem menor.', hint: 'Olhe a bola: o que ocupa mais espaço nela?' },
      }],
      fact: 'No fundo do mar há um buraco tão fundo que a maior montanha caberia dentro, e sobraria água.',
    },
    { ask: 'volta', fact: 'Antigamente, muita gente achava que era uma cobra que virou pedra. Era só o formato.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_idade', d: 1, ask: 'Complete a placa em inglês.',
          text: 'How ___ is this shell?', pt: 'Quantos anos tem esta concha?', right: 'old',
          wrong: [
            { text: 'many', trap: '"How many" pergunta quantos. Para a idade, é "how old".' },
            { text: 'big', trap: '"How big" pergunta o tamanho. Aqui é a idade.' },
          ],
          rule: { rows: [['quantos', 'how many'], ['que tamanho', 'how big'], ['que idade', 'how old']], hit: 2 },
          why: 'Para perguntar a idade: "how old".',
        },
        {
          k: 'lacuna', skill: 'ing_contrario', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The shell is not new. It is ___.', pt: 'A concha não é nova. Ela é velha.', right: 'old',
          wrong: [
            { text: 'young', trap: '"Young" é jovem, para gente e bicho. Coisa velha é "old".' },
            { text: 'big', trap: '"Big" é grande. O contrário de novo é velho.' },
          ],
          rule: { rows: [['new', 'old'], ['big', 'small'], ['hot', 'cold']], hit: 0 },
          why: 'O contrário de "new" é "old".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'This mountain ___ under the sea.', pt: 'Esta montanha estava embaixo do mar.', right: 'was',
          wrong: [
            { text: 'is', trap: '"Is" é hoje. Hoje ela é montanha; embaixo do mar foi antes.' },
            { text: 'were', trap: '"Were" é para mais de um. A montanha é uma só.' },
          ],
          rule: { rows: [['hoje', 'is'], ['antes, um só', 'was'], ['antes, vários', 'were']], hit: 1 },
          why: 'No passado, para um só, "is" vira "was".',
        },
      ],
      fact: 'No alto do Everest, a montanha mais alta do mundo, há pedra com bichos do mar.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_escreve', d: 2,
        ask: 'Uma concha, duas conchas. E um caracol, dois…?',
        right: { text: 'Caracóis', art: 'caracol' },
        wrong: [
          { text: 'Caracols', trap: 'Em português, palavra com "ol" no fim não ganha só um s.' },
          { text: 'Caracolos', trap: 'Não se põe "os" no fim. O "l" muda de outro jeito.' },
        ],
        teach: { art: ['caracol', '+', 'caracol'], text: 'Quando termina em "ol", o plural vira "óis": lençol, lençóis.', hint: 'Pense em "lençol": um lençol, dois lençóis.' },
      }],
      fact: 'Ela era parente dos polvos e das lulas, e tinha braços em volta da boca.',
    },
    { ask: 'sonda', fact: 'A concha virou pedra: a água trouxe minerais que tomaram o lugar dela, bem devagar.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 3, ask: 'Como a concha foi parar na montanha? Ponha na ordem.',
        items: [
          { text: 'Concha no fundo do mar', art: 'mar-fundo', when: 'há 150 milhões de anos' },
          { text: 'A areia por cima vira pedra', art: 'pedra-concha', when: 'milhões de anos depois' },
          { text: 'O chão sobe e vira montanha', art: 'montanha', when: 'até hoje' },
        ],
        spans: ['milhões de anos', 'muitos milhões de anos'],
        why: 'A concha ficou presa na pedra do fundo do mar. Depois, o chão foi empurrado para cima.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Antes, achavam que estas conchas eram cobras que viraram pedra. Por que será?',
    title: 'Cobra de pedra?',
    lesson: 'A amonite era um bicho do mar que vivia numa concha enrolada, no tempo dos dinossauros. Ela é achada até no alto das montanhas, porque aquele chão já foi fundo do mar.',
  },
  // Visitas. Espiral: a concha cresce com salas cada vez maiores, e o filhote começou no centro; as linhas onduladas
  // marcam as paredes das salas; havia amonites de 1 cm a quase 2 m; ouriço-do-mar fóssil; trocar gás por água para
  // subir e descer, como o náutilo vivo e os submarinos; amonite colorida vira joia (amolite); cada tipo marca uma época
  // das rochas. Araripe (CE): peixes inteiros dentro de pedras que se abrem em duas, de uns 110 milhões de anos, numa
  // lagoa ligada ao mar; pterossauros ("lagarto com asa"); fóssil é patrimônio da União e não pode ser vendido nem sair
  // sem licença (Decreto-Lei 4.146/1942); achados ao quebrar pedra; camadas de baixo são mais velhas; amonites de uns
  // 400 a 66 milhões de anos atrás.
  visits: [
    {
      angle: 'a espiral',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: por que a concha é enrolada?',
        options: [
          { text: 'Uma onda a enrolou', art: 'mar-fundo' },
          { text: 'O bicho crescia fazendo salas maiores', art: 'concha' },
          { text: 'Alguém enrolou, como massa', art: 'barro' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'O bicho crescia! A cada sala nova, um pouco maior, a concha dava mais uma voltinha.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'concha',
            ask: 'Que outro bicho também carrega uma casa enrolada em espiral?',
            right: { text: 'O caracol', art: 'caracol' },
            wrong: [
              { text: 'O peixe', art: 'peixe', trap: 'O peixe não tem casa nas costas. Tem escamas.', show: ['peixe'] },
              { text: 'O polvo', art: 'polvo', trap: 'O polvo é parente dela, mas não tem concha nenhuma.', show: ['polvo'] },
            ],
            teach: { art: ['concha', '=', 'caracol'], text: 'O caracol também cresce enrolando a casa. Furacões e galáxias também giram em espiral.', hint: 'Qual deles carrega uma casinha nas costas?' },
          }],
          fact: 'Havia amonites do tamanho de uma moeda e outras de quase 2 metros.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'concha', value: 11,
              ask: 'Imagine que cada sala nova é 2 centímetros maior: 3, 5, 7, 9... Qual é a próxima?',
              traps: { 10: 'De 9 para 10 é só 1. Cada sala cresce 2.', 13: 'Isso pulou uma sala. A próxima vem logo depois do 9.', 18: 'Você dobrou o 9. Cada sala só cresce 2.' },
              show: { k: 'pulos', stops: ['3', '5', '7', '9', '11'], jumps: ['+2', '+2', '+2', '+2'], lines: ['Cada sala cresce 2. Dê mais um pulo depois do 9.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'concha', value: 42,
              ask: 'Imagine que a concha dá uma volta a cada 6 salinhas. Quantas salinhas em 7 voltas?',
              traps: { 13: 'Você somou 6 e 7. São 6 salinhas em cada uma das 7 voltas.', 36: 'Isso são 6 voltas. São 7.', 48: 'Isso são 8 voltas. São 7.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:concha', rows: 7, cols: 6 }, line: 'Uma fileira de 6 salinhas para cada volta. São 7 fileiras.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'concha', value: 48,
              ask: 'Imagine que cada volta da espiral tem o dobro da largura da anterior: 3, 6, 12... Qual a largura da 5ª volta?',
              traps: { 24: '24 é a 4ª volta. Falta mais uma.', 96: '96 já é a 6ª volta.', 15: 'Você somou 3 cada vez. Aqui cada volta dobra.' },
              show: { k: 'pulos', stops: ['3', '6', '12', '24', '48'], jumps: ['×2', '×2', '×2', '×2'], lines: ['Cada volta é o dobro da anterior. Conte até a 5ª.'] },
            },
          ],
          fact: 'Este outro fóssil é um ouriço-do-mar, também bicho do mar antigo.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'concha',
            ask: 'Uma garrafa cheia de ar boia; cheia de água, afunda. Para descer no mar, a amonite fazia o quê?',
            right: { text: 'Trocava gás por água nas salinhas' },
            wrong: [
              { text: 'Ficava mais leve', trap: 'Mais leve, ela subiria. Para descer, precisa pesar mais.', show: ['concha'] },
              { text: 'Jogava a concha fora', trap: 'A concha era a casa dela, presa ao corpo. Ela não largava.', show: ['concha'] },
            ],
            teach: { art: ['concha', '→', 'mar-fundo'], text: 'Mais gás, ela sobe. Mais água, ela desce. O submarino faz igual até hoje.', hint: 'Uma garrafa vazia boia. E cheia de água?' },
          }],
          fact: 'O náutilo, parente vivo da amonite, ainda faz isso hoje no mar.',
        },
        { ask: 'volta', fact: 'As linhas onduladas marcam onde ficavam as paredes das salinhas.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One shell, two ___.', pt: 'Uma concha, duas conchas.', right: 'shells',
              wrong: [
                { text: 'shell', trap: '"Shell" é uma só. Para duas, ganha "s".' },
                { text: 'shelles', trap: 'Basta pôr um "s" no fim de "shell".' },
              ],
              rule: { rows: [['uma', 'shell'], ['mais de uma', 'shells']], hit: 1 },
              why: 'Mais de uma: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The fossil is ___ the rock.', pt: 'O fóssil está dentro da pedra.', right: 'in',
              wrong: [
                { text: 'on', trap: '"On" é em cima, encostado. O fóssil está lá dentro.' },
                { text: 'under', trap: '"Under" é embaixo. O fóssil está dentro da pedra.' },
              ],
              rule: { rows: [['dentro', 'in'], ['em cima', 'on'], ['embaixo', 'under']], hit: 0 },
              why: 'Dentro é "in".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The nautilus ___ in the sea today.', pt: 'O náutilo vive no mar hoje.', right: 'lives',
              wrong: [
                { text: 'live', trap: 'Com um bicho só ("it"), o verbo de sempre ganha "s".' },
                { text: 'living', trap: '"Living" pede "is" antes. Aqui é o de sempre.' },
              ],
              rule: { rows: [['I · you · we · they', 'live'], ['he · she · it', 'lives']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": lives.',
            },
          ],
          fact: 'O centro da espiral foi a primeira casa: o bicho começou ali, bem pequeno.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 2, art: 'concha',
            ask: 'As amonites ___ no mar.',
            right: { text: 'viviam' },
            wrong: [
              { text: 'vivia', trap: '"Vivia" é para uma só: a amonite vivia.' },
              { text: 'viviãm', trap: 'Essa palavra não existe. O som parece, mas não se escreve assim.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['a amonite', 'vivia'], ['as amonites', 'viviam']], hit: 1 },
            teach: { art: [], text: 'As amonites são muitas: elas "viviam".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Algumas amonites ficaram coloridas como arco-íris e viram joia.',
        },
        { ask: 'sonda', fact: 'Cada tipo de amonite viveu numa época. Por isso elas ajudam a saber a idade das pedras.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'concha',
            ask: 'Qual destes NÃO tem forma de espiral?',
            right: { text: 'A estrela', art: 'estrela-nova' },
            wrong: [
              { text: 'O caracol', art: 'caracol', trap: 'A casa do caracol é uma espiral, igual à da amonite.', show: ['caracol'] },
              { text: 'A amonite', art: 'concha', trap: 'A amonite é a espiral mais famosa dos fósseis.', show: ['concha'] },
            ],
            teach: { art: ['caracol', '=', 'concha', '≠', 'estrela-nova'], text: 'Caracol e amonite enrolam a casa em espiral. A estrela tem pontas.', hint: 'Qual deles tem pontas em vez de voltas?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Onde mais você já viu uma espiral? Conte como ela era.',
        title: 'Espirais por aí',
        lesson: 'A amonite crescia fazendo salas novas, cada vez maiores, e a concha virava uma espiral. Com gás ou água nas salas, ela subia e descia no mar, como um submarino.',
      },
    },
    {
      angle: 'os fósseis do Brasil',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o que se acha dentro das pedras da Chapada do Araripe, no Ceará?',
        options: [
          { text: 'Ovos de dinossauro', art: 'ovos' },
          { text: 'Peixes inteiros', art: 'peixe' },
          { text: 'Ouro', art: 'anel-ouro' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Peixes inteiros! Há uns 110 milhões de anos, ali havia uma lagoa perto do mar, e os peixes viraram pedra.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'peixe',
            ask: 'Para virar fóssil inteiro, o peixe precisou ser coberto logo pela lama. Por quê?',
            right: { text: 'Assim nada comia nem desmanchava' },
            wrong: [
              { text: 'A lama esquentava ele', trap: 'Não é o calor. A lama protegia o peixe de quem chegasse.', show: ['barro'] },
              { text: 'A lama dava cor', art: 'pincel-tinta', trap: 'A cor não importa. O importante era ninguém mexer nele.', show: ['pincel-tinta'] },
            ],
            teach: { art: ['peixe', '+', 'barro', '→', 'pedra'], text: 'Quando o peixe era coberto depressa pela lama, ninguém o comia. Com o tempo, a lama virou pedra com ele dentro.', hint: 'Um peixe largado na praia dura muito? Quem chega primeiro?' },
          }],
          fact: 'No Araripe também acharam pterossauros, répteis voadores do tempo dos dinossauros.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'peixe', value: 24,
              ask: 'Imagine 6 pedras, cada uma com 4 peixes fósseis. Quantos peixes?',
              traps: { 10: 'Você somou 6 e 4. São 4 peixes em cada uma das 6 pedras.', 20: 'Isso são 5 pedras. São 6.', 28: 'Isso são 7 pedras. São 6.' },
              show: { k: 'pulos', stops: ['0', '4', '8', '12', '16', '20', '24'], jumps: ['+4', '+4', '+4', '+4', '+4', '+4'], lines: ['Cada pulo é uma pedra com 4 peixes. Dê seis pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 3, art: 'peixe', value: 9,
              ask: 'Imagine 63 fósseis repartidos igual em 7 gavetas do museu. Quantos em cada gaveta?',
              traps: { 56: 'Você tirou 7 de 63. É repartir em 7 partes iguais.', 70: 'Somar faz crescer. Aqui os fósseis são repartidos.', 7: '7 são as gavetas. A pergunta é quantos em cada uma.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:peixe', rows: 7, cols: 9, mark: 1 }, line: 'Uma fileira para cada gaveta. Reparta os 63.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:peixe', rows: 7, cols: 9, mark: 1 }, step: 1, line: 'Conte os fósseis de uma gaveta só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_porcento', d: 4, art: 'pedra', value: 12,
              ask: 'Imagine 80 pedras abertas. Só 15% tinham peixe dentro. Quantas tinham peixe?',
              traps: { 15: '15 é a porcentagem, não as pedras.', 68: '68 são as pedras sem peixe.', 8: '8 é só 10%. Faltam os outros 5%.', 4: '4 é só 5%. Faltam os outros 10%.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '10%', size: 8, tone: 'win' }, { label: '5%', size: 4, tone: 'win' }] }, line: '10% de 80 é 8. 5% é a metade disso: 4.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '10%', size: 8, tone: 'win' }, { label: '5%', size: 4, tone: 'win' }] }, step: 1, line: '15% é 10% mais 5%. Junte os dois.' },
              ] },
            },
          ],
          fact: 'Fósseis do Araripe estão em museus do mundo inteiro.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'pedra-concha',
            ask: 'No Brasil, é proibido vender fóssil ou levar para fora sem licença. Por quê?',
            right: { text: 'Eles contam a história do nosso chão' },
            wrong: [
              { text: 'Porque são de ouro', art: 'anel-ouro', trap: 'Fóssil é pedra, não ouro. O valor dele é outro.', show: ['anel-ouro'] },
              { text: 'Porque são perigosos', trap: 'Fóssil não faz mal a ninguém. O cuidado é para não perder a história.', show: ['pedra-concha'] },
            ],
            teach: { art: ['pedra-concha', '→', 'olho'], text: 'Fóssil é como um livro de pedra: se for embora, a história daqui vai junto.', hint: 'Se alguém levasse a última página do seu livro favorito, o que você perderia?' },
          }],
          fact: 'No Brasil, fóssil é de todos: ninguém pode vender.',
        },
        { ask: 'volta', fact: 'Muitos fósseis aparecem por acaso, quando se quebra pedra para construir.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ a fish in this stone.', pt: 'Há um peixe nesta pedra.', right: 'is',
              wrong: [
                { text: 'are', trap: '"There are" é para vários. Aqui é um peixe só.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 0 },
              why: 'Um peixe só: "there is".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The fish ___ in a lagoon long ago.', pt: 'O peixe vivia numa lagoa há muito tempo.', right: 'lived',
              wrong: [
                { text: 'live', trap: '"Live" é hoje, é sempre. Isso foi há muito tempo.' },
                { text: 'lives', trap: '"Lives" é de agora. O peixe virou pedra faz tempo.' },
              ],
              rule: { rows: [['hoje', 'lives'], ['há muito tempo', 'lived']], hit: 1 },
              why: 'Já passou: "live" ganha "d".',
            },
            {
              k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
              text: 'How ___ fish are in the stone?', pt: 'Quantos peixes há na pedra?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como lama. Peixe se conta.' },
                { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quantos".' },
              ],
              rule: { rows: [['1, 2, 3 fish', 'many'], ['mud, time', 'much']], hit: 0 },
              why: 'Peixe dá para contar: "many".',
            },
          ],
          fact: 'A pedra se abre em duas metades, e o peixe aparece dos dois lados.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_escreve', d: 3,
            ask: 'Um fóssil, dois…?',
            right: { text: 'Fósseis', art: 'pedra-concha' },
            wrong: [
              { text: 'Fóssils', trap: 'Em português não se põe só um "s" depois do "l".' },
              { text: 'Fosséis', trap: 'A parte forte da palavra continua no "fó": fósseis.' },
            ],
            teach: { art: ['pedra-concha', '+', 'pedra-concha'], text: 'Fóssil vira "fósseis", como réptil vira "répteis".', hint: 'Pense em "réptil": um réptil, dois…' },
          }],
          fact: 'Pterossauro quer dizer "lagarto com asa".',
        },
        { ask: 'sonda', fact: 'Cada camada de pedra é uma página do tempo: as de baixo são as mais velhas.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 3, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Surgem as amonites', art: 'concha', when: 'há uns 400 milhões de anos' },
              { text: 'Os peixes do Araripe', art: 'peixe', when: 'há uns 110 milhões de anos' },
              { text: 'As amonites somem', art: 'cometa', when: 'há 66 milhões de anos' },
            ],
            spans: ['uns 290 milhões de anos', 'uns 44 milhões de anos'],
            why: 'As amonites viveram muito tempo. Os peixes do Araripe são do meio desse tempo, e depois a pedra do espaço acabou com elas.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você achasse um fóssil no quintal, o que faria com ele? Por quê?',
        title: 'Um fóssil no quintal',
        lesson: 'Na Chapada do Araripe, no Ceará, acham-se peixes fósseis inteiros dentro de pedras, de uns 110 milhões de anos. No Brasil, fóssil é patrimônio de todos e não pode ser vendido: ele conta a história do nosso chão.',
      },
    },
  ],
};
