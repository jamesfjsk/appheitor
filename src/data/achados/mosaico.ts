import type { Find } from './types';

/**
 * Fatos conferidos: pisos de tesselas (cubinhos de pedra e vidro) eram comuns nas casas romanas; em Pompeia há o cão de
 * mosaico com "cave canem" na entrada (Casa do Poeta Trágico); aquedutos levavam água às fontes de Roma; português,
 * espanhol, italiano e francês vêm do latim; "aqua" deu aquário, aquático, aquarela e aqueduto; as pirâmides de Gizé têm
 * uns 4.500 anos.
 */
export const MOSAICO: Find = {
  id: 'mosaico',
  place: 'sitio',
  name: 'Mosaico',
  reveal: 'É um mosaico de Roma, com uns 2 mil anos. Era o chão da sala de uma casa.',
  mystery: {
    ask: 'O que está enterrado aqui?',
    options: [
      { text: 'Piso', art: 'tag-ladrilho' },
      { text: 'Tapete', art: 'tag-tapete' },
      { text: 'Quadro', art: 'tag-quadro' },
    ],
    right: 0,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [60, 200, 44], [650, 250, 120], [230, 390, 110], [470, 410, 110], [360, 130, 120],
    [200, 250, 120], [520, 250, 120], [360, 280, 140], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 2, art: 'tessela',
        ask: 'É um chão de Roma! Como fizeram esse desenho?',
        right: { text: 'Juntando pedrinhas coloridas', art: 'tesselas' },
        wrong: [
          { text: 'Com tinta e pincel', art: 'pincel-tinta', trap: 'Chegue perto: não é tinta. São quadradinhos, um do lado do outro.', show: ['pincel-tinta'] },
          { text: 'Com uma máquina', trap: 'Máquina assim não existia. Era tudo feito à mão, um por um.' },
        ],
        teach: { art: ['tesselas', '→', 'chao-peixe'], text: 'Cada quadradinho é uma pedra cortada. Milhares deles formam o desenho.', hint: 'Chegue bem perto. O desenho é feito de pecinhas quadradas.' },
      }],
      fact: 'Ele tem uns 2 mil anos e ficou embaixo da terra, inteiro.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_area', d: 1, art: 'tessela', value: 28,
          ask: 'Um pedaço do chão tem 4 fileiras de 7 pedrinhas. Quantas pedrinhas?',
          traps: { 11: 'Você somou. São 4 fileiras, com 7 em cada uma.', 21: 'Isso são 3 fileiras. Conte as 4.', 35: 'Isso são 5 fileiras. Conte as 4.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:tessela', rows: 4, cols: 7 }, line: 'São 4 fileiras de 7. Conte de 7 em 7.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_area', d: 3, art: 'chao-peixe', value: 54,
          ask: 'Um peixe de pedrinhas ocupa um quadro de 9 de largura e 6 de altura. Quantas pedrinhas?',
          traps: { 15: 'Você somou os lados. Para cobrir o quadro todo, é vezes.', 30: '30 é 9 + 6 + 9 + 6, a volta toda. A pergunta é o que cobre por dentro.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'rect', steps: [], w: 9, h: 6, mode: 'chao' }, line: 'São 6 fileiras, com 9 pedrinhas em cada uma.' },
            { viz: { k: 'rect', steps: [], w: 9, h: 6, mode: 'chao' }, step: 1, line: 'Para cobrir tudo, faça 6 vezes 9.' },
          ] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'tessela', value: 27,
          ask: 'O chão terá 8 fileiras de 9 pedrinhas. Já puseram 5 fileiras. Quantas pedrinhas faltam?',
          traps: { 72: '72 é o chão todo. Tire o que já está pronto.', 45: '45 já estão no chão. A pergunta é quanto falta.', 3: 'Faltam 3 fileiras, mas cada uma tem 9 pedrinhas.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:tessela', rows: 8, cols: 9, mark: 3 }, line: 'O chão todo tem 8 fileiras de 9.' },
            { viz: { k: 'grid', steps: [], thing: 'obj:tessela', rows: 8, cols: 9, mark: 3 }, step: 1, line: 'Já puseram 5. Conte as 3 fileiras que faltam.' },
          ] },
        },
      ],
      fact: 'Cada pedrinha tem mais ou menos um centímetro. Um chão grande levava meses.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3,
        ask: 'Por que português, espanhol e italiano têm tantas palavras parecidas?',
        right: { text: 'Todos vieram da língua de Roma', art: 'coliseu' },
        wrong: [
          { text: 'Os países combinaram', trap: 'Ninguém combinou. As línguas mudam sozinhas, devagar, com o tempo.' },
          { text: 'É só coincidência', trap: 'São parecidas demais: água é "agua" em espanhol e "acqua" em italiano.' },
        ],
        teach: { art: ['coliseu', '→', 'caravela'], text: 'Roma espalhou o latim. Ele mudou devagar, virou português e chegou aqui de navio.', hint: 'Roma mandava em muitos povos. Que língua eles levaram para todo lado?' },
      }],
      fact: 'Os romanos falavam latim. O nosso português é neto dele.',
    },
    { ask: 'volta', fact: 'Roma tinha canais de pedra que traziam água de longe até as fontes da cidade.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There ___ a fish on the floor.', pt: 'Há um peixe no chão.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para mais de um. Aqui é um peixe só.' },
            { text: 'has', trap: 'Para dizer "há", o inglês usa "there is", e não "has".' },
          ],
          rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 0 },
          why: 'Um peixe só: "there is".',
        },
        {
          k: 'lacuna', skill: 'ing_many', d: 2, ask: 'Complete a placa em inglês.',
          text: 'There are ___ small stones.', pt: 'Há muitas pedrinhas.', right: 'many',
          wrong: [
            { text: 'much', trap: '"Much" é para o que não se conta, como água. Pedrinha se conta.' },
            { text: 'a', trap: '"A" é um só. Aqui são muitas.' },
          ],
          rule: { rows: [['dá para contar', 'many'], ['não dá para contar', 'much']], hit: 0 },
          why: 'Pedrinha se conta, uma, duas…: "many".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'The Romans ___ this floor.', pt: 'Os romanos construíram este chão.', right: 'built',
          wrong: [
            { text: 'build', trap: '"Build" é hoje, é sempre. Isto foi há 2 mil anos.' },
            { text: 'builded', trap: 'Muitos verbos ganham "ed" no passado. Este muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'build'], ['há muito tempo', 'built']], hit: 1 },
          why: 'O passado de "build" é "built".',
        },
      ],
      fact: 'Os peixes do desenho mostram o que eles comiam do mar.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2,
        ask: 'Em latim, "aqua" quer dizer água. Qual palavra nossa veio dela?',
        right: { text: 'Aquário', art: 'aquario' },
        wrong: [
          { text: 'Aquilo', trap: '"Aquilo" aponta uma coisa longe. Não tem nada de água.' },
          { text: 'Quati', trap: '"Quati" veio do tupi, como pipoca. Não é do latim.' },
        ],
        teach: { art: ['gota', '→', 'aquario'], text: 'Aquário é a casa de água dos peixes. A "aqua" está dentro do nome.', hint: 'Pense numa caixa de vidro cheia de água, com peixe dentro.' },
      }],
      fact: 'Aquático, aquarela e aqueduto também vieram de "aqua".',
    },
    { ask: 'sonda', fact: 'Algumas casas tinham um cachorro de pedrinhas na porta. Era o aviso: cuidado com o cão!' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Quem veio primeiro? Ponha na ordem.',
        items: [
          { text: 'As pirâmides do Egito', art: 'piramide', when: 'há uns 4.500 anos' },
          { text: 'Este chão de Roma', art: 'chao-peixe', when: 'há uns 2 mil anos' },
          { text: 'Você', art: 'heroi', when: 'hoje' },
        ],
        spans: ['uns 2.500 anos', 'uns 2 mil anos'],
        why: 'Quando Roma fez este chão, as pirâmides já tinham mais de 2 mil anos.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se o chão do seu quarto fosse de pedrinhas, que desenho ele teria? Por quê?',
    title: 'O meu chão de pedrinhas',
    lesson: 'Os romanos cobriam o chão com milhares de pedrinhas coloridas, formando desenhos. Muitos desses chãos ainda existem, e a língua deles, o latim, virou o nosso português.',
  },
  // Visitas. Polvo: sem osso (só o bico é duro), passa por buracos pequenos; 8 braços com ventosas que sentem gosto;
  // 3 corações e sangue azul; muda de cor para se disfarçar; solta tinta e foge de ré; parente da lula e do caracol
  // (moluscos); abre potes e foge de aquários; caça à noite; os romanos comiam polvo e o puseram em muitos mosaicos.
  // Roma: mais de um milhão de moradores; aquedutos com descida leve, sem bomba; números romanos (I, V, X, L), ainda em
  // relógios; estradas de pedra, algumas em uso (Via Ápia); termas; Coliseu de uns 2 mil anos, com umas 50 mil pessoas,
  // entrada de graça para lutas e caçadas; "Roma não se fez num dia"; Roma é a capital da Itália.
  visits: [
    {
      angle: 'o polvo do desenho',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o polvo de verdade faz o quê para fugir?',
        options: [
          { text: 'Solta tinta e muda de cor', art: 'pincel-tinta' },
          { text: 'Pula para fora do mar', art: 'peixe' },
          { text: 'Se enterra para sempre', art: 'pedra' },
        ],
        right: 0,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Solta tinta e muda de cor! Ele some numa nuvem preta e fica da cor das pedras.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'polvo',
            ask: 'O polvo não tem nenhum osso. Isso ajuda em quê?',
            right: { text: 'Passar por buracos bem pequenos' },
            wrong: [
              { text: 'Nadar mais que o peixe', art: 'peixe', trap: 'O peixe nada muito bem, com espinha e tudo. A vantagem do polvo é outra.', show: ['peixe'] },
              { text: 'Ficar mais pesado', trap: 'Sem osso ele fica mole, e não pesado. Mole como massinha.', show: ['polvo'] },
            ],
            teach: { art: ['polvo', '→', 'pedra'], text: 'Sem osso, o corpo é mole: ele passa por qualquer buraco onde caiba o bico, a única parte dura.', hint: 'Uma massinha de modelar passa por um buraco pequeno?' },
          }],
          fact: 'O polvo tem oito braços, cheios de ventosas para agarrar.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'polvo', value: 32,
              ask: 'Um polvo tem 8 braços. Quantos braços têm 4 polvos?',
              traps: { 12: 'Você somou 8 e 4. São 8 braços em cada um dos 4 polvos.', 24: 'Isso são 3 polvos. São 4.', 40: 'Isso são 5 polvos. São 4.' },
              show: { k: 'pulos', stops: ['0', '8', '16', '24', '32'], jumps: ['+8', '+8', '+8', '+8'], lines: ['Cada pulo é um polvo com 8 braços. Dê quatro pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 3, art: 'polvo', value: 72,
              ask: 'Cada braço do polvo do mosaico tem 9 ventosas desenhadas. Quantas ventosas nos 8 braços?',
              traps: { 17: 'Você somou 8 e 9. São 9 ventosas em cada um dos 8 braços.', 63: 'Isso são 7 braços. O polvo tem 8.', 81: 'Isso são 9 braços. O polvo tem 8.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:tessela', rows: 8, cols: 9 }, line: 'Uma fileira de 9 ventosas para cada braço. São 8 fileiras.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'polvo', value: 9,
              ask: 'Polvo tem 8 braços e 3 corações. Num aquário, os polvos somam 24 braços. Quantos corações há?',
              traps: { 72: 'Você multiplicou os braços. Primeiro descubra quantos polvos são.', 3: 'Isso é o número de polvos, ou os corações de um só.', 8: '8 são os braços de um polvo.', 27: 'Você somou 24 e 3. Primeiro descubra quantos polvos são.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 3 }, () => ({ label: '8', size: 8, tone: 'base' as const })) }, line: 'Cada polvo tem 8 braços. 24 braços são quantos polvos?' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 3 }, () => ({ label: '3', size: 3, tone: 'win' as const })) }, step: 1, line: 'Cada polvo tem 3 corações. Junte os de todos.' },
              ] },
            },
          ],
          fact: 'O polvo tem três corações, e o sangue dele é azul.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'polvo',
            ask: 'O polvo é parente de qual destes?',
            right: { text: 'Do caracol', art: 'caracol' },
            wrong: [
              { text: 'Da aranha, que também tem 8', art: 'tag-aranha', trap: 'Ter 8 não faz parente. A aranha tem casca dura e pernas com juntas.', show: ['tag-aranha'] },
              { text: 'Do peixe', art: 'peixe', trap: 'O peixe tem espinha por dentro. O polvo não tem osso nenhum.', show: ['peixe'] },
            ],
            teach: { art: ['polvo', '=', 'caracol'], text: 'Polvo, lula e caracol são moles por dentro: são moluscos. O caracol carrega a casa; o polvo, não.', hint: 'Qual deles é mole e escorregadio, sem osso nenhum?' },
          }],
          fact: 'Os romanos comiam polvo, e ele aparece em muitos mosaicos.',
        },
        { ask: 'volta', fact: 'Quando foge, o polvo solta uma nuvem de tinta preta e sai nadando de costas.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
              text: 'An octopus ___ eight arms.', pt: 'Um polvo tem oito braços.', right: 'has',
              wrong: [
                { text: 'have', trap: '"Have" anda com I, you, we e they. Um polvo é "it".' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui o polvo tem.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Um polvo só: "has".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'It can ___ its color.', pt: 'Ele consegue mudar de cor.', right: 'change',
              wrong: [
                { text: 'changes', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'changing', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['it', 'changes'], ['it can', 'change']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The octopus ___ at night.', pt: 'O polvo caça de noite.', right: 'hunts',
              wrong: [
                { text: 'hunt', trap: 'Com um polvo só ("it"), o verbo de sempre ganha "s".' },
                { text: 'hunting', trap: '"Hunting" é agora, com "is" antes. Aqui é todo dia.' },
              ],
              rule: { rows: [['I · you · we · they', 'hunt'], ['he · she · it', 'hunts']], hit: 1 },
              why: 'Com "it", o verbo de sempre ganha "s": hunts.',
            },
          ],
          fact: 'Ele é esperto: aprende a abrir pote e até foge de aquário fechado.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 3, art: 'polvo',
            ask: 'O polvo e a lula ___ tinta para fugir.',
            right: { text: 'soltam' },
            wrong: [
              { text: 'solta', trap: '"Solta" é para um só. Aqui são dois bichos juntos.' },
              { text: 'soltão', trap: 'Essa palavra não existe. O som parece, mas não se escreve assim.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['o polvo', 'solta'], ['o polvo e a lula', 'soltam']], hit: 1 },
            teach: { art: [], text: 'Dois bichos juntos pedem o verbo de muitos: "soltam".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Cada braço do polvo sente o gosto do que toca.',
        },
        { ask: 'sonda', fact: 'Os olhos do polvo enxergam muito bem, até no fundo do mar.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'polvo',
            ask: 'Um polvo para em cima de uma pedra e fica da cor dela. Um peixe grande passa e não o vê. Por quê?',
            right: { text: 'Ele ficou igual à pedra' },
            wrong: [
              { text: 'O peixe estava dormindo', art: 'peixe', trap: 'O peixe estava nadando, de olho aberto. O truque foi do polvo.', show: ['peixe'] },
              { text: 'O polvo ficou invisível', trap: 'Ele continua lá. Só ficou da mesma cor do fundo.', show: ['pedra'] },
            ],
            teach: { art: ['polvo', '=', 'pedra'], text: 'Mudando de cor, ele some no fundo do mar: é o disfarce dele.', hint: 'Se você vestisse roupa da cor da parede, alguém te veria de longe?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você pudesse ter um poder do polvo (mudar de cor, soltar tinta ou passar por buracos), qual escolheria? Por quê?',
        title: 'Um poder de polvo',
        lesson: 'O polvo não tem osso, tem oito braços com ventosas, três corações e sangue azul. Para escapar, muda de cor, solta tinta e passa por buracos pequenos. Ele é parente do caracol e da lula.',
      },
    },
    {
      angle: 'a cidade de Roma',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: para que servia o Coliseu de Roma?',
        options: [
          { text: 'Era uma igreja', art: 'castelo' },
          { text: 'Espetáculos para o povo', art: 'coliseu' },
          { text: 'Era a casa do rei', art: 'elmo' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Espetáculos! Lutas, caçadas e festas, e o povo entrava de graça.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'nascente',
            ask: 'Os romanos levavam água de longe por canais de pedra, sem nenhuma bomba. Como a água andava?',
            right: { text: 'Descendo devagar o caminho todo' },
            wrong: [
              { text: 'Empurrada por gente', trap: 'Seria gente demais, dia e noite. A água ia sozinha.', show: ['nascente'] },
              { text: 'Subindo a montanha sozinha', art: 'montanha', trap: 'Água não sobe sozinha. Ela só desce.', show: ['montanha'] },
            ],
            teach: { art: ['nascente', '→', 'coliseu'], text: 'O canal descia um tiquinho o caminho inteiro. A água ia sozinha, morro abaixo.', hint: 'A água corre sozinha morro abaixo ou morro acima?' },
          }],
          fact: 'Roma chegou a ter mais de um milhão de moradores.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'coliseu', value: 12,
              ask: 'Os romanos escreviam números com letras: X vale 10 e I vale 1. Que número é XII?',
              traps: { 3: 'Você contou as letras. O X vale 10.', 21: 'Os I vêm depois do X: dez, mais um, mais um.', 11: 'São dois I: 10 mais 1 mais 1.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'X = 10', size: 10, tone: 'base' }, { label: 'I', size: 1, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }] }, line: 'Some: o X é 10, e cada I é 1.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 3, art: 'coliseu', value: 24,
              ask: 'X vale 10, V vale 5 e I vale 1. Um I antes do V tira 1 dele. Que número é XXIV?',
              traps: { 26: 'O I antes do V tira: IV é 4, e não 6.', 16: 'São dois X: vinte.', 4: '4 é só o IV. Faltam os dois X.', 25: 'O I antes do V não soma: ele tira 1.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'X', size: 10, tone: 'base' }, { label: 'X', size: 10, tone: 'base' }, { label: 'IV', size: 4, tone: 'win' }] }, line: 'Dois X fazem 20. IV é 5 menos 1. Junte.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'coliseu', value: 48,
              ask: 'L vale 50, X vale 10, V vale 5 e I vale 1. Letra menor antes de uma maior tira. Que número é XLVIII?',
              traps: { 68: 'O X antes do L tira: XL é 40, e não 60.', 58: 'XL é 50 menos 10: quarenta.', 43: 'Depois do V vêm três I: 5 mais 3.', 8: '8 é só o VIII. Falta o XL.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'XL', size: 40, tone: 'base' }, { label: 'V', size: 5, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }] }, line: 'XL é 50 menos 10: quarenta.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: 'XL', size: 40, tone: 'base' }, { label: 'V', size: 5, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }, { label: 'I', size: 1, tone: 'win' }] }, step: 1, line: 'Depois vem VIII: cinco e mais três. Junte tudo.' },
              ] },
            },
          ],
          fact: 'Até hoje, alguns relógios usam números romanos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_historia', d: 2, art: 'coliseu',
            ask: 'Os romanos fizeram estradas de pedra pelo império inteiro. Para quê?',
            right: { text: 'Levar soldados e mercadorias', art: 'tag-carroca' },
            wrong: [
              { text: 'Só para enfeitar', trap: 'Dava muito trabalho só para enfeitar. Elas ligavam as cidades.', show: ['pedra'] },
              { text: 'Para os carros', trap: 'Não havia carro naquele tempo. Andavam a pé, a cavalo e de carroça.', show: ['coliseu'] },
            ],
            teach: { art: ['tag-carroca', '→', 'coliseu'], text: 'Pelas estradas iam soldados, cartas e carroças de mercadoria. Daí o ditado: todos os caminhos levam a Roma.', hint: 'Num império enorme, como o chefe manda notícias e soldados para longe?' },
          }],
          fact: 'Algumas estradas romanas ainda existem e são usadas até hoje.',
        },
        { ask: 'volta', fact: 'Os romanos tomavam banho em casas de banho para todos, as termas, com água quente e fria.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_contrario', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The water is not hot. It is ___.', pt: 'A água não está quente. Está fria.', right: 'cold',
              wrong: [
                { text: 'wet', trap: '"Wet" é molhado. O contrário de quente é outra palavra.' },
                { text: 'big', trap: '"Big" é grande. O contrário de "hot" é outra palavra.' },
              ],
              rule: { rows: [['hot', 'cold'], ['big', 'small'], ['day', 'night']], hit: 0 },
              why: 'O contrário de "hot" é "cold".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'People can ___ the Colosseum today.', pt: 'As pessoas podem visitar o Coliseu hoje.', right: 'visit',
              wrong: [
                { text: 'visits', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'visiting', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['she', 'visits'], ['she can', 'visit']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The Romans ___ water from far away.', pt: 'Os romanos trouxeram água de longe.', right: 'brought',
              wrong: [
                { text: 'bring', trap: '"Bring" é hoje, é sempre. Isso foi há 2 mil anos.' },
                { text: 'bringed', trap: 'Muitos verbos ganham "ed" no passado. Este muda de outro jeito.' },
              ],
              rule: { rows: [['hoje', 'bring'], ['há muito tempo', 'brought']], hit: 1 },
              why: 'O passado de "bring" é "brought".',
            },
          ],
          fact: 'O Coliseu ainda está de pé em Roma, quase 2 mil anos depois.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2, art: 'tesselas',
            ask: 'O ditado "Roma não se fez num dia" quer dizer que...',
            right: { text: 'coisa grande leva tempo' },
            wrong: [
              { text: 'Roma é uma cidade nova', art: 'coliseu', trap: 'Roma tem quase 3 mil anos. O ditado fala de outra coisa.', show: ['coliseu'] },
              { text: 'é preciso correr', trap: 'É o contrário: o ditado pede paciência.', show: ['tesselas'] },
            ],
            teach: { art: ['tesselas', '→', 'chao-peixe'], text: 'Como este chão, pedrinha por pedrinha: coisa grande se faz aos poucos.', hint: 'Este chão de pedrinhas foi feito numa tarde só?' },
          }],
          fact: 'No Coliseu cabiam umas 50 mil pessoas.',
        },
        { ask: 'sonda', fact: 'O polvo do desenho mostra que os romanos conheciam bem os bichos do mar.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'coliseu',
            ask: 'Hoje, Roma é a capital de que país?',
            right: { text: 'Itália' },
            wrong: [
              { text: 'Grécia', trap: 'A Grécia é vizinha, do outro lado do mar. A capital dela é Atenas.', show: ['castelo'] },
              { text: 'Egito', art: 'piramide', trap: 'O Egito fica na África. A capital dele é o Cairo.', show: ['piramide'] },
            ],
            teach: { art: ['coliseu'], text: 'Roma é a capital da Itália, o país em forma de bota.', hint: 'É o país que, no mapa, tem forma de bota.' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Os romanos fizeram estradas que duram 2 mil anos. O que você construiria para durar muito tempo? Por quê?',
        title: 'Feito para durar',
        lesson: 'Roma teve mais de um milhão de moradores, canais que traziam água de longe, estradas de pedra e o Coliseu, onde o povo via espetáculos. Os romanos escreviam números com letras, que ainda aparecem em relógios.',
      },
    },
  ],
};
