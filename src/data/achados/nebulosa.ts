import type { Find } from './types';

/**
 * Fatos conferidos: Nebulosa de Órion a uns 1.300 anos-luz, uns 24 de largura, visível a olho nu perto das Três Marias,
 * berçário de estrelas (NASA); o Sol tem uns 4,6 bilhões de anos e brilha por uns 10, depois incha em gigante vermelha;
 * o Homem Velho dos tupis usa estrelas de Órion (Germano Afonso), e Órion é o caçador dos gregos.
 */
export const NEBULOSA: Find = {
  id: 'nebulosa',
  place: 'observatorio',
  name: 'Nebulosa de Órion',
  reveal: 'É um berçário de estrelas! Numa noite escura, dá para ver do quintal, pertinho das Três Marias.',
  mystery: {
    ask: 'O que é esta mancha no céu?',
    options: [
      { text: 'Sujeira na lente', art: 'med-lente' },
      { text: 'Nuvem de gás', art: 'med-gas' },
      { text: 'Nuvem de chuva', art: 'med-chuva' },
    ],
    right: 1,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'nuvem-gas',
        ask: 'É uma nuvem de gás, muito maior que o Sol! O que está nascendo lá dentro?',
        right: { text: 'Estrelas', art: 'estrela-nova' },
        wrong: [
          { text: 'Gente de outro planeta', art: 'planeta-verde', trap: 'Até hoje, ninguém achou vida fora da Terra.', show: ['planeta-verde'] },
          { text: 'Chuva', art: 'gota', trap: 'Chuva é água. Esta nuvem é de gás, tão fina que você passaria por ela sem sentir.', show: ['gota', '≠', 'nuvem-gas'] },
        ],
        teach: { art: ['nuvem-gas', '→', 'estrela-nova'], text: 'O gás vai se juntando, aperta, esquenta e acende.', hint: 'O gás vai se juntando, aperta, esquenta… e acende. Foi assim que o nosso Sol nasceu.' },
      }],
      fact: 'O nosso Sol nasceu assim, há quase 5 bilhões de anos.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_falta', d: 1, art: 'sol', value: 6,
          ask: 'Um Sol de brinquedo brilha 10 horas com uma pilha. Já brilhou 4. Quantas horas faltam?',
          traps: { 14: 'Você somou. A pilha dura 10 horas ao todo.', 4: '4 é o que já passou. A pergunta é quanto falta.' },
          show: { k: 'desenho', steps: [{ viz: { k: 'bar', steps: [], parts: [{ label: 'já foram 4', size: 4, tone: 'base' }, { label: '6', size: 6, tone: 'win' }] }, step: 1, line: 'A barra inteira é 10. Conte do 4 até o 10.' }] },
        },
        {
          k: 'rodas', skill: 'mat_porcento', d: 3, art: 'sol', value: 50,
          ask: 'O Sol brilha por uns 10 bilhões de anos. Já se passaram 5 bilhões. Quantos por cento são?',
          traps: { 5: '5 são os bilhões de anos. A pergunta é quanto seria, se o total fosse 100.', 15: 'Não é somar. Que parte do 10 é o 5?' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '5', size: 5, tone: 'base' }, { label: '5', size: 5, tone: 'base' }] }, line: 'A barra inteira é 10, e vale 100%.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '5', size: 5, tone: 'base' }, { label: '5', size: 5, tone: 'base' }] }, step: 1, line: 'São duas partes iguais. Quanto do 100 cabe em cada uma?' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_porcento', d: 4, art: 'estrela-nova', value: 30,
          ask: 'Uma estrela pequena brilha por 40 bilhões de anos e já gastou 25%. Quantos bilhões faltam?',
          traps: { 10: '10 é o que ela já gastou. A pergunta é quanto falta.', 15: '25% não é 25. É uma parte de quatro.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 1, tone: 'out' }, { label: '10', size: 1, tone: 'win' }, { label: '10', size: 1, tone: 'win' }, { label: '10', size: 1, tone: 'win' }] }, line: '25% é uma parte de quatro. Reparta os 40 em 4.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 1, tone: 'out' }, { label: '10', size: 1, tone: 'win' }, { label: '10', size: 1, tone: 'win' }, { label: '10', size: 1, tone: 'win' }] }, step: 1, line: 'Tire a parte gasta e junte as outras.' },
          ] },
        },
      ],
      fact: 'As estrelas do meio são novinhas. Para uma estrela, claro!',
    },
    { ask: 'volta', fact: 'O rosa vem do hidrogênio, o gás mais comum do espaço.' },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'nuvem-gas',
        ask: 'A luz desta nuvem leva 1.300 anos para chegar aqui. Então, o que você está vendo?',
        right: { text: 'Como ela era antigamente' },
        wrong: [
          { text: 'Como ela está agora', trap: 'A luz que sai de lá agora só chega daqui a 1.300 anos.', show: ['nuvem-gas', '→', 'olho'] },
          { text: 'Como ela vai ser', trap: 'Ninguém vê o futuro. A luz que chega já saiu de lá faz tempo.', show: ['olho'] },
        ],
        teach: { art: ['nuvem-gas', '→', 'carta', '→', 'olho'], text: 'A luz é como uma carta que demorou no caminho: conta o que havia quando foi mandada.', hint: 'Pense numa carta que demorou muito no caminho. Quando você abre, ela fala de hoje?' },
      }],
      fact: 'Quando esta luz saiu de lá, faltavam uns 800 anos para Cabral chegar aqui.',
    },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
          text: 'I can see three ___.', pt: 'Eu consigo ver três estrelas.', right: 'stars',
          wrong: [
            { text: 'star', trap: '"Star" é uma só. Aqui são três.' },
            { text: 'starses', trap: 'Um "s" no fim já basta para mostrar que são várias.' },
          ],
          rule: { rows: [['1', 'star'], ['2, 3, 4…', 'stars']], hit: 1 },
          why: 'Mais de uma ganha "s" no fim.',
        },
        {
          k: 'lacuna', skill: 'ing_do', d: 2, ask: 'Complete a placa em inglês.',
          text: '___ you see the stars?', pt: 'Você vê as estrelas?', right: 'Do',
          wrong: [
            { text: 'Does', trap: '"Does" anda com he, she e it. Aqui é "you".' },
            { text: 'Are', trap: '"Are" é de ser e estar. Aqui a pergunta é sobre ver.' },
          ],
          rule: { rows: [['I · you · we · they', 'Do'], ['he · she · it', 'Does']], hit: 0 },
          why: 'Com "you", a pergunta começa com "do".',
        },
        {
          k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
          text: 'There are so ___ stars!', pt: 'Há tantas estrelas!', right: 'many',
          wrong: [
            { text: 'much', trap: '"Much" é para o que não se conta, como água e tempo. Estrela se conta.' },
            { text: 'very', trap: '"Very" quer dizer "muito" antes de um jeito: very big. Aqui é quantidade.' },
          ],
          rule: { rows: [['1, 2, 3 stars', 'many'], ['light, time', 'much']], hit: 0 },
          why: 'Estrelas dá para contar: pedem "many".',
        },
      ],
      fact: 'São umas duas mil estrelas novas, todas da mesma nuvem.',
    },
    {
      ask: [{
        k: 'ordem', skill: 'mun_ciencias', d: 3, ask: 'Como é a vida de uma estrela como o Sol? Ponha na ordem.',
        items: [
          { text: 'Nuvem de gás', art: 'nuvem-gas', when: 'no começo' },
          { text: 'Estrela amarela', art: 'sol', when: 'por uns 10 bilhões de anos' },
          { text: 'Gigante vermelha', art: 'gigante-vermelha', when: 'perto do fim' },
        ],
        spans: ['uns 50 milhões de anos', 'uns 10 bilhões de anos'],
        why: 'A nuvem aperta e acende. A estrela brilha por muito tempo. Perto do fim, incha e fica vermelha.',
      }],
      fact: 'O Sol também vai inchar um dia, daqui a uns 5 bilhões de anos. Dá tempo de jogar bastante.',
    },
    { ask: 'sonda', fact: 'Ela é tão larga que a luz demora mais de 20 anos para atravessar.' },
    {
      ask: [{
        k: 'escolha', skill: 'por_ha', d: 3,
        ask: 'Esta luz saiu de lá ___ 1.300 anos.',
        right: { text: 'há' },
        wrong: [
          { text: 'a', trap: 'Este é para o que ainda vem: daqui a um ano. A luz já saiu.' },
          { text: 'à', trap: '"À" é "a" + "a": vou à escola. Tempo que já passou pede "há".' },
        ],
        viz: { k: 'pairs', steps: [], rows: [['já passou', 'há'], ['ainda vem', 'a']], hit: 0 },
        teach: { art: [], text: 'O que já passou leva "há".', hint: 'Ache a linha certa.' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Nas mesmas estrelas, os gregos viram um caçador, e os tupis, um velho. O que você vê? Conte a história.',
    title: 'O meu desenho no céu',
    lesson: 'A Nebulosa de Órion é uma nuvem de gás onde nascem estrelas, perto das Três Marias. Povos diferentes imaginaram figuras diferentes nas mesmas estrelas: para os gregos, o caçador Órion; para os tupis, o Homem Velho.',
  },
  // Visitas. Cores: estrela azul é a mais quente, vermelha a mais fria, o Sol é amarelo e médio, as brancas ficam no
  // meio; em Órion, Betelgeuse é vermelha (no lugar do Sol passaria da órbita de Marte) e Rigel azulada; as Três Marias
  // são o cinto de Órion; povos antigos marcavam o plantio pelas estrelas; as estrelas novas acendem o gás da nebulosa.
  // Telescópios: Galileu em 1609; espelho maior junta mais luz; Hubble em 1990, James Webb em 2021, espelho de 18
  // pedaços de seis lados cobertos de ouro, a uns 1,5 milhão de km, vê o calor através da poeira; grandes telescópios no
  // Atacama; com binóculo a nebulosa aparece; discos de poeira em volta das estrelas novas (proplyds); "veem" sem acento.
  visits: [
    {
      angle: 'as cores das estrelas',
      mystery: {
        ask: 'Ela voltou! Hoje a pergunta é: qual cor de estrela é a mais quente?',
        options: [
          { text: 'Vermelha', art: 'gigante-vermelha' },
          { text: 'Amarela, como o Sol', art: 'sol' },
          { text: 'Azul', art: 'estrela-azul' },
        ],
        right: 2,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'A azul! No céu é o contrário da torneira: a estrela vermelha é a mais fria, e a azul, a mais quente.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'fogueira',
            ask: 'Na fogueira, a brasa fraca fica vermelha, e a parte mais quente fica amarela e branca. O que isso ensina sobre as estrelas?',
            right: { text: 'A cor mostra o calor' },
            wrong: [
              { text: 'A cor mostra o tamanho', art: 'gigante-vermelha', trap: 'Há estrela vermelha enorme e estrela vermelha pequena. A cor fala do calor.', show: ['gigante-vermelha'] },
              { text: 'A cor é tinta do espaço', art: 'pincel-tinta', trap: 'Ninguém pinta as estrelas. A cor vem do calor delas.', show: ['fogueira'] },
            ],
            teach: { art: ['gigante-vermelha', '→', 'sol', '→', 'estrela-azul'], text: 'Quanto mais quente, mais a cor vai do vermelho para o amarelo, o branco e o azul.', hint: 'Na fogueira, que cor tem a brasa quase apagando? E a parte mais forte?' },
          }],
          fact: 'Em Órion há uma estrela vermelha, Betelgeuse, e uma azulada, Rigel.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'cruz-estrelas', value: 21,
              ask: 'Órion tem 7 estrelas mais fortes. Você desenhou Órion 3 vezes. Quantas estrelas desenhou?',
              traps: { 10: 'Você somou 7 e 3. São 7 estrelas em cada um dos 3 desenhos.', 14: 'Isso são 2 desenhos. Falta um.', 7: '7 é um desenho só.' },
              show: { k: 'pulos', stops: ['0', '7', '14', '21'], jumps: ['+7', '+7', '+7'], lines: ['Cada pulo é um desenho com 7 estrelas. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_falta', d: 2, art: 'cruz-estrelas', value: 36,
              ask: 'Numa noite escura você contou 64 estrelas. Na noite de Lua cheia, só 28. Quantas a Lua escondeu?',
              traps: { 92: 'Você somou. A pergunta é quantas sumiram.', 44: 'Cuidado: 4 menos 8 não dá. Pegue uma dezena emprestada.', 28: '28 são as que você ainda viu.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '28', size: 28, tone: 'base' }, { label: '?', size: 36, tone: 'win' }] }, line: 'A barra inteira são as 64. Tire as 28 que você ainda viu.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'cruz-estrelas', value: 30,
              ask: 'Imagine 72 estrelas num pedaço do céu. Um terço são vermelhas, um quarto são azuis, e o resto é amarelo. Quantas amarelas?',
              traps: { 42: '42 são as vermelhas e as azuis juntas. A pergunta é do resto.', 48: 'Você só tirou as vermelhas. Faltam as azuis.', 54: 'Você só tirou as azuis. Faltam as vermelhas.', 24: '24 são as vermelhas.', 18: '18 são as azuis.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '24', size: 24, tone: 'out' }, { label: '18', size: 18, tone: 'out' }, { label: '?', size: 30, tone: 'win' }] }, line: 'Um terço de 72 é 24. Um quarto de 72 é 18.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '24', size: 24, tone: 'out' }, { label: '18', size: 18, tone: 'out' }, { label: '?', size: 30, tone: 'win' }] }, step: 1, line: 'Tire os dois do 72. O que sobra são as amarelas.' },
              ] },
            },
          ],
          fact: 'O Sol é uma estrela amarela: nem das mais quentes, nem das mais frias.',
        },
        { ask: 'volta', fact: 'Betelgeuse é tão grande que, no lugar do Sol, passaria da órbita de Marte.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'olho',
            ask: 'Uma lanterna forte lá longe e uma fraquinha bem perto parecem brilhar igual. O que isso ensina sobre as estrelas?',
            right: { text: 'O brilho engana: depende da distância' },
            wrong: [
              { text: 'As duas são iguais', trap: 'Uma é forte e a outra é fraca. Só parecem iguais por causa da distância.', show: ['olho'] },
              { text: 'Toda estrela brilha igual', art: 'sol', trap: 'Há estrelas muito mais fortes que o Sol, e outras bem mais fracas.', show: ['sol', '≠', 'estrela-azul'] },
            ],
            teach: { art: ['estrela-azul', '≠', 'olho'], text: 'Uma estrela fraca e perto pode parecer mais forte que uma enorme e longe.', hint: 'O que muda o brilho que chega ao seu olho, além da força da luz?' },
          }],
          fact: 'As Três Marias ficam no cinto do caçador Órion.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'This star ___ blue.', pt: 'Esta estrela é azul.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de uma. Aqui é uma estrela só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['this star', 'is'], ['these stars', 'are']], hit: 1 },
              why: 'Uma só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 2, ask: 'Complete a placa em inglês.',
              text: 'A blue star is ___ than the Sun.', pt: 'Uma estrela azul é mais quente que o Sol.', right: 'hotter',
              wrong: [
                { text: 'hot', trap: '"Hot" é só "quente". Aqui uma coisa é comparada com a outra.' },
                { text: 'hottest', trap: '"Hottest" é o mais quente de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['quente', 'hot'], ['mais quente que…', 'hotter']], hit: 1 },
              why: 'Comparando dois: "hotter than".',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ color is the star? It is red.', pt: 'De que cor é a estrela? É vermelha.', right: 'What',
              wrong: [
                { text: 'Where', trap: '"Where" pergunta onde. A resposta é uma cor.' },
                { text: 'Who', trap: '"Who" pergunta quem. A resposta é uma cor.' },
              ],
              rule: { rows: [['o quê, que cor', 'what'], ['onde', 'where'], ['quem', 'who']], hit: 0 },
              why: 'Para perguntar a cor: "what color".',
            },
          ],
          fact: 'Também há estrelas brancas: mais quentes que o Sol, mais frias que as azuis.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'estrela-nova',
            ask: 'Quando dizem que alguém "nasceu com estrela", quer dizer que a pessoa...',
            right: { text: 'tem sorte' },
            wrong: [
              { text: 'nasceu de noite', trap: 'Não tem a ver com a hora. É sobre as coisas darem certo.', show: ['terra-noite'] },
              { text: 'brilha no escuro', trap: 'Ninguém brilha no escuro. É um jeito de dizer outra coisa.', show: ['olho'] },
            ],
            teach: { art: ['estrela-nova'], text: 'Os antigos achavam que as estrelas mandavam na sorte. Ter estrela virou ter sorte.', hint: 'Os antigos achavam que as estrelas decidiam a vida das pessoas. Coisa boa ou ruim?' },
          }],
          fact: 'Povos antigos olhavam as estrelas para saber a época de plantar.',
        },
        { ask: 'sonda', fact: 'A nebulosa brilha porque as estrelas novas acendem o gás em volta delas.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_ciencias', d: 2, ask: 'Ponha as estrelas da mais fria para a mais quente.',
            items: [
              { text: 'Vermelha', art: 'gigante-vermelha', when: 'a mais fria' },
              { text: 'Amarela, como o Sol', art: 'sol', when: 'no meio' },
              { text: 'Azul', art: 'estrela-azul', when: 'a mais quente' },
            ],
            spans: ['mais quente', 'mais quente ainda'],
            why: 'Do vermelho para o amarelo e depois para o azul, a estrela vai ficando mais quente.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse dar nome a uma estrela, que nome daria? Por quê?',
        title: 'O nome da minha estrela',
        lesson: 'A cor de uma estrela mostra o calor dela: vermelha é a mais fria, amarela como o Sol fica no meio, e azul é a mais quente. Em Órion há as duas pontas: a vermelha Betelgeuse e a azulada Rigel.',
      },
    },
    {
      angle: 'os olhos que veem o céu',
      mystery: {
        ask: 'Ela voltou! Hoje a pergunta é: como a gente vê as estrelas escondidas dentro da poeira da nebulosa?',
        options: [
          { text: 'Com uma lanterna enorme', art: 'med-sol-fraco' },
          { text: 'Com um telescópio que vê calor', art: 'telescopio' },
          { text: 'Indo até lá de nave', art: 'med-nave' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Com um telescópio que vê calor! O James Webb enxerga através da poeira, como uma câmera de calor.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'telescopio',
            ask: 'Por que um telescópio grande enxerga coisas mais fracas que um pequeno?',
            right: { text: 'O espelho grande junta mais luz' },
            wrong: [
              { text: 'Ele fica mais perto das estrelas', trap: 'Alguns metros a mais não mudam nada. As estrelas estão longe demais.', show: ['telescopio'] },
              { text: 'Ele tem pilha mais forte', trap: 'O telescópio não acende nada. Ele só junta a luz que chega.', show: ['olho'] },
            ],
            teach: { art: ['olho', '≠', 'telescopio'], text: 'O telescópio é um olho gigante: quanto maior o espelho, mais luz ele junta.', hint: 'No quarto escuro, a pupila do seu olho cresce. Para quê?' },
          }],
          fact: 'Galileu foi um dos primeiros a apontar uma luneta para o céu, em 1609.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'telescopio', value: 40,
              ask: 'Um telescópio pequeno mostra 8 estrelas numa mancha. Um grande mostra 5 vezes mais. Quantas?',
              traps: { 13: 'Você somou 8 e 5. São 5 vezes o 8.', 32: 'Isso são 4 vezes. São 5.', 48: 'Isso são 6 vezes. São 5.' },
              show: { k: 'pulos', stops: ['0', '8', '16', '24', '32', '40'], jumps: ['+8', '+8', '+8', '+8', '+8'], lines: ['Cada pulo é mais 8 estrelas. Dê cinco pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_falta', d: 2, art: 'telescopio', value: 31,
              ask: 'O Hubble foi para o espaço em 1990, e o James Webb em 2021. Quantos anos entre os dois?',
              traps: { 11: 'Você contou só do 2010 ao 2021. Comece no 1990.', 21: 'Do 2000 ao 2021 são 21. Falta o pulo do 1990 ao 2000.', 30: 'Do 1990 ao 2020 são 30. Ainda falta um ano.' },
              show: { k: 'pulos', stops: ['1990', '2000', '2021'], jumps: ['+10', '+21'], lines: ['Ande do 1990 até o 2000, depois até o 2021. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'telescopio', value: 69,
              ask: 'O espelho do James Webb tem 18 pedaços. Imagine 4 espelhos iguais, mas um perdeu 3 pedaços. Quantos pedaços ao todo?',
              traps: { 72: 'Faltou tirar os 3 que se perderam.', 75: 'Os 3 perdidos saem, não entram.', 54: 'Isso são 3 espelhos. São 4.', 25: 'Você somou tudo. São 4 vezes 18.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 4 }, () => ({ label: '18', size: 18, tone: 'base' as const })) }, line: 'Quatro espelhos de 18: setenta e dois.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '?', size: 69, tone: 'win' }, { label: '3', size: 3, tone: 'out' }] }, step: 1, line: 'Tire os 3 pedaços que se perderam.' },
              ] },
            },
          ],
          fact: 'O espelho do James Webb tem 18 pedaços de seis lados, cobertos de ouro.',
        },
        { ask: 'volta', fact: 'Os telescópios grandes ficam no alto de montanhas, longe das luzes da cidade.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'med-cidade',
            ask: 'Na cidade, quase não se vê a nebulosa. No sítio, dá para ver. Por quê?',
            right: { text: 'A luz da cidade clareia o céu' },
            wrong: [
              { text: 'No sítio as estrelas ficam perto', trap: 'Elas estão longe igual. O que muda é o céu em volta.', show: ['olho'] },
              { text: 'A nebulosa foge da cidade', art: 'nuvem-gas', trap: 'Ela não se mexe por causa da gente. Está no mesmo lugar do céu.', show: ['nuvem-gas'] },
            ],
            teach: { art: ['med-cidade', '≠', 'olho'], text: 'A luz das ruas clareia o céu e apaga as estrelas fracas. No escuro, elas aparecem.', hint: 'Numa sala acesa, dá para ver uma lanterna fraquinha? E no escuro?' },
          }],
          fact: 'O Chile tem alguns dos maiores telescópios do mundo, no deserto do Atacama.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_can', d: 1, ask: 'Complete a placa em inglês.',
              text: 'We can ___ the stars.', pt: 'Nós conseguimos ver as estrelas.', right: 'see',
              wrong: [
                { text: 'sees', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'seeing', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['she', 'sees'], ['she can', 'see']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
              text: 'Galileo ___ the Moon in 1609.', pt: 'Galileu viu a Lua em 1609.', right: 'saw',
              wrong: [
                { text: 'see', trap: '"See" é hoje, é sempre. 1609 já passou.' },
                { text: 'seed', trap: 'Muitos verbos ganham "ed" no passado. Este muda inteiro.' },
              ],
              rule: { rows: [['hoje', 'see'], ['em 1609', 'saw']], hit: 1 },
              why: 'O passado de "see" é "saw".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'Webb is ___ than Hubble.', pt: 'O Webb é maior que o Hubble.', right: 'bigger',
              wrong: [
                { text: 'big', trap: 'Para comparar duas coisas, "big" vira "bigger".' },
                { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois.' },
              ],
              rule: { rows: [['grande', 'big'], ['maior que', 'bigger than']], hit: 1 },
              why: 'Comparando dois: "bigger than".',
            },
          ],
          fact: 'O James Webb fica longe: a uns 1,5 milhão de quilômetros da Terra.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 3, art: 'telescopio',
            ask: 'Os telescópios ___ muito longe.',
            right: { text: 'veem' },
            wrong: [
              { text: 'vê', trap: '"Vê" é para um só: o telescópio vê.' },
              { text: 'vêem', trap: 'Desde 2009, essa palavra se escreve sem o chapéu.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['o telescópio', 'vê'], ['os telescópios', 'veem']], hit: 1 },
            teach: { art: [], text: 'Para muitos, "veem": dois "e" e nenhum chapéu.', hint: 'Ache a linha certa.' },
          }],
          fact: 'Com um binóculo, do quintal, já dá para ver a nebulosa como uma manchinha.',
        },
        { ask: 'sonda', fact: 'Lá dentro há discos de poeira em volta das estrelas novas. Neles podem nascer planetas.' },
        {
          ask: [{
            k: 'ordem', skill: 'mun_historia', d: 2, ask: 'O que veio primeiro? Ponha na ordem.',
            items: [
              { text: 'Galileu aponta a luneta', art: 'luneta', when: '1609' },
              { text: 'Gente pisa na Lua', art: 'modulo-lunar', when: '1969' },
              { text: 'O Hubble vai para o espaço', art: 'telescopio', when: '1990' },
            ],
            spans: ['360 anos', '21 anos'],
            why: 'A luneta veio muito antes. Depois da Lua, o telescópio também subiu ao espaço.',
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você tivesse um telescópio por uma noite, para onde apontaria primeiro? Por quê?',
        title: 'Uma noite com o telescópio',
        lesson: 'Telescópio é um olho gigante: quanto maior o espelho, mais luz ele junta. O Hubble e o James Webb olham do espaço, acima do ar que embaça a vista, e o Webb enxerga o calor através da poeira.',
      },
    },
  ],
};
