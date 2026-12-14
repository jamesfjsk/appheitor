import type { Find } from './types';

/**
 * Fatos conferidos: a história do cavalo de madeira vem dos poetas gregos e romanos (aparece na Odisseia, de Homero, de
 * uns 2.700 anos atrás, e é contada em detalhe na Eneida, de Virgílio); na lenda, a guerra durou 10 anos; o número de
 * soldados dentro muda de um autor para outro (30, 50, até milhares); Troia existiu: fica no morro de Hisarlik, na
 * Turquia, perto do mar, escavado desde 1870 (Schliemann), com várias cidades de épocas diferentes, uma em cima da outra;
 * o cavalo nunca foi achado; "presente de grego" é presente que traz prejuízo; Aquiles, herói da mesma guerra, só podia
 * ser ferido no calcanhar; vírus de computador que entra disfarçado ganhou o nome do cavalo.
 */
export const TROIA: Find = {
  id: 'troia',
  place: 'fogueira',
  name: 'Cavalo de Troia',
  reveal: 'É o Cavalo de Troia, de uma história grega muito antiga. Na história, ele estava cheio de soldados escondidos.',
  mystery: {
    ask: 'O que é essa sombra no pano?',
    options: [
      { text: 'Um cavalo de madeira', art: 'tag-cavalo-roda' },
      { text: 'Um cavalo de verdade', art: 'tag-cavalo' },
      { text: 'Uma carroça', art: 'tag-carroca' },
    ],
    right: 0,
    bet: 'Seu palpite fica pendurado aqui. Vamos acender a história para ver.',
  },
  // na imagem da peça: onde a cor aparece a cada passo
  // a sombra para antes da plataforma de rodas: as rodas entregariam a etiqueta certa
  shadowTo: 425,
  spots: [
    [440, 45, 50], [273, 305, 60], [190, 250, 85], [500, 90, 85], [140, 390, 75],
    [400, 150, 75], [440, 380, 70], [55, 280, 75], [300, 280, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 2, art: 'tag-cavalo-roda',
        ask: 'Na história, depois de 10 anos de guerra, os gregos deixaram um cavalo enorme na porta da cidade e fingiram ir embora. O que tinha dentro?',
        right: { text: 'Soldados escondidos', art: 'elmo-grego' },
        wrong: [
          { text: 'Comida de presente', art: 'presente', trap: 'Eles estavam em guerra com a cidade. Por que dariam comida ao inimigo?', show: ['presente'] },
          { text: 'Nada, era só enfeite', trap: 'Na história, o cavalo era oco por um motivo. Pense em quem queria entrar na cidade.' },
        ],
        teach: { art: ['tag-cavalo-roda', '+', 'elmo-grego', '→', 'portao'], text: 'Na história, o cavalo era oco. De noite, quem estava dentro saiu e abriu o portão da cidade.', hint: 'Ele era oco e enorme. Quem caberia lá dentro, esperando a noite?' },
      }],
      fact: 'É uma lenda muito antiga, contada por poetas há milhares de anos.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'elmo-grego', value: 30,
          ask: 'Imagine 12 soldados de um lado da barriga e 18 do outro. Quantos ao todo?',
          traps: { 6: 'Você tirou. Ao todo é juntar os dois lados.', 20: 'Você somou só o 8 do 18. Faltou o 10.', 28: 'Você somou só o 10 do 12. Falta o 2.' },
          show: { k: 'pulos', stops: ['12', '22', '30'], jumps: ['+10', '+8'], lines: ['Comece no 12. Pule 10, e depois mais 8.'] },
        },
        {
          k: 'rodas', skill: 'mat_cada', d: 3, art: 'elmo-grego', value: 6,
          ask: 'Imagine 30 soldados saindo do cavalo em grupos de 5. Quantos grupos?',
          traps: { 25: 'Você tirou 5. A pergunta é quantos grupos de 5 cabem em 30.', 35: 'Você somou. A pergunta é quantos grupos de 5 cabem em 30.', 5: 'Quase. 5 grupos de 5 são 25. Ainda sobram 5 soldados.', 7: 'Passou. 7 grupos de 5 seriam 35.' },
          show: { k: 'pulos', stops: ['0', '5', '10', '15', '20', '25', '30'], jumps: ['+5', '+5', '+5', '+5', '+5', '+5'], lines: ['Cada grupo leva 5 soldados. Conte os pulos de 5 até chegar a 30.'] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'elmo-grego', value: 6,
          ask: 'Imagine 30 soldados. 6 ficam no cavalo e os outros vão ao portão em grupos de 4. Quantos grupos?',
          traps: { 24: 'Esses são os que saíram. Falta dividir em grupos de 4.', 7: 'Você dividiu os 30. Tire antes os 6 que ficaram.', 9: 'Você juntou os 6 que ficaram. Eles não vão ao portão.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '6 ficaram', size: 6, tone: 'out' }, { label: 'saíram', size: 24, tone: 'base' }] }, line: 'Primeiro tire os 6 que ficaram dos 30.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:elmo-grego', rows: 6, cols: 4 }, line: 'Cada fileira é um grupo de 4. Conte as fileiras.' },
          ] },
        },
      ],
      fact: 'Ninguém sabe quantos cabiam. As versões antigas da história não dão o mesmo número.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2, art: 'presente',
        ask: '"Isso foi um presente de grego." O que a pessoa quer dizer?',
        right: { text: 'Foi um presente que trouxe problema' },
        wrong: [
          { text: 'Foi um presente caro', trap: 'O preço não importa aqui. Pense no que o cavalo fez com a cidade.' },
          { text: 'Foi um presente que veio da Grécia', trap: 'Pode ter vindo de qualquer lugar. A frase lembra o cavalo que os gregos deixaram.' },
        ],
        teach: { art: ['presente', '→', 'tag-cavalo-roda'], text: 'O "presente" dos gregos parecia bom e trouxe a derrota. Por isso chamamos assim o presente que traz prejuízo.', hint: 'Lembre o que estava dentro do cavalo. Ele ajudou ou atrapalhou a cidade?' },
      }],
      fact: 'Até um tipo de programa perigoso de computador ganhou o nome desse cavalo: ele entra fingindo ser outra coisa.',
    },
    { ask: 'volta', fact: 'Os moradores acharam que tinham ganhado a guerra. Festejaram e foram dormir.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There ___ soldiers inside.', pt: 'Há soldados dentro.', right: 'are',
          wrong: [
            { text: 'is', trap: '"There is" é para um só. Aqui são vários soldados.' },
            { text: 'has', trap: '"Has" é ter. Para dizer "há", o inglês começa com "there".' },
          ],
          rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
          why: 'Vários soldados: "there are".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The horse ___ made of wood.', pt: 'O cavalo era feito de madeira.', right: 'was',
          wrong: [
            { text: 'were', trap: '"Were" é para vários. O cavalo é um só: it.' },
            { text: 'is', trap: '"Is" é hoje. A história aconteceu há muito tempo.' },
          ],
          rule: { rows: [['um só, já passou', 'was'], ['vários, já passou', 'were']], hit: 0 },
          why: 'Um cavalo, no passado: "was".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'At night, they ___ the gate.', pt: 'À noite, eles abriram o portão.', right: 'opened',
          wrong: [
            { text: 'open', trap: '"Open" é hoje. Na história, isso já passou.' },
            { text: 'opens', trap: 'O "s" é do presente, com he, she ou it. Aqui é passado.' },
          ],
          rule: { rows: [['hoje', 'open'], ['já passou', 'opened']], hit: 1 },
          why: 'No passado, "open" ganha "ed": opened.',
        },
      ],
      fact: 'A cidade ficava onde hoje é a Turquia, perto do mar.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3, art: 'pa',
        ask: 'Por muito tempo, acharam que essa cidade era só lenda. Como acharam o lugar onde, quase com certeza, ela ficava?',
        right: { text: 'Cavaram e acharam as muralhas', art: 'muralha' },
        wrong: [
          { text: 'Acharam o cavalo inteiro', art: 'tag-cavalo-roda', trap: 'O cavalo nunca foi achado. Muitos acham que ele é só parte da lenda.', show: ['tag-cavalo-roda'] },
          { text: 'Um soldado de lá contou', trap: 'Se essa guerra aconteceu, foi há mais de 3 mil anos. Ninguém de lá estava vivo para contar.' },
        ],
        teach: { art: ['pa', '→', 'muralha'], text: 'Cavando um morro na Turquia, os arqueólogos acharam muros e casas de cidades antigas, uma em cima da outra. Quase todos acham que uma delas é Troia.', hint: 'O que sobra de uma cidade depois de milhares de anos? E onde isso fica escondido?' },
      }],
      fact: 'Lá embaixo havia várias cidades, uma por cima da outra, de épocas diferentes.',
    },
    { ask: 'sonda', fact: 'Nas lendas da mesma guerra está Aquiles, o herói que só podia ser ferido no calcanhar.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a história acontece? Ponha na ordem.',
        items: [
          { text: 'Os gregos cercam a cidade', art: 'muralha', when: 'por 10 anos' },
          { text: 'Eles deixam o cavalo e fingem ir embora', art: 'tag-navio', when: 'um dia' },
          { text: 'Os moradores puxam o cavalo para dentro', art: 'portao', when: 'depois' },
          { text: 'Os soldados saem e abrem o portão', art: 'elmo-grego', when: 'de noite' },
        ],
        spans: ['10 anos', 'pouco tempo', 'até a noite'],
        why: 'Primeiro a guerra comprida. Depois o truque: o cavalo entra de dia e os soldados saem de noite.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Os moradores deviam ter levado o cavalo para dentro da cidade?',
    sides: ['Deviam, porque', 'Não deviam, porque'],
    title: 'O presente na porta',
    lesson: 'Numa lenda grega muito antiga, os gregos deixaram um cavalo de madeira oco na porta de Troia. Os troianos levaram o cavalo para dentro, e de noite os soldados escondidos saíram. Daí vem "presente de grego".',
  },
  // 2ª visita. Fatos conferidos (a história é lenda, contada como lenda): nos poemas, a ideia do cavalo é de Ulisses
  // (Odisseu), rei de Ítaca, uma ilha grega que existe; a guerra durou 10 anos e a volta para casa mais 10 (Odisseia,
  // de Homero); no poema ele diz ao ciclope que se chama "Ninguém"; o ciclope grita que "Ninguém" lhe faz mal, e os outros ciclopes vão embora; Penélope desfazia
  // de noite o pano que tecia de dia; o cão Argos o reconhece disfarçado depois de 20 anos; ele nada até a terra depois
  // de um naufrágio; os poemas foram contados de memória antes de escritos (ritmo e frases repetidas); "odisseia" virou
  // palavra para viagem longa e cheia de aventuras; a Grécia fica na Europa e tem milhares de ilhas; Troia ficava na
  // Ásia Menor (Turquia), do outro lado do mar Egeu.
  visits: [{
    angle: 'Ulisses e a volta para casa',
    mystery: {
      ask: 'Ele voltou! Hoje a pergunta é: na história, de quem foi a ideia do cavalo?',
      options: [
        { text: 'De um rei grego, Ulisses', art: 'elmo-grego' },
        { text: 'Dos moradores de Troia', art: 'portao' },
        { text: 'Do capitão de um navio', art: 'tag-navio' },
      ],
      right: 0,
      bet: 'Seu palpite fica pendurado aqui. Vamos acender a história para ver.',
    },
    reveal: 'Foi Ulisses, o mais esperto dos gregos, na história. Depois da guerra, ele ainda levou 10 anos para voltar para casa.',
    beats: [
      {
        ask: [{
          k: 'escolha', skill: 'por_sentido', d: 2, art: 'olho',
          ask: 'Na história, Ulisses disse a um gigante de um olho só que se chamava "Ninguém". Depois, o gigante gritou: "Ninguém está me fazendo mal!". Os amigos dele não vieram ajudar. Por quê?',
          right: { text: 'Entenderam que ninguém fazia mal ao gigante' },
          wrong: [
            { text: 'Não ouviram o grito', trap: 'Ouviram, sim: na história, eles chegam até a caverna e perguntam o que houve.' },
            { text: 'Tinham medo de Ulisses', trap: 'Eles nem sabiam que Ulisses estava lá. Repare no nome que ele inventou.' },
          ],
          teach: { art: ['olho'], text: 'O nome era uma armadilha. Quando o gigante disse "Ninguém está me fazendo mal", os amigos entenderam que estava tudo bem.', hint: 'Leia de novo o que o gigante gritou, como se "Ninguém" não fosse um nome.' },
        }],
        fact: 'É uma história inventada, mas ela mostra o jeito de Ulisses: ganhar pela esperteza.',
      },
      {
        ask: [
          {
            k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'tag-navio', value: 20,
            ask: 'Na história, Ulisses ficou 10 anos na guerra e mais 10 anos na viagem de volta. Quantos anos longe de casa?',
            traps: { 10: 'Isso é só a guerra. Some a viagem de volta.', 100: 'Você multiplicou. Aqui é juntar os dois tempos.' },
            show: { k: 'pulos', stops: ['0', '10', '20'], jumps: ['+10', '+10'], lines: ['A guerra e depois a viagem: dois pulos de 10.'] },
          },
          {
            k: 'rodas', skill: 'mat_duas_contas', d: 3, art: 'pano-bordado', value: 10,
            ask: 'Na história, Penélope esperava Ulisses tecendo um pano. Imagine que ela tecia 8 fileiras de dia e desmanchava 6 de noite. Depois de 5 dias e 5 noites, quantas fileiras tinha o pano?',
            traps: { 40: 'Essas são as que ela teceu. De noite ela desmanchava 6.', 30: 'Essas ela desmanchou. Veja quanto sobrava em cada dia.', 14: 'Você somou 8 e 6. De noite ela tirava, não punha.', 2: 'Isso é um dia só. Foram 5.', 70: 'Você somou tudo. As fileiras da noite saíam do pano.' },
            show: { k: 'pulos', stops: ['0', '2', '4', '6', '8', '10'], jumps: ['+2', '+2', '+2', '+2', '+2'], lines: ['Cada dia sobram 2 fileiras: 8 menos 6. Agora pule de 2 em 2, uma vez por dia.'] },
          },
          {
            k: 'rodas', skill: 'mat_prova', d: 4, art: 'tag-navio', value: 84,
            ask: 'Imagine 6 navios. Cada navio tem 7 remadores de cada lado. Quantos remadores ao todo?',
            traps: { 42: 'Você contou um lado só. Cada navio tem dois lados.', 13: 'Você somou 6 e 7. São 6 navios, cada um com dois lados de 7.', 14: 'Isso é um navio só. São 6.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'grid', steps: [], thing: 'obj:tag-remo', rows: 2, cols: 7 }, line: 'Um navio: 7 remadores de um lado e 7 do outro.' },
              { viz: { k: 'grid', steps: [], thing: 'obj:tag-remo', rows: 12, cols: 7 }, line: 'Seis navios, dois lados cada: doze fileiras de sete.' },
            ] },
          },
        ],
        fact: 'Na história, a volta para casa foi cheia de tempestades e ilhas estranhas.',
      },
      { ask: 'volta', fact: 'Ulisses era rei de Ítaca, uma ilha da Grécia que existe até hoje.' },
      {
        ask: [{
          k: 'escolha', skill: 'mun_geografia', d: 2, art: 'elmo-grego',
          ask: 'Ulisses navegava pelo mar, perto da Grécia. Em que continente fica a Grécia?',
          right: { text: 'Europa' },
          wrong: [
            { text: 'Ásia', trap: 'Troia ficava na Ásia, do outro lado do mar. A Grécia fica do lado de cá, a oeste.' },
            { text: 'África', trap: 'A África fica do outro lado do mar, ao sul. O Egito, por exemplo, é da África.' },
          ],
          teach: { art: ['elmo-grego'], text: 'A Grécia fica na Europa. Troia ficava do outro lado do mar, onde começa a Ásia.', hint: 'A Grécia é vizinha da Itália, que fica perto da Espanha e da França. Em que continente elas ficam?' },
        }],
        fact: 'A Grécia tem milhares de ilhas. Navegar entre elas era o jeito de viajar.',
      },
      {
        ask: [
          {
            k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
            text: 'Ulysses had many ___.', pt: 'Ulisses tinha muitos navios.', right: 'ships',
            wrong: [
              { text: 'ship', trap: 'Depois de "many", a palavra vai para o plural.' },
              { text: 'shipes', trap: 'Para fazer o plural de "ship", só se põe s.' },
            ],
            rule: { rows: [['um navio', 'a ship'], ['muitos navios', 'many ships']], hit: 1 },
            why: 'Muitos: "ships", com s.',
          },
          {
            k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
            text: 'Ulysses ___ home after 20 years.', pt: 'Ulisses voltou para casa depois de 20 anos.', right: 'came',
            wrong: [
              { text: 'comed', trap: '"Come" não ganha -ed. O passado dele é outra palavra.' },
              { text: 'comes', trap: '"Comes" é o que acontece sempre. Isso já passou.' },
            ],
            rule: { rows: [['vem', 'comes'], ['veio, voltou', 'came']], hit: 1 },
            why: 'O passado de "come" é "came".',
          },
          {
            k: 'lacuna', skill: 'ing_can', d: 3, ask: 'Complete a placa em inglês.',
            text: 'Ulysses ___ swim very well.', pt: 'Ulisses sabia nadar muito bem.', right: 'could',
            wrong: [
              { text: 'cans', trap: '"Can" nunca ganha s. E aqui a história já passou.' },
              { text: 'coulds', trap: 'Essa palavra nunca ganha s, nem com uma pessoa só.' },
            ],
            rule: { rows: [['sabe, consegue', 'can'], ['sabia, conseguia', 'could']], hit: 1 },
            why: 'O passado de "can" é "could".',
          },
        ],
        fact: 'Na história, o cachorro dele, Argos, reconhece Ulisses depois de 20 anos, mesmo com ele disfarçado.',
      },
      {
        ask: [{
          k: 'escolha', skill: 'mun_historia', d: 3, art: 'papiro',
          ask: 'Essa história foi contada de boca em boca por muito tempo, antes de ser escrita. Como os contadores lembravam de um poema tão comprido?',
          right: { text: 'Ele tinha ritmo e frases que se repetiam' },
          wrong: [
            { text: 'Liam num livro', trap: 'Ainda não estava escrita. Eles contavam de memória.' },
            { text: 'Cada um inventava tudo de novo', trap: 'Mudavam um pouco, sim, mas a história era a mesma. Algo ajudava a lembrar.' },
          ],
          teach: { art: ['papiro'], text: 'Como uma música que a gente decora: o ritmo e as partes que se repetem ajudam a lembrar.', hint: 'Pense numa música que você sabe de cor. O que ajuda você a lembrar a letra?' },
        }],
        fact: 'O poema se chama Odisseia. Até hoje, "odisseia" quer dizer uma viagem longa e cheia de aventuras.',
      },
      { ask: 'sonda', fact: 'Penélope, a esposa dele, esperou os 20 anos inteiros.' },
      {
        ask: [{
          k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a história de Ulisses acontece? Ponha na ordem.',
          items: [
            { text: 'Ulisses parte para a guerra', art: 'tag-navio', when: 'no começo' },
            { text: 'O cavalo de madeira entra em Troia', art: 'troia', when: 'depois de 10 anos de guerra' },
            { text: 'A viagem de volta passa por muitas ilhas', art: 'ilha', when: 'nos 10 anos seguintes' },
            { text: 'Ulisses chega em casa disfarçado', art: 'casa-morro', when: 'no fim' },
          ],
          spans: ['10 anos', 'pouco tempo', '10 anos'],
          why: 'Primeiro a guerra, depois o cavalo que acaba com ela, depois a longa viagem. Só no fim ele chega em casa.',
        }],
        fact: '',
      },
    ],
    plaque: {
      ask: 'Ulisses venceu pela esperteza, e não pela força. O que vale mais: ser esperto ou ser forte?',
      sides: ['Ser esperto vale mais, porque ', 'Ser forte vale mais, porque '],
      title: 'Esperto ou forte',
      lesson: 'Na história, a ideia do cavalo foi de Ulisses, o mais esperto dos gregos. Depois da guerra, ele levou 10 anos para voltar para casa, e essa viagem virou o poema Odisseia.',
    },
  }],
};
