import type { Find } from './types';

/**
 * Fatos conferidos: o Sol tem ~400 vezes o diâmetro da Lua e está ~400 vezes mais longe; nunca olhar o Sol sem filtro
 * próprio; a coroa só aparece na totalidade; a fase parcial dura cerca de uma hora de cada lado; eclipse total acontece em
 * algum lugar da Terra mais ou menos a cada 18 meses; Sobral (CE), 29 de maio de 1919, fotos que confirmaram o desvio da
 * luz previsto por Einstein; o próximo eclipse total visível no Brasil será em 12 de agosto de 2045; a Terra fica mais perto
 * do Sol no começo de janeiro; estações pela inclinação do eixo (~23,4°).
 */
export const ECLIPSE: Find = {
  id: 'eclipse',
  place: 'observatorio',
  name: 'Eclipse',
  reveal: 'Foi um eclipse do Sol: a Lua passou bem na frente dele. Em cada lugar, isso é raro.',
  mystery: {
    ask: 'Por que o Sol está sumindo?',
    options: [
      { text: 'A Lua na frente', art: 'med-lua' },
      { text: 'Uma nuvem', art: 'med-nuvem' },
      { text: 'Ele apagou', art: 'med-sol-fraco' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'sol',
        ask: 'A Lua tapou o Sol inteiro! Mas o Sol é enorme. Como a Lua consegue?',
        right: { text: 'O Sol está muito mais longe' },
        wrong: [
          { text: 'A Lua é maior que o Sol', art: 'lua-cheia', trap: 'O Sol é tão grande que caberiam milhões de Luas dentro dele.', show: ['lua-cheia', '≠', 'sol'] },
          { text: 'O Sol encolheu um pouco', trap: 'O Sol não encolhe. Minutos depois, ele aparece inteiro de novo.' },
        ],
        teach: { art: ['sol', '→', 'lua-cheia'], text: 'O Sol é 400 vezes maior que a Lua, e está 400 vezes mais longe. Por isso os dois parecem do mesmo tamanho.', hint: 'Estique o braço e tape um prédio lá longe com o polegar. O polegar é maior que o prédio?' },
      }],
      fact: 'Nunca olhe o Sol direto, nem de luneta. Esta lente tem um filtro escuro que protege.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_horas', d: 1, art: 'sol', value: 12,
          ask: 'O Sol nasceu às 6 horas e se pôs às 18 horas. Quantas horas de dia?',
          traps: { 24: 'Você somou. A pergunta é quanto tempo passou do 6 até o 18.', 6: 'Do 6 até o 12 são 6. Ainda falta do 12 até o 18.' },
          show: { k: 'pulos', stops: ['6', '12', '18'], jumps: ['+6', '+6'], lines: ['Do 6 até o 12 é um pulo. Do 12 até o 18, outro igual. Junte os dois.'] },
        },
        {
          k: 'rodas', skill: 'mat_horas', d: 3, art: 'sol', value: 13,
          ask: 'O Sol nasceu às 6 horas e se pôs às 17 horas. Quantas horas teve a noite?',
          traps: { 11: '11 horas é o tempo de Sol. A pergunta é a noite.', 23: 'Você somou as horas. Veja quanto tempo o Sol ficou fora do céu.', 7: 'Isso é do 17 até a meia-noite. A noite continua até as 6.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '24', size: 24, tone: 'base' }] }, line: 'Um dia inteiro, com a noite, tem 24 horas.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '11', size: 11, tone: 'out' }, { label: '13', size: 13, tone: 'win' }] }, step: 1, line: 'Do 6 ao 17, o Sol ficou 11 horas. O resto é noite.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'sol', value: 15,
          ask: 'Num dia de 24 horas, 5/8 foram de Sol. Quantas horas de Sol?',
          traps: { 3: '3 é só um oitavo do dia. Foram cinco oitavos.', 9: '9 é o resto, a noite. A pergunta é o Sol.', 19: 'Cinco oitavos não é tirar 5. Reparta em 8 partes iguais.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 8, cols: 3, mark: 5 }, line: 'Reparta as 24 horas em 8 partes iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 8, cols: 3, mark: 5 }, step: 1, line: 'Agora pegue 5 partes e conte.' },
          ] },
        },
      ],
      fact: 'O dia e a noite existem porque a Terra gira. O lado virado para o Sol tem dia.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3, art: 'terra-inclinada',
        ask: 'No Brasil, janeiro é verão. Em Portugal, é inverno. Por quê?',
        right: { text: 'A Terra gira inclinada' },
        wrong: [
          { text: 'Portugal fica mais longe do Sol', trap: 'Em janeiro, a Terra está até mais perto do Sol, e lá é inverno.' },
          { text: 'Lá chove mais', art: 'nuvem-chuva', trap: 'Chuva não faz inverno. Tem lugar que chove muito no verão.', show: ['nuvem-chuva'] },
        ],
        teach: { art: ['terra-inclinada', '→', 'sol'], text: 'A Terra não gira em pé. Em janeiro, a metade de baixo, onde estamos, fica mais virada para o Sol.', hint: 'Olhe a Terra: ela não está em pé, reta. Que metade recebe mais Sol agora?' },
      }],
      fact: 'Na hora do escuro, o ar esfria, os passarinhos param de cantar e as estrelas aparecem.',
    },
    { ask: 'volta', fact: 'Em 1919, cientistas foram a Sobral, no Ceará, ver isto. As fotos de lá ajudaram a provar uma ideia nova sobre a luz.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_contrario', d: 1, ask: 'Complete a placa em inglês.',
          text: 'It is not day. It is ___.', pt: 'Não é dia. É noite.', right: 'night',
          wrong: [
            { text: 'sky', trap: '"Sky" é o céu. O contrário de "day" é outra palavra.' },
            { text: 'moon', trap: '"Moon" é a Lua. O contrário de dia é outra palavra.' },
          ],
          rule: { rows: [['day', 'night'], ['hot', 'cold'], ['big', 'small']], hit: 0 },
          why: 'O contrário de "day" é "night".',
        },
        {
          k: 'lacuna', skill: 'ing_be', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The Moon ___ in front of the Sun.', pt: 'A Lua está na frente do Sol.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para you e para mais de um. A Lua é uma só.' },
            { text: 'am', trap: '"Am" só anda com I: I am.' },
          ],
          rule: { rows: [['I', 'am'], ['he, she, it', 'is'], ['you, we, they', 'are']], hit: 1 },
          why: 'A Lua é "it": vai "is".',
        },
        {
          k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
          text: 'The Sun is ___ than the Moon.', pt: 'O Sol é maior que a Lua.', right: 'bigger',
          wrong: [
            { text: 'big', trap: '"Big" é só "grande". Aqui um é comparado com o outro.' },
            { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois.' },
          ],
          rule: { rows: [['grande', 'big'], ['maior que…', 'bigger'], ['o maior de todos', 'biggest']], hit: 1 },
          why: 'Para comparar dois: "bigger than". O g dobra: big, bigger.',
        },
      ],
      fact: 'Em volta do Sol escuro aparece uma coroa de luz branca. Só dá para ver nessa hora.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3,
        ask: 'Antigamente, muitos povos tinham medo quando o Sol sumia. Por que hoje não temos?',
        right: { text: 'Sabemos o que acontece' },
        wrong: [
          { text: 'Hoje o Sol não some mais', trap: 'Ele ainda some de vez em quando. O que mudou foi outra coisa.' },
          { text: 'Ninguém olha mais o céu', trap: 'Muita gente viaja só para ver. E ninguém fica com medo.' },
        ],
        teach: { art: ['lua-cheia', '→', 'sol'], text: 'Os cientistas descobriram que é a Lua passando. Hoje se sabe o dia certo, anos antes.', hint: 'Lembre o que você viu agora há pouco: quem tapou o Sol? Saber disso muda tudo.' },
      }],
      fact: 'O próximo dia em que o Sol some inteiro no Brasil já tem data: 12 de agosto de 2045.',
    },
    { ask: 'sonda', fact: 'Isto acontece em algum lugar da Terra mais ou menos a cada ano e meio. Mas a sombra é estreita.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'O que se vê, do começo ao fim? Ponha na ordem.',
        items: [
          { text: 'O Sol com uma mordida', art: 'sol-mordido', when: 'no começo' },
          { text: 'Tudo escuro, só a coroa', art: 'sol-coroa', when: 'uma hora e pouco depois' },
          { text: 'O Sol inteiro de novo', art: 'sol', when: 'mais uma hora e pouco depois' },
        ],
        spans: ['1 hora e pouco', '1 hora e pouco'],
        why: 'A Lua vai entrando na frente, tapa tudo por uns minutos e depois vai saindo pelo outro lado.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você vivesse há mil anos e o Sol sumisse de dia, o que ia pensar?',
    title: 'O dia que escureceu',
    lesson: 'Num eclipse do Sol, a Lua passa bem na frente dele e o dia vira noite por uns minutos. Antigamente dava medo; hoje os cientistas sabem até o dia em que vai acontecer.',
  },
  // Visitas. Eclipse da Lua: a sombra da Terra, só em Lua cheia; fica vermelha com a luz desviada pelo ar da Terra;
  // seguro a olho nu; visto por todo o lado da noite; Aristóteles viu a sombra sempre redonda; os incas falavam de uma
  // onça atacando a Lua; "eclipse" vem do grego (deixar de aparecer); a fase vermelha pode passar de uma hora; eclipses
  // do Sol e da Lua vêm em pares, a duas semanas um do outro. Sobral: 29/5/1919, fotos das estrelas perto do Sol para
  // testar Einstein (a luz faz curva perto do Sol); outra equipe na ilha do Príncipe; manhã nublada que abriu na hora;
  // desvio de 1,75 segundo de grau (moeda de 2 mm vista a uns 200 m); Einstein no Brasil em 1925 e a frase sobre o céu do
  // Brasil; Museu do Eclipse em Sobral; o próximo eclipse total no Brasil em 2045.
  visits: [
    {
      angle: 'o eclipse da Lua',
      mystery: {
        ask: 'Ele voltou! Agora é noite, e a Lua cheia está ficando vermelha. Por quê?',
        options: [
          { text: 'A sombra da Terra a cobriu', art: 'terra-azul' },
          { text: 'Ela pegou fogo', art: 'lava' },
          { text: 'Passou uma nuvem vermelha', art: 'med-nuvem' },
        ],
        right: 0,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'A sombra da Terra! É o eclipse da Lua. Ela fica vermelha com a luz do pôr do sol da Terra.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'lua-cheia',
            ask: 'Dentro da sombra da Terra, a Lua não some: fica vermelha. Por quê?',
            right: { text: 'O ar da Terra desvia luz vermelha para ela' },
            wrong: [
              { text: 'A Lua tem luz vermelha', trap: 'A Lua não tem luz própria. A cor vem de fora.', show: ['lua-cheia'] },
              { text: 'O Sol ficou vermelho', art: 'sol', trap: 'O Sol continua igual. O vermelho nasce no caminho da luz.', show: ['sol'] },
            ],
            teach: { art: ['sol', '→', 'terra-azul', '→', 'lua-cheia'], text: 'A luz passa raspando pelo ar da Terra, como no pôr do sol, e só o vermelho chega à Lua.', hint: 'De que cor fica o céu no pôr do sol? Essa luz passa pela beirada da Terra...' },
          }],
          fact: 'O eclipse da Lua só acontece em noite de Lua cheia.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_horas', d: 1, art: 'lua-cheia', value: 3,
              ask: 'O eclipse da Lua começou às 20 horas e acabou às 23 horas. Quanto tempo durou?',
              traps: { 43: 'Você somou. A pergunta é quanto tempo passou do 20 até o 23.', 2: 'Você contou 2 pulos. Do 20 ao 23 são 3.', 23: '23 é a hora em que acabou.' },
              show: { k: 'pulos', stops: ['20', '21', '22', '23'], jumps: ['+1', '+1', '+1'], lines: ['Ande uma hora de cada vez, do 20 até o 23. Conte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 3, art: 'lua-cheia', value: 50,
              ask: 'A Lua ficou toda vermelha às 22 horas e 40 minutos e voltou a clarear às 23 horas e 30. Quantos minutos ficou vermelha?',
              traps: { 10: 'Você fez 40 menos 30. Vá do 22:40 até as 23 horas, e de lá até 23:30.', 20: '20 é do 22:40 até as 23 horas. Falta até 23:30.', 30: '30 é só das 23 horas até 23:30. Falta o pedaço antes.', 90: 'Uma hora tem 60 minutos, e não 100.' },
              show: { k: 'pulos', stops: ['22:40', '23:00', '23:30'], jumps: ['+20', '+30'], lines: ['Do 22:40 até as 23 horas são 20 minutos. Depois, até 23:30. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 4, art: 'lua-cheia', value: 85,
              ask: 'A Lua ficou vermelha às 23:40 e voltou a clarear à 1:05 da manhã. Quantos minutos ficou vermelha?',
              traps: { 25: 'Faltou a hora inteira, da meia-noite até a 1.', 80: 'Faltaram os 5 minutos depois da 1 hora.', 65: 'Do 23:40 até a meia-noite são 20 minutos, e não 0.', 20: '20 é só até a meia-noite. A Lua continuou vermelha.' },
              show: { k: 'pulos', stops: ['23:40', '0:00', '1:00', '1:05'], jumps: ['+20', '+60', '+5'], lines: ['Até a meia-noite, 20 minutos. Depois uma hora inteira, e mais 5. Junte os pulos.'] },
            },
          ],
          fact: 'Dá para olhar o eclipse da Lua sem perigo, a olho nu.',
        },
        { ask: 'volta', fact: 'Todo mundo que está do lado da noite vê o eclipse da Lua ao mesmo tempo.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'lua-cheia',
            ask: 'Há mais de 2 mil anos, um grego viu que a sombra da Terra na Lua era sempre redonda. O que ele concluiu?',
            right: { text: 'A Terra é redonda' },
            wrong: [
              { text: 'A Lua é redonda', trap: 'A Lua é redonda, sim, mas aquela sombra é da Terra.', show: ['terra-azul', '→', 'lua-cheia'] },
              { text: 'O Sol é redondo', art: 'sol', trap: 'O Sol só acende. Quem faz a sombra é a Terra.', show: ['sol'] },
            ],
            teach: { art: ['terra-azul', '→', 'lua-cheia'], text: 'Só uma bola faz sombra redonda, de qualquer lado que se vire.', hint: 'Que forma faz sombra redonda em qualquer posição: um prato ou uma bola?' },
          }],
          fact: 'Esse grego se chamava Aristóteles.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One eclipse, two ___.', pt: 'Um eclipse, dois eclipses.', right: 'eclipses',
              wrong: [
                { text: 'eclipse', trap: '"Eclipse" é um só. Para dois, ganha "s".' },
                { text: 'eclipsies', trap: 'Basta pôr um "s" no fim de "eclipse".' },
              ],
              rule: { rows: [['um', 'eclipse'], ['mais de um', 'eclipses']], hit: 1 },
              why: 'Mais de um: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The Moon is ___ red now.', pt: 'A Lua está ficando vermelha agora.', right: 'turning',
              wrong: [
                { text: 'turn', trap: 'Sem o "ing", a frase não mostra que é agora.' },
                { text: 'turns', trap: '"Turns" é o que acontece sempre. E não anda junto com "is".' },
              ],
              rule: { rows: [['sempre', 'turns'], ['agora', 'is turning']], hit: 1 },
              why: 'O que acontece agora leva "is" e "ing".',
            },
            {
              k: 'lacuna', skill: 'ing_onde', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The Earth is ___ the Sun and the Moon.', pt: 'A Terra está entre o Sol e a Lua.', right: 'between',
              wrong: [
                { text: 'under', trap: '"Under" é embaixo. A Terra fica no meio dos dois.' },
                { text: 'behind', trap: '"Behind" quer dizer atrás. Aqui a Terra está no meio dos dois.' },
              ],
              rule: { rows: [['entre', 'between'], ['embaixo', 'under'], ['atrás', 'behind']], hit: 0 },
              why: 'No meio de dois é "between".',
            },
          ],
          fact: 'Os incas, nos Andes, contavam que uma onça atacava a Lua no eclipse.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 3, art: 'sol-mordido',
            ask: '"Eclipse" vem do grego. O que a palavra quer dizer?',
            right: { text: 'Deixar de aparecer' },
            wrong: [
              { text: 'Lua vermelha', art: 'lua-cheia', trap: 'A palavra serve também para o Sol, que não fica vermelho.', show: ['sol-coroa'] },
              { text: 'Noite comprida', trap: 'O eclipse do Sol acontece de dia. A palavra fala de outra coisa.', show: ['sol-mordido'] },
            ],
            teach: { art: ['sol-mordido', '→', 'sol-coroa'], text: 'Eclipse é quando o Sol ou a Lua deixam de aparecer por um tempo.', hint: 'O que acontece com o Sol ou a Lua num eclipse?' },
          }],
          fact: 'A Lua pode ficar vermelha por mais de uma hora.',
        },
        { ask: 'sonda', fact: 'Eclipses vêm em par: duas semanas antes ou depois de um da Lua, às vezes vem um do Sol.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'olho',
            ask: 'Qual destes dá para olhar sem filtro, sem perigo?',
            right: { text: 'O eclipse da Lua', art: 'lua-cheia' },
            wrong: [
              { text: 'O eclipse do Sol', art: 'sol-mordido', trap: 'Mesmo mordido, o pedaço de Sol que sobra queima o olho.', show: ['sol-mordido'] },
              { text: 'O Sol do meio-dia', art: 'sol', trap: 'Nunca olhe o Sol direto. Ele queima o olho.', show: ['sol'] },
            ],
            teach: { art: ['lua-cheia', '≠', 'sol'], text: 'A Lua não queima o olho. O Sol queima, até quando está mordido.', hint: 'Qual deles você olha numa noite qualquer, sem doer?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Os incas contavam que uma onça mordia a Lua. Invente você uma história para a Lua ficar vermelha.',
        title: 'A minha história da Lua vermelha',
        lesson: 'No eclipse da Lua, a Terra fica entre o Sol e a Lua, e a sombra dela cobre a Lua cheia. A luz que passa pelo ar da Terra deixa a Lua vermelha. Dá para olhar sem perigo.',
      },
    },
    {
      angle: 'o eclipse de Sobral',
      mystery: {
        ask: 'Ele voltou! Em 1919, cientistas vieram de longe até Sobral, no Ceará, ver um eclipse. O que queriam?',
        options: [
          { text: 'Fotografar estrelas perto do Sol', art: 'luneta' },
          { text: 'Achar ouro', art: 'anel-ouro' },
          { text: 'Tomar sol na praia', art: 'sol' },
        ],
        right: 0,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Fotografar estrelas! Com o Sol tapado, dava para ver se a luz delas fazia curva ao passar perto dele.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'sol-coroa',
            ask: 'Einstein dizia que o Sol, de tão pesado, entorta o caminho da luz. Por que precisava de eclipse para ver isso?',
            right: { text: 'Só assim se veem estrelas perto do Sol' },
            wrong: [
              { text: 'As estrelas só existem no eclipse', trap: 'Elas estão lá sempre. O difícil é ver as que ficam perto do Sol.', show: ['cruz-estrelas'] },
              { text: 'O Sol fica mais pesado no eclipse', art: 'sol', trap: 'O peso do Sol é sempre o mesmo. O eclipse só apaga o brilho dele.', show: ['sol'] },
            ],
            teach: { art: ['sol-coroa', '→', 'olho'], text: 'A luz das estrelas passa pertinho do Sol. Só com ele tapado dá para ver essas estrelas e medir a curva.', hint: 'Durante o dia, há estrelas no céu perto do Sol. Por que a gente não vê?' },
          }],
          fact: 'O eclipse de Sobral foi no dia 29 de maio de 1919.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'sol-coroa', value: 6,
              ask: 'O eclipse de Sobral foi em 1919. Einstein visitou o Brasil em 1925. Quantos anos depois?',
              traps: { 7: 'De 1919 a 1925 são 6 pulos de um ano. Conte de novo.', 1: 'De 1919 a 1920 é 1. Ainda falta até 1925.', 5: 'De 1920 a 1925 são 5. Falta o pulo de 1919 a 1920.' },
              show: { k: 'pulos', stops: ['1919', '1920', '1925'], jumps: ['+1', '+5'], lines: ['De 1919 a 1920, e depois até 1925. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_falta', d: 3, art: 'sol-coroa', value: 19,
              ask: 'O próximo eclipse total do Sol no Brasil será em 2045. Quantos anos faltam, contando de 2026?',
              traps: { 21: 'Cuidado: 5 menos 6 não dá. Pegue uma dezena emprestada.', 20: 'Do 2026 ao 2046 seriam 20. É 2045.', 4: '4 é só do 2026 ao 2030. Falta até o 2045.', 15: '15 é do 2030 ao 2045. Falta o começo.' },
              show: { k: 'pulos', stops: ['2026', '2030', '2045'], jumps: ['+4', '+15'], lines: ['Do 2026 ao 2030, e depois até o 2045. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'sol-coroa', value: 29,
              ask: 'Imagine alguém com 10 anos em 2026. Que idade terá no eclipse de 2045?',
              traps: { 19: '19 são os anos que faltam. Some a idade de agora.', 10: '10 é a idade de hoje. Os anos vão passar.', 30: 'Do 2026 ao 2045 são 19 anos, e não 20.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }] }, line: 'Hoje: 10 anos.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '19', size: 19, tone: 'win' }] }, step: 1, line: 'Do 2026 ao 2045 passam 19 anos. Junte com a idade de hoje.' },
              ] },
            },
          ],
          fact: 'No mesmo dia, outra equipe fotografou o eclipse numa ilha da África.',
        },
        { ask: 'volta', fact: 'As fotos mostraram as estrelas um tiquinho fora do lugar, como Einstein tinha dito.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'luneta',
            ask: 'Einstein já era um cientista respeitado, e mesmo assim foram a Sobral medir. Na ciência, uma ideia nova só vale depois que...',
            right: { text: 'alguém testa e mostra que dá certo' },
            wrong: [
              { text: 'alguém famoso diz que é certa', trap: 'Fama não prova nada. Por isso foram medir.', show: ['olho'] },
              { text: 'muita gente vota nela', trap: 'Na ciência não se vota. Se mede.', show: ['luneta'] },
            ],
            teach: { art: ['olho', '→', 'luneta'], text: 'Na ciência, não basta dizer: é preciso medir. Em Sobral, a foto mostrou.', hint: 'Se ser famoso bastasse, por que viajar até Sobral?' },
          }],
          fact: 'Anos depois, Einstein disse que o céu do Brasil tinha respondido a pergunta dele.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'Sobral ___ in Brazil.', pt: 'Sobral fica no Brasil.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de um. Sobral é uma cidade só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['Sobral', 'is'], ['the stars', 'are']], hit: 1 },
              why: 'Uma cidade só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'Scientists ___ to Sobral in 1919.', pt: 'Cientistas vieram a Sobral em 1919.', right: 'came',
              wrong: [
                { text: 'come', trap: '"Come" é hoje, é sempre. 1919 já passou.' },
                { text: 'comed', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
              ],
              rule: { rows: [['hoje', 'come'], ['em 1919', 'came']], hit: 1 },
              why: 'O passado de "come" é "came".',
            },
            {
              k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
              text: 'How ___ photos did they take?', pt: 'Quantas fotos eles tiraram?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como luz e tempo. Foto se conta.' },
                { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quantas".' },
              ],
              rule: { rows: [['1, 2, 3 photos', 'many'], ['light, time', 'much']], hit: 0 },
              why: 'Fotos dá para contar: pedem "many".',
            },
          ],
          fact: 'Sobral tem até um museu sobre aquele dia: o Museu do Eclipse.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_mas', d: 2,
            ask: 'O céu estava nublado de manhã, ___ abriu bem na hora do eclipse.',
            right: { text: 'mas' },
            wrong: [
              { text: 'mais', trap: '"Mais" é de quantidade: mais água, mais um. Aqui é uma ideia contra a outra.' },
              { text: 'más', trap: '"Más" é o contrário de "boas".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['= porém', 'mas'], ['+ quantidade', 'mais']], hit: 0 },
            teach: { art: [], text: 'Se dá para trocar por "porém", é "mas".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Naquela manhã estava nublado, e as nuvens abriram bem a tempo.',
        },
        { ask: 'sonda', fact: 'A curva da luz era minúscula: como ver a grossura de uma moeda a uns 200 metros.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'mapa-americas',
            ask: 'Sobral fica no Ceará. Em que região do Brasil?',
            right: { text: 'Nordeste' },
            wrong: [
              { text: 'Sul', trap: 'O Sul é onde ficam Paraná, Santa Catarina e Rio Grande do Sul.', show: ['mapa-americas'] },
              { text: 'Norte', trap: 'O Norte é a região da Amazônia, como Pará e Amazonas.', show: ['rio-cheia'] },
            ],
            teach: { art: ['mapa-americas'], text: 'O Ceará fica no Nordeste, com céu aberto e Sol forte quase o ano todo.', hint: 'O Ceará é vizinho de Pernambuco e da Paraíba.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Einstein era um cientista respeitado, mas precisou provar a ideia. Por que é importante testar, mesmo quando alguém importante diz que é verdade?',
        title: 'Por que testar',
        lesson: 'Em 1919, num eclipse em Sobral, no Ceará, cientistas fotografaram estrelas perto do Sol tapado. As fotos mostraram a luz fazendo curva, como Einstein tinha previsto. Na ciência, uma ideia só vale depois de testada.',
      },
    },
  ],
};
