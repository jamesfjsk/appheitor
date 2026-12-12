import type { Find } from './types';

/**
 * Fatos conferidos: cerâmica marajoara de 400 a 1400 d.C. (Museu Nacional, Schaan); urnas com ossos; a ilha não tem pedra;
 * casas em tesos, aterros feitos por eles, porque os campos alagam na chuva; serpentes e espirais em vermelho e preto sobre
 * branco; "pipoca" vem do tupi (pele estourada), "janela" do latim (portinha).
 */
export const MARAJO: Find = {
  id: 'marajo',
  place: 'sitio',
  name: 'Vaso marajoara',
  reveal: 'Ele foi feito na ilha de Marajó, quando o nome Brasil ainda nem existia.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Ovo', art: 'tag-ovo' },
      { text: 'Vaso', art: 'tag-vaso' },
      { text: 'Tartaruga', art: 'tag-tartaruga' },
    ],
    right: 1,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [80, 262, 44], [235, 320, 108], [235, 320, 158], [480, 320, 140], [360, 90, 140],
    [360, 290, 130], [110, 110, 140], [590, 430, 150], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 2, art: 'caco',
        ask: 'É um vaso! Ele veio de uma ilha que quase não tem pedra. Do que é feito?',
        right: { text: 'Barro queimado', art: 'barro' },
        wrong: [
          { text: 'Pedra', art: 'pedra', trap: 'Lá quase não há pedra. Teria que vir de muito longe.', show: ['pedra'] },
          { text: 'Madeira', art: 'tora', trap: 'Madeira enterrada apodrece. Este vaso ficou uns mil anos na terra.', show: ['tora'] },
        ],
        teach: { art: ['barro', '+', 'fogueira'], text: 'A mão dá a forma no barro mole, e o fogo deixa duro.', hint: 'É mole, a mão dá a forma, e o fogo deixa duro.' },
      }],
      fact: 'Ele tem uns mil anos e veio de uma ilha no Pará.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_metade', d: 1, art: 'caco', value: 12,
          ask: 'Outro vaso quebrou em 24 cacos. Já achamos a metade. Quantos cacos?',
          traps: { 48: '48 é o dobro. Metade é repartir em 2 partes iguais.', 22: 'Isso é tirar 2. Metade é repartir em 2 partes iguais.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 2, cols: 12, mark: 1 }, line: 'Reparta os 24 em 2 fileiras iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 2, cols: 12, mark: 1 }, step: 1, line: 'Fique com uma fileira só e conte.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 3, art: 'caco', value: 30,
          ask: 'Outro vaso quebrou em 40 cacos. Já achamos 3/4 deles. Quantos cacos?',
          traps: { 10: '10 é só um quarto. Achamos três quartos.', 12: 'O 4 diz em quantas partes repartir. O 3 diz quantas partes pegar.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 4, cols: 10, mark: 3 }, line: 'Reparta os 40 em 4 fileiras iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 4, cols: 10, mark: 3 }, step: 1, line: 'Agora pegue 3 fileiras e conte.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'caco', value: 27,
          ask: 'Outro vaso quebrou em 45 cacos. Ainda faltam 2/5. Quantos já achamos?',
          traps: { 18: '18 são os que faltam. A pergunta é quantos já achamos.', 9: '9 é só um quinto dos cacos.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 5, cols: 9, mark: 3 }, line: 'Reparta os 45 em 5 fileiras iguais.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:caco', rows: 5, cols: 9, mark: 3 }, step: 1, line: 'Faltam 2 fileiras. Conte as que já achamos.' },
          ] },
        },
      ],
      fact: 'Cada risco foi feito à mão. Esta volta enrolada é uma cobra.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3,
        ask: 'Na época da chuva, a água cobre os campos da ilha. Onde eles faziam as casas?',
        right: { text: 'Em morros que eles construíam', art: 'casa-morro' },
        wrong: [
          { text: 'Dentro de barcos', art: 'canoa', trap: 'Barco serve para viajar. Povoado com fogueira e vaso pesado pede chão firme.', show: ['fogueira', '≠', 'canoa'] },
          { text: 'Em cavernas', trap: 'A ilha é plana e quase não tem pedra. Não há caverna para morar.', show: ['pedra'] },
        ],
        teach: { art: ['barro', '→', 'casa-morro'], text: 'Eles juntaram terra até ficar mais alto que a água, e moraram em cima.', hint: 'Eles tinham muita terra e muita gente para carregar. Se a água sobe, o que dá para fazer com o chão?' },
      }],
      fact: 'Esses morros se chamam tesos. Muitos ainda estão lá.',
    },
    { ask: 'volta', fact: 'Em vasos assim eles guardavam os ossos de quem tinha morrido. Era um jeito de não esquecer.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_like', d: 1, ask: 'Complete a placa em inglês.',
          text: 'I ___ this pot.', pt: 'Eu gosto deste vaso.', right: 'like',
          wrong: [
            { text: 'likes', trap: 'O "s" no fim é para he, she e it. Com I não entra.' },
            { text: 'liking', trap: 'O "ing" é para o que está acontecendo agora. Gostar, o inglês diz sem ele.' },
          ],
          rule: { rows: [['I', 'like'], ['she', 'likes']], hit: 0 },
          why: 'Com I, o verbo fica puro: I like.',
        },
        {
          k: 'lacuna', skill: 'ing_a_an', d: 2, ask: 'Complete a placa em inglês.',
          text: 'This is ___ old pot.', pt: 'Este é um vaso velho.', right: 'an',
          wrong: [
            { text: 'a', trap: '"A" vem antes de som de consoante. "Old" começa com som de vogal.' },
            { text: 'on', trap: '"On" quer dizer "em cima de". Aqui falta "um".' },
          ],
          rule: { rows: [['new, big, red…', 'a'], ['old, orange, egg…', 'an']], hit: 1 },
          why: '"Old" começa com som de vogal: pede "an".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'They ___ this pot by hand.', pt: 'Eles fizeram este vaso à mão.', right: 'made',
          wrong: [
            { text: 'make', trap: '"Make" é hoje, é sempre. Isto já passou faz tempo.' },
            { text: 'maked', trap: 'Muitos verbos ganham "ed" no passado. Este muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'make'], ['há muito tempo', 'made']], hit: 1 },
          why: 'O passado de "make" é "made".',
        },
      ],
      fact: 'O vaso foi coberto de branco, e os riscos são vermelhos e pretos.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2,
        ask: 'Muitas palavras nossas vieram dos povos indígenas. Qual destas?',
        right: { text: 'Pipoca', art: 'pipoca' },
        wrong: [
          { text: 'Janela', trap: 'Janela veio do latim, com os portugueses. Queria dizer "portinha".' },
          { text: 'Futebol', trap: 'Futebol veio do inglês: "foot" é pé, e "ball" é bola.' },
        ],
        teach: { art: ['milho', '→', 'pipoca'], text: 'Em tupi, pipoca quer dizer "pele estourada".', hint: 'Em tupi, o nome dela quer dizer "pele estourada".' },
      }],
      fact: 'Mandioca, abacaxi e tatu também vieram do tupi.',
    },
    { ask: 'sonda', fact: 'Quem fez este vaso não deixou o nome escrito. Deixou o desenho.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Quem esteve aqui primeiro? Ponha na ordem.',
        items: [
          { text: 'Quem fez o vaso', art: 'casa-morro', when: 'há uns mil anos' },
          { text: 'Os navios de Portugal', art: 'caravela', when: 'em 1500' },
          { text: 'Você', art: 'heroi', when: 'hoje' },
        ],
        spans: ['uns 500 anos', 'mais de 500 anos'],
        why: 'Quando os navios chegaram, já havia povos morando aqui fazia milhares de anos.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se um vaso seu fosse achado daqui a mil anos, que desenho ele teria? Por quê?',
    title: 'O desenho do meu vaso',
    lesson: 'O povo da ilha de Marajó fazia vasos de barro com cobras e espirais há uns mil anos. Não deixou nada escrito, e é pelos desenhos que a gente conhece um pouco da vida deles.',
  },
  // Visitas. Fatos conferidos: a comida principal era peixe dos rios e lagos (Schaan); trigo e gado vieram com os
  // europeus; Marajó tem uns 40 mil km², quase a Suíça (41 mil), na foz do Amazonas, no Pará; a pororoca é a maré
  // subindo o rio; chuva de janeiro a junho; búfalos chegaram no fim do século 19, e a polícia de Soure anda neles;
  // engobo (barro) branco por baixo da pintura vermelha e preta de pigmentos minerais e carvão; desenho riscado e
  // pintado; urnas com rosto de gente; cerâmica queimada não volta a ser barro; artesãos do Pará (Icoaraci) ainda
  // fazem peças marajoaras.
  visits: [
    {
      angle: 'a vida na ilha das águas',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o que o povo do vaso mais comia?',
        options: [
          { text: 'Peixe', art: 'peixe' },
          { text: 'Pão de trigo', art: 'trigo' },
          { text: 'Carne de vaca', art: 'carne' },
        ],
        right: 0,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Peixe! Os rios e lagos davam comida o ano todo. Trigo e vaca só chegaram com os europeus.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'rio-cheia',
            ask: 'Perto da ilha, às vezes uma onda enorme sobe o rio, contra a corrente: a pororoca. O que empurra essa onda?',
            right: { text: 'A maré do mar subindo' },
            wrong: [
              { text: 'Um peixe gigante', art: 'peixe', trap: 'Nenhum peixe tem tanta força. A onda vem do mar inteiro.', show: ['peixe'] },
              { text: 'O vento forte', art: 'med-nuvem', trap: 'A pororoca chega até em dia sem vento, sempre na mesma época da maré.', show: ['med-nuvem'] },
            ],
            teach: { art: ['mar-fundo', '→', 'rio-cheia'], text: 'A maré sobe, o mar entra pela boca do rio e vira uma onda que corre rio acima.', hint: 'Na praia, o mar sobe e desce duas vezes por dia. Se ele sobe onde o rio chega...' },
          }],
          fact: 'A ilha de Marajó é quase do tamanho de um país inteiro, a Suíça.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'peixe', value: 20,
              ask: 'Imagine: 4 canoas voltaram da pesca, cada uma com 5 peixes. Quantos peixes?',
              traps: { 9: 'Você somou 4 e 5. São 5 peixes em cada uma das 4 canoas.', 15: 'Isso são 3 canoas. Falta uma.', 25: 'Isso são 5 canoas. Voltaram 4.' },
              show: { k: 'pulos', stops: ['0', '5', '10', '15', '20'], jumps: ['+5', '+5', '+5', '+5'], lines: ['Cada pulo é uma canoa com 5 peixes. Dê quatro pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'peixe', value: 9,
              ask: 'Imagine 36 peixes repartidos igual entre 4 casas. Quantos peixes cada casa ganha?',
              traps: { 32: 'Você tirou 4 de 36. É repartir em 4 partes iguais.', 40: 'Somar faz crescer. Aqui os peixes são repartidos.', 4: '4 são as casas. A pergunta é quantos peixes cada uma ganha.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:peixe', rows: 4, cols: 9, mark: 1 }, line: 'Dê um peixe para cada casa, de novo e de novo. Cada fileira é uma casa.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:peixe', rows: 4, cols: 9, mark: 1 }, step: 1, line: 'Conte os peixes de uma casa só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'peixe', value: 21,
              ask: 'Imagine: 3 canoas trouxeram 12 peixes cada. No almoço, comeram 15. Quantos sobraram?',
              traps: { 36: '36 é o que chegou. Ainda falta tirar os 15 do almoço.', 51: 'Você somou os 15. Quem come tira peixe, não põe.', 30: 'Você somou 3, 12 e 15. São 3 vezes 12, e depois tira 15.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }, { label: '12', size: 12, tone: 'base' }] }, line: 'Três canoas de 12: trinta e seis peixes.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'out' }, { label: '21', size: 21, tone: 'win' }] }, step: 1, line: 'Tire os 15 do almoço. Sobram 21.' },
              ] },
            },
          ],
          fact: 'Eles também faziam estatuetas de barro, de gente e de bicho.',
        },
        { ask: 'volta', fact: 'Veja: o desenho de um lado se repete do outro, como num espelho.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 2, art: 'casa-morro',
            ask: 'Na cheia, a água cobre o campo entre um teso e outro. Qual o melhor jeito de visitar a casa vizinha?',
            right: { text: 'De canoa', art: 'canoa' },
            wrong: [
              { text: 'A pé, pelo campo', trap: 'O campo está debaixo d\'água. Andar ali é nadar.', show: ['rio-cheia'] },
              { text: 'Esperar a seca', trap: 'A cheia dura meses. Ninguém fica tanto tempo sem sair de casa.', show: ['casa-morro'] },
            ],
            teach: { art: ['rio-cheia', '→', 'canoa'], text: 'Quando a água sobe, o campo vira rio. E rio se atravessa de canoa.', hint: 'O campo virou um rio. Como se anda num rio?' },
          }],
          fact: 'Alguns vasos tinham a boca tampada por uma tampa, também de barro.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ many fish in the river.', pt: 'Há muitos peixes no rio.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma coisa só. Aqui são muitos peixes.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Muitos peixes: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The fish are ___ the water.', pt: 'Os peixes estão dentro da água.', right: 'in',
              wrong: [
                { text: 'on', trap: '"On" é em cima, encostado. O peixe está lá dentro.' },
                { text: 'at', trap: '"At" marca um ponto, como "at home". Para dentro da água, é "in".' },
              ],
              rule: { rows: [['dentro', 'in'], ['em cima', 'on'], ['embaixo', 'under']], hit: 0 },
              why: 'Dentro é "in".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The water ___ the fields every year.', pt: 'A água cobre os campos todo ano.', right: 'covers',
              wrong: [
                { text: 'cover', trap: 'Com uma coisa só ("it"), o verbo de todo ano ganha "s".' },
                { text: 'covering', trap: '"Covering" é agora, com "is" antes. Aqui é todo ano.' },
              ],
              rule: { rows: [['I · you · we · they', 'cover'], ['he · she · it', 'covers']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": covers.',
            },
          ],
          fact: 'Hoje a ilha é cheia de búfalos. Em Soure, até a polícia anda montada neles.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'rio-cheia',
            ask: 'Na ilha, dizem: "Na cheia, ninguém anda a pé." Aqui, "cheia" quer dizer...',
            right: { text: 'o tempo em que a água sobe' },
            wrong: [
              { text: 'a barriga depois do almoço', trap: 'Essa é outra cheia. A frase fala de andar a pé: é a água no chão.', show: ['peixe'] },
              { text: 'a Lua redonda', art: 'lua-cheia', trap: 'A Lua cheia não impede ninguém de andar. A frase fala da água.', show: ['lua-cheia'] },
            ],
            teach: { art: ['rio-cheia', '→', 'canoa'], text: 'A mesma palavra muda de sentido com a frase. Aqui, cheia é o tempo das águas altas.', hint: 'Por que alguém não conseguiria andar a pé na ilha?' },
          }],
          fact: 'Cacos com pedaço de desenho ajudam a montar o vaso de volta, como um quebra-cabeça.',
        },
        { ask: 'sonda', fact: 'Na ilha chove muito de janeiro a junho. No resto do ano, os campos secam.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'ilha',
            ask: 'Marajó fica no Pará, bem onde o maior rio do Brasil chega ao mar. Que rio é esse?',
            right: { text: 'Amazonas' },
            wrong: [
              { text: 'São Francisco', trap: 'O São Francisco chega ao mar lá no Nordeste, entre Sergipe e Alagoas.', show: ['mapa-americas'] },
              { text: 'Tietê', trap: 'O Tietê nem chega ao mar: corre para dentro do Brasil, até o rio Paraná.', show: ['mapa-americas'] },
            ],
            teach: { art: ['rio-cheia', '→', 'ilha'], text: 'O Amazonas atravessa a floresta inteira e chega ao mar bem ao lado de Marajó.', hint: 'É o rio que dá nome à maior floresta do Brasil.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Você gostaria de morar num lugar onde a água cobre o chão metade do ano? Por quê?',
        sides: ['Eu gostaria, porque ', 'Eu não gostaria, porque '],
        title: 'Morar na ilha das águas',
        lesson: 'Em Marajó, na foz do Amazonas, a água cobre os campos de janeiro a junho. O povo do vaso morava nos tesos, andava de canoa e comia muito peixe dos rios e lagos.',
      },
    },
    {
      angle: 'como o vaso foi feito',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: com que eles pintavam o vaso?',
        options: [
          { text: 'Tinta comprada pronta', art: 'pincel-tinta' },
          { text: 'Barro colorido e carvão', art: 'barro' },
          { text: 'Suco de frutas', art: 'laranja' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Com barro colorido e carvão! Não havia loja: tudo vinha da terra, moído e misturado com água.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'fogueira',
            ask: 'O barro mole vai ao fogo e sai duro. Se depois ele ficar na chuva, o que acontece?',
            right: { text: 'Continua duro' },
            wrong: [
              { text: 'Volta a ficar mole', art: 'barro', trap: 'Barro só seco amolece na água. Depois do fogo, ele muda para sempre.', show: ['barro'] },
              { text: 'Derrete todo', trap: 'Este vaso ficou mil anos na terra molhada e não derreteu.', show: ['caco'] },
            ],
            teach: { art: ['barro', '+', 'fogueira', '→', 'caco'], text: 'O fogo muda o barro para sempre. Por isso o vaso aguentou mil anos na terra molhada.', hint: 'Este vaso ficou mil anos debaixo da terra molhada. Ele amoleceu?' },
          }],
          fact: 'Antes de pintar, eles cobriam o vaso com um barro bem branco.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_horas', d: 1, art: 'fogueira', value: 4,
              ask: 'Imagine: o vaso entrou no fogo às 2 da tarde e saiu às 6. Quantas horas ficou no fogo?',
              traps: { 8: 'Você somou 2 e 6. A pergunta é quanto tempo passou do 2 até o 6.', 3: 'Você contou só 3 pulos. Do 2 ao 6 são 4.', 6: '6 é a hora em que saiu.' },
              show: { k: 'pulos', stops: ['2', '3', '4', '5', '6'], jumps: ['+1', '+1', '+1', '+1'], lines: ['Ande uma hora de cada vez, das 2 até as 6. Conte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 3, art: 'fogueira', value: 15,
              ask: 'Imagine: o vaso entrou no fogo às 9 da manhã e ficou 6 horas. No relógio de 24 horas, a que horas saiu?',
              traps: { 3: '3 da tarde, sim! Mas no relógio de 24 horas, depois do 12 vem 13, 14, 15.', 14: 'Você contou 5 horas. Foram 6.', 16: 'Você contou 7 horas. Foram 6.' },
              show: { k: 'pulos', stops: ['9', '11', '13', '15'], jumps: ['+2', '+2', '+2'], lines: ['Ande de 2 em 2 horas, a partir das 9. Depois do meio-dia vêm 13, 14, 15.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'tag-vaso', value: 32,
              ask: 'Imagine: o vaso tem 4 faixas. Cada faixa tem 6 cobras e 2 espirais. Quantos desenhos ao todo?',
              traps: { 24: '24 são só as cobras. Faltam as espirais.', 8: '8 é uma faixa só. São 4 faixas.', 12: 'Você somou 4, 6 e 2. Cada faixa tem 8 desenhos, e são 4 faixas.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'base' }, { label: '2', size: 2, tone: 'win' }] }, line: 'Numa faixa: 6 cobras e 2 espirais. Oito desenhos.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }] }, step: 1, line: 'Quatro faixas de 8: trinta e dois.' },
              ] },
            },
          ],
          fact: 'A espiral da cobra é um desenho que eles repetiam muito.',
        },
        { ask: 'volta', fact: 'O desenho foi riscado no barro com uma ponta e depois pintado por cima.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'caco',
            ask: 'Um vaso caiu e quebrou. Cacos com desenho são mais fáceis de juntar de volta. Por quê?',
            right: { text: 'O risco mostra onde cada um encaixa' },
            wrong: [
              { text: 'Desenho deixa o caco mais forte', trap: 'A tinta não dá força. O que ajuda é ver o risco continuar.', show: ['caco'] },
              { text: 'Caco pintado pesa menos', trap: 'O peso é quase o mesmo. O que ajuda é o desenho.', show: ['caco'] },
            ],
            teach: { art: ['caco', '+', 'caco', '→', 'tag-vaso'], text: 'O risco continua de um caco para o outro, como num quebra-cabeça.', hint: 'Como você monta um quebra-cabeça: só pela forma ou também pela figura?' },
          }],
          fact: 'Alguns vasos tinham um rosto de gente desenhado no alto.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The snakes ___ red and black.', pt: 'As cobras são vermelhas e pretas.', right: 'are',
              wrong: [
                { text: 'is', trap: '"Is" é para uma só. As cobras são duas.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['it', 'is'], ['they · the snakes', 'are']], hit: 2 },
              why: 'Para mais de uma: "are".',
            },
            {
              k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The pot ___ two snakes.', pt: 'O vaso tem duas cobras.', right: 'has',
              wrong: [
                { text: 'have', trap: '"Have" anda com I, you, we e they. O vaso é "it".' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui o vaso tem.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Um vaso só: "has".',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
              text: 'They ___ the pot a long time ago.', pt: 'Eles pintaram o vaso há muito tempo.', right: 'painted',
              wrong: [
                { text: 'paint', trap: '"Paint" é hoje, é sempre. Isso já passou faz tempo.' },
                { text: 'paints', trap: '"Paints" é de todo dia, para uma pessoa só. Isso já passou.' },
              ],
              rule: { rows: [['hoje', 'paint'], ['há muito tempo', 'painted']], hit: 1 },
              why: 'Já passou: "paint" ganha "ed".',
            },
          ],
          fact: 'Hoje, artesãos do Pará ainda fazem vasos com esses desenhos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_mas', d: 2,
            ask: 'O vaso quebrou, ___ os cacos guardaram o desenho.',
            right: { text: 'mas' },
            wrong: [
              { text: 'mais', trap: '"Mais" é de quantidade: mais água, mais um. Aqui é uma ideia contra a outra.' },
              { text: 'más', trap: '"Más" é o contrário de "boas".' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['= porém', 'mas'], ['+ quantidade', 'mais']], hit: 0 },
            teach: { art: [], text: 'Se dá para trocar por "porém", é "mas".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Cacos assim mostram que havia muitos vasos, de muitos tamanhos.',
        },
        { ask: 'sonda', fact: 'Os vasos pequenos serviam para comer e beber. Os grandes, para guardar.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'tag-vaso',
            ask: 'Qual destes NÃO é feito de barro?',
            right: { text: 'A canoa', art: 'canoa' },
            wrong: [
              { text: 'O vaso', art: 'tag-vaso', trap: 'O vaso é barro queimado no fogo.', show: ['barro', '+', 'fogueira'] },
              { text: 'O caco', art: 'caco', trap: 'O caco é um pedaço de vaso: também é barro.', show: ['caco'] },
            ],
            teach: { art: ['tag-vaso', '=', 'caco', '≠', 'canoa'], text: 'Vaso e caco são de barro queimado. A canoa é de madeira, cavada num tronco.', hint: 'Qual deles boia na água?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'O povo do vaso contava coisas com desenhos. Que desenho você faria para contar como é a sua casa?',
        title: 'Contar com desenhos',
        lesson: 'O vaso marajoara era feito de barro, coberto de branco, riscado e pintado de vermelho e preto com tintas tiradas da terra e do carvão. O fogo deixava tudo duro para sempre.',
      },
    },
  ],
};
