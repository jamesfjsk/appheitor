import type { Find } from './types';

/**
 * Fatos conferidos: o Cruzeiro do Sul tem quatro estrelas brilhantes e a pequena Épsilon, a "Intrometida"; o braço maior
 * prolongado umas 4,5 vezes chega ao polo sul celeste; a bandeira tem 27 estrelas (26 estados e o DF) e mostra o céu do
 * Rio na manhã de 15 de novembro de 1889; "Ordem e Progresso", lema positivista; de boa parte do hemisfério norte, como a
 * Europa, ela nunca nasce; a Polar não aparece no sul; o Saco de Carvão é uma nuvem escura ao lado; na constelação
 * guarani da Ema (Guyra Nhandu), a cabeça fica junto do Cruzeiro (Germano Afonso); a medida com o dedo esticado.
 */
export const CRUZEIRO: Find = {
  id: 'cruzeiro',
  place: 'observatorio',
  name: 'Cruzeiro do Sul',
  reveal: 'É o Cruzeiro do Sul. Ele está na bandeira do Brasil e ajuda a achar o lado sul.',
  mystery: {
    ask: 'Que desenho as estrelas fazem ali?',
    options: [
      { text: 'Uma cruz', art: 'med-cruz' },
      { text: 'Uma pipa', art: 'med-pipa' },
      { text: 'Um peixe', art: 'med-peixe' },
    ],
    right: 0,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 2, art: 'cruz-estrelas',
        ask: 'É uma cruz de estrelas! Os navegantes usavam essa cruz para quê?',
        right: { text: 'Achar o lado sul', art: 'bussola' },
        wrong: [
          { text: 'Saber a hora do almoço', trap: 'Para a hora, eles olhavam o Sol de dia. Esta cruz só aparece de noite.' },
          { text: 'Saber se ia chover', art: 'nuvem-chuva', trap: 'Estrela não avisa chuva. Com nuvem, ela nem aparece.', show: ['nuvem-chuva'] },
        ],
        teach: { art: ['cruz-estrelas', '→', 'bussola'], text: 'Estique o braço maior da cruz umas 4 vezes e meia. Ali embaixo fica o sul.', hint: 'O braço comprido da cruz aponta para um lado do mundo. Qual?' },
      }],
      fact: 'Ela só aparece bem no céu de quem mora na metade de baixo da Terra, como nós.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_falta', d: 1, art: 'bandeira', value: 22,
          ask: 'A bandeira tem 27 estrelas. 5 são da cruz. Quantas não são?',
          traps: { 32: 'Você somou. A pergunta é quantas sobram tirando as 5.', 5: '5 são as da cruz. A pergunta é das outras.', 27: '27 são todas. Tire as 5 da cruz.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '27', size: 27, tone: 'base' }] }, line: 'A bandeira tem 27 estrelas.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '5', size: 5, tone: 'out' }, { label: '22', size: 22, tone: 'win' }] }, step: 1, line: 'Tire as 5 da cruz e conte o resto.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_metade', d: 3, art: 'cruz-estrelas', value: 27,
          ask: 'O braço da cruz mede 6 dedos. O sul fica a 4 vezes e meia isso. Quantos dedos?',
          traps: { 24: '24 é 4 vezes. Falta a meia vez: a metade de 6.', 30: '30 é 5 vezes. São 4 vezes e meia.', 10: 'Você somou. É vezes: 4 vezes e meia o braço.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '3', size: 3, tone: 'base' }] }, line: 'Quatro braços de 6, e mais meio braço.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '6', size: 6, tone: 'base' }, { label: '3', size: 3, tone: 'base' }] }, step: 1, line: 'Meio braço é a metade de 6. Junte tudo.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'cruz-estrelas', value: 16,
          ask: 'O sul fica a 4 vezes e meia o braço de 8 dedos. Já medi 20 dedos. Quantos faltam?',
          traps: { 36: '36 é até o sul. Você já mediu 20: falta tirar.', 32: '32 é 4 vezes. Falta a meia vez, e depois tirar os 20.', 12: 'Faltou a meia vez: a metade de 8.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '8', size: 8, tone: 'base' }, { label: '4', size: 4, tone: 'base' }] }, line: 'Até o sul: quatro vezes 8, e mais a metade de 8.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '20', size: 20, tone: 'out' }, { label: '16', size: 16, tone: 'win' }] }, step: 1, line: 'Desse total, você já mediu 20. Quanto falta?' },
          ] },
        },
      ],
      fact: 'Cada estrela da bandeira é um estado do Brasil, e uma é o Distrito Federal. São 27 ao todo.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3, art: 'terra-azul',
        ask: 'Quem mora na Europa nunca vê esta cruz no céu. Por quê?',
        right: { text: 'A Terra redonda tapa a cruz' },
        wrong: [
          { text: 'Lá é sempre de dia', trap: 'Na Europa também tem noite, e muitas estrelas aparecem.' },
          { text: 'Lá o céu tem mais nuvens', art: 'nuvem-chuva', trap: 'Nem toda noite é nublada lá. Mesmo com céu limpo, ela não aparece.', show: ['nuvem-chuva'] },
        ],
        teach: { art: ['terra-azul', '→', 'cruz-estrelas'], text: 'A Terra é uma bola. Lá de cima, a barriga dela tapa o céu do sul.', hint: 'Fique de um lado de uma bola grande. Dá para ver o que está do outro lado?' },
      }],
      fact: 'Do mesmo jeito, de quase todo o Brasil não dá para ver a estrela que fica em cima do polo norte.',
    },
    { ask: 'volta', fact: 'Do lado dela há uma mancha escura no céu: é uma nuvem de poeira tapando as estrelas de trás.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There ___ five stars in the cross.', pt: 'Há cinco estrelas na cruz.', right: 'are',
          wrong: [
            { text: 'is', trap: '"Is" é para uma coisa só. São cinco estrelas.' },
            { text: 'have', trap: 'Para dizer "há", o inglês usa "there are", e não "have".' },
          ],
          rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
          why: 'Várias estrelas: "there are".',
        },
        {
          k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The cross is ___ the sky.', pt: 'A cruz está no céu.', right: 'in',
          wrong: [
            { text: 'on', trap: '"On" é em cima, encostado. Para o céu, o inglês diz "in".' },
            { text: 'under', trap: '"Under" é embaixo. A cruz está lá em cima, no céu.' },
          ],
          rule: { rows: [['no céu, na caixa', 'in'], ['na mesa, no chão', 'on'], ['embaixo', 'under']], hit: 0 },
          why: 'No céu é "in the sky".',
        },
        {
          k: 'lacuna', skill: 'ing_can', d: 3, ask: 'Complete a placa em inglês.',
          text: 'At night, we ___ see it from Brazil.', pt: 'De noite, conseguimos vê-la do Brasil.', right: 'can',
          wrong: [
            { text: 'cans', trap: '"Can" nunca ganha s.' },
            { text: 'can to', trap: 'Depois de "can", o verbo vem puro, sem "to".' },
          ],
          rule: { rows: [['consegue', 'can'], ['não consegue', "can't"]], hit: 0 },
          why: '"Can" e o verbo puro: can see.',
        },
      ],
      fact: 'Os guaranis veem ali uma ema enorme, feita de estrelas e de manchas escuras.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2, art: 'bandeira',
        ask: 'Na bandeira está escrito "Ordem e Progresso". O que quer dizer "progresso"?',
        right: { text: 'Melhorar e ir para a frente' },
        wrong: [
          { text: 'Ficar parado', trap: 'É o contrário. Progresso é avançar.' },
          { text: 'Ganhar uma briga', trap: 'Isso é vencer. Progresso fala de melhorar com o tempo.' },
        ],
        teach: { art: ['bandeira'], text: 'Progresso é melhorar aos poucos: mais escola, mais saúde, mais coisa boa.', hint: 'Pense em "progredir" na escola: passar de ano, aprender mais. Isso é ir para onde?' },
      }],
      fact: 'O céu da bandeira é o do Rio de Janeiro na manhã de 15 de novembro de 1889.',
    },
    { ask: 'sonda', fact: 'A estrela pequenininha da cruz tem apelido: Intrometida.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Ponha na ordem do tempo.',
        items: [
          { text: 'Os povos daqui olham o céu', art: 'cabana', when: 'há milhares de anos' },
          { text: 'Navios de Portugal usam a cruz', art: 'caravela', when: 'em 1500' },
          { text: 'Ela entra na bandeira', art: 'bandeira', when: 'em 1889' },
        ],
        spans: ['milhares de anos', '389 anos'],
        why: 'Os povos daqui já conheciam estas estrelas muito antes dos navios. A bandeira veio bem depois.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se você pusesse um desenho de estrelas numa bandeira sua, qual seria? Por quê?',
    title: 'A minha bandeira',
    lesson: 'O Cruzeiro do Sul é uma cruz de cinco estrelas que só se vê bem na metade de baixo da Terra. Ele aponta para o lado sul e está na bandeira do Brasil desde 1889.',
  },
  // Visitas. Achar o sul: o Cruzeiro é a menor das 88 constelações; ao lado ficam Alfa e Beta do Centauro, muito
  // brilhantes, e Alfa é do sistema de estrelas mais perto do Sol; o Falso Cruzeiro é maior, mais apagado e sem a quinta
  // estrela; visto de frente para o sul, o céu gira em volta do polo como ponteiro de relógio, uma volta em quase 24 h;
  // Acrux (embaixo) é a mais brilhante e Gacrux (em cima) é avermelhada; algumas estão a mais de 300 anos-luz; de frente
  // para o sul, o leste fica à esquerda. Céu indígena (Germano Afonso; Claude d'Abbeville, 1614): na Ema dos guaranis
  // (Guyra Nhandu), o Cruzeiro segura a cabeça (o Saco de Carvão) para ela não beber toda a água da Terra; a Ema no começo
  // da noite em junho avisa o inverno no sul e a seca no norte; o Homem Velho (estrelas de Órion e Touro), em dezembro,
  // avisa o verão; os guaranis usam o gnômon; os tupinambás ligavam a Lua às marés.
  visits: [
    {
      angle: 'achar o sul de verdade',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o que ajuda a achar a cruz no céu?',
        options: [
          { text: 'Duas estrelas brilhantes do lado', art: 'med-estrela' },
          { text: 'A Lua cheia', art: 'med-lua' },
          { text: 'Uma nuvem', art: 'med-nuvem' },
        ],
        right: 0,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Duas estrelas muito brilhantes! Elas ficam ao lado da cruz e apontam para ela.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'cruz-estrelas',
            ask: 'No céu há também um "Falso Cruzeiro", maior e mais apagado. Como saber qual é o de verdade?',
            right: { text: 'O verdadeiro é menor e tem a Intrometida' },
            wrong: [
              { text: 'O falso só aparece de dia', trap: 'De dia, a luz do Sol esconde as outras estrelas. Os dois aparecem de noite.', show: ['sol'] },
              { text: 'O falso pisca mais', trap: 'Perto do chão, toda estrela pisca. O que muda é o tamanho e a quinta estrelinha.', show: ['cruz-estrelas'] },
            ],
            teach: { art: ['cruz-estrelas', '≠', 'med-cruz'], text: 'O de verdade é menor, tem a estrelinha Intrometida e duas estrelas brilhantes ao lado. O falso é maior e não tem nada disso.', hint: 'Lembra da estrela pequenininha com apelido engraçado?' },
          }],
          fact: 'A mais brilhante das duas do lado é do grupo de estrelas mais perto do Sol.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_falta', d: 1, art: 'cruz-estrelas', value: 15,
              ask: 'Em volta da cruz, você quer contar 34 estrelas. Já contou 19. Quantas faltam?',
              traps: { 53: 'Você somou. A pergunta é quanto falta do 19 até o 34.', 10: 'Do 19 só até o 29. Faltam mais 5 até o 34.', 5: '5 é só do 29 até o 34. Faltou o pulo do 19 até o 29.' },
              show: { k: 'pulos', stops: ['19', '29', '34'], jumps: ['+10', '+5'], lines: ['Ande do 19 até o 34: primeiro até o 29, depois até o 34. Junte os pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_metade', d: 2, art: 'cruz-estrelas', value: 12,
              ask: 'De noite, a cruz gira em volta do sul e dá uma volta inteira em quase 24 horas. Em quantas horas ela dá meia volta?',
              traps: { 6: '6 horas é só um quarto de volta. Meia volta é a metade de 24.', 48: 'Isso é o dobro. Meia volta é a metade de 24.', 22: 'Você tirou 2. Metade é cortar em 2 partes iguais.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'meia volta', size: 12, tone: 'win' }, { label: 'meia volta', size: 12, tone: 'base' }] }, line: 'As 24 horas cortadas em duas partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: 'meia volta', size: 12, tone: 'win' }, { label: 'meia volta', size: 12, tone: 'base' }] }, step: 1, line: '10 e 10 dão 20. Sobram 4 para repartir.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 4, art: 'cruz-estrelas', value: 2,
              ask: 'Às 20 horas a cruz estava deitada. Ela fica em pé 6 horas depois. Que horas vai ser no relógio?',
              traps: { 26: 'Depois da meia-noite, o relógio volta a contar do 0. Conte de novo.', 14: 'Você voltou 6 horas. É 6 horas depois.', 4: '4 horas é só das 20 até a meia-noite. Faltam mais 2.' },
              show: { k: 'pulos', stops: ['20h', '0h', '2h'], jumps: ['+4', '+2'], lines: ['Das 20 até a meia-noite são 4 horas. Depois da meia-noite, mais 2.'] },
            },
          ],
          fact: 'De frente para o sul, a cruz vai girando de noite, como o ponteiro de um relógio.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'bussola',
            ask: 'O braço maior da cruz aponta para o sul. Ficando de frente para o sul, onde fica o leste?',
            right: { text: 'À sua esquerda' },
            wrong: [
              { text: 'À sua direita', trap: 'De frente para o sul, a direita é o oeste, onde o Sol se põe.', show: ['sol'] },
              { text: 'Atrás de você', trap: 'Atrás fica o norte. O leste é de um dos lados.', show: ['bussola'] },
            ],
            teach: { art: ['cruz-estrelas', '→', 'bussola'], text: 'De frente para o sul: o norte fica nas costas, o leste à esquerda e o oeste à direita.', hint: 'O Sol nasce no leste. De frente para o sul, de que lado ele nasce?' },
          }],
          fact: 'Com a cruz e um pouco de prática, dá para achar o sul sem bússola.',
        },
        { ask: 'volta', fact: 'A estrela de baixo é a mais brilhante da cruz. A de cima é avermelhada.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The stars ___ bright tonight.', pt: 'As estrelas estão brilhantes hoje à noite.', right: 'are',
              wrong: [
                { text: 'is', trap: '"Is" é para uma coisa só. As estrelas são várias.' },
                { text: 'am', trap: '"Am" só anda com I: I am.' },
              ],
              rule: { rows: [['I', 'am'], ['he, she, it', 'is'], ['you, we, they', 'are']], hit: 2 },
              why: 'Várias estrelas são "they": vai "are".',
            },
            {
              k: 'lacuna', skill: 'ing_contrario', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The sky is not bright. It is ___.', pt: 'O céu não está claro. Está escuro.', right: 'dark',
              wrong: [
                { text: 'hot', trap: '"Hot" é quente. O contrário de "bright" é escuro.' },
                { text: 'cold', trap: '"Cold" é frio. O contrário de "bright" é escuro.' },
              ],
              rule: { rows: [['bright', 'dark'], ['hot', 'cold'], ['big', 'small']], hit: 0 },
              why: 'O contrário de "bright" é "dark".',
            },
            {
              k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The real cross is ___ than the false one.', pt: 'A cruz de verdade é menor que a falsa.', right: 'smaller',
              wrong: [
                { text: 'small', trap: '"Small" é só pequena. Aqui a frase compara as duas.' },
                { text: 'smallest', trap: '"Smallest" é a menor de todas. Aqui só se comparam duas.' },
              ],
              rule: { rows: [['pequena', 'small'], ['menor que…', 'smaller'], ['a menor de todas', 'smallest']], hit: 1 },
              why: 'Comparando duas: "smaller".',
            },
          ],
          fact: 'De todos os desenhos de estrelas do céu, o Cruzeiro é o menor.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 2, art: 'cruz-estrelas',
            ask: 'As estrelas da cruz ___ de noite.',
            right: { text: 'brilham' },
            wrong: [
              { text: 'brilha', trap: '"Brilha" é para uma só: a estrela brilha.' },
              { text: 'brilhão', trap: 'Essa palavra não existe. O som parece, mas não se escreve assim.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['a estrela', 'brilha'], ['as estrelas', 'brilham']], hit: 1 },
            teach: { art: [], text: 'São várias estrelas: elas "brilham".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Em maio e junho, a cruz já fica bem alta no céu no começo da noite.',
        },
        { ask: 'sonda', fact: 'A luz de algumas estrelas da cruz viaja mais de 300 anos até chegar aos seus olhos.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'bussola',
            ask: 'Qual destes NÃO ajuda a achar o lado sul?',
            right: { text: 'Uma nuvem', art: 'nuvem-chuva' },
            wrong: [
              { text: 'O Cruzeiro do Sul', art: 'cruz-estrelas', trap: 'O braço maior da cruz aponta para o sul.', show: ['cruz-estrelas'] },
              { text: 'Uma bússola', art: 'bussola', trap: 'A bússola aponta para o norte, e o sul fica do lado contrário.', show: ['bussola'] },
            ],
            teach: { art: ['cruz-estrelas', '=', 'bussola', '≠', 'nuvem-chuva'], text: 'A cruz e a bússola mostram os lados do mundo. A nuvem anda com o vento, para qualquer lado.', hint: 'Qual deles muda de lugar com o vento?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você se perdesse no mato à noite, o que olharia primeiro para achar o caminho? Por quê?',
        title: 'Perdido à noite',
        lesson: 'O Cruzeiro do Sul é o menor desenho de estrelas do céu. Ele tem a estrelinha Intrometida e duas estrelas brilhantes ao lado, e assim não se confunde com o Falso Cruzeiro. O braço maior aponta para o sul.',
      },
    },
    {
      angle: 'o céu dos povos indígenas',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: para que os povos daqui usavam as estrelas?',
        options: [
          { text: 'Saber a época de plantar', art: 'milho' },
          { text: 'Enfeitar as casas', art: 'cabana' },
          { text: 'Fazer chover', art: 'nuvem-chuva' },
        ],
        right: 0,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Saber a época de plantar! O céu do começo da noite muda durante o ano e avisa quando chega o frio e quando chega o calor.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'cruz-estrelas',
            ask: 'Os guaranis contam que a cruz segura a cabeça da Ema do céu. A cabeça é uma mancha escura. O que é essa mancha?',
            right: { text: 'Uma nuvem de poeira no espaço' },
            wrong: [
              { text: 'Um buraco no céu', trap: 'Não é buraco. É poeira tapando as estrelas que ficam atrás.', show: ['nuvem-gas'] },
              { text: 'Uma nuvem de chuva', trap: 'Nuvem de chuva passa e some. Esta mancha está lá todo ano, no mesmo lugar.', show: ['nuvem-chuva'] },
            ],
            teach: { art: ['nuvem-gas', '→', 'cruz-estrelas'], text: 'É poeira lá no espaço, tão grossa que tapa a luz das estrelas de trás.', hint: 'Se ela fica sempre no mesmo lugar, todo ano, pode ser nuvem aqui de baixo?' },
          }],
          fact: 'Na lenda, a cruz segura a cabeça da Ema para ela não beber toda a água da Terra.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'milho', value: 36,
              ask: 'Imagine uma roça com 4 fileiras de 9 pés de milho. Quantos pés ao todo?',
              traps: { 13: 'Você somou 4 e 9. São 9 pés em cada uma das 4 fileiras.', 27: 'Isso são 3 fileiras. São 4.', 45: 'Isso são 5 fileiras. São 4.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:milho', rows: 4, cols: 9 }, line: '4 fileiras, com 9 pés em cada uma. Conte tudo.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_falta', d: 2, art: 'cruz-estrelas', value: 6,
              ask: 'A Ema aparece em junho. O Homem Velho, em dezembro. Quantos meses de um para o outro?',
              traps: { 18: 'Você somou. Conte os pulos de junho até dezembro.', 12: '12 é o número de dezembro. Conte de junho até lá.', 5: 'Quase. Conte cada pulo: de junho para julho já é 1.' },
              show: { k: 'pulos', stops: ['jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], jumps: ['+1', '+1', '+1', '+1', '+1', '+1'], lines: ['Cada pulo é um mês. Conte os pulos de junho até dezembro.'] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'milho', value: 2,
              ask: 'Imagine: o ano tem 12 meses. Num terço do ano a roça cresce, e na metade do ano a terra descansa. Quantos meses sobram para colher?',
              traps: { 8: 'Você tirou só o terço. Falta tirar a metade.', 6: 'Você tirou só a metade. Falta tirar o terço.', 3: 'Um terço de 12 é 4, e não 3. Reparta o 12 em 3 partes.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'terço: 4', size: 4, tone: 'out' }, { label: 'metade: 6', size: 6, tone: 'out' }, { label: '?', size: 2, tone: 'win' }] }, line: 'Um terço de 12 é 4. A metade de 12 é 6.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: 'terço: 4', size: 4, tone: 'out' }, { label: 'metade: 6', size: 6, tone: 'out' }, { label: '?', size: 2, tone: 'win' }] }, step: 1, line: 'Tire os dois pedaços do ano inteiro e veja o que sobra.' },
              ] },
            },
          ],
          fact: 'Quando o Homem Velho aparece no começo da noite, em dezembro, começa o verão no sul do Brasil.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'cruz-estrelas',
            ask: 'Os guaranis ensinam: quando a Ema aparece no começo da noite, o frio está chegando. Ela apareceu. O que fazer?',
            right: { text: 'Juntar lenha para o frio', art: 'fogueira' },
            wrong: [
              { text: 'Ir nadar no rio', art: 'rio-cheia', trap: 'Com o frio chegando, o rio fica gelado. Não é hora de nadar.', show: ['rio-cheia'] },
              { text: 'Esperar o calor', trap: 'O calor vem com o Homem Velho, lá em dezembro. Agora vem o frio.', show: ['sol'] },
            ],
            teach: { art: ['cruz-estrelas', '→', 'fogueira'], text: 'A Ema no céu de junho avisa que o inverno vem aí. É hora de se preparar para o frio.', hint: 'Se o céu avisa que vem frio, do que você vai precisar?' },
          }],
          fact: 'No norte do Brasil, onde quase não faz frio, a mesma Ema avisa que vem a época seca.',
        },
        { ask: 'volta', fact: 'Os tupinambás já sabiam que a Lua mexe com as marés. Um frade francês anotou isso em 1614.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The Ema ___ a long neck.', pt: 'A Ema tem um pescoço comprido.', right: 'has',
              wrong: [
                { text: 'have', trap: 'A Ema é uma só, "it". Com "it", "have" vira "has".' },
                { text: 'is', trap: '"Is" quer dizer "é". Para dizer "tem", vai "has".' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Com "it", "have" vira "has".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The Ema ___ in June.', pt: 'A Ema aparece em junho.', right: 'appears',
              wrong: [
                { text: 'appear', trap: 'Com "it", o verbo de sempre ganha "s".' },
                { text: 'appearing', trap: '"Appearing" pede "is" antes. Aqui é o de todo ano.' },
              ],
              rule: { rows: [['I · you · we · they', 'appear'], ['he · she · it', 'appears']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": appears.',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ does the Old Man appear? In December.', pt: 'Quando o Homem Velho aparece? Em dezembro.', right: 'When',
              wrong: [
                { text: 'Where', trap: '"Where" pergunta o lugar. A resposta é um mês.' },
                { text: 'Who', trap: '"Who" pergunta quem. A resposta é um mês.' },
              ],
              rule: { rows: [['quem', 'who'], ['onde', 'where'], ['quando', 'when']], hit: 2 },
              why: 'Para perguntar o tempo: "when".',
            },
          ],
          fact: 'O Homem Velho dos guaranis é feito com estrelas que outros povos chamam de Órion e Touro.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_escreve', d: 3,
            ask: 'Um desenho de estrelas no céu é uma…?',
            right: { text: 'constelação' },
            wrong: [
              { text: 'constelassão', trap: 'O som é de "ss", mas aqui se escreve com "ç", como em "coração".' },
              { text: 'constelaçao', trap: 'Falta o til em cima do "a". Sem ele, o fim não soa "ção".' },
            ],
            teach: { art: ['cruz-estrelas'], text: 'Desenho de estrelas é constelação: com "ç" e til, como "coração".', hint: 'Pense em "coração": como se escreve o fim?' },
          }],
          fact: 'Olhando as mesmas estrelas, cada povo inventou os seus próprios desenhos.',
        },
        { ask: 'sonda', fact: 'Os guaranis também usam o Sol: uma vara de pé no chão mostra as estações pelo tamanho da sombra.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'terra-azul',
            ask: 'A Ema aparece em junho e o Homem Velho em dezembro. Por que o céu do começo da noite muda durante o ano?',
            right: { text: 'A Terra dá a volta no Sol' },
            wrong: [
              { text: 'As estrelas mudam de lugar', trap: 'As estrelas quase não mudam de lugar umas em relação às outras. Quem se move somos nós.', show: ['cruz-estrelas'] },
              { text: 'A Lua tapa umas e outras', trap: 'A Lua tapa poucas, e muda toda noite. A troca do ano tem outro motivo.', show: ['lua-cheia'] },
            ],
            teach: { art: ['terra-azul', '→', 'sol'], text: 'Durante o ano, a Terra viaja em volta do Sol. Em cada época, a noite fica virada para um pedaço diferente do céu.', hint: 'O que a Terra faz em volta do Sol durante um ano inteiro?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você inventasse um desenho com as estrelas, que bicho seria? E o que ele avisaria?',
        title: 'O meu bicho do céu',
        lesson: 'Os guaranis veem no céu a Ema, com a cabeça presa pelo Cruzeiro do Sul, e o Homem Velho. Quando eles aparecem no começo da noite, avisam a chegada do frio ou do calor, e a época de plantar.',
      },
    },
  ],
};
