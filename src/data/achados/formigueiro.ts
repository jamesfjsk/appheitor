import type { Find } from './types';

/**
 * Fatos conferidos (saúva, gênero Atta): come o fungo que cultiva e não a folha; formigas plantam fungo há uns 50 milhões
 * de anos (Schultz e Brady 2008); ninho de Atta laevigata desce até 7 m (Moreira et al. 2004); colônia adulta passa de
 * 5 milhões; operária não vira rainha, e sem rainha a colônia acaba.
 */
export const FORMIGUEIRO: Find = {
  id: 'formigueiro',
  place: 'sitio',
  name: 'Formigueiro',
  reveal: 'É de saúva! Moram milhões aqui dentro, e nenhuma manda nas outras.',
  mystery: {
    ask: 'De quem é este buraco?',
    options: [
      { text: 'Tatu', art: 'tag-tatu' },
      { text: 'Minhoca', art: 'tag-minhoca' },
      { text: 'Formiga', art: 'tag-formiga' },
    ],
    right: 2,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [505, 64, 42], [240, 120, 112], [485, 95, 128], [320, 235, 132], [110, 90, 122],
    [90, 290, 124], [470, 430, 160], [620, 200, 140], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'folha-cortada',
        ask: 'É casa de formiga! Elas levam folha para o fundo o dia todo. Para quê?',
        right: { text: 'Adubar uma horta', art: 'fungo' },
        wrong: [
          { text: 'Comer as folhas', trap: 'Esta formiga quase não come folha. Ela pica tudo e guarda no escuro.', show: ['formiga', '≠', 'folha-cortada'] },
          { text: 'Fazer o telhado', art: 'cabana', trap: 'O telhado já existe: é o próprio chão, em cima delas.', show: ['cabana'] },
        ],
        teach: { art: ['folha-cortada', '→', 'fungo'], text: 'A folha picada alimenta um fungo branco. É o fungo que elas comem.', hint: 'Elas não comem a folha. Lá no escuro, a folha picada faz crescer uma coisa branca. Quem faz coisa crescer está fazendo o quê?' },
      }],
      fact: 'As formigas plantam fungo há mais de 50 milhões de anos. As pessoas plantam há uns 10 mil.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_ordem', d: 1, art: 'formiga', value: 34,
          ask: '4 fileiras de 8 formigas levam folha, e mais 2 vão na frente. Quantas são?',
          traps: { 32: 'Faltou contar as 2 da frente.', 40: 'Você somou 8 com 2 primeiro. As 2 não estão em todas as fileiras.', 14: 'Você somou tudo. São 4 fileiras, com 8 em cada uma.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 4, cols: 8, extra: 2, extraThing: 'obj:formiga' }, line: 'Primeiro as fileiras: 4 vezes 8.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 4, cols: 8, extra: 2, extraThing: 'obj:formiga' }, step: 1, line: 'Depois chegam as 2 da frente.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_ordem', d: 2, art: 'formiga', value: 53,
          ask: '6 fileiras de 8 formigas levam folha, e mais 5 abrem o caminho. Quantas são?',
          traps: { 48: 'Faltou contar as 5 que abrem o caminho.', 78: 'Você somou 8 com 5 primeiro. As 5 não estão em todas as fileiras.', 19: 'Você somou tudo. São 6 fileiras, com 8 em cada uma.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 6, cols: 8, extra: 5, extraThing: 'obj:formiga' }, line: 'Primeiro as fileiras: 6 vezes 8.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 6, cols: 8, extra: 5, extraThing: 'obj:formiga' }, step: 1, line: 'Depois chegam as 5 que abrem o caminho.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'formiga', value: 57,
          ask: 'Saíram 9 fileiras de 8 formigas. 15 se perderam na chuva. Quantas voltaram?',
          traps: { 72: '72 saíram. Agora tire as 15 que se perderam.', 87: 'As 15 se perderam: a conta é de tirar.', 67: 'Quase. Tire 10 e depois tire mais 5.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 9, cols: 8 }, line: 'Saíram 9 vezes 8. Conte de 8 em 8.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '57', size: 57, tone: 'win' }, { label: '15', size: 15, tone: 'out' }] }, step: 1, line: 'Dessas 72, 15 não voltaram.' },
          ] },
        },
      ],
      fact: 'Cada bola branca é uma horta. Um ninho grande tem centenas de salas, às vezes mais de mil.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'trilha',
        ask: 'Passei o dedo no meio do caminho delas, e elas se perderam. Por quê?',
        right: { text: 'O cheiro do chão sumiu' },
        wrong: [
          { text: 'Elas levaram um susto', trap: 'Com susto elas correriam para longe. Elas ficaram ali, procurando alguma coisa.', show: ['trilha-apagada'] },
          { text: 'Elas são cegas', trap: 'Elas enxergam pouco, mas já era assim antes. O que mudou foi o chão.', show: ['trilha', '≠', 'trilha-apagada'] },
        ],
        teach: { art: ['trilha', '→', 'trilha-apagada'], text: 'Cada formiga deixa um cheiro no chão, e a outra segue. O dedo apagou esse rastro.', hint: 'Elas andam com as antenas no chão. O que elas seguem que a gente não vê?' },
      }],
      fact: 'É por isso que elas andam em fila: uma segue o rastro da outra.',
    },
    { ask: 'volta', fact: 'Há formiga de vários tamanhos. Entre as operárias, as maiores são os soldados e têm a mordida mais forte.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_a_an', d: 1, ask: 'Complete a placa em inglês.',
          text: 'It is ___ ant.', pt: 'É uma formiga.', right: 'an',
          wrong: [
            { text: 'a', trap: '"Ant" começa com som de vogal. Antes de vogal, o inglês usa "an".' },
            { text: 'many', trap: '"Many" é para muitas. Aqui é uma formiga só.' },
          ],
          rule: { rows: [['a', 'leaf'], ['an', 'ant']], hit: 1 },
          why: 'Antes de som de vogal vem "an": an ant.',
        },
        {
          k: 'lacuna', skill: 'ing_there', d: 2, ask: 'Complete a placa em inglês.',
          text: 'There ___ many ants here.', pt: 'Há muitas formigas aqui.', right: 'are',
          wrong: [
            { text: 'is', trap: '"There is" é para uma só. Aqui são muitas.' },
            { text: 'have', trap: '"Have" é ter na mão, ser dono. Para dizer "há", o inglês usa "there".' },
          ],
          rule: { rows: [['uma', 'there is'], ['muitas', 'there are']], hit: 1 },
          why: 'Muitas pedem "there are".',
        },
        {
          k: 'lacuna', skill: 'ing_can', d: 3, ask: 'Complete a placa em inglês.',
          text: 'An ant can ___ a big leaf.', pt: 'Uma formiga consegue carregar uma folha grande.', right: 'carry',
          wrong: [
            { text: 'carries', trap: 'Depois de "can" o verbo vem puro, sem mudar o final.' },
            { text: 'carrying', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
          ],
          rule: { rows: [['it', 'carries'], ['it can', 'carry']], hit: 1 },
          why: 'Depois de "can" o verbo vem puro.',
        },
      ],
      fact: 'Cada uma carrega uma folha mais pesada que ela mesma.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_concorda', d: 2, art: 'trilha',
        ask: 'As formigas ___ as folhas para casa.',
        right: { text: 'levam' },
        wrong: [
          { text: 'leva', trap: '"Leva" é para uma só: a formiga leva.' },
          { text: 'levão', trap: 'Essa palavra não existe. O som parece, mas não se escreve assim.' },
        ],
        viz: { k: 'pairs', steps: [], rows: [['a formiga', 'leva'], ['as formigas', 'levam']], hit: 1 },
        teach: { art: [], text: 'As formigas são muitas: elas "levam".', hint: 'Ache a linha certa.' },
      }],
      fact: 'Olhe a grandona: é a rainha. Todas as outras são filhas dela.',
    },
    { ask: 'sonda', fact: 'A casa desce até 7 metros. É mais que a altura de um sobrado!' },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'rainha',
        ask: 'Só a rainha põe os ovos da casa. Se ela morre, o que acontece?',
        right: { text: 'A casa vai se acabando' },
        wrong: [
          { text: 'Outra formiga vira rainha', trap: 'Aqui não dá. A rainha já cresce rainha, e as outras não viram.', show: ['formiga', '≠', 'rainha'] },
          { text: 'Nada muda', trap: 'Formiga vive pouco. Se não nasce nenhuma nova, quem vai trabalhar?', show: ['formiga'] },
        ],
        teach: { art: ['rainha', '→', 'ovos', '→', 'formiga'], text: 'Sem rainha não há ovos, e sem ovos não nasce formiga nova.', hint: 'Siga a fila: da rainha vêm os ovos, e dos ovos vêm as formigas. Agora tire a primeira.' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Aqui ninguém manda, e tudo funciona. Uma cidade de gente daria certo assim? Por quê?',
    sides: ['Daria certo, porque ', 'Não daria certo, porque '],
    title: 'Uma cidade sem ninguém mandando',
    lesson: 'As saúvas vivem aos milhões, plantam um fungo para comer e seguem o cheiro umas das outras. Nenhuma dá ordens, nem a rainha: ela só põe os ovos. Gente pensa diferente uma da outra, faz combinados e às vezes escolhe quem decide.',
  },
  // Visitas. Fatos conferidos: inseto tem 6 pernas e corpo em 3 partes; antena cheira e toca; casca dura por fora
  // (exoesqueleto), sem osso por dentro; respira por furinhos (espiráculos), sem pulmão; formiga pequena vai em cima
  // da folha protegendo contra moscas; rainha de saúva vive mais de 10 anos, operárias alguns meses; as rainhas novas
  // (içás, tanajuras) voam para fundar ninho e levam um pedacinho do fungo; túneis arejam a terra e deixam a água
  // entrar; formigas espalham sementes; formiga-de-correição monta ninho com o próprio corpo; não há formigas na
  // Antártida; ninho de saúva pode ter milhões de formigas.
  visits: [
    {
      angle: 'o corpo da formiga',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: quantas pernas tem uma formiga?',
        options: [
          { text: 'Quatro', art: 'tag-tatu' },
          { text: 'Seis', art: 'formiga' },
          { text: 'Oito, como a aranha', art: 'tag-aranha' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Seis pernas! Toda formiga é um inseto: seis pernas e o corpo em três partes.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'formiga',
            ask: 'Toda formiga tem duas anteninhas que não param de mexer. Para que elas servem?',
            right: { text: 'Para cheirar e tocar' },
            wrong: [
              { text: 'Para ouvir música', trap: 'A formiga sente o chão tremer, mas a antena é para cheiro e toque.', show: ['formiga'] },
              { text: 'Para pegar comida', art: 'folha', trap: 'Quem pega a comida é a boca, com pinças fortes.', show: ['folha-cortada'] },
            ],
            teach: { art: ['formiga', '→', 'folha'], text: 'A antena cheira e toca: é assim que ela acha a comida e reconhece as irmãs.', hint: 'Lembra do rastro no caminho? Com o que ela sente esse rastro?' },
          }],
          fact: 'A formiga corta a folha com a boca, que tem pinças como uma tesoura.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'formiga', value: 18,
              ask: 'Cada formiga tem 6 pernas. Quantas pernas têm 3 formigas?',
              traps: { 9: 'Você somou 6 e 3. São 6 pernas para cada uma das 3.', 12: 'Isso são 2 formigas. Falta mais uma.', 6: 'Isso é uma formiga só.' },
              show: { k: 'pulos', stops: ['0', '6', '12', '18'], jumps: ['+6', '+6', '+6'], lines: ['Cada pulo é uma formiga com 6 pernas. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'formiga', value: 8,
              ask: 'Contei 48 pernas de formiga embaixo de uma folha. Quantas formigas são?',
              traps: { 42: 'Você tirou 6 de 48. É quantas vezes o 6 cabe no 48.', 54: 'Somar faz crescer. Aqui as pernas são repartidas.', 6: '6 são as pernas de cada uma.', 48: '48 são as pernas, não as formigas.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:formiga', rows: 8, cols: 6 }, line: 'Separe as pernas de 6 em 6: uma fileira para cada formiga. Quantas fileiras?' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'formiga', value: 46,
              ask: 'Formiga tem 6 pernas, e aranha tem 8. Quantas pernas têm 5 formigas e 2 aranhas juntas?',
              traps: { 14: 'Isso é uma formiga e uma aranha. São 5 formigas e 2 aranhas.', 56: 'Você contou todas com 8 pernas. Formiga tem 6.', 42: 'Você contou todas com 6 pernas. Aranha tem 8.', 30: '30 são só as formigas. Faltam as aranhas.', 16: '16 são só as aranhas. Faltam as formigas.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }] }, line: 'Cinco formigas de 6 pernas: trinta.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '30', size: 30, tone: 'base' }, { label: '8', size: 8, tone: 'win' }, { label: '8', size: 8, tone: 'win' }] }, step: 1, line: 'Agora as duas aranhas, de 8. Junte tudo: quarenta e seis.' },
              ] },
            },
          ],
          fact: 'O fungo da horta só cresce bem lá dentro, no escuro e na umidade.',
        },
        { ask: 'volta', fact: 'Formiga não tem pulmão: o ar entra por furinhos dos lados do corpo.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'formiga',
            ask: 'Uma formiga cai do alto de uma árvore e sai andando. Uma pessoa que caísse da mesma altura se machucaria. Por quê?',
            right: { text: 'Ela é pequena e leve: o ar a freia' },
            wrong: [
              { text: 'O osso dela é mais forte', trap: 'Formiga nem tem osso por dentro. É o tamanho pequeno e leve que salva.', show: ['osso-quebrado'] },
              { text: 'Ela cai sempre de pé', trap: 'Ela cai de qualquer jeito. É leve demais para bater forte.', show: ['formiga'] },
            ],
            teach: { art: ['folha', '≠', 'pedra'], text: 'Coisa pequena e leve cai devagar, freada pelo ar, e bate de leve no chão.', hint: 'Solte uma folha e uma pedra ao mesmo tempo. Qual cai devagar?' },
          }],
          fact: 'Por fora, ela tem uma casca dura, como uma armadura. Por dentro, não tem osso.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One ant, two ___.', pt: 'Uma formiga, duas formigas.', right: 'ants',
              wrong: [
                { text: 'ant', trap: '"Ant" é uma só. Para duas, ganha "s".' },
                { text: 'antes', trap: 'Em inglês o plural de "ant" é só com "s", sem "e".' },
              ],
              rule: { rows: [['uma', 'ant'], ['mais de uma', 'ants']], hit: 1 },
              why: 'Mais de uma: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
              text: 'An ant ___ six legs.', pt: 'Uma formiga tem seis pernas.', right: 'has',
              wrong: [
                { text: 'have', trap: '"Have" anda com I, you, we e they. Uma formiga é "it".' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui ela tem.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Uma formiga só: "has".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The ant ___ leaves every day.', pt: 'A formiga carrega folhas todo dia.', right: 'carries',
              wrong: [
                { text: 'carry', trap: 'Com uma formiga só ("it"), o verbo de todo dia ganha "s".' },
                { text: 'carrying', trap: '"Carrying" é agora, com "is" antes. Aqui é todo dia.' },
              ],
              rule: { rows: [['I · you · we · they', 'carry'], ['he · she · it', 'carries']], hit: 1 },
              why: 'Com "it", o verbo de todo dia ganha "s": carries.',
            },
          ],
          fact: 'Em cima da folha às vezes vai uma formiguinha de guarda, espantando moscas.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'formiga',
            ask: 'Dizemos que alguém é "formiguinha" quando essa pessoa...',
            right: { text: 'trabalha e guarda para depois' },
            wrong: [
              { text: 'é muito pequena', trap: 'Pode ser pequena ou grande. O apelido fala do jeito de trabalhar e guardar.', show: ['formiga'] },
              { text: 'pica os outros', trap: 'Quem pica é o marimbondo. Formiguinha é quem trabalha e guarda.', show: ['formiga'] },
            ],
            teach: { art: ['formiga', '→', 'folha'], text: 'A formiga trabalha o dia todo e guarda comida para depois. Daí o apelido.', hint: 'O que as formigas daqui fazem o dia inteiro?' },
          }],
          fact: 'A rainha pode viver mais de 10 anos. As operárias vivem alguns meses.',
        },
        { ask: 'sonda', fact: 'Estes bichinhos brancos são as larvas, as formigas bebês. Elas comem o fungo da horta.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'rainha',
            ask: 'Num dia de calor depois da chuva, saem do ninho formigas com asas, as tanajuras. Para quê?',
            right: { text: 'Para fazer um formigueiro novo' },
            wrong: [
              { text: 'Para fugir da chuva', trap: 'Elas saem justo depois da chuva, com a terra mole para cavar.', show: ['nuvem-chuva'] },
              { text: 'Para buscar folha no alto', trap: 'Quem busca folha são as operárias, sem asas. As de asa saem uma vez só.', show: ['folha'] },
            ],
            teach: { art: ['formiga', '→', 'rainha'], text: 'As tanajuras são rainhas novas. Voam, acham um lugar longe e cavam uma casa nova.', hint: 'Se ficassem todas no mesmo ninho para sempre, o que nunca existiria?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'E se você ficasse do tamanho de uma formiga por um dia? O que faria?',
        title: 'Do tamanho de uma formiga',
        lesson: 'A formiga é um inseto: seis pernas, corpo em três partes, antenas para cheirar e tocar e uma casca dura por fora. Pequena e leve, ela cai de alto sem se machucar.',
      },
    },
    {
      angle: 'juntas elas mudam a terra',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: as formigas ajudam ou atrapalham a natureza?',
        options: [
          { text: 'Só atrapalham', art: 'folha-cortada' },
          { text: 'Ajudam muito', art: 'muda' },
          { text: 'Não fazem diferença', art: 'pedra' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Ajudam muito! Afofam a terra, espalham sementes e reciclam folhas. Só na plantação viram praga.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'raiz',
            ask: 'Os túneis delas deixam a terra cheia de buraquinhos. Isso é bom para as plantas?',
            right: { text: 'Sim: a água e o ar entram', art: 'gota' },
            wrong: [
              { text: 'Não: a planta cai no buraco', trap: 'Os túneis são finos. A raiz passa por eles e acha mais água e ar.', show: ['raiz'] },
              { text: 'Não muda nada', trap: 'Terra dura deixa a água escorrer por cima. Com buraquinhos, ela entra.', show: ['pedra'] },
            ],
            teach: { art: ['formiga', '→', 'raiz'], text: 'Pelos túneis entram água e ar, e a raiz cresce melhor.', hint: 'Por onde a chuva entra mais fácil: terra dura ou terra cheia de buraquinhos?' },
          }],
          fact: 'Elas levam sementes para casa. Às vezes a semente nasce longe da árvore-mãe.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_metade', d: 1, art: 'formiga', value: 20,
              ask: 'Numa trilha há 40 formigas. Metade vai e metade volta. Quantas estão indo?',
              traps: { 40: '40 é a trilha toda. Metade é dividir em 2 partes iguais.', 80: 'Isso é o dobro. Metade é a parte de 2.', 38: 'Você tirou 2 de 40. Metade é dividir por 2.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '20', size: 20, tone: 'win' }, { label: '20', size: 20, tone: 'base' }] }, line: 'Divida os 40 em duas partes iguais.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 2, art: 'formiga', value: 10,
              ask: 'Imagine 30 formigas numa folha. Um terço delas são guardas pequenas. Quantas guardas?',
              traps: { 27: 'Você tirou 3 de 30. Um terço é dividir em 3 partes iguais.', 3: '3 é em quantas partes dividir.', 20: '20 são dois terços. Um terço é uma parte só.', 15: '15 é a metade. Aqui são terços.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'win' }, { label: '10', size: 10, tone: 'base' }, { label: '10', size: 10, tone: 'base' }] }, line: 'Divida as 30 em três partes iguais. Uma parte são as guardas.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_porcento', d: 4, art: 'formiga', value: 20,
              ask: 'Imagine uma trilha com 80 formigas. 25% voltam sem folha. Quantas voltam sem folha?',
              traps: { 25: '25 é a porcentagem. A pergunta é quantas formigas.', 55: 'Você tirou 25 de 80. 25% é um quarto.', 60: '60 são as que voltam com folha.', 40: '40 é a metade. 25% é um quarto.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: '20', size: 20, tone: 'base' }, { label: '20', size: 20, tone: 'base' }, { label: '20', size: 20, tone: 'base' }, { label: '20', size: 20, tone: 'base' }] }, line: '25% é um quarto. Divida as 80 em 4 partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '20', size: 20, tone: 'win' }, { label: '20', size: 20, tone: 'base' }, { label: '20', size: 20, tone: 'base' }, { label: '20', size: 20, tone: 'base' }] }, step: 1, line: 'Uma parte volta sem folha.' },
              ] },
            },
          ],
          fact: 'Quando a rainha nova sai voando, ela leva na boca um pedacinho da horta de fungo.',
        },
        { ask: 'volta', fact: 'Na plantação, a saúva corta folha de laranjeira, de milho e de muito mais.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_ideia', d: 2, art: 'galho',
            ask: 'Algumas formigas fazem uma ponte com o próprio corpo para atravessar um buraco. O que isso mostra?',
            right: { text: 'Juntas fazem o que uma sozinha não faz' },
            wrong: [
              { text: 'Elas gostam de altura', trap: 'Não é gosto. Sem a ponte, nenhuma passaria.', show: ['galho'] },
              { text: 'A formiga do meio manda', trap: 'Ninguém manda: cada uma só segura a da frente.', show: ['formiga'] },
            ],
            teach: { art: ['formiga', '+', 'formiga', '→', 'galho'], text: 'Uma sozinha cai. Muitas presas umas nas outras viram ponte.', hint: 'Uma formiga sozinha conseguiria atravessar o buraco?' },
          }],
          fact: 'A formiga-de-correição nem tem casa fixa: anda em multidão e monta o ninho com o próprio corpo.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The ants ___ busy.', pt: 'As formigas estão ocupadas.', right: 'are',
              wrong: [
                { text: 'is', trap: '"Is" é para uma só. As formigas são muitas.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['it', 'is'], ['they · the ants', 'are']], hit: 2 },
              why: 'Para muitas: "are".',
            },
            {
              k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The ants ___ working now.', pt: 'As formigas estão trabalhando agora.', right: 'are',
              wrong: [
                { text: 'is', trap: '"Is" é para uma só. Para muitas: "are working".' },
                { text: 'do', trap: '"Do" não anda com "-ing". Agora, fazendo: "are working".' },
              ],
              rule: { rows: [['uma, agora', 'is working'], ['muitas, agora', 'are working']], hit: 1 },
              why: 'Muitas, agora: "are" + "-ing".',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ ants help the plants?', pt: 'As formigas ajudam as plantas?', right: 'Do',
              wrong: [
                { text: 'Does', trap: '"Does" é para uma só (he, she, it). Ants são muitas: "do".' },
                { text: 'Are', trap: '"Are" pede "-ing" ou um jeito de ser. Para perguntar o que fazem: "do".' },
              ],
              rule: { rows: [['I · you · we · they', 'do'], ['he · she · it', 'does']], hit: 0 },
              why: 'Para muitas: "do".',
            },
          ],
          fact: 'Cada formiga faz uma parte: umas cortam, outras carregam, outras cuidam da horta.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'formiga',
            ask: 'Há formiga em todos os continentes, menos em um. Qual?',
            right: { text: 'Antártida', art: 'gelo-rocha' },
            wrong: [
              { text: 'África', art: 'deserto', trap: 'A África tem formiga de montão, até as que andam em multidão.', show: ['deserto'] },
              { text: 'Europa', art: 'castelo', trap: 'Na Europa há muitas formigas, até no jardim das casas.', show: ['castelo'] },
            ],
            teach: { art: ['formiga', '≠', 'gelo-rocha'], text: 'Formiga precisa de calor. No gelo da Antártida, nenhuma consegue viver.', hint: 'Formiga precisa de calor. Que continente é todo coberto de gelo?' },
          }],
          fact: 'Um ninho de saúva pode ter alguns milhões de formigas, todas nascidas da mesma rainha.',
        },
        { ask: 'sonda', fact: 'As operárias limpam e alimentam as larvas: formiga cuida das irmãs.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'besouro-azul',
            ask: 'Qual destes NÃO é um inseto?',
            right: { text: 'A aranha', art: 'tag-aranha' },
            wrong: [
              { text: 'A formiga', art: 'formiga', trap: 'Conte: seis pernas e corpo em três partes. A formiga é inseto.', show: ['formiga'] },
              { text: 'O besouro', art: 'besouro-azul', trap: 'O besouro também tem seis pernas. É inseto.', show: ['besouro-azul'] },
            ],
            teach: { art: ['formiga', '=', 'besouro-azul', '≠', 'tag-aranha'], text: 'Formiga e besouro têm 6 pernas: são insetos. A aranha tem 8.', hint: 'Conte as pernas de cada um. Quem tem um número diferente?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'A formiga atrapalha a plantação, mas ajuda a terra. Você protegeria um formigueiro no seu quintal? Por quê?',
        sides: ['Eu protegeria, porque ', 'Eu não protegeria, porque '],
        title: 'Um formigueiro no quintal',
        lesson: 'As formigas afofam a terra, deixam a água e o ar entrarem, espalham sementes e trabalham juntas. Na plantação, a saúva corta muitas folhas e vira praga.',
      },
    },
  ],
};
