import type { Find } from './types';

/**
 * Fatos conferidos (Eremotherium laurillardi): uns 6 m, 3 a 5 toneladas, em pé chegava a uns 4 m, dente chato, comia planta,
 * sumiu há uns 11 mil anos; ossinhos furados por gente em Santa Elina (MT), 25 a 27 mil anos (Pansani et al. 2023);
 * mão com 27 ossos e pé com 26; braço de criança sara em umas 6 semanas.
 */
export const PREGUICA: Find = {
  id: 'preguica',
  place: 'sitio',
  name: 'Preguiça-gigante',
  reveal: 'Ela pesava quase como um elefante. A preguiça de hoje, que mora na árvore, é a prima pequena.',
  mystery: {
    ask: 'O que é esta ponta?',
    options: [
      { text: 'Garra', art: 'tag-garra' },
      { text: 'Presa', art: 'tag-presa' },
      { text: 'Raiz', art: 'tag-raiz' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [85, 325, 58], [60, 300, 116], [270, 160, 122], [160, 220, 118], [430, 170, 140],
    [110, 90, 130], [240, 430, 130], [610, 420, 140], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'garra-gigante',
        ask: 'É uma garra enorme! Mas os dentes deste bicho são chatos. Para que servia a garra?',
        right: { text: 'Puxar galhos', art: 'galho' },
        wrong: [
          { text: 'Caçar', art: 'carne', trap: 'Quem caça tem dente pontudo. O dele é chato, de amassar folha.', show: ['dente-chato', '≠', 'dente'] },
          { text: 'Subir em árvore', trap: 'Ele pesava quase como um elefante. Nenhum galho aguenta.', show: ['garra-gigante'] },
        ],
        teach: { art: ['garra-gigante', '→', 'galho'], text: 'A garra é um gancho: puxava o galho até a boca.', hint: 'Ele comia folhas, e as melhores ficavam lá no alto. A garra é curva como um gancho.' },
      }],
      fact: 'Ele ficava em pé, apoiado no rabo, e alcançava uns 4 metros de altura.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_metade', d: 1, art: 'mao-osso', value: 54,
          ask: 'Cada mão sua tem 27 ossos. Quantos ossos há nas duas mãos?',
          traps: { 44: 'Quase. 7 mais 7 dá 14: vai 1 para a dezena.', 29: 'São duas mãos inteiras, e não 27 mais 2.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '27', size: 27, tone: 'base' }, { label: '27', size: 27, tone: 'base' }] }, line: 'Uma mão tem 27 ossos.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '27', size: 27, tone: 'base' }, { label: '27', size: 27, tone: 'base' }] }, step: 1, line: 'A outra tem mais 27. Junte as duas.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 3, art: 'mao-osso', value: 80,
          ask: 'Cada mão sua tem 27 ossos, e cada pé tem 26. Quantos há em duas mãos e um pé?',
          traps: { 53: 'Isso é uma mão e um pé. Falta a outra mão.', 79: 'Isso é uma mão e dois pés. Leia de novo.', 54: 'Isso são as duas mãos. Falta o pé.', 70: 'Quase. 7 + 7 + 6 dá 20: sobem 2 dezenas, e não uma.', 60: 'Faltou subir as dezenas: 7 + 7 + 6 dá 20.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '27', size: 27, tone: 'base' }, { label: '27', size: 27, tone: 'base' }, { label: '26', size: 26, tone: 'base' }] }, line: 'Comece por uma mão: 27.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '27', size: 27, tone: 'base' }, { label: '27', size: 27, tone: 'base' }, { label: '26', size: 26, tone: 'base' }] }, step: 1, line: 'Junte a outra mão e depois o pé.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'mao-osso', value: 28,
          ask: 'Cada dedo da mão tem 3 ossos, só o polegar tem 2. Quantos há nos dedos das duas mãos?',
          traps: { 14: 'Isso é uma mão só. São duas.', 30: 'Você contou 3 no polegar também. Ele só tem 2.', 15: 'O polegar só tem 2, e são duas mãos.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '4 × 3', size: 12, tone: 'base' }, { label: '2', size: 2, tone: 'base' }] }, step: 1, line: 'Numa mão: 4 dedos com 3 ossos, e o polegar com 2.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '1ª mão', size: 1, tone: 'base' }, { label: '2ª mão', size: 1, tone: 'base' }] }, step: 1, line: 'Agora junte as duas mãos.' },
          ] },
        },
      ],
      fact: 'Ele também tinha ombro, cotovelo e punho, com ossos parecidos com os seus.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'osso-quebrado',
        ask: 'Quando um osso quebra, ele cola sozinho. O dele fazia isso, e o seu também. Por quê?',
        right: { text: 'O osso é vivo' },
        wrong: [
          { text: 'O osso tem cola dentro', art: 'cola', trap: 'Cola só gruda. Olhe bem: no lugar da quebra nasceu um pedaço novo.', show: ['cola', '≠', 'osso-colado'] },
          { text: 'O osso vira pedra', art: 'pedra', trap: 'Isso só acontece muito tempo depois de o bicho morrer.', show: ['pedra'] },
        ],
        teach: { art: ['osso-quebrado', '→', 'osso-colado'], text: 'Ele mesmo faz osso novo no lugar da quebra, do jeito que a pele fecha um corte.', hint: 'Veja o calombo: ali nasceu osso novo. Pedra faz isso? E a sua pele, quando corta?' },
      }],
      fact: 'Um braço de criança quebrado costuma sarar em umas seis semanas.',
    },
    { ask: 'volta', fact: 'Estas costelas enormes guardavam uma barriga cheia de folhas.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
          text: 'It has three big ___.', pt: 'Ele tem três garras grandes.', right: 'claws',
          wrong: [
            { text: 'claw', trap: '"Claw" é uma garra só. Aqui são três.' },
            { text: 'clawes', trap: 'Quase! Em "claw" o plural é só um "s" no fim.' },
          ],
          rule: { rows: [['1', 'claw'], ['2, 3, 4…', 'claws']], hit: 1 },
          why: 'Mais de uma: põe "s" no fim.',
        },
        {
          k: 'lacuna', skill: 'ing_wh', d: 2, ask: 'Complete a placa em inglês.',
          text: '___ did it live? In Brazil.', pt: 'Onde ele vivia? No Brasil.', right: 'Where',
          wrong: [
            { text: 'When', trap: '"When" pergunta o tempo. A resposta aqui é um lugar.' },
            { text: 'Who', trap: '"Who" pergunta quem. A resposta aqui é um lugar.' },
          ],
          rule: { rows: [['pessoa', 'Who'], ['lugar', 'Where'], ['tempo', 'When']], hit: 1 },
          why: 'Para perguntar o lugar, "where".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'It did not ___ meat.', pt: 'Ele não comia carne.', right: 'eat',
          wrong: [
            { text: 'ate', trap: 'O "did" já mostra o passado. O verbo não precisa mudar de novo.' },
            { text: 'eats', trap: '"Eats" é hoje. E depois de "did not" o verbo vem puro.' },
          ],
          rule: { rows: [['it', 'ate'], ['it did not', 'eat']], hit: 1 },
          why: 'Depois de "did not" o verbo vem puro.',
        },
      ],
      fact: 'Ele viveu em quase todo o Brasil.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'colar',
        ask: 'Em Mato Grosso acharam ossinhos furados de um parente dele. O que isso mostra?',
        right: { text: 'Já havia gente naquele tempo' },
        wrong: [
          { text: 'O bicho usava colar', trap: 'Bicho não fura osso nem passa cordão. Quem faz isso?', show: ['colar'] },
          { text: 'Um rato roeu o osso', trap: 'Dente de rato deixa risco torto. Estes furos são redondos, feitos com ferramenta.', show: ['osso-mordido', '≠', 'colar'] },
        ],
        teach: { art: ['colar'], text: 'Alguém furou os ossinhos para usar como enfeite.', hint: 'Um furo redondo e lisinho, com lugar para um cordão. Quem faz uma coisa assim?' },
      }],
      fact: 'Os cientistas calculam que isso foi há uns 25 mil anos.',
    },
    { ask: 'sonda', fact: 'Do focinho ao rabo, 6 metros: um carro e meio.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 3, ask: 'O que veio primeiro? Ponha na ordem.',
        items: [
          { text: 'O T. rex', art: 'sombra-dino', when: '66 milhões de anos atrás' },
          { text: 'O nosso bicho', art: 'sombra-preguica', when: 'até uns 11 mil anos atrás' },
          { text: 'As pirâmides', art: 'piramide', when: 'uns 4.500 anos atrás' },
        ],
        spans: ['mais de 65 milhões de anos', 'uns 6 mil anos'],
        why: 'O T. rex sumiu muito antes. Já este bicho chegou a conhecer gente.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Ela sumiu para sempre. Vale a pena gastar dinheiro para salvar os bichos de hoje? Por quê?',
    sides: ['Vale a pena, porque ', 'Não vale a pena, porque '],
    title: 'Salvar os bichos de hoje',
    lesson: 'A preguiça-gigante viveu no Brasil, comia folhas, media 6 metros e sumiu há uns 11 mil anos, depois de conviver com gente. Hoje outros bichos correm o risco de sumir. Cuidar deles custa dinheiro, e o dinheiro também faz falta para outras coisas.',
  },
  // Visitas. Fatos conferidos: preguiças, tatus e tamanduás formam os Xenarthra ("juntas estranhas", encaixes a mais
  // nas costas), nascidos na América do Sul; dentes sem esmalte que crescem a vida toda; a preguiça de hoje fica verde
  // com algas no pelo, desce uma vez por semana para fazer cocô, nada bem, digere a folha em dias ou semanas e anda
  // uns 4 m por minuto no chão; a de três dedos tem 3 garras na mão, a de dois dedos tem 2; com a ponte do Panamá,
  // preguiças gigantes subiram até os EUA. Fim: clima e caça (ainda em discussão); sumiram junto o dente-de-sabre e o
  // mastodonte daqui; ossos em cavernas de Lagoa Santa (Lund, 1835-1844) e em tanques do Nordeste; cocô seco com
  // folhas numa caverna dos EUA (Gypsum Cave); pisava com a beirada do pé; preguiças de hoje ameaçadas pelo desmate.
  visits: [
    {
      angle: 'a família da preguiça',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: qual destes bichos de hoje é parente dele?',
        options: [
          { text: 'O tatu', art: 'tag-tatu' },
          { text: 'A tartaruga', art: 'tag-tartaruga' },
          { text: 'A cobra', art: 'tag-cobra' },
        ],
        right: 0,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'O tatu! Preguiças, tatus e tamanduás são da mesma família, que nasceu aqui na América do Sul.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'garra-gigante',
            ask: 'A preguiça de hoje vive pendurada na árvore. O que ela usa para se segurar?',
            right: { text: 'Garras curvas, como ganchos' },
            wrong: [
              { text: 'Ventosas nos pés', trap: 'Ventosa é coisa de polvo. Olhe a ponta curva desta garra.', show: ['garra-gigante'] },
              { text: 'O rabo enrolado', trap: 'Quem se pendura pelo rabo é o macaco. O rabo da preguiça é curtinho, ou nem existe.', show: ['galho'] },
            ],
            teach: { art: ['garra-gigante', '→', 'galho'], text: 'A garra curva vira um gancho no galho. Ela fica pendurada quase sem força.', hint: 'Olhe a garra deste fóssil. Ela tem forma de quê?' },
          }],
          fact: 'O tamanduá, primo dela, também tem garras grandes. Usa para abrir cupinzeiro.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'sombra-preguica', value: 20,
              ask: 'No chão, a preguiça de hoje anda uns 4 metros por minuto. Quantos metros em 5 minutos?',
              traps: { 9: 'Você somou 4 e 5. São 4 metros em cada um dos 5 minutos.', 16: 'Isso são 4 minutos. Foram 5.', 5: '5 são os minutos. A pergunta é quantos metros.' },
              show: { k: 'pulos', stops: ['0', '4', '8', '12', '16', '20'], jumps: ['+4', '+4', '+4', '+4', '+4'], lines: ['Cada pulo é um minuto de 4 metros. Dê cinco pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'folha', value: 8,
              ask: 'Imagine 48 folhas repartidas igual entre 6 preguiças. Quantas folhas cada uma ganha?',
              traps: { 42: 'Você tirou 6 de 48. É repartir em 6 partes iguais.', 54: 'Somar faz crescer. Aqui as folhas são repartidas.', 6: '6 são as preguiças. A pergunta é quantas folhas cada uma ganha.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:folha', rows: 6, cols: 8, mark: 1 }, line: 'Uma fileira para cada preguiça. Dê uma folha de cada vez.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:folha', rows: 6, cols: 8, mark: 1 }, step: 1, line: 'Conte as folhas de uma preguiça só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'garra-gigante', value: 36,
              ask: 'A preguiça de três dedos tem 3 garras em cada mão; a de dois dedos, 2. Quantas garras de mão têm 4 preguiças de três dedos e 3 de dois dedos?',
              traps: { 18: 'Você contou uma mão só de cada. Cada preguiça tem duas mãos.', 42: 'Você contou 3 garras em todas. A de dois dedos tem 2.', 28: 'Você contou 2 garras em todas. A de três dedos tem 3.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }] }, line: 'Cada uma de três dedos: 2 mãos de 3 garras, seis. Quatro delas: 24.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '24', size: 24, tone: 'base' }, { label: '4', size: 4, tone: 'win' }, { label: '4', size: 4, tone: 'win' }, { label: '4', size: 4, tone: 'win' }] }, step: 1, line: 'Cada uma de dois dedos: 2 mãos de 2, quatro. Três delas: 12. Junte tudo.' },
              ] },
            },
          ],
          fact: 'O nome do grupo quer dizer "juntas estranhas": as costas deles têm encaixes a mais.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sombra-preguica',
            ask: 'A preguiça de hoje às vezes fica esverdeada. Por quê?',
            right: { text: 'Crescem algas no pelo' },
            wrong: [
              { text: 'Ela come muita folha', art: 'folha', trap: 'Você também não fica verde comendo alface. A cor está no pelo, do lado de fora.', show: ['folha'] },
              { text: 'Ela se pinta de verde', art: 'pincel-tinta', trap: 'Bicho não tem tinta. É uma coisa que cresce sozinha no pelo.', show: ['pincel-tinta'] },
            ],
            teach: { art: ['gota', '+', 'sol', '→', 'muda'], text: 'O pelo fica úmido e parado. Algas minúsculas crescem nele e deixam a preguiça verde.', hint: 'Ela quase não se mexe e vive na mata molhada. O que nasce em coisa úmida e parada?' },
          }],
          fact: 'O braço dele era muito forte, feito para puxar galhos.',
        },
        { ask: 'volta', fact: 'A preguiça de hoje leva dias, às vezes semanas, para digerir uma folha.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The sloth ___ very slow.', pt: 'A preguiça é muito lenta.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de uma. Aqui é uma preguiça só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['the sloth', 'is'], ['the sloths', 'are']], hit: 1 },
              why: 'Uma só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'A sloth can ___ very well.', pt: 'A preguiça consegue nadar muito bem.', right: 'swim',
              wrong: [
                { text: 'swims', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'swimming', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['it', 'swims'], ['it can', 'swim']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The sloth ___ down once a week.', pt: 'A preguiça desce uma vez por semana.', right: 'comes',
              wrong: [
                { text: 'come', trap: 'Com uma preguiça só ("it"), o verbo de sempre ganha "s".' },
                { text: 'coming', trap: '"Coming" é agora, com "is" antes. Aqui é toda semana.' },
              ],
              rule: { rows: [['I · you · we · they', 'come'], ['he · she · it', 'comes']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": comes.',
            },
          ],
          fact: 'O dente dele não tinha esmalte e crescia a vida toda, como o do tatu.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_ideia', d: 3, art: 'sombra-preguica',
            ask: 'A preguiça anda devagar, não faz barulho e fica esverdeada. Qual ideia junta tudo isso?',
            right: { text: 'Não ser vista' },
            wrong: [
              { text: 'Ter preguiça de tudo', trap: 'O nome engana. Devagar e quieta, ela some no meio das folhas.', show: ['folha'] },
              { text: 'Ficar quentinha', art: 'sol', trap: 'Nada disso esquenta. Tudo isso ajuda a sumir no verde.', show: ['sol'] },
            ],
            teach: { art: ['olho', '≠', 'sombra-preguica'], text: 'Devagar, quieta e verde: o gavião olha e não vê.', hint: 'Quem caça a preguiça olha de cima. O que ela precisa fazer para escapar?' },
          }],
          fact: 'A preguiça de hoje desce da árvore uma vez por semana, só para fazer cocô.',
        },
        { ask: 'sonda', fact: 'Ela nada bem: cruza rios dando braçadas.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 3, art: 'mapa-americas',
            ask: 'A família da preguiça nasceu na América do Sul. Quando ela se ligou por terra à América do Norte, o que houve?',
            right: { text: 'Preguiças subiram para o norte' },
            wrong: [
              { text: 'Elas ficaram presas aqui', trap: 'Com o caminho de terra aberto, nada as prendia. Foram longe.', show: ['mapa-americas'] },
              { text: 'Cruzaram o mar nadando', trap: 'Não precisava: o caminho era de terra.', show: ['mar-fundo'] },
            ],
            teach: { art: ['mapa-americas'], text: 'Quando a ponte de terra se fechou, uns bichos subiram e outros desceram. Preguiças gigantes chegaram até os Estados Unidos.', hint: 'Um caminho de terra novo liga as duas Américas. O que um bicho faz com um caminho novo?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Ela é parente do tatu e do tamanduá, mesmo sendo bem diferente deles. Em que você se parece com alguém da sua família?',
        title: 'Parecidos e diferentes',
        lesson: 'Preguiças, tatus e tamanduás são de um grupo só, nascido na América do Sul: garras fortes e encaixes a mais nas costas. A preguiça de hoje é lenta, quieta e verde para não ser vista.',
      },
    },
    {
      angle: 'por que ela sumiu',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: por que a preguiça-gigante sumiu?',
        options: [
          { text: 'Caiu um asteroide', art: 'cometa' },
          { text: 'O clima mudou e a caça aumentou', art: 'fogueira' },
          { text: 'Ela ainda vive escondida', art: 'sombra-preguica' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Os cientistas acham que foram as duas coisas juntas: o clima mudou, e a caça aumentou.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sombra-preguica',
            ask: 'Bicho grande tem poucos filhotes e cresce devagar. Se muitos são caçados, o que acontece?',
            right: { text: 'Não nascem filhotes a tempo' },
            wrong: [
              { text: 'Eles crescem mais rápido', trap: 'O bicho não cresce mais depressa por estar em perigo.', show: ['sombra-preguica'] },
              { text: 'Nada muda: eram muitos', trap: 'Se somem mais do que nascem, até um grupo grande acaba.', show: ['fogueira', '→', 'sombra-preguica'] },
            ],
            teach: { art: ['fogueira', '→', 'sombra-preguica'], text: 'Se morrem mais do que nascem, a família vai encolhendo até sumir.', hint: 'Se a cada ano somem 3 e nasce só 1, o grupo fica maior ou menor?' },
          }],
          fact: 'Na mesma época sumiram o tigre-dente-de-sabre e o mastodonte daqui.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'sombra-preguica', value: 14,
              ask: 'Imagine um grupo de 20 preguiças-gigantes. Caçaram 6. Quantas ficaram?',
              traps: { 26: 'Você somou. Caçar tira bicho do grupo.', 6: '6 são as caçadas. A pergunta é das que ficaram.', 16: 'Isso é tirar 4. Foram 6.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'out' }, { label: '14', size: 14, tone: 'win' }] }, line: 'Das 20, tire as 6 caçadas.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 3, art: 'sombra-preguica', value: 15,
              ask: 'Imagine um grupo de 30. Todo ano somem 4 e nasce 1. Quantas ficam depois de 5 anos?',
              traps: { 10: 'Faltaram os filhotes: nasce 1 por ano.', 25: 'Você tirou só 1 por ano. Somem 4 e nasce 1.', 18: 'Isso são 4 anos. Foram 5.' },
              show: { k: 'pulos', stops: ['30', '27', '24', '21', '18', '15'], jumps: ['−3', '−3', '−3', '−3', '−3'], lines: ['Somem 4 e nasce 1: o grupo cai 3 por ano. Dê cinco pulos para trás.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'sombra-preguica', value: 27,
              ask: 'Imagine 48 preguiças. Todo ano, o grupo perde um quarto do que tem. Quantas sobram depois de 2 anos?',
              traps: { 36: 'Isso é depois de um ano. Foram 2.', 24: 'Você tirou a metade. É um quarto por ano, do que sobrou.', 12: '12 é só o primeiro quarto que sumiu.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'out' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }] }, line: 'Primeiro ano: 48 em 4 partes, some uma. Ficam 36.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '9', size: 9, tone: 'out' }, { label: '9', size: 9, tone: 'win' }, { label: '9', size: 9, tone: 'win' }, { label: '9', size: 9, tone: 'win' }] }, step: 1, line: 'Segundo ano: 36 em 4 partes, some uma. Ficam 27.' },
              ] },
            },
          ],
          fact: 'Ossos dele já apareceram em cavernas de Minas Gerais e em poças de pedra do Nordeste.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'gota',
            ask: 'No sertão, acharam muitos ossos no fundo de poças de pedra cheias de terra. Por que ali?',
            right: { text: 'Os bichos iam beber e alguns morriam ali' },
            wrong: [
              { text: 'Alguém guardou os ossos ali', trap: 'Eram ossos de muitos bichos, de muitos tempos. Ninguém fez coleção.', show: ['osso-quebrado'] },
              { text: 'Os ossos rolaram do morro', art: 'monte', trap: 'Rolando, eles se quebrariam e se espalhariam pelo caminho.', show: ['monte'] },
            ],
            teach: { art: ['gota', '→', 'sombra-preguica', '→', 'osso-quebrado'], text: 'No tempo seco, a água ficava só nessas poças. Muitos bichos iam até lá, e a terra cobriu os ossos.', hint: 'No sertão seco, onde a água fica guardada? Quem vai até lá?' },
          }],
          fact: 'Um cientista chamado Peter Lund achou ossos assim em Minas, há quase 200 anos.',
        },
        { ask: 'volta', fact: 'Já acharam até cocô seco de uma preguiça-gigante numa caverna. Tinha folhas dentro.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_a_an', d: 1, ask: 'Complete a placa em inglês.',
              text: 'It is ___ old bone.', pt: 'É um osso velho.', right: 'an',
              wrong: [
                { text: 'a', trap: '"A" vem antes de som de consoante. "Old" começa com som de vogal.' },
                { text: 'on', trap: '"On" quer dizer "em cima de". Aqui falta "um".' },
              ],
              rule: { rows: [['big, long, new…', 'a'], ['old, egg, animal…', 'an']], hit: 1 },
              why: '"Old" começa com som de vogal: pede "an".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'It ___ in Brazil long ago.', pt: 'Ela viveu no Brasil há muito tempo.', right: 'lived',
              wrong: [
                { text: 'live', trap: '"Live" é hoje, é sempre. Ela viveu há muito tempo.' },
                { text: 'lives', trap: '"Lives" é de agora, de sempre. Ela não existe mais.' },
              ],
              rule: { rows: [['hoje', 'lives'], ['há muito tempo', 'lived']], hit: 1 },
              why: 'Já passou: "live" ganha "d".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The giant sloth was ___ than a car.', pt: 'A preguiça-gigante era maior que um carro.', right: 'bigger',
              wrong: [
                { text: 'big', trap: 'Para comparar duas coisas, "big" vira "bigger".' },
                { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['grande', 'big'], ['maior que', 'bigger than']], hit: 1 },
              why: 'Comparando dois: "bigger than".',
            },
          ],
          fact: 'A cabeça dele era pequena para um corpo tão grande.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_porque', d: 3, art: 'sombra-preguica',
            ask: 'A preguiça-gigante sumiu ___ o clima mudou e a caça aumentou.',
            right: { text: 'porque' },
            wrong: [
              { text: 'por que', trap: 'Separado é para perguntar. Esta frase dá o motivo.' },
              { text: 'por quê', trap: 'Este só aparece no fim da frase, logo antes do ponto.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['pergunta', 'por que'], ['dá o motivo', 'porque'], ['fim da frase', 'por quê']], hit: 1 },
            teach: { art: [], text: 'Para dar o motivo, é tudo junto: "porque".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Por causa das garras enormes, ele pisava com a beirada do pé.',
        },
        { ask: 'sonda', fact: 'Hoje, preguiças pequenas também correm risco, porque a mata está sendo cortada.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'sombra-preguica',
            ask: 'Qual destes NÃO sumiu: ainda existe hoje?',
            right: { text: 'O tatu', art: 'tag-tatu' },
            wrong: [
              { text: 'O T. rex', art: 'sombra-dino', trap: 'O T. rex sumiu há 66 milhões de anos. Só existe em fóssil.', show: ['sombra-dino'] },
              { text: 'A preguiça-gigante', art: 'sombra-preguica', trap: 'Ela sumiu há uns 11 mil anos. Hoje só restam os ossos.', show: ['sombra-preguica'] },
            ],
            teach: { art: ['sombra-dino', '=', 'sombra-preguica', '≠', 'tag-tatu'], text: 'O T. rex e a preguiça-gigante só existem em fóssil. O tatu ainda cava no Brasil.', hint: 'Qual deles você pode encontrar hoje no mato?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse trazer a preguiça-gigante de volta, traria? Por quê?',
        sides: ['Eu traria, porque ', 'Eu não traria, porque '],
        title: 'Trazer de volta?',
        lesson: 'A preguiça-gigante sumiu há uns 11 mil anos, provavelmente porque o clima mudou e a caça aumentou. Bicho grande tem poucos filhotes, e quando somem mais do que nascem, a família acaba.',
      },
    },
  ],
};
