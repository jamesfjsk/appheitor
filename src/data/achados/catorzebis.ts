import type { Find } from './types';

/**
 * Fatos conferidos: Alberto Santos-Dumont nasceu em 1873 em Palmira, Minas Gerais (hoje a cidade de Santos Dumont); em
 * 23/10/1906, no campo de Bagatelle, em Paris, voou uns 60 m por uns 7 segundos; em 12/11/1906 voou 220 m em uns 21
 * segundos, diante de juízes do Aeroclube da França, saindo do chão com as próprias rodas; asas de caixas de pano e
 * bambu (como pipas de caixa); a caixa de comando ia na frente; foi testado pendurado no dirigível nº 14, daí "14-bis";
 * em 1901 contornou a Torre Eiffel num dirigível; o primeiro balão com gente foi em 1783 (Montgolfier); a Apollo 11
 * pousou na Lua em 1969; ele pediu a Louis Cartier um relógio de pulso para ver a hora sem soltar os comandos; deixou
 * livres os desenhos do Demoiselle (1909). Balão sobe por ser mais leve que o ar; o avião, pela asa.
 */
export const CATORZEBIS: Find = {
  id: '14bis',
  place: 'invencoes',
  name: '14-bis',
  reveal: 'É o 14-bis, de Santos Dumont. Em 1906, em Paris, ele voou com essa máquina.',
  mystery: {
    ask: 'O que vão montar nesse palco?',
    options: [
      { text: 'Uma máquina de voar', art: 'tag-aviao' },
      { text: 'Um barco', art: 'tag-navio' },
      { text: 'Uma carroça', art: 'tag-carroca' },
    ],
    right: 0,
    bet: 'Seu palpite fica pendurado aqui. Vamos montar para ver.',
  },
  spots: [],
  // corpo (a dica), asa esquerda, rodas de trás, asa direita, cesto, rodas da frente, caixa da frente, motor e,
  // por último, a hélice. Cada parte chega no passo cujo fato fala dela (ou perto disso).
  boxes: [
    [60, 160, 470, 80], [35, 0, 292, 150], [95, 242, 235, 65], [327, 0, 280, 150],
    [300, 155, 92, 80], [330, 242, 235, 65], [500, 118, 140, 108], [35, 130, 60, 95], [0, 55, 36, 252],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'asa-caixa',
        ask: 'Essa máquina é mais pesada que o ar. O que faz ela subir?',
        right: { text: 'O ar empurra as asas para cima quando ela corre', art: 'asa-caixa' },
        wrong: [
          { text: 'Ela tem gás, como um balão', art: 'balao', trap: 'O balão sobe porque é mais leve que o ar. Esta máquina é pesada e não tem gás.', show: ['balao'] },
          { text: 'A hélice puxa para cima', art: 'helice', trap: 'A hélice empurra para a frente. Quem levanta é a asa, com o ar passando por ela.', show: ['helice'] },
        ],
        teach: { art: ['helice', '→', 'asa-caixa'], text: 'A hélice faz a máquina correr. Com o ar passando rápido pelas asas, elas são empurradas para cima.', hint: 'Pense na pipa: o que segura ela lá no alto quando você corre?' },
      }],
      fact: 'As asas são caixas de pano esticado no bambu, como várias pipas de caixa juntas.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_falta', d: 1, art: 'asa-caixa', value: 40,
          ask: 'Num voo de outubro de 1906, ela andou uns 60 metros no ar. Um campo de futebol tem uns 100. Quanto faltou para um campo?',
          traps: { 50: 'Você contou o 60 como se fosse um pulo. Conte só os pulos de 10 depois dele.', 30: 'Faltou o último pedaço, do 90 até o 100.' },
          show: { k: 'pulos', stops: ['60', '70', '80', '90', '100'], jumps: ['+10', '+10', '+10', '+10'], lines: ['Ande do 60 até o 100, de 10 em 10. Quantos pulos de 10?'] },
        },
        {
          k: 'rodas', skill: 'mat_cada', d: 3, art: 'asa-caixa', value: 3,
          ask: 'O voo de outubro durou uns 7 segundos. O de novembro, uns 21. O de novembro durou quantas vezes o de outubro?',
          traps: { 14: 'Você tirou: isso é quanto durou a mais. A pergunta é quantas vezes o 7 cabe no 21.', 28: 'Você somou. A pergunta é quantas vezes o 7 cabe no 21.', 2: 'Você contou só dois setes. Continue pulando de 7 em 7 até o 21.' },
          show: { k: 'pulos', stops: ['0', '7', '14', '21'], jumps: ['+7', '+7', '+7'], lines: ['Pule de 7 em 7 até o 21. Conte os pulos.'] },
        },
        {
          k: 'rodas', skill: 'mat_prova', d: 4, art: 'asa-caixa', value: 32,
          ask: 'Ela ficou uns 7 segundos no ar no voo de outubro e uns 21 no de novembro. Juntando os dois, quanto falta para 1 minuto?',
          traps: { 28: 'Esse é o tempo dos dois voos juntos. Falta ver quanto falta para 60.', 39: 'Você esqueceu o primeiro voo, de 7 segundos.', 53: 'Você esqueceu o segundo voo, de 21 segundos.', 18: 'Você contou dois voos de 21 segundos. O de outubro tinha só 7.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'bar', steps: [], parts: [{ label: '7', size: 7, tone: 'base' }, { label: '21', size: 21, tone: 'base' }] }, line: 'Primeiro junte os dois voos.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: 'os dois voos', size: 28, tone: 'out' }, { label: '?', size: 32, tone: 'base' }] }, line: 'Um minuto tem 60 segundos. Quanto falta dos dois voos até o 60?' },
          ] },
        },
      ],
      fact: 'Foi curtinho, mas foi a primeira vez que muita gente viu uma máquina assim sair do chão.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_historia', d: 3, art: 'tag-roda',
        ask: 'Em 1906, em Paris, ele voou na frente de juízes e de muita gente. Por que isso foi tão importante?',
        right: { text: 'Ela saiu do chão sozinha, com as próprias rodas' },
        wrong: [
          { text: 'Foi o primeiro voo de balão', art: 'balao', trap: 'Balões já levavam gente fazia mais de 100 anos. A novidade era uma máquina mais pesada que o ar.', show: ['balao'] },
          { text: 'Ele ficou horas no ar', trap: 'Foi bem curto, só alguns segundos. O que importou foi como ela subiu, e quem viu.' },
        ],
        teach: { art: ['tag-roda', '→', 'tag-aviao'], text: 'Ela correu no chão com as rodas e subiu, sem empurrão e sem trilho. E os juízes estavam lá, medindo.', hint: 'Pense em como ela saiu do chão. Alguém precisou empurrar?' },
      }],
      fact: 'Ele era brasileiro, de Minas Gerais. O lugar onde ele nasceu hoje é uma cidade com o nome dele.',
    },
    { ask: 'volta', fact: 'Conta-se que ele pediu a um amigo um relógio de pulso, para ver a hora sem soltar as mãos dos comandos.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
          text: 'The plane ___ two wheels.', pt: 'O avião tem duas rodas.', right: 'has',
          wrong: [
            { text: 'have', trap: '"Have" é para I, you, we e they. O avião é "it".' },
            { text: 'is', trap: '"Is" é ser ou estar. Aqui é ter: o avião tem rodas.' },
          ],
          rule: { rows: [['I, you, we, they', 'have'], ['he, she, it', 'has']], hit: 1 },
          why: 'Com "it", ter é "has".',
        },
        {
          k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
          text: 'It ___ fly!', pt: 'Ele consegue voar!', right: 'can',
          wrong: [
            { text: 'cans', trap: '"Can" nunca ganha "s", nem com he, she ou it.' },
            { text: 'flies', trap: '"Fly" já está na frase. Falta a palavra que diz que ele consegue.' },
          ],
          rule: { rows: [['consegue', 'can'], ['depois do can', 'verbo sem s']], hit: 0 },
          why: '"Can" é igual para todos: it can fly.',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'He ___ in Paris in 1906.', pt: 'Ele voou em Paris em 1906.', right: 'flew',
          wrong: [
            { text: 'fly', trap: '"Fly" é hoje. 1906 já passou.' },
            { text: 'flied', trap: 'Muitos verbos ganham "ed" no passado. "Fly" muda de outro jeito.' },
          ],
          rule: { rows: [['hoje', 'fly'], ['já passou', 'flew']], hit: 1 },
          why: 'O passado de "fly" é "flew".',
        },
      ],
      fact: 'A parte que guiava ia na frente, e as asas grandes atrás. Parecia que ela voava de costas.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_sentido', d: 2, art: 'dirigivel',
        ask: 'Num show, quando o povo grita "bis!", o que está pedindo?',
        right: { text: 'Mais uma vez' },
        wrong: [
          { text: 'Que acabe logo', trap: 'Quem quer que acabe não grita pedindo. "Bis" é pedido de quem gostou.' },
          { text: 'Silêncio', trap: 'Grito não pede silêncio. O povo quer ouvir a música de novo.' },
        ],
        teach: { art: ['dirigivel', '+', 'asa-caixa'], text: 'A máquina foi testada pendurada no dirigível número 14 dele. Por isso, o nome dela quer dizer "14 de novo".', hint: 'O povo gostou da música. O que ele quer que o cantor faça?' },
      }],
      fact: 'Antes de voar sozinha, ela foi testada pendurada num dirigível e presa num cabo.',
    },
    { ask: 'sonda', fact: 'Depois ele fez um avião pequeno, o Demoiselle, e deixou o desenho livre para quem quisesse copiar.' },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 2, ask: 'Como a gente aprendeu a voar? Ponha na ordem.',
        items: [
          { text: 'O primeiro balão leva gente ao céu', art: 'balao', when: 'em 1783' },
          { text: 'Ele contorna a Torre Eiffel num dirigível', art: 'dirigivel', when: 'em 1901' },
          { text: 'Ele voa com a máquina de asas de caixa', art: 'tag-aviao', when: 'em 1906' },
          { text: 'Astronautas pousam na Lua', art: 'modulo-lunar', when: 'em 1969' },
        ],
        spans: ['118 anos', '5 anos', '63 anos'],
        why: 'Primeiro o homem subiu com o que é mais leve que o ar. Depois, com máquinas mais pesadas. Do avião de pano até a Lua foram só 63 anos.',
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Que máquina você inventaria, e para que ela serviria?',
    title: 'A minha invenção',
    lesson: 'O 14-bis era um avião de bambu e pano, com asas em forma de caixa. Em 1906, em Paris, Santos Dumont voou com ele diante de juízes: a máquina saiu do chão sozinha, com as próprias rodas.',
  },
  // 2ª visita. Fatos conferidos: a hélice empurra o ar para trás e o avião vai para a frente (ação e reação); asas de
  // uns 12 m de ponta a ponta e uns 10 m de comprimento; no voo de 220 m (12/11/1906) foram uns 21 segundos, uns 40 km/h;
  // o motor Antoinette de 24 cavalos foi trocado por um de 50 antes dos voos de 1906; o piloto ia de pé num cesto,
  // como o de balão; bambu e pano para ficar leve; aviões de hoje usam alumínio e outros materiais leves; ele foi para
  // Paris de navio (a viagem da América do Sul para a Europa levava semanas); repartiu o prêmio Deutsch (1901) entre os
  // mecânicos e os pobres de Paris; deixou livres os desenhos do Demoiselle (publicados em 1910).
  visits: [{
    angle: 'a hélice e o motor',
    mystery: {
      ask: 'Ele voltou! Hoje a pergunta é: o que empurrava essa máquina para a frente?',
      options: [
        { text: 'Uma hélice girando', art: 'helice' },
        { text: 'O vento soprando atrás', art: 'nuvem-chuva' },
        { text: 'Um cavalo puxando', art: 'tag-cavalo' },
      ],
      right: 0,
      bet: 'Seu palpite fica pendurado aqui. Vamos montar a máquina e descobrir.',
    },
    reveal: 'A hélice! Ela girava muito rápido e empurrava o ar para trás. E o ar empurrava a máquina para a frente.',
    beats: [
      {
        ask: [{
          k: 'escolha', skill: 'mun_ciencias', d: 2,
          ask: 'Na piscina, você empurra a borda com os pés e sai deslizando para longe dela. O que isso mostra?',
          right: { text: 'Quem empurra vai para o lado contrário' },
          wrong: [
            { text: 'A água puxou você', trap: 'Aqui não foi a água. Foi o seu empurrão na borda que fez você ir.' },
            { text: 'Os pés ficaram mais leves', trap: 'Seus pés pesam o mesmo. O que mudou foi o empurrão que você deu.' },
          ],
          teach: { art: ['helice'], hide: 'helice', text: 'Você empurra a borda para um lado e vai para o outro. A hélice faz igual: empurra o ar para trás e a máquina vai para a frente.', hint: 'Você empurrou a borda para trás. E você foi para onde?' },
        }],
        fact: 'Uma peça dessa máquina fazia o mesmo com o ar: empurrava o ar para trás, sem parar.',
      },
      {
        ask: [
          {
            k: 'rodas', skill: 'mat_falta', d: 1, art: 'asa-caixa', value: 4,
            ask: 'As asas mediam uns 12 metros de ponta a ponta. Imagine uma sala de 8 metros. Quantos metros as asas passam da sala?',
            traps: { 20: 'Você somou. A pergunta é quanto passa: tire a sala das asas.', 96: 'Você multiplicou. Aqui é ver a diferença entre os dois.' },
            show: { k: 'pulos', stops: ['8', '9', '10', '11', '12'], jumps: ['+1', '+1', '+1', '+1'], lines: ['Comece na sala, no 8, e conte até as asas, no 12.'] },
          },
          {
            k: 'rodas', skill: 'mat_cada', d: 3, art: '14bis', value: 10,
            ask: 'Imagine um voo de 220 metros em 22 segundos, sempre na mesma velocidade. Quantos metros ele andava em cada segundo?',
            traps: { 22: 'Esses são os segundos. Reparta os 220 metros por eles.', 11: 'Isso é 220 dividido por 20. Os segundos eram 22.', 20: 'Isso é 220 dividido por 11. Os segundos eram 22.' },
            show: { k: 'pulos', stops: ['0', '22', '44', '66', '88', '110', '132', '154', '176', '198', '220'], jumps: ['+22', '+22', '+22', '+22', '+22', '+22', '+22', '+22', '+22', '+22'], lines: ['Conte de 22 em 22 até chegar em 220. Quantos pulos?'] },
          },
          {
            k: 'rodas', skill: 'mat_prova', d: 4, art: '14bis', value: 70,
            ask: 'Ele tinha uns 10 metros de comprimento. Imagine 6 deles em fila, com 2 metros entre um e outro. Qual é o comprimento da fila toda?',
            traps: { 60: 'Você contou só as máquinas. Faltaram os espaços entre elas.', 72: 'Você contou 6 espaços. Entre 6 máquinas em fila há 5 espaços.', 18: 'Você somou 6, 10 e 2. São 6 máquinas de 10 metros, e mais os espaços.', 80: 'Você contou 10 espaços. Entre 6 máquinas há só 5 espaços.' },
            show: { k: 'pulos', stops: ['0', '10', '12', '22', '24', '34', '36', '46', '48', '58', '60', '70'], jumps: ['+10', '+2', '+10', '+2', '+10', '+2', '+10', '+2', '+10', '+2', '+10'], lines: ['Máquina, espaço, máquina, espaço... Depois da última máquina não tem espaço.'] },
          },
        ],
        fact: 'O primeiro motor era fraco. Para os voos de 1906, ele trocou por um com o dobro da força.',
      },
      { ask: 'volta', fact: 'O piloto ia de pé, dentro de um cesto, como o de um balão.' },
      {
        ask: [{
          k: 'escolha', skill: 'lei_aplica', d: 3, art: 'asa-caixa',
          ask: 'Ele fez a máquina de bambu e pano, e não de ferro. Por quê?',
          right: { text: 'Para ela ficar leve' },
          wrong: [
            { text: 'Ferro era difícil de achar', trap: 'Ferro havia de sobra nas cidades. O problema dele era outro. Pense em levantar um pedaço de ferro.' },
            { text: 'Para ficar bonita', trap: 'Ele não queria enfeite. Queria uma máquina que conseguisse sair do chão.' },
          ],
          teach: { art: ['halter', '≠', 'asa-caixa'], text: 'Quanto mais leve, menos força o motor precisa para tirar a máquina do chão. Bambu e pano são leves e fortes.', hint: 'O motor era fraco. O que é mais fácil de tirar do chão: uma coisa pesada ou uma coisa que pesa pouco?' },
        }],
        fact: 'Os aviões de hoje também são feitos de materiais leves, como o alumínio.',
      },
      {
        ask: [
          {
            k: 'lacuna', skill: 'ing_a_an', d: 1, ask: 'Complete a placa em inglês.',
            text: 'It is ___ airplane.', pt: 'É um avião.', right: 'an',
            wrong: [
              { text: 'a', trap: '"Airplane" começa com som de vogal. Antes desse som, "a" muda.' },
              { text: 'the', trap: '"The" quer dizer "o". Aqui a ideia é "um".' },
            ],
            rule: { rows: [['antes de som de consoante', 'a'], ['antes de som de vogal', 'an']], hit: 1 },
            why: '"Airplane" começa com som de vogal: "an".',
          },
          {
            k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
            text: 'The propeller ___ turning.', pt: 'A hélice está girando.', right: 'is',
            wrong: [
              { text: 'are', trap: '"Are" é para várias coisas. Aqui é uma hélice só.' },
              { text: 'am', trap: '"Am" só vai com "I", que quer dizer eu.' },
            ],
            rule: { rows: [['eu estou', 'I am'], ['ela está', 'it is'], ['elas estão', 'they are']], hit: 1 },
            why: 'Uma hélice está girando: "is turning".',
          },
          {
            k: 'lacuna', skill: 'ing_comparar', d: 3, ask: 'Complete a placa em inglês.',
            text: 'Airplanes today are ___ than the 14-bis.', pt: 'Os aviões de hoje são mais rápidos que o 14-bis.', right: 'faster',
            wrong: [
              { text: 'fast', trap: '"Fast" sozinho não compara. Para comparar dois, a palavra muda.' },
              { text: 'fastest', trap: '"Fastest" é o mais rápido de todos. Aqui são só dois.' },
            ],
            rule: { rows: [['rápido', 'fast'], ['mais rápido que', 'faster than'], ['o mais rápido de todos', 'the fastest']], hit: 1 },
            why: 'Comparando dois: "faster than".',
          },
        ],
        fact: 'Ele voava a uns 40 quilômetros por hora, mais ou menos como um carro numa rua da cidade.',
      },
      {
        ask: [{
          k: 'escolha', skill: 'mun_geografia', d: 2, art: 'tag-navio',
          ask: 'Ele nasceu em Minas Gerais e foi morar em Paris, na França. Como ele atravessou do Brasil até lá?',
          right: { text: 'De navio, pelo oceano' },
          wrong: [
            { text: 'De avião', trap: 'Ainda não existia avião de passageiros. Só anos depois ele mesmo ajudaria a inventar o avião.' },
            { text: 'De trem', trap: 'Trem não atravessa o mar. Entre o Brasil e a França há o oceano Atlântico.' },
          ],
          teach: { art: ['tag-navio'], text: 'Naquele tempo, a viagem do Brasil até a Europa era pelo mar e levava semanas.', hint: 'Olhe o mapa: entre o Brasil e a França há um oceano inteiro. O que consegue atravessar tanta água?' },
        }],
        fact: 'Em 1901, ele ganhou um prêmio com um dirigível e repartiu o dinheiro entre os mecânicos dele e os pobres de Paris.',
      },
      { ask: 'sonda', fact: 'Hoje um avião grande leva centenas de pessoas. Ele levava uma só: o piloto.' },
      {
        ask: [{
          k: 'escolha', skill: 'lei_ideia', d: 3, art: 'tag-aviao',
          ask: 'Leia: "Ele podia ter guardado o desenho do avião pequeno que fez depois. Preferiu deixar todo mundo copiar, de graça." Qual é a ideia principal?',
          right: { text: 'Ele queria que mais gente pudesse voar' },
          wrong: [
            { text: 'Ele não sabia desenhar', trap: 'O texto não fala de desenhar mal. Fala de deixar todo mundo copiar.' },
            { text: 'Ele queria esconder o desenho', trap: 'Quem esconde não deixa copiar. Ele fez o contrário: deixou o desenho livre.' },
          ],
          teach: { art: ['tag-aviao'], text: 'Ele deixou o desenho livre: quem quisesse podia fazer o seu. Assim, mais gente podia voar.', hint: 'Se o desenho é de graça para todos, quem pode construir um avião?' },
        }],
        fact: '',
      },
    ],
    plaque: {
      ask: 'Se você inventasse algo importante, deixaria todo mundo copiar de graça? Por quê?',
      sides: ['Eu deixaria, porque ', 'Eu não deixaria, porque '],
      title: 'Copiar de graça',
      lesson: 'A hélice do 14-bis empurrava o ar para trás, e a máquina ia para a frente. Ele era de bambu e pano para ser leve, e Santos Dumont deixou livre o desenho do avião que fez depois.',
    },
  }],
};
