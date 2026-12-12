import type { Find } from './types';

/**
 * Fatos conferidos (NASA): gravidade na altura da estação é cerca de 89% da daqui, e lá tudo cai junto; volta de 90 minutos,
 * 16 por dia; duas horas de exercício por dia; 15 países; painéis solares; Marcos Pontes em 2006. África do Sul fica 5 horas
 * e Japão 12 horas à frente de Brasília, o ano todo.
 */
export const ESTACAO: Find = {
  id: 'estacao',
  place: 'observatorio',
  name: 'Estação Espacial',
  reveal: 'Ela dá 16 voltas na Terra por dia. Em noite limpa, dá para ver passar sem telescópio!',
  mystery: {
    ask: 'O que passa brilhando no céu?',
    options: [
      { text: 'Avião', art: 'med-aviao' },
      { text: 'Estrela cadente', art: 'med-cadente' },
      { text: 'Nave', art: 'med-nave' },
    ],
    right: 2,
    bet: 'Seu palpite está guardado. Vamos ajustar a lente para ver.',
  },
  spots: [],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 4, art: 'nave',
        ask: 'É uma nave enorme, com gente dentro! Por que as pessoas flutuam lá?',
        right: { text: 'A nave e elas caem juntas' },
        wrong: [
          { text: 'Lá não há gravidade', trap: 'Há, e é quase tão forte como aqui. É ela que segura a nave em volta da Terra.', show: ['terra-azul', '→', 'nave'] },
          { text: 'A roupa é muito leve', art: 'cosmonauta', trap: 'Elas flutuam até de camiseta. Não é a roupa.', show: ['cosmonauta'] },
        ],
        teach: { art: ['elevador'], text: 'A nave cai sem parar, mas anda tão depressa que nunca chega ao chão. Quem está dentro cai igual.', hint: 'Pense num elevador de brinquedo que despenca com um boneco dentro. O boneco encosta no chão dele?' },
      }],
      fact: 'Ela anda tão depressa que dá a volta na Terra em uma hora e meia.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_horas', d: 1, art: 'terra-noite', value: 14,
          ask: 'Em Brasília são 9 horas da manhã. Na África do Sul, são 5 horas a mais. Que horas são lá?',
          traps: { 4: 'Lá é mais tarde, e não mais cedo. A conta é de somar.' },
          show: { k: 'pulos', stops: ['9', '14'], jumps: ['+5'], lines: ['Comece nas 9 horas e ande 5 para a frente.'] },
        },
        {
          k: 'rodas', skill: 'mat_horas', d: 2, art: 'terra-noite', value: 20,
          ask: 'Em Brasília são 8 horas da manhã. No Japão, são 12 horas a mais. Que horas são lá?',
          traps: { 4: 'Lá é mais tarde, e não mais cedo. A conta é de somar.', 8: 'Lá são 8 da noite. No relógio de 24 horas, esse número é maior.' },
          show: { k: 'pulos', stops: ['8', '12', '20'], jumps: ['+4', '+8'], lines: ['Das 8 ao meio-dia são 4 horas. Ainda faltam 8.'] },
        },
        {
          k: 'rodas', skill: 'mat_horas', d: 4, art: 'terra-noite', value: 5,
          ask: 'Em Brasília são 17 horas. No Japão, são 12 horas a mais. Que horas são lá?',
          traps: { 29: 'O dia só tem 24 horas. À meia-noite, o relógio volta para o zero.', 7: '7 horas é o que falta até a meia-noite. Ande o resto.' },
          show: { k: 'pulos', stops: ['17', '24 = 0', '5'], jumps: ['+7', 'o resto'], lines: ['Até a meia-noite são 7 horas. O relógio volta para o zero: ande o resto das 12.'] },
        },
      ],
      fact: 'De lá dá para ver: metade da Terra está de dia, e a outra metade, de noite.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 2, art: 'terra-noite',
        ask: 'Quando é dia aqui, é noite no Japão. Por quê?',
        right: { text: 'A Terra gira' },
        wrong: [
          { text: 'O Sol dá a volta na Terra', art: 'sol', trap: 'Parece, mas é como no carrossel: quem roda é você, e parece que o resto anda.', show: ['sol'] },
          { text: 'A Lua tapa o Sol', art: 'lua-cheia', trap: 'Isso é eclipse: é raro e dura poucos minutos. A noite vem todo dia.', show: ['lua-cheia', '→', 'sol'] },
        ],
        teach: { art: ['sol', '→', 'terra-noite'], text: 'O Sol acende um lado só. A Terra roda, e cada lado tem a sua vez.', hint: 'O Sol acende um lado só. Mesmo assim, todo lugar tem a sua vez de ficar claro. Quem se mexe?' },
      }],
      fact: 'Lá em cima, o Sol nasce e se põe 16 vezes por dia.',
    },
    { ask: 'volta', fact: 'Quinze países construíram a nave juntos, pedaço por pedaço.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
          text: 'We ___ in space.', pt: 'Nós estamos no espaço.', right: 'are',
          wrong: [
            { text: 'is', trap: '"Is" é para um só: he, she, it. Nós somos mais de um.' },
            { text: 'am', trap: '"Am" só anda com I.' },
          ],
          rule: { rows: [['I', 'am'], ['he · she · it', 'is'], ['you · we · they', 'are']], hit: 2 },
          why: '"We" pede "are".',
        },
        {
          k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
          text: 'She is ___ in space now.', pt: 'Ela está flutuando no espaço agora.', right: 'floating',
          wrong: [
            { text: 'float', trap: 'Sem o "ing", a frase não mostra que é agora.' },
            { text: 'floats', trap: '"Floats" é o que ela faz sempre. E não anda junto com "is".' },
          ],
          rule: { rows: [['sempre', 'floats'], ['agora', 'is floating']], hit: 1 },
          why: 'O que acontece agora leva "is" e "ing".',
        },
        {
          k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
          text: 'It ___ around the Earth every day.', pt: 'Ela dá voltas na Terra todo dia.', right: 'goes',
          wrong: [
            { text: 'go', trap: '"Go" anda com I, you, we e they. Uma nave é "it".' },
            { text: 'going', trap: 'O "ing" precisa do "is" antes. Aqui é o que ela faz todo dia.' },
          ],
          rule: { rows: [['I · you · we · they', 'go'], ['he · she · it', 'goes']], hit: 1 },
          why: 'Com "it", "go" vira "goes".',
        },
      ],
      fact: 'Os astronautas dormem em sacos presos na parede, para não sair flutuando.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'por_porque', d: 3, art: 'halter',
        ask: 'Eles fazem ginástica todo dia ___ lá os ossos ficam fracos.',
        right: { text: 'porque' },
        wrong: [
          { text: 'por que', trap: 'Separado é para perguntar. Esta frase dá o motivo.' },
          { text: 'por quê', trap: 'Este só aparece no fim da frase, logo antes do ponto.' },
        ],
        viz: { k: 'pairs', steps: [], rows: [['pergunta', 'por que'], ['dá o motivo', 'porque'], ['fim da frase', 'por quê']], hit: 1 },
        teach: { art: [], text: 'Para dar o motivo, é tudo junto: "porque".', hint: 'Ache a linha certa.' },
      }],
      fact: 'São umas duas horas de exercício por dia.',
    },
    { ask: 'sonda', fact: 'Um brasileiro já morou lá por uns dias: Marcos Pontes, em 2006.' },
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'nave',
        ask: 'Nenhum fio chega até a nave. De onde vem a eletricidade de lá?',
        right: { text: 'Da luz do Sol', art: 'sol' },
        wrong: [
          { text: 'De pilhas da Terra', trap: 'Seria preciso mandar pilha para sempre, e cada quilo no foguete custa muito caro.', show: ['terra-azul', '→', 'nave'] },
          { text: 'Do vento', trap: 'Lá fora não há ar. Sem ar não há vento.', show: ['nave'] },
        ],
        teach: { art: ['sol', '→', 'painel'], text: 'As placas douradas transformam essa luz em eletricidade.', hint: 'Olhe as placas douradas, bem abertas. O que elas ficam pegando o dia todo?' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Sua avó quer saber: por que os astronautas flutuam? Explique com as suas palavras.',
    title: 'Por que os astronautas flutuam',
    lesson: 'A Estação Espacial cai o tempo todo em volta da Terra, mas anda tão depressa que nunca chega ao chão. Quem está dentro cai junto com ela, e por isso flutua. Não é falta de gravidade: ela existe lá e é quase tão forte como aqui.',
  },
  // Visitas (NASA). Vida lá dentro: recicla uns 98% da água, até suor e xixi; água vira bola; comem tortilha porque pão
  // solta farelo; sal e pimenta líquidos; banheiro com sucção de ar; lágrima não cai; a coluna estica até uns 5 cm; o
  // lixo volta na nave de carga que queima ao entrar no ar; já plantaram alface e flores (Veggie). A Terra vista de lá:
  // a Muralha da China quase não aparece a olho nu, as cidades à noite sim; o Amazonas aparece; auroras; o ar é uma
  // linha fina e azul; uns 7,7 km por segundo, cruza o Brasil em uns 10 minutos; furacões; a Cúpula tem 7 janelas;
  // uns 70% da Terra é água.
  visits: [
    {
      angle: 'a vida lá dentro',
      mystery: {
        ask: 'Ela voltou! Hoje a pergunta é: de onde vem a água que eles bebem lá?',
        options: [
          { text: 'De um rio lá em cima', art: 'rio-cheia' },
          { text: 'Da chuva', art: 'med-chuva' },
          { text: 'Do suor e do xixi, bem limpos', art: 'gota' },
        ],
        right: 2,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Do suor e do xixi, bem limpos! Uma máquina recicla quase toda a água da estação.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'gota',
            ask: 'Lá dentro, se a água escapa do copo, o que ela faz?',
            right: { text: 'Vira uma bola flutuando' },
            wrong: [
              { text: 'Cai no chão', trap: 'Lá dentro tudo cai junto com a nave. A água flutua, igual às pessoas.', show: ['elevador'] },
              { text: 'Some na hora', trap: 'Ela não some. Fica boiando no ar até alguém pegar.', show: ['gota'] },
            ],
            teach: { art: ['elevador', '→', 'gota'], text: 'Nada leva a água para o chão. Ela se junta numa bolinha e fica boiando no ar.', hint: 'Lá dentro, as pessoas e a caneta flutuam. E a água?' },
          }],
          fact: 'Lá eles comem pão achatado, de enrolar. Pão comum solta farelo que sai voando.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'cosmonauta', value: 21,
              ask: 'Imagine: cada astronauta usa 3 pacotes de comida por dia. Quantos pacotes 7 astronautas usam num dia?',
              traps: { 10: 'Você somou 3 e 7. São 3 pacotes para cada um dos 7.', 18: 'Isso são 6 astronautas. Falta um.', 24: 'Isso são 8 astronautas. São 7.' },
              show: { k: 'pulos', stops: ['0', '3', '6', '9', '12', '15', '18', '21'], jumps: ['+3', '+3', '+3', '+3', '+3', '+3', '+3'], lines: ['Cada pulo é um astronauta com 3 pacotes. Dê sete pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 2, art: 'terra-noite', value: 6,
              ask: 'A estação dá uma volta na Terra em uma hora e meia. Quantas horas leva para dar 4 voltas?',
              traps: { 4: 'Isso seria uma hora por volta. Cada volta tem uma hora e meia.', 5: 'Faltou juntar as meias horas: 4 meias horas são 2 horas.', 8: 'Isso seria duas horas por volta.' },
              show: { k: 'pulos', stops: ['0', '1 e meia', '3', '4 e meia', '6'], jumps: ['+1 e meia', '+1 e meia', '+1 e meia', '+1 e meia'], lines: ['Cada pulo é uma volta de uma hora e meia. Dê quatro pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'nave', value: 5,
              ask: 'Uma nave trouxe 90 pacotes de comida. São 6 astronautas, e cada um usa 3 por dia. Para quantos dias dá?',
              traps: { 15: '90 dividido por 6 seria para 1 pacote por pessoa. Cada um usa 3.', 30: '90 dividido por 3 seria para um astronauta só.', 18: '18 é o que eles gastam num dia. A pergunta é quantos dias.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 6 }, () => ({ label: '3', size: 3, tone: 'base' as const })) }, line: 'Num dia, 6 astronautas usam 3 pacotes cada: 18.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 5 }, () => ({ label: '18', size: 18, tone: 'win' as const })) }, step: 1, line: 'Tire 18 por dia dos 90. Conte quantos dias cabem.' },
              ] },
            },
          ],
          fact: 'No espaço a coluna estica: os astronautas ficam até uns 5 centímetros mais altos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 3, art: 'nave',
            ask: 'O banheiro de lá tem um ventinho que puxa tudo, como um aspirador. Por quê?',
            right: { text: 'Sem ele, o xixi sairia flutuando' },
            wrong: [
              { text: 'Para fazer menos barulho', trap: 'O ventinho até faz barulho. Ele está lá por outro motivo.', show: ['nave'] },
              { text: 'Para economizar papel', trap: 'Papel tem lá também. O problema é que nada desce sozinho.', show: ['elevador'] },
            ],
            teach: { art: ['elevador', '→', 'gota'], text: 'Lá dentro nada desce sozinho. O vento puxa tudo para dentro do vaso.', hint: 'Aqui, o que faz o xixi descer no vaso? Lá dentro, isso acontece?' },
          }],
          fact: 'Sal e pimenta lá são líquidos. Em pó, sairiam voando e entrariam no olho.',
        },
        { ask: 'volta', fact: 'Lá, a lágrima não cai: fica grudada no olho, numa bolinha.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_have', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The astronauts ___ special food.', pt: 'Os astronautas têm comida especial.', right: 'have',
              wrong: [
                { text: 'has', trap: '"Has" é para um só: he, she, it. Os astronautas são vários.' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui eles têm.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 0 },
              why: 'Vários astronautas ("they"): "have".',
            },
            {
              k: 'lacuna', skill: 'ing_can', d: 2, ask: 'Complete a placa em inglês.',
              text: 'They can ___ in the air.', pt: 'Eles conseguem flutuar no ar.', right: 'float',
              wrong: [
                { text: 'floats', trap: 'Depois de "can" o verbo vem puro, sem "s".' },
                { text: 'floating', trap: 'O "ing" é para o que está acontecendo agora. Depois de "can" não entra.' },
              ],
              rule: { rows: [['she', 'floats'], ['she can', 'float']], hit: 1 },
              why: 'Depois de "can" o verbo vem puro.',
            },
            {
              k: 'lacuna', skill: 'ing_do', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ she sleep on the wall? Yes, she does.', pt: 'Ela dorme na parede? Sim, dorme.', right: 'Does',
              wrong: [
                { text: 'Do', trap: '"Do" é para I, you, we e they. "She" pede "does".' },
                { text: 'Is', trap: '"Is" pede "-ing" depois. A resposta diz "she does".' },
              ],
              rule: { rows: [['I · you · we · they', 'do'], ['he · she · it', 'does']], hit: 1 },
              why: 'Com "she": "does".',
            },
          ],
          fact: 'O lixo vai embora numa nave de carga, que queima quando entra no ar da Terra.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 2, art: 'gota',
            ask: 'Os astronautas ___ água reciclada.',
            right: { text: 'bebem' },
            wrong: [
              { text: 'bebe', trap: '"Bebe" é para um só: o astronauta bebe.' },
              { text: 'bebêm', trap: 'Essa palavra não leva acento.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['o astronauta', 'bebe'], ['os astronautas', 'bebem']], hit: 1 },
            teach: { art: [], text: 'Os astronautas são vários: eles "bebem".', hint: 'Ache a linha certa.' },
          }],
          fact: 'Eles já plantaram alface e flores lá dentro.',
        },
        { ask: 'sonda', fact: 'De tempos em tempos chega uma nave de carga, com comida, roupa e peças.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'cosmonauta',
            ask: 'Um astronauta solta a caneta, e ela fica parada no ar. Se ele der um peteleco nela, o que acontece?',
            right: { text: 'Ela segue reto até bater' },
            wrong: [
              { text: 'Ela cai no chão', trap: 'Lá dentro nada cai para o chão. Tudo flutua junto.', show: ['elevador'] },
              { text: 'Ela volta para a mão dele', trap: 'Nada puxa a caneta de volta. Ela vai para onde foi empurrada.', show: ['cosmonauta'] },
            ],
            teach: { art: ['cosmonauta', '→', 'nave'], text: 'A caneta e a estação caem juntas em volta da Terra, por isso ela flutua. Empurrada, segue reto até bater em alguma coisa.', hint: 'Lá dentro, o que faria ela mudar de caminho?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Você beberia água feita de xixi limpo, como os astronautas? Por quê?',
        sides: ['Eu beberia, porque ', 'Eu não beberia, porque '],
        title: 'Água de xixi limpo',
        lesson: 'Na estação, nada desce sozinho: a água vira bola, o banheiro puxa com vento e o sal é líquido. Como não dá para buscar água toda hora, uma máquina limpa o suor e o xixi e devolve quase toda a água para beber.',
      },
    },
    {
      angle: 'a Terra vista de lá',
      mystery: {
        ask: 'Ela voltou! Hoje a pergunta é: lá de cima, dá para ver a Muralha da China a olho nu?',
        options: [
          { text: 'Dá, bem fácil', art: 'castelo' },
          { text: 'Quase nunca: ela é fina demais', art: 'olho' },
          { text: 'Só ela, mais nada', art: 'terra-azul' },
        ],
        right: 1,
        bet: 'Seu palpite está guardado. Vamos ajustar a lente.',
      },
      reveal: 'Quase nunca! Ela é comprida, mas estreita e da cor do chão. Já as cidades acesas à noite aparecem bem.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'terra-noite',
            ask: 'De noite, lá de cima, aparecem manchas de luz na Terra. O que são?',
            right: { text: 'Cidades acesas', art: 'med-cidade' },
            wrong: [
              { text: 'Vulcões', art: 'med-vulcao', trap: 'Vulcão aceso é raro. As luzes seguem o litoral e as estradas, onde mora gente.', show: ['med-vulcao'] },
              { text: 'Estrelas no mar', art: 'med-estrela', trap: 'O mar à noite fica escuro lá de cima. A luz está em terra.', show: ['mar-fundo'] },
            ],
            teach: { art: ['med-cidade', '→', 'terra-noite'], text: 'Onde mora muita gente, há muita luz. De noite, dá para ver onde ficam as cidades.', hint: 'O que acende quando escurece, em todo lugar onde mora gente?' },
          }],
          fact: 'Dá para ver o rio Amazonas lá de cima, cortando a floresta.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'terra-azul', value: 32,
              ask: 'A estação dá 16 voltas na Terra por dia. Quantas voltas em 2 dias?',
              traps: { 18: 'Você somou 16 e 2. São 16 voltas em cada um dos 2 dias.', 16: '16 é um dia só. São 2.' },
              show: { k: 'pulos', stops: ['0', '16', '32'], jumps: ['+16', '+16'], lines: ['Cada pulo é um dia de 16 voltas. Dê dois pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_horas', d: 3, art: 'terra-noite', value: 45,
              ask: 'Cada volta leva 90 minutos: metade de dia e metade de noite. Quantos minutos de noite em cada volta?',
              traps: { 90: '90 é a volta inteira. A noite é só a metade.', 30: '30 é meia hora. Aqui é a metade de 90 minutos.', 60: '60 é uma hora. A metade de 90 é menos.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [{ label: 'dia', size: 45, tone: 'base' }, { label: 'noite', size: 45, tone: 'win' }] }, line: 'Reparta os 90 minutos em duas partes iguais.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_prova', d: 4, art: 'cosmonauta', value: 6,
              ask: 'Cada volta leva uma hora e meia. Um astronauta dormiu 9 horas. Quantas voltas a estação deu enquanto ele dormia?',
              traps: { 9: 'Isso seria uma hora por volta. Cada volta leva uma hora e meia.', 18: 'Isso seria meia hora por volta.', 4: '4 voltas dão só 6 horas. Ele dormiu 9.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 6 }, () => ({ label: '1 e meia', size: 1.5, tone: 'base' as const })) }, line: 'Encha as 9 horas com voltas de uma hora e meia.' },
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 6 }, () => ({ label: '1 e meia', size: 1.5, tone: 'win' as const })) }, step: 1, line: 'Duas voltas fazem 3 horas. Nove horas são três vezes isso.' },
              ] },
            },
          ],
          fact: 'Os astronautas tiram fotos da Terra todo dia. Elas ajudam a ver queimadas e enchentes.',
        },
        { ask: 'volta', fact: 'Às vezes eles veem a aurora: luzes verdes dançando perto dos polos.' },
        {
          ask: [{
            k: 'escolha', skill: 'lei_ideia', d: 3, art: 'terra-azul',
            ask: 'Lá de cima não se vê linha entre os países: só terra, mar e nuvem. Que ideia isso dá?',
            right: { text: 'A Terra é uma casa só, de todos' },
            wrong: [
              { text: 'Os países sumiram', trap: 'Os países continuam lá. As linhas é que são combinadas entre as pessoas.', show: ['terra-azul'] },
              { text: 'O mapa está errado', art: 'mapa-americas', trap: 'O mapa está certo. As linhas só não estão pintadas no chão.', show: ['mapa-americas'] },
            ],
            teach: { art: ['mapa-americas', '≠', 'terra-azul'], text: 'As linhas dos países são combinadas. A fumaça, a chuva e os rios passam por cima delas.', hint: 'As linhas do mapa estão pintadas no chão de verdade?' },
          }],
          fact: 'Lá de cima, o ar da Terra parece só uma linha fina e azul na beirada.',
        },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
              text: 'There ___ clouds over the sea.', pt: 'Há nuvens sobre o mar.', right: 'are',
              wrong: [
                { text: 'is', trap: '"There is" é para uma coisa só. São várias nuvens.' },
                { text: 'have', trap: 'Para dizer "há", o inglês usa "there", e não "have".' },
              ],
              rule: { rows: [['há um', 'there is'], ['há vários', 'there are']], hit: 1 },
              why: 'Várias nuvens: "there are".',
            },
            {
              k: 'lacuna', skill: 'ing_agora', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The astronaut is ___ a photo now.', pt: 'O astronauta está tirando uma foto agora.', right: 'taking',
              wrong: [
                { text: 'take', trap: 'Sem o "ing", a frase não mostra que é agora.' },
                { text: 'takes', trap: '"Takes" é o que ele faz sempre. E não anda junto com "is".' },
              ],
              rule: { rows: [['sempre', 'takes'], ['agora', 'is taking']], hit: 1 },
              why: 'O que acontece agora leva "is" e "ing".',
            },
            {
              k: 'lacuna', skill: 'ing_wh', d: 3, ask: 'Complete a placa em inglês.',
              text: '___ can you see from space? Cities and rivers.', pt: 'O que dá para ver do espaço? Cidades e rios.', right: 'What',
              wrong: [
                { text: 'Who', trap: '"Who" pergunta quem. A resposta fala de coisas.' },
                { text: 'Where', trap: '"Where" pergunta onde. A resposta diz o que se vê.' },
              ],
              rule: { rows: [['o quê', 'what'], ['quem', 'who'], ['onde', 'where']], hit: 0 },
              why: 'Para perguntar a coisa: "what".',
            },
          ],
          fact: 'Ela anda quase 8 quilômetros por segundo: cruza o Brasil em uns 10 minutos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_escreve', d: 2, art: 'terra-azul',
            ask: 'Um país, dois…?',
            right: { text: 'Países' },
            wrong: [
              { text: 'Paises', trap: 'Sem o acento, a gente leria "PÁI-ses". O "í" continua forte.' },
              { text: 'Paíss', trap: 'Palavra que termina em "s" com a parte forte no fim, como "país" e "mês", ganha "es": países, meses.' },
            ],
            teach: { art: ['terra-azul'], text: 'País termina em "s" e é forte no fim: o plural ganha "es", e o "í" fica com acento.', hint: 'Pense em "mês": um mês, dois…' },
          }],
          fact: 'Furacões vistos de lá parecem redemoinhos brancos girando sobre o mar.',
        },
        { ask: 'sonda', fact: 'A estação tem uma sala com sete janelas, a Cúpula. Dali se olha a Terra e se mexe o braço-robô.' },
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'terra-azul',
            ask: 'Lá de cima, a Terra parece quase toda azul. Por quê?',
            right: { text: 'A maior parte dela é mar', art: 'mar-fundo' },
            wrong: [
              { text: 'O céu a pinta de azul', art: 'ceu-terra', trap: 'O céu azul fica em volta. O azul forte lá embaixo é água.', show: ['ceu-terra'] },
              { text: 'Ela é coberta de gelo', art: 'gelo-rocha', trap: 'Gelo é branco, e fica mais nos polos e no alto das montanhas.', show: ['gelo-rocha'] },
            ],
            teach: { art: ['mar-fundo', '→', 'terra-azul'], text: 'Uns 70% da superfície da Terra são cobertos de água. Por isso ela é o planeta azul.', hint: 'O que tem mais na Terra: chão seco ou água?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você olhasse a Terra pela janela da estação, o que procuraria primeiro? Por quê?',
        title: 'A Terra pela janela',
        lesson: 'Lá de cima, a Terra é quase toda azul de mar, com nuvens, rios e, de noite, cidades acesas. A Muralha da China quase não aparece, e as linhas entre os países não existem: elas são combinadas entre as pessoas.',
      },
    },
  ],
};
