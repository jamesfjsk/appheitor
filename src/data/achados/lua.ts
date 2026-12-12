import type { Find } from './types';

/**
 * Fatos conferidos: os "mares" são basalto, lava antiga; sem vento nem chuva, as pegadas duram milhões de anos; peso 6 vezes
 * menor; cheia a cada 29 dias e meio; lado oculto visto em 1959 (Luna 3); Sputnik 1957, Gagarin 1961, Apollo 11 em 1969 no
 * Mar da Tranquilidade; 12 pessoas andaram lá até 1972; o nome "mar" é de 1600 e pouco.
 */
export const LUA: Find = {
  id: 'lua',
  place: 'observatorio',
  name: 'Mar da Tranquilidade',
  reveal: 'Foi nesta mancha que uma pessoa pisou na Lua pela primeira vez. É mar só no nome!',
  mystery: {
    ask: 'É a Lua! O que são estas manchas escuras?',
    options: [
      { text: 'Lava', art: 'med-lava' },
      { text: 'Água', art: 'med-agua' },
      { text: 'Nuvem', art: 'med-nuvem' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'lua-cheia',
        ask: 'É lava que virou pedra! E a Lua está cheia de buracos. Por que a Terra tem tão poucos?',
        right: { text: 'Aqui a chuva e o vento apagam' },
        wrong: [
          { text: 'Nada cai na Terra', trap: 'Cai, sim! Todo ano caem pedras do espaço aqui.', show: ['terra-azul'] },
          { text: 'Alguém tapou tudo', trap: 'Ninguém tapou. O que apaga trabalha sozinho, todo dia, há milhões de anos.', show: ['terra-azul', '≠', 'lua-cheia'] },
        ],
        teach: { art: ['pegada-praia', '≠', 'pegada-lua'], text: 'Aqui a marca se desmancha. Na Lua não há nada que desmanche.', hint: 'Uma pegada na praia some logo. Na Lua ela fica. O que existe aqui e não existe lá?' },
      }],
      fact: 'Lá não há vento nem chuva. As pegadas dos astronautas continuam no chão.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 1, art: 'lua-cheia', value: 2,
          ask: 'Na Lua, tudo pesa a sexta parte. Uma mochila de 12 quilos marca quanto lá?',
          traps: { 6: 'Você tirou 6. A sexta parte é repartir em 6 partes iguais.', 72: '72 é 6 vezes mais. Lá tudo fica mais leve.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 6, cols: 2, mark: 1 }, line: 'Reparta os 12 em 6 partes iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 6, cols: 2, mark: 1 }, step: 1, line: 'A balança de lá só sente uma das partes.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 2, art: 'lua-cheia', value: 7,
          ask: 'Na Lua, tudo pesa a sexta parte. Quem marca 42 quilos aqui marca quanto lá?',
          traps: { 36: 'Você tirou 6. A sexta parte é repartir em 6 partes iguais.', 6: '6 é o número de partes. A pergunta é quanto há em cada uma.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 6, cols: 7, mark: 1 }, line: 'Reparta os 42 em 6 partes iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'pedra', rows: 6, cols: 7, mark: 1 }, step: 1, line: 'A balança de lá só sente uma das partes.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'lua-cheia', value: 54,
          ask: 'Na Lua, tudo pesa a sexta parte. Uma caixa marcou 9 quilos lá. Quanto marca aqui?',
          traps: { 15: 'Você somou 6. Aqui ela pesa 6 vezes mais.', 3: 'Aqui ela fica mais pesada, e não mais leve.' },
          show: { k: 'desenho', steps: [{ viz: { k: 'grid', steps: [], thing: 'pedra', rows: 6, cols: 9 }, line: 'O que pesa 9 lá pesa 6 vezes isso aqui. Conte de 9 em 9.' }] },
        },
      ],
      fact: 'Com a mesma força, lá você pularia muito mais alto.',
    },
    { ask: 'volta', fact: 'A Lua mostra sempre a mesma cara. O outro lado só foi visto em 1959, por uma nave.' },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'lua-meia',
        ask: 'Na semana passada a Lua estava cheia. Hoje só vemos metade. O que mudou?',
        right: { text: 'De que lado vemos a parte acesa' },
        wrong: [
          { text: 'A sombra da Terra cobriu', art: 'terra-azul', trap: 'Essa sombra só chega nela no eclipse, poucas vezes por ano. Meia Lua aparece todo mês.', show: ['terra-azul', '→', 'lua-meia'] },
          { text: 'O Sol ficou mais fraco', art: 'sol', trap: 'O Sol brilha igual. Metade dela está sempre acesa.', show: ['sol', '→', 'lua-cheia'] },
        ],
        teach: { art: ['sol', '→', 'lua-meia'], text: 'O Sol acende sempre metade dela. Ela anda em volta da gente, e vemos essa metade de frente ou de lado.', hint: 'O Sol acende sempre metade dela. E ela anda em volta da gente, todo mês. Então o que muda?' },
      }],
      fact: 'De uma Lua cheia até a outra passam uns 29 dias. Daí veio a ideia de mês.',
    },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The Moon ___ round.', pt: 'A Lua é redonda.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para mais de uma. A nossa Lua é uma só.' },
            { text: 'am', trap: '"Am" só anda com I.' },
          ],
          rule: { rows: [['I', 'am'], ['the Moon', 'is'], ['the stars', 'are']], hit: 1 },
          why: 'Uma coisa só pede "is".',
        },
        {
          k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
          text: 'You can ___ high on the Moon.', pt: 'Você consegue pular alto na Lua.', right: 'jump',
          wrong: [
            { text: 'jumps', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
            { text: 'jumping', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
          ],
          rule: { rows: [['he', 'jumps'], ['he can', 'jump']], hit: 1 },
          why: 'Depois de "can" o verbo vem puro.',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'They ___ to the Moon in 1969.', pt: 'Eles foram à Lua em 1969.', right: 'went',
          wrong: [
            { text: 'go', trap: '"Go" é hoje, é sempre. 1969 já passou.' },
            { text: 'goed', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
          ],
          rule: { rows: [['hoje', 'go'], ['em 1969', 'went']], hit: 1 },
          why: 'O passado de "go" é "went".',
        },
      ],
      fact: 'De lá, a Terra aparece no céu como uma bola azul.',
    },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a gente chegou lá? Ponha na ordem.',
        items: [
          { text: 'O primeiro satélite', art: 'sputnik', when: '1957' },
          { text: 'Uma pessoa no espaço', art: 'cosmonauta', when: '1961' },
          { text: 'Gente na Lua', art: 'modulo-lunar', when: '1969' },
        ],
        spans: ['4 anos', '8 anos'],
        why: 'Primeiro uma bola de metal. Depois uma pessoa em volta da Terra. Só então a Lua.',
      }],
      fact: 'Doze pessoas andaram lá, entre 1969 e 1972.',
    },
    { ask: 'sonda', fact: 'Há uns 400 anos, os sábios achavam que estas manchas eram mares. O nome ficou.' },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'ceu-lua',
        ask: 'Na Lua o céu é preto até com o Sol brilhando. Por quê?',
        right: { text: 'Lá não tem ar' },
        wrong: [
          { text: 'Lá é sempre noite', trap: 'O Sol está aceso ali, no mesmo céu preto.', show: ['ceu-lua'] },
          { text: 'O Sol é fraco lá', art: 'sol', trap: 'É o mesmo Sol. De dia, o chão de lá passa de 100 graus.', show: ['sol', '→', 'lua-cheia'] },
        ],
        teach: { art: ['ceu-terra', '≠', 'ceu-lua'], text: 'Aqui o ar espalha a luz azul pelo céu inteiro. Na Lua não há quem espalhe.', hint: 'Aqui o céu fica azul de dia. O que existe em volta da Terra e falta lá?' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Você moraria um ano na Lua, sem voltar para casa? Por quê?',
    sides: ['Eu moraria, porque ', 'Eu não moraria, porque '],
    title: 'Um ano morando na Lua',
    lesson: 'Na Lua não há ar, vento nem chuva, o céu é sempre preto e tudo pesa só a sexta parte do que pesa aqui. As manchas escuras são lava antiga. Doze pessoas já andaram lá, entre 1969 e 1972. Morar lá seria uma aventura, longe da família e dos amigos.',
  },
  // Visitas. Fatos conferidos: a Lua não tem luz própria, reflete a do Sol, e é escura como asfalto gasto (reflete uns
  // 12%); na Lua nova ela fica entre a Terra e o Sol; distância média 384 mil km, uns 30 diâmetros da Terra; afasta-se
  // uns 3,8 cm por ano; cabem umas 50 Luas no volume da Terra; a cheia nasce no pôr do Sol; a maré vem da atração da
  // Lua; um dia lunar dura uns 29 dias e meio; chão a mais de 100 °C de dia e menos de 150 °C abaixo de zero à noite;
  // gelo nas crateras escuras dos polos (LCROSS, 2009); o solo lunar tem oxigênio preso nos minerais; os sismógrafos
  // da Apollo registraram tremores; poeira fina e grudenta; a Chang'e 4 pousou no lado de trás em 2019; desde 1972
  // ninguém voltou a pisar lá.
  visits: [
    {
      angle: 'a luz e as marés',
      mystery: {
        ask: 'Ela voltou! Hoje a pergunta é: a Lua tem luz própria?',
        options: [
          { text: 'Tem, como uma estrela', art: 'med-estrela' },
          { text: 'Não: é a luz do Sol', art: 'sol' },
          { text: 'Só quando está cheia', art: 'lua-cheia' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Não tem! A Lua é uma pedra. Brilha porque a luz do Sol bate nela e volta para nós.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'lua-meia',
            ask: 'Na Lua nova, quase não dá para ver a Lua. Onde ela está?',
            right: { text: 'Entre a Terra e o Sol' },
            wrong: [
              { text: 'Do outro lado da Terra', art: 'terra-noite', trap: 'Desse lado o Sol bate de frente nela, e ela fica cheia.', show: ['terra-azul', '→', 'lua-cheia'] },
              { text: 'Atrás de uma nuvem', art: 'med-nuvem', trap: 'Nuvem esconde por uma noite. A Lua nova volta todo mês, até com céu limpo.', show: ['med-nuvem'] },
            ],
            teach: { art: ['sol', '→', 'lua-meia', '→', 'terra-azul'], text: 'Na nova, o lado aceso olha para o Sol, e o lado escuro olha para nós.', hint: 'O Sol acende o lado dela que olha para ele. Onde ela fica para esse lado ficar de costas para nós?' },
          }],
          fact: 'A Lua está a uns 384 mil quilômetros. Caberiam 30 Terras enfileiradas no caminho.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'lua-cheia', value: 14,
              ask: 'Da Lua nova até a cheia passam umas 2 semanas. Quantos dias são 2 semanas?',
              traps: { 9: 'Você somou 7 e 2. São 2 semanas de 7 dias.', 7: '7 é uma semana só.', 2: '2 são as semanas. A pergunta é quantos dias.' },
              show: { k: 'pulos', stops: ['0', '7', '14'], jumps: ['+7', '+7'], lines: ['Cada pulo é uma semana de 7 dias. Dê dois pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'lua-cheia', value: 28,
              ask: 'A Lua tem 4 fases, e cada uma dura uns 7 dias. Quantos dias as 4 juntas?',
              traps: { 11: 'Você somou 4 e 7. São 4 fases de 7 dias cada.', 21: 'Isso são 3 fases. Falta uma.', 35: 'Isso são 5 fases. A Lua tem 4.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:lua-cheia', rows: 4, cols: 7 }, line: 'Uma fileira de 7 dias para cada fase. Conte de 7 em 7.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'lua-cheia', value: 59,
              ask: 'De uma Lua cheia até a outra passam 29 dias e meio. Hoje é Lua cheia. Em quantos dias chega a segunda cheia depois desta?',
              traps: { 58: 'Faltou juntar as metades: meio dia mais meio dia é um dia.', 29: 'Isso leva só até a próxima. A pergunta é a segunda.', 31: 'Você somou 29 e 2. São duas vezes 29 dias e meio.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '29 e meio', size: 29.5, tone: 'base' }, { label: '29 e meio', size: 29.5, tone: 'base' }] }, line: 'Duas voltas de 29 dias e meio.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '29', size: 29, tone: 'base' }, { label: '29', size: 29, tone: 'base' }, { label: '½ + ½', size: 1, tone: 'win' }] }, step: 1, line: '29 mais 29 dá 58. As duas metades fazem mais um dia: 59.' },
              ] },
            },
          ],
          fact: 'Todo mês ela passa por quatro fases: nova, crescente, cheia e minguante.',
        },
        { ask: 'volta', fact: 'A Lua se afasta da Terra uns 4 centímetros por ano, devagarinho.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'lua-cheia',
            ask: 'Numa noite de Lua cheia, dá para ver o quintal sem lanterna. De onde vem essa luz?',
            right: { text: 'Do Sol, que bate na Lua' },
            wrong: [
              { text: 'Da própria Lua', trap: 'A Lua é pedra, não acende. Ela só devolve a luz que recebe.', show: ['lua-cheia'] },
              { text: 'Das estrelas', art: 'med-estrela', trap: 'As estrelas estão longe demais para clarear o quintal.', show: ['med-estrela'] },
            ],
            teach: { art: ['sol', '→', 'lua-cheia', '→', 'terra-noite'], text: 'A luz sai do Sol, bate na Lua e volta para a Terra, como num espelho.', hint: 'A Lua é uma pedra. Pedra acende sozinha? Quem a acende?' },
          }],
          fact: 'Quando está cheia, ela nasce na hora em que o Sol se põe.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ no air on the Moon.', pt: 'Não há ar na Lua.', right: 'is',
              wrong: [
                { text: 'are', trap: '"There are" é para várias coisas que dá para contar. Ar é uma coisa só.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['air', 'there is'], ['two moons', 'there are']], hit: 0 },
              why: 'Ar é uma coisa só: "there is".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The Sun is ___ than the Moon.', pt: 'O Sol é maior que a Lua.', right: 'bigger',
              wrong: [
                { text: 'big', trap: 'Para comparar duas coisas, "big" vira "bigger".' },
                { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['grande', 'big'], ['maior que', 'bigger than']], hit: 1 },
              why: 'Comparando dois: "bigger than".',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ does the Moon shine? Because the Sun lights it.', pt: 'Por que a Lua brilha? Porque o Sol a ilumina.', right: 'Why',
              wrong: [
                { text: 'Where', trap: '"Where" pergunta onde. A resposta começa com "because": é um motivo.' },
                { text: 'When', trap: '"When" pergunta quando. A resposta dá um motivo.' },
              ],
              rule: { rows: [['onde', 'where'], ['quando', 'when'], ['por quê', 'why']], hit: 2 },
              why: 'Para perguntar o motivo: "why".',
            },
          ],
          fact: 'A Lua é bem menor que a Terra: caberiam umas 50 Luas dentro dela.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'lua-cheia',
            ask: 'Quando dizem que alguém "vive no mundo da lua", essa pessoa...',
            right: { text: 'anda distraída, sonhando' },
            wrong: [
              { text: 'quer ser astronauta', art: 'cosmonauta', trap: 'Não tem a ver com foguete. É quem fica com a cabeça longe.', show: ['cosmonauta'] },
              { text: 'dorme de dia', trap: 'Não é sobre sono. É quem não presta atenção no que está perto.', show: ['lua-cheia'] },
            ],
            teach: { art: ['olho', '→', 'lua-cheia'], text: 'A cabeça vai longe, até a Lua, e esquece o que está pertinho.', hint: 'Onde fica a Lua: perto ou bem longe daqui?' },
          }],
          fact: 'A Lua é o único lugar fora da Terra onde já pisou gente.',
        },
        { ask: 'sonda', fact: 'Ela é cinza escura, como asfalto. Parece branca porque brilha no céu preto, cheia de sol.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'mar-fundo',
            ask: 'Na praia, o mar sobe e desce duas vezes por dia: é a maré. Quem puxa a água?',
            right: { text: 'A Lua, lá de longe' },
            wrong: [
              { text: 'O vento', art: 'med-nuvem', trap: 'O vento faz onda. A maré sobe até em dia sem vento.', show: ['med-nuvem'] },
              { text: 'Os peixes nadando', art: 'peixe', trap: 'Os peixes são pequenos demais. É uma força enorme, vinda do céu.', show: ['peixe'] },
            ],
            teach: { art: ['lua-cheia', '→', 'mar-fundo'], text: 'A Lua puxa a água do mar de longe. Onde ela puxa, o mar sobe.', hint: 'É uma coisa grande, lá no céu, que dá a volta na Terra todo mês.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'A Lua não tem luz, mas ilumina a noite. Que outra coisa você conhece que brilha com a luz dos outros?',
        title: 'Brilhar com a luz do Sol',
        lesson: 'A Lua é uma pedra sem luz própria: brilha porque a luz do Sol bate nela e volta. A fase muda conforme o pedaço aceso que vemos, e o puxão dela faz a maré subir e descer.',
      },
    },
    {
      angle: 'morar na Lua',
      mystery: {
        ask: 'Ela voltou! Se um dia a gente morar na Lua, de onde vem a água?',
        options: [
          { text: 'Dos rios de lá', art: 'rio-cheia' },
          { text: 'Do gelo escondido nas crateras', art: 'gelo-rocha' },
          { text: 'Da chuva', art: 'med-chuva' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Do gelo! No fundo de crateras perto dos polos, onde o Sol nunca bate, há água congelada.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'lua-cheia',
            ask: 'De dia, o chão da Lua passa de 100 graus. De noite, chega a mais de 150 graus abaixo de zero. Por que muda tanto?',
            right: { text: 'Não tem ar para guardar o calor' },
            wrong: [
              { text: 'O Sol se apaga de noite', art: 'sol', trap: 'O Sol nunca apaga. A noite é o lado de lá virado para longe dele.', show: ['sol'] },
              { text: 'Ela gira rápido demais', trap: 'Ela gira devagar: lá, um dia inteiro dura quase um mês.', show: ['lua-cheia'] },
            ],
            teach: { art: ['ceu-terra', '≠', 'ceu-lua'], text: 'Aqui o ar é um cobertor que guarda o calor. Na Lua não há cobertor.', hint: 'Por que a gente dorme de cobertor no frio? O que faz esse papel em volta da Terra?' },
          }],
          fact: 'Lá, um dia inteiro dura quase um mês: duas semanas de sol e duas de noite.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'gota', value: 15,
              ask: 'Imagine: cada astronauta bebe 3 garrafas de água por dia. Quantas garrafas em 5 dias?',
              traps: { 8: 'Você somou 3 e 5. São 3 garrafas em cada um dos 5 dias.', 12: 'Isso são 4 dias. Falta um.', 5: '5 são os dias. A pergunta é quantas garrafas.' },
              show: { k: 'pulos', stops: ['0', '3', '6', '9', '12', '15'], jumps: ['+3', '+3', '+3', '+3', '+3'], lines: ['Cada pulo é um dia com 3 garrafas. Dê cinco pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 2, art: 'gota', value: 24,
              ask: 'Imagine uma base com 4 astronautas. Cada um bebe 3 garrafas por dia. Quantas garrafas em 2 dias?',
              traps: { 12: '12 é um dia só. São 2 dias.', 9: 'Você somou 4, 3 e 2. São 4 pessoas, 3 garrafas cada, 2 dias.', 14: 'Você somou 12 e 2. O dia seguinte gasta 12 de novo.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:gota', rows: 4, cols: 3 }, line: 'Num dia: 4 astronautas, 3 garrafas cada. Doze.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'win' }] }, step: 1, line: 'O segundo dia gasta mais 12.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_sobra', d: 4, art: 'gota', value: 7,
              ask: 'Imagine um tanque com 90 garrafas. A base gasta 12 por dia. Quantos dias inteiros a água dura?',
              traps: { 8: '8 dias precisariam de 96 garrafas. Não dá.', 6: '6 é o que sobra no fim. A pergunta é quantos dias.', 78: 'Você tirou 12 uma vez só. É quantas vezes o 12 cabe no 90.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [...Array.from({ length: 7 }, () => ({ label: '12', size: 12, tone: 'base' as const })), { label: '6', size: 6, tone: 'out' }] }, line: 'Tire 12 por dia. Sete dias cabem, e sobram 6 garrafas.' },
              ] },
            },
          ],
          fact: 'As pedras da Lua têm oxigênio preso dentro. Um dia, vai dar para tirar oxigênio delas para respirar.',
        },
        { ask: 'volta', fact: 'A poeira da Lua é fina como talco e gruda em tudo, até na roupa dos astronautas.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'cosmonauta',
            ask: 'Na Lua não há ar. Se um astronauta gritar para o amigo do lado, sem rádio, o que acontece?',
            right: { text: 'O amigo não ouve nada' },
            wrong: [
              { text: 'Ouve mais alto que aqui', trap: 'Sem ar, o som não tem por onde andar. Não fica mais alto: some.', show: ['ceu-lua'] },
              { text: 'Ouve com eco', trap: 'Eco é o som batendo e voltando pelo ar. Lá ele nem sai.', show: ['ceu-lua'] },
            ],
            teach: { art: ['ceu-terra', '≠', 'ceu-lua'], text: 'O som anda pelo ar. Sem ar, ele não chega. Por isso eles falam por rádio.', hint: 'O que leva a sua voz até o ouvido do amigo? Isso existe na Lua?' },
          }],
          fact: 'A Lua também treme. Os aparelhos que os astronautas deixaram lá sentiram os tremores.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One crater, two ___.', pt: 'Uma cratera, duas crateras.', right: 'craters',
              wrong: [
                { text: 'crater', trap: '"Crater" é uma só. Para duas, ganha "s".' },
                { text: 'crateres', trap: 'Em inglês, "crater" ganha só um "s" no fim.' },
              ],
              rule: { rows: [['uma', 'crater'], ['mais de uma', 'craters']], hit: 1 },
              why: 'Mais de uma: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'Astronauts can ___ water from the ice.', pt: 'Os astronautas conseguem fazer água com o gelo.', right: 'make',
              wrong: [
                { text: 'makes', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'making', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['he', 'makes'], ['he can', 'make']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Twelve people ___ on the Moon.', pt: 'Doze pessoas andaram na Lua.', right: 'walked',
              wrong: [
                { text: 'walk', trap: '"Walk" é hoje, é sempre. Isso já passou.' },
                { text: 'walks', trap: '"Walks" é de todo dia, para uma pessoa só. Isso já passou.' },
              ],
              rule: { rows: [['hoje', 'walk'], ['já passou', 'walked']], hit: 1 },
              why: 'Já passou: "walk" ganha "ed".',
            },
          ],
          fact: 'Para morar lá, a casa teria de ser coberta de terra da Lua, que protege do sol forte.',
        },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que aconteceu na Lua? Ponha na ordem.',
            items: [
              { text: 'Gente pisa na Lua', art: 'modulo-lunar', when: '1969' },
              { text: 'A última visita de gente', art: 'pegada-lua', when: '1972' },
              { text: 'Um robô pousa no lado de trás', art: 'robo-rodas', when: '2019' },
            ],
            spans: ['3 anos', '47 anos'],
            why: 'Primeiro as pessoas. Depois de 1972, só robôs pousaram lá.',
          }],
          fact: 'Desde 1972, ninguém mais pisou lá. Vários países planejam voltar.',
        },
        { ask: 'sonda', fact: 'O gelo fica no fundo de crateras perto dos polos, onde é escuro o ano inteiro.' },
        {
          ask: [{
            k: 'escolha', skill: 'por_porque', d: 3, art: 'gelo-rocha',
            ask: 'A base ficaria perto do polo ___ lá tem gelo para beber.',
            right: { text: 'porque' },
            wrong: [
              { text: 'por que', trap: 'Separado é para perguntar. Esta frase dá o motivo.' },
              { text: 'por quê', trap: 'Este só aparece no fim da frase, logo antes do ponto.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['pergunta', 'por que'], ['dá o motivo', 'porque'], ['fim da frase', 'por quê']], hit: 1 },
            teach: { art: [], text: 'Para dar o motivo, é tudo junto: "porque".', hint: 'Ache a linha certa.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você fosse morar na Lua, o que levaria primeiro? Por quê?',
        title: 'Uma casa na Lua',
        lesson: 'Morar na Lua é difícil: não há ar, o chão esquenta e esfria demais e o som não anda. Mas há gelo nas crateras escuras e oxigênio preso nas pedras. Desde 1972 só robôs pousaram lá, e vários países planejam voltar.',
      },
    },
  ],
};
