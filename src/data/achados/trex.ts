import type { Find } from './types';

/** Fatos conferidos: 50 a 60 dentes, trocados a vida toda; cerca de 12 m; estegossauro 150, T. rex 66 milhões de anos. */
export const TREX: Find = {
  id: 'trex',
  place: 'sitio',
  name: 'Tiranossauro',
  reveal: 'O T. rex! As aves vieram dos dinossauros. A galinha é parente dele.',
  mystery: {
    ask: 'O que será isso?',
    options: [
      { text: 'Chifre', art: 'tag-chifre' },
      { text: 'Garra', art: 'tag-garra' },
      { text: 'Dente', art: 'tag-dente' },
    ],
    right: 2,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  // cada abertura mostra aquilo de que o fato fala: dentes, nariz, mandíbula, face, olho…
  spots: [
    [120, 278, 46], [150, 262, 118], [135, 172, 116], [165, 372, 128], [305, 190, 128],
    [458, 138, 132], [330, 345, 132], [510, 305, 150], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'dente',
        ask: 'É um dente! A borda corta como faca de serra. O que ele comia?',
        right: { text: 'Carne', art: 'carne' },
        wrong: [
          { text: 'Folhas', art: 'folha', trap: 'Folha se amassa. Quem come folha tem dente chato, assim.', show: ['dente-chato', '→', 'folha'] },
          { text: 'Sementes', trap: 'Semente é dura. Pede dente chato, que aguenta apertar.', show: ['dente-chato'] },
        ],
        teach: { art: ['dente', '→', 'carne'], text: 'Este tem ponta e serra: é feito para cortar.' },
      }],
      fact: 'Ele tinha uns 60 dentes. Quando um caía, nascia outro.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_sobra', d: 1, art: 'caixa', value: 3,
          ask: 'Achamos 24 dentes. Em cada caixa cabem 8. Quantas caixas?',
          traps: { 16: 'Não é tirar 8 de 24. É quantas vezes o 8 cabe no 24.', 32: 'Somar junta dentes. Aqui eles vão ser divididos nas caixas.' },
          show: { k: 'caixas', total: 24, per: 8 },
        },
        {
          k: 'rodas', skill: 'mat_sobra', d: 2, art: 'caixa', value: 4,
          ask: 'Achamos 30 dentes. Em cada caixa cabem 8. Quantas caixas?',
          traps: { 22: 'Não é tirar 8 de 30. É quantas caixas de 8 a gente enche.', 38: 'Somar junta dentes. Aqui eles vão ser divididos nas caixas.', 6: '6 são os dentes que sobram, não as caixas.' },
          show: { k: 'caixas', total: 30, per: 8 },
        },
        {
          k: 'rodas', skill: 'mat_sobra', d: 4, art: 'caixa', value: 5,
          ask: 'Achamos 30 dentes, mas 8 são falsos. Em cada caixa cabem 5 verdadeiros. Quantas caixas?',
          traps: { 6: '6 caixas seriam para os 30. Primeiro tire os 8 falsos.', 22: '22 são os dentes verdadeiros. Falta pôr nas caixas.', 2: '2 são os dentes que sobram, não as caixas.' },
          show: { k: 'caixas', total: 22, per: 5, before: '30 − 8 = 22' },
        },
      ],
      fact: 'Este buraco é do nariz. Ele sentia cheiro de muito longe.',
    },
    { ask: 'volta', fact: 'A mordida dele quebrava osso.' },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'osso-mordido',
        ask: 'Ninguém viu este bicho vivo. Como sabemos que ele mordia osso?',
        right: { text: 'Achamos ossos com a marca do dente dele' },
        wrong: [
          { text: 'Aparece assim nos filmes', art: 'claquete', trap: 'O filme foi inventado hoje. Quem fez o filme copiou o que os ossos mostram.', show: ['claquete'] },
          { text: 'Ele era muito grande', trap: 'O elefante também é enorme e só come planta. Tamanho não é prova.', show: ['folha'] },
        ],
        teach: { art: ['dente', '→', 'osso-mordido'], text: 'O dente encaixa direitinho no buraco do osso. Isso é prova.', hint: 'Detetive não inventa: procura uma marca. Quem deixou este buraco?', hide: 'dente' },
      }],
      fact: 'Quem estuda fóssil trabalha como detetive: junta pistas.',
    },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'This tooth ___ big.', pt: 'Este dente é grande.', right: 'is',
          wrong: [
            { text: 'are', trap: '"Are" é para mais de um. Aqui é um dente só.' },
            { text: 'am', trap: '"Am" só anda com I.' },
          ],
          rule: { rows: [['I', 'am'], ['this tooth', 'is'], ['these teeth', 'are']], hit: 1 },
          why: 'Um dente só pede "is".',
        },
        {
          k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
          text: 'It ___ big teeth.', pt: 'Ele tem dentes grandes.', right: 'has',
          wrong: [
            { text: 'have', trap: '"Have" anda com I, you, we e they. Um bicho é "it".' },
            { text: 'is', trap: '"Is" quer dizer "é". Aqui ele tem.' },
          ],
          rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
          why: 'Com "it", ter é "has".',
        },
        {
          k: 'lacuna', skill: 'ing_ontem', d: 3, ask: 'Complete a placa em inglês.',
          text: 'It ___ a long time ago.', pt: 'Ele viveu há muito tempo.', right: 'lived',
          wrong: [
            { text: 'lives', trap: '"Lives" é hoje. Ele não vive mais.' },
            { text: 'live', trap: '"Live" não mostra quando. Isto já passou.' },
          ],
          rule: { rows: [['hoje', 'lives'], ['há muito tempo', 'lived']], hit: 1 },
          why: 'O que já passou ganha "ed" no fim.',
        },
      ],
      fact: 'Os olhos apontavam para a frente, como os da coruja. Assim ele media a distância.',
    },
    {
      ask: [{
        k: 'ordem', skill: 'mun_historia', d: 3, ask: 'Quem viveu primeiro? Ponha na ordem.',
        items: [
          { text: 'Estegossauro', art: 'estegossauro', when: '150 milhões de anos atrás' },
          { text: 'O nosso bicho', art: 'sombra-dino', when: '66 milhões de anos atrás' },
          { text: 'Você', art: 'heroi', when: 'hoje' },
        ],
        spans: ['84 milhões de anos', '66 milhões de anos'],
        why: 'Os dinossauros não viveram todos juntos. O estegossauro já tinha sumido quando ele nasceu.',
      }],
      fact: 'Ele viveu mais perto de você do que do estegossauro!',
    },
    { ask: 'sonda', fact: 'Da cabeça ao rabo, 12 metros: três carros em fila.' },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'pe-trex',
        ask: 'Este é o pé dele: três dedos para a frente. Quem é o parente mais próximo dele hoje?',
        right: { text: 'A galinha', art: 'pe-galinha' },
        wrong: [
          { text: 'O lagarto', art: 'pe-lagarto', trap: 'Conte os dedos: o lagarto tem cinco, bem abertos.', show: ['pe-trex', '≠', 'pe-lagarto'] },
          { text: 'O elefante', trap: 'O elefante mama quando é filhote. Este bicho nascia de um ovo.', show: ['pe-trex'] },
        ],
        teach: { art: ['pe-trex', '=', 'pe-galinha'], text: 'Três dedos para a frente, com garra na ponta. Igualzinho.', hint: 'Três dedos para a frente, com garra na ponta. Que pé de hoje é igual?' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Se desse para trazer o T. rex de volta, você traria? Por quê?',
    sides: ['Eu traria, porque ', 'Eu não traria, porque '],
    title: 'Trazer o T. rex de volta',
    lesson: 'O T. rex tinha uns 60 dentes, comia carne, viveu há 66 milhões de anos e é parente das aves. Trazer de volta um bicho que sumiu tem lado bom e lado ruim.',
  },
  // 2ª visita. Fatos conferidos: idade pelos anéis do osso, até 2,1 kg por dia no estirão (14 a 18 anos),
  // adulto lá pelos 20, o mais velho com uns 28 (Erickson et al., Nature 2004); primeiro esqueleto em 1902,
  // Hell Creek, Montana, por Barnum Brown (AMNH); maior dente uns 30 cm com a raiz e crânio de 1,5 m (Field Museum, Sue);
  // a mordida mais forte de um bicho de terra (Bates e Falkingham, 2012).
  visits: [{
    angle: 'idade e crescimento',
    mystery: {
      ask: 'Ele voltou! Hoje a pergunta é: como saber quantos anos ele tinha?',
      options: [
        { text: 'Contando os dentes', art: 'dente' },
        { text: 'Contando anéis no osso', art: 'osso-aneis' },
        { text: 'Pela cor da pedra', art: 'pedra' },
      ],
      right: 1,
      bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
    },
    reveal: 'Contando os anéis do osso! Um dos mais velhos que achamos tinha uns 28 anos.',
    // a espiada do mistério abre osso liso no fundo da mandíbula: os dentes não puxam o palpite
    spots: [
      [600, 300, 46], [150, 262, 118], [135, 172, 116], [165, 372, 128], [305, 190, 128],
      [458, 138, 132], [330, 345, 132], [510, 305, 150], [353, 258, 900],
    ],
    beats: [
      {
        ask: [{
          k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'osso-aneis',
          ask: 'Cortaram um osso da perna dele. Dentro há anéis, como no tronco da árvore. O que cada anel conta?',
          right: { text: 'Um ano de vida', art: 'osso-aneis' },
          wrong: [
            { text: 'Um dente que caiu', art: 'dente', trap: 'Dente que cai sai da boca. Os anéis estão dentro do osso da perna.', show: ['dente'] },
            { text: 'Uma briga', art: 'osso-mordido', trap: 'Briga deixa marca por fora, como esta mordida. Os anéis ficam por dentro, um em volta do outro.', show: ['osso-mordido'] },
          ],
          teach: { art: ['toco-aneis', '=', 'osso-aneis'], hide: 'osso-aneis', text: 'O osso crescia uma camada por ano, como a árvore. Contou os anéis, contou os anos.', hint: 'Na árvore, aparece um anel novo a cada verão. De quanto em quanto tempo isso acontece?' },
        }],
        fact: 'O maior dente dele, com a raiz, media 30 centímetros: uma régua inteira.',
      },
      {
        ask: [
          {
            k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'halter', value: 22,
            ask: 'Na adolescência ele engordava 2 kg por dia. Já tinha engordado 12 kg. Quanto terá engordado ao todo depois de mais 5 dias?',
            traps: { 14: 'Isso é um dia só. São 5 dias, 2 kg em cada.', 12: '12 ele já tinha. Faltou somar os 5 dias.', 10: '10 é o que ele engorda nos 5 dias. Junte com os 12 que ele já tinha.', 19: 'Você somou 12, 2 e 5. São 2 kg em cada um dos 5 dias.', 17: 'Você somou os 5 dias como 5 quilos. Cada dia vale 2.' },
            show: { k: 'pulos', stops: ['12', '14', '16', '18', '20', '22'], jumps: ['+2', '+2', '+2', '+2', '+2'], lines: ['Ele começa com 12. Cada pulo é um dia: conte de 2 em 2.'] },
          },
          {
            k: 'rodas', skill: 'mat_cada', d: 2, art: 'halter', value: 2,
            ask: 'Numa semana ele engordou 14 kg, o mesmo tanto todo dia. Quantos quilos por dia?',
            traps: { 7: '7 são os dias. A pergunta é quantos quilos em cada dia.', 14: '14 é a semana inteira. Reparta pelos 7 dias.', 21: 'Somar junta tudo. Aqui os 14 quilos são repartidos.', 98: 'Multiplicar faz crescer. Aqui o total é repartido entre os dias.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'grid', steps: [], thing: 'obj:halter', rows: 7, cols: 2 }, line: 'Uma fileira para cada dia da semana. Os 14 quilos repartidos: quantos ficam em cada fileira?' },
            ] },
          },
          {
            k: 'rodas', skill: 'mat_prova', d: 4, art: 'halter', value: 56,
            ask: 'Ele engordava 2 kg por dia. Quantos quilos em 4 semanas?',
            traps: { 8: 'Você contou 4 dias. São 4 semanas, de 7 dias cada.', 28: '28 são os dias. Cada dia vale 2 quilos.', 14: 'Isso é uma semana só. São 4.', 13: 'Você somou 4, 7 e 2. São 4 semanas de 7 dias, e 2 quilos em cada dia.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'grid', steps: [], thing: 'obj:sol', rows: 4, cols: 7 }, line: 'Quatro semanas, uma fileira cada, com sete dias: vinte e oito dias.' },
              { viz: { k: 'grid', steps: [], thing: 'obj:halter', rows: 8, cols: 7 }, line: 'Cada dia vale 2 quilos: cada semana vira duas fileiras de sete. Oito fileiras de sete dão cinquenta e seis.' },
            ] },
          },
        ],
        fact: 'Os buracos do nariz levavam o cheiro para uma parte enorme do cérebro.',
      },
      { ask: 'volta', fact: 'A mordida dele era a mais forte de todos os bichos de terra que conhecemos.' },
      {
        ask: [{
          k: 'escolha', skill: 'lei_aplica', d: 3, art: 'dente-novo',
          ask: 'Nesta boca há dentes grandes e alguns pequenos. Por que tem dente pequeno ali?',
          right: { text: 'É dente novo nascendo' },
          wrong: [
            { text: 'Ele era um filhote', trap: 'Filhote tem todos os dentes pequenos. Aqui há dentes grandes também: só alguns são novos.', show: ['dente'] },
            { text: 'Quebrou de tanto morder', art: 'osso-quebrado', trap: 'Dente quebrado fica com a ponta lascada. Este é pontudo e inteiro: está crescendo.', show: ['dente'] },
          ],
          teach: { art: ['dente', '→', 'dente-novo'], hide: 'dente-novo', text: 'Quando um dente caía, outro já vinha crescendo no lugar. A vida toda.', hint: 'Lembra da primeira vez que você cavou aqui? Quando um dente dele caía, o que acontecia?' },
        }],
        fact: 'Estes buracos grandes deixavam a cabeça mais leve, como janelas numa parede.',
      },
      {
        ask: [
          {
            k: 'lacuna', skill: 'ing_comparar', d: 1, ask: 'Complete a placa em inglês.',
            text: 'It is ___ than a car.', pt: 'Ele é maior que um carro.', right: 'bigger',
            wrong: [
              { text: 'big', trap: '"Big" sozinho não compara. Para comparar dois, "bigger than".' },
              { text: 'biggest', trap: '"Biggest" é o maior de todos. Aqui são só dois: ele e o carro.' },
            ],
            rule: { rows: [['grande', 'big'], ['maior que', 'bigger than'], ['o maior de todos', 'the biggest']], hit: 1 },
            why: 'Comparando dois: "bigger than".',
          },
          {
            k: 'lacuna', skill: 'ing_idade', d: 2, ask: 'Complete a placa em inglês.',
            text: 'It ___ 28 years old.', pt: 'Ele tinha 28 anos.', right: 'was',
            wrong: [
              { text: 'had', trap: 'Em inglês a idade não se tem: a gente é a idade. Ele "was" 28.' },
              { text: 'were', trap: '"Were" é para you, we e they. Um bicho só é "it was".' },
            ],
            rule: { rows: [['eu tenho 10 anos', 'I am 10'], ['ele tinha 28 anos', 'it was 28']], hit: 1 },
            why: 'Idade em inglês vem com "be": I am, it was.',
          },
          {
            k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
            text: 'How ___ teeth did it have?', pt: 'Quantos dentes ele tinha?', right: 'many',
            wrong: [
              { text: 'much', trap: '"Much" é para o que não se conta, como água. Dente se conta: "many".' },
              { text: 'old', trap: '"How old" pergunta a idade. Aqui é quantos dentes.' },
            ],
            rule: { rows: [['dá para contar', 'many'], ['não dá para contar', 'much']], hit: 0 },
            why: 'Dente dá para contar: "how many".',
          },
        ],
        fact: 'Em cima do olho havia um calombo de osso, como uma sobrancelha dura.',
      },
      {
        ask: [{
          k: 'escolha', skill: 'mun_geografia', d: 2, art: 'bussola',
          ask: 'Um dos primeiros esqueletos dele foi achado em 1902, nos Estados Unidos. Em que parte do mapa?',
          right: { text: 'América do Norte' },
          wrong: [
            { text: 'América do Sul', trap: 'A América do Sul é a nossa, onde fica o Brasil. Os Estados Unidos ficam bem acima.', show: ['terra-azul'] },
            { text: 'África', trap: 'A África fica do outro lado do oceano Atlântico. Os Estados Unidos ficam do nosso lado do mar, lá em cima.', show: ['terra-azul'] },
          ],
          teach: { art: ['mapa-americas'], hide: 'mapa-americas', text: 'Os Estados Unidos ficam na América do Norte, acima do Brasil no mapa.', hint: 'O Brasil fica na América do Sul. Os Estados Unidos ficam bem acima dele. Que parte é essa?' },
        }],
        fact: 'Quem achou foi Barnum Brown, um caçador de fósseis famoso.',
      },
      { ask: 'sonda', fact: 'A cabeça inteira dele media um metro e meio: mais comprida do que muita criança de 10 anos é alta.' },
      {
        ask: [{
          k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'osso-aneis',
          ask: 'Um dos mais velhos que achamos tinha uns 28 anos. Com que idade ele parava de crescer?',
          right: { text: 'Lá pelos 20 anos' },
          wrong: [
            { text: 'Nunca parava', trap: 'Se crescesse sempre, os velhos seriam gigantes. Os anéis de fora ficam bem juntinhos: o crescimento parou.', show: ['osso-aneis'] },
            { text: 'Com 5 anos', trap: 'Com 5 anos ele estava longe do tamanho de adulto. O estirão vinha bem depois, lá pelos 14 aos 18.', show: ['osso-aneis'] },
          ],
          teach: { art: ['osso-aneis'], text: 'Os anéis de fora, bem juntinhos, mostram: lá pelos 20 anos ele parou de crescer.', hint: 'Anel largo: naquele ano ele cresceu muito. Anel fino: quase nada. Ele crescia até virar adulto. Você também: até quando?' },
        }],
        fact: '',
      },
    ],
    plaque: {
      ask: 'Ele crescia muito rápido quando era jovem. Crescer rápido é bom ou ruim? Por quê?',
      sides: ['Crescer rápido é bom, porque ', 'Crescer rápido é ruim, porque '],
      title: 'Crescer rápido',
      lesson: 'O T. rex engordava uns 2 kg por dia na adolescência, parava de crescer lá pelos 20 anos e vivia até uns 30. A idade dele é contada pelos anéis dentro do osso, como numa árvore.',
    },
  },
  // 3ª visita. Fatos conferidos: pedra de uns 10 km, cratera de Chicxulub (México) com uns 180 km, há 66 milhões
  // de anos; cerca de três quartos das espécies sumiram; a poeira escureceu o céu e as plantas morreram; das
  // linhagens de dinossauro, só as aves sobraram; o T. rex viveu de uns 68 a 66 milhões de anos atrás, no oeste da
  // América do Norte; no Brasil viviam carnívoros de outra família (abelissauros).
  {
    angle: 'o fim dos dinossauros',
    mystery: {
      ask: 'Ele voltou! Hoje a pergunta é: por que não existe mais nenhum vivo?',
      options: [
        { text: 'Caiu uma pedra do espaço', art: 'cometa' },
        { text: 'Gente caçou todos', art: 'fogueira' },
        { text: 'Ficaram velhos demais', art: 'osso-aneis' },
      ],
      right: 0,
      bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
    },
    reveal: 'Uma pedra enorme caiu do espaço há 66 milhões de anos. De todos os dinossauros, só as aves escaparam.',
    beats: [
      {
        ask: [{
          k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'cometa',
          ask: 'Uma pedra do espaço, do tamanho de uma cidade, caiu num lugar só. Por que bichos do mundo inteiro morreram?',
          right: { text: 'A poeira tapou o Sol', art: 'poeira-vermelha' },
          wrong: [
            { text: 'A pedra caiu em cima de todos', trap: 'Ela caiu num lugar só, no México. Bicho do outro lado do mundo não foi atingido por ela.', show: ['mapa-americas'] },
            { text: 'Choveu demais', art: 'nuvem-chuva', trap: 'Chuva não acaba com os bichos do mundo. O problema foi a luz do Sol, que sumiu.', show: ['nuvem-chuva'] },
          ],
          teach: { art: ['poeira-vermelha', '→', 'muda'], hide: 'poeira-vermelha', text: 'A poeira subiu e tapou o Sol. Sem luz, as plantas morreram, e quem comia planta ficou sem comida.', hint: 'A batida levantou muita coisa para o céu. Sem a luz do Sol, o que acontece com as plantas?' },
        }],
        fact: 'Dentes e ossos dele viraram pedra devagar, enterrados na lama.',
      },
      {
        ask: [
          {
            k: 'rodas', skill: 'mat_falta', d: 1, art: 'sombra-dino', value: 10,
            ask: 'Num lugar viviam 40 tipos de bicho. Depois da pedra, 30 tipos tinham sumido. Quantos tipos escaparam?',
            traps: { 70: 'Somar junta os tipos. Aqui eles sumiram: é tirar.', 30: '30 são os que sumiram. A pergunta é quantos escaparam.', 40: '40 era o total antes da pedra.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'bar', steps: [], parts: [{ label: '40', size: 40, tone: 'base' }] }, line: 'Antes da pedra, 40 tipos.' },
              { viz: { k: 'bar', steps: [], parts: [{ label: '30', size: 30, tone: 'out' }, { label: '10', size: 10, tone: 'win' }] }, step: 1, line: 'Tire os 30 que sumiram. Os que sobram escaparam.' },
            ] },
          },
          {
            k: 'rodas', skill: 'mat_fracao_de', d: 3, art: 'sombra-dino', value: 30,
            ask: 'De cada 4 tipos de bicho, 3 sumiram. Se havia 40 tipos, quantos sumiram?',
            traps: { 10: '10 é um quarto: os que escaparam. Sumiram três quartos.', 13: 'Você dividiu 40 por 3. Divida em 4 partes iguais e pegue 3.', 37: 'Você tirou 3 de 40. Três de cada 4 partes é outra conta.', 43: 'Somar faz crescer. Aqui é uma parte dos 40.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'base' }, { label: '10', size: 10, tone: 'base' }, { label: '10', size: 10, tone: 'base' }, { label: '10', size: 10, tone: 'base' }] }, line: 'Divida os 40 em 4 partes iguais: 10 em cada.' },
              { viz: { k: 'bar', steps: [], parts: [{ label: '10', size: 10, tone: 'win' }, { label: '10', size: 10, tone: 'win' }, { label: '10', size: 10, tone: 'win' }, { label: '10', size: 10, tone: 'base' }] }, step: 1, line: 'Três partes sumiram. Junte as três: dá trinta.' },
            ] },
          },
          {
            k: 'rodas', skill: 'mat_prova', d: 4, art: 'sombra-dino', value: 15,
            ask: 'Havia 60 tipos de bicho. Três quartos sumiram. Quantos tipos escaparam?',
            traps: { 45: '45 são os que sumiram. A pergunta é quantos escaparam.', 20: 'Você dividiu 60 por 3. São quartos: divida por 4.', 57: 'Você tirou 3 de 60. Três quartos é 3 de cada 4 partes.', 30: '30 é a metade. Aqui são quartos.' },
            show: { k: 'desenho', steps: [
              { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }, { label: '15', size: 15, tone: 'base' }] }, line: 'Divida os 60 em 4 partes iguais: 15 em cada.' },
              { viz: { k: 'bar', steps: [], parts: [{ label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'out' }, { label: '15', size: 15, tone: 'win' }] }, step: 1, line: 'Três partes sumiram. A que sobrou escapou.' },
            ] },
          },
        ],
        fact: 'As aves respiram parecido com ele: com bolsas de ar ligadas aos ossos.',
      },
      { ask: 'volta', fact: 'A pedra caiu onde hoje é o México. O buraco tem uns 180 quilômetros de largura.' },
      {
        ask: [{
          k: 'escolha', skill: 'lei_aplica', d: 3, art: 'muda',
          ask: 'Depois da pedra, quase não nascia planta nova. Que bicho tinha mais chance de escapar?',
          right: { text: 'Um bicho pequeno que come de tudo', art: 'formiga' },
          wrong: [
            { text: 'Um bicho enorme que come muita carne', art: 'carne', trap: 'Bicho enorme precisa de muita comida todo dia. Sem planta, logo some a carne também.', show: ['sombra-dino'] },
            { text: 'Um bicho que só come folha fresca', art: 'folha', trap: 'Sem Sol, a folha fresca foi a primeira coisa que acabou.', show: ['folha'] },
          ],
          teach: { art: ['sombra-dino', '≠', 'formiga'], text: 'Bicho pequeno precisa de pouca comida e come o que achar. Bicho enorme passa fome primeiro.', hint: 'A comida ficou pouca. Quem precisa de menos comida e não escolhe muito?' },
        }],
        fact: 'Ele só existiu nos últimos 2 milhões de anos do tempo dos dinossauros.',
      },
      {
        ask: [
          {
            k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
            text: 'There ___ no big dinosaurs today.', pt: 'Não há dinossauros grandes hoje.', right: 'are',
            wrong: [
              { text: 'is', trap: '"Is" é para uma coisa só. Dinosaurs são muitos.' },
              { text: 'am', trap: '"Am" só anda com I.' },
            ],
            rule: { rows: [['há um', 'there is'], ['há muitos', 'there are']], hit: 1 },
            why: 'Para muitos: "there are".',
          },
          {
            k: 'lacuna', skill: 'ing_ontem', d: 2, ask: 'Complete a placa em inglês.',
            text: 'Many animals ___ after the rock fell.', pt: 'Muitos bichos morreram depois que a pedra caiu.', right: 'died',
            wrong: [
              { text: 'die', trap: '"Die" não mostra quando. Isso já passou: "died".' },
              { text: 'dies', trap: '"Dies" é hoje, para um só. Foram muitos, e já passou.' },
            ],
            rule: { rows: [['hoje', 'die'], ['já passou', 'died']], hit: 1 },
            why: 'O que já passou ganha "d" ou "ed" no fim: died.',
          },
          {
            k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
            text: '___ did the dinosaurs die?', pt: 'Por que os dinossauros morreram?', right: 'Why',
            wrong: [
              { text: 'Who', trap: '"Who" pergunta quem. Aqui a pergunta é por quê.' },
              { text: 'Where', trap: '"Where" pergunta onde. Aqui a pergunta é por quê.' },
            ],
            rule: { rows: [['quem', 'who'], ['onde', 'where'], ['por quê', 'why']], hit: 2 },
            why: 'Para perguntar por quê: "why".',
          },
        ],
        fact: 'No Brasil também havia carnívoros grandes, mas de outra família de dinossauros.',
      },
      {
        ask: [{
          k: 'escolha', skill: 'por_porque', d: 3, art: 'cometa',
          ask: 'Os dinossauros grandes sumiram ___ uma pedra caiu do espaço.',
          right: { text: 'porque' },
          wrong: [
            { text: 'por que', trap: 'Separado é para perguntar. Esta frase dá o motivo.' },
            { text: 'por quê', trap: 'Este só aparece no fim da frase, logo antes do ponto.' },
          ],
          viz: { k: 'pairs', steps: [], rows: [['pergunta', 'por que'], ['dá o motivo', 'porque'], ['fim da frase', 'por quê']], hit: 1 },
          teach: { art: [], text: 'Para dar o motivo, é tudo junto: "porque".', hint: 'Ache a linha certa.' },
        }],
        fact: 'Já acharam dezenas de esqueletos dele, quase todos nos Estados Unidos e no Canadá.',
      },
      { ask: 'sonda', fact: 'Bichos pequenos, que se escondiam em tocas, escaparam. Entre eles, os avós bem antigos dos mamíferos de hoje.' },
      {
        ask: [{
          k: 'ordem', skill: 'mun_historia', d: 3, ask: 'Ponha na ordem do tempo.',
          items: [
            { text: 'Ele aparece', art: 'sombra-dino', when: 'uns 68 milhões de anos atrás' },
            { text: 'A pedra cai', art: 'cometa', when: '66 milhões de anos atrás' },
            { text: 'Você acha os ossos', art: 'heroi', when: 'hoje' },
          ],
          spans: ['2 milhões de anos', '66 milhões de anos'],
          why: 'Primeiro ele viveu, depois a pedra caiu, e só muito depois alguém achou os ossos.',
        }],
        fact: '',
      },
    ],
    plaque: {
      ask: 'Os cientistas olham o céu para avisar se vier outra pedra. Isso é importante? Por quê?',
      sides: ['É importante, porque ', 'Não é tão importante, porque '],
      title: 'De olho no céu',
      lesson: 'Uma pedra de uns 10 km caiu no México há 66 milhões de anos. A poeira tapou o Sol, as plantas morreram e uns três quartos dos tipos de bicho sumiram. De todos os dinossauros, só as aves escaparam.',
    },
  }],
};
