import type { Find } from './types';

/**
 * Fatos conferidos: raízes de até 15 m (Agência Brasil, Salmona); uns 5 meses de seca; raízes com cerca de 41% do peso das
 * plantas (cerrado sentido restrito, UnB); nascentes de 6 das 8 grandes bacias (WWF-Brasil); casca grossa e rebrota depois
 * do fogo (Unesp/FAPESP).
 */
export const CERRADO: Find = {
  id: 'cerrado',
  place: 'sitio',
  name: 'Árvore do Cerrado',
  reveal: 'Muita gente chama o Cerrado de floresta de cabeça para baixo. Agora você sabe por quê.',
  mystery: {
    ask: 'O que é isto na terra?',
    options: [
      { text: 'Corda', art: 'tag-corda' },
      { text: 'Raiz', art: 'tag-raiz' },
      { text: 'Cobra', art: 'tag-cobra' },
    ],
    right: 1,
    bet: 'Seu palpite fica na parede. Vamos cavar para ver.',
  },
  spots: [
    [150, 300, 44], [350, 460, 112], [340, 330, 128], [180, 460, 130], [365, 250, 130],
    [560, 290, 150], [345, 140, 100], [370, 60, 170], [353, 258, 900],
  ],
  beats: [
    {
      ask: [{
        k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'raiz',
        ask: 'É uma raiz! Ela desce até 15 metros, como um prédio de 5 andares. O que ela procura?',
        right: { text: 'Água', art: 'gota' },
        wrong: [
          { text: 'Luz', art: 'sol', trap: 'A luz está lá em cima. Quem vai atrás dela é a folha.', show: ['folha', '→', 'sol'] },
          { text: 'Ouro', art: 'anel-ouro', trap: 'Planta não usa ouro. Ela procura o que falta na seca.', show: ['anel-ouro'] },
        ],
        teach: { art: ['raiz', '→', 'gota'], text: 'Na seca, o chão de cima fica duro. A água está lá no fundo.', hint: 'Passam meses sem chover. O que acaba em cima e ainda existe bem no fundo?' },
      }],
      fact: 'No lugar onde ela vive, passam uns cinco meses quase sem chover.',
    },
    {
      ask: [
        {
          k: 'rodas', skill: 'mat_area', d: 1, art: 'muda', value: 20,
          ask: 'Cada muda ocupa 1 quadrado. O terreno tem 5 de um lado e 4 do outro. Quantas mudas cabem?',
          traps: { 9: 'Você somou os dois lados. As mudas enchem o terreno inteiro.', 18: '18 é a volta do terreno. As mudas ficam do lado de dentro.' },
          show: { k: 'desenho', steps: [{ viz: { k: 'grid', steps: [], thing: 'obj:muda', rows: 4, cols: 5 }, line: 'Plante uma fileira de 5, depois outra. São 4 fileiras.' }] },
        },
        {
          k: 'rodas', skill: 'mat_area', d: 2, art: 'muda', value: 48,
          ask: 'Cada muda ocupa 1 quadrado. O terreno tem 8 de um lado e 6 do outro. Quantas mudas cabem?',
          traps: { 14: 'Você somou os dois lados. As mudas enchem o terreno inteiro.', 28: '28 é a volta do terreno. As mudas ficam do lado de dentro.' },
          show: { k: 'desenho', steps: [{ viz: { k: 'grid', steps: [], thing: 'obj:muda', rows: 6, cols: 8 }, line: 'Plante uma fileira de 8, depois outra. São 6 fileiras.' }] },
        },
        {
          k: 'rodas', skill: 'mat_area', d: 4, art: 'muda', value: 46,
          ask: 'O terreno tem 9 quadrados de um lado e 6 do outro, mas 8 são pedra. Quantas mudas cabem?',
          traps: { 54: 'Esse é o terreno inteiro. Na pedra não dá para plantar.', 62: 'A pedra ocupa lugar: a conta é de tirar.', 30: '30 é a volta do terreno. As mudas ficam do lado de dentro.' },
          show: { k: 'desenho', steps: [
            { viz: { k: 'grid', steps: [], thing: 'obj:muda', rows: 6, cols: 9 }, line: 'Sem pedra, seriam 6 fileiras de 9.' },
            { viz: { k: 'bar', steps: [], parts: [{ label: '46', size: 46, tone: 'win' }, { label: '8', size: 8, tone: 'out' }] }, step: 1, line: 'Dos 54 quadrados, 8 são pedra.' },
          ] },
        },
      ],
      fact: 'Quase metade desta planta fica escondida debaixo da terra.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'mun_geografia', d: 3,
        ask: 'Rios enormes do Brasil nascem no lugar onde ela vive, e não secam na seca. Por quê?',
        right: { text: 'O chão guarda a chuva' },
        wrong: [
          { text: 'Lá chove o ano todo', art: 'nuvem-chuva', trap: 'São uns cinco meses quase sem chuva, e os rios continuam correndo.', show: ['nuvem-chuva'] },
          { text: 'A água vem do mar', trap: 'O rio corre para o mar, e não ao contrário. E a água do mar é salgada.', show: ['nascente'] },
        ],
        teach: { art: ['nuvem-chuva', '→', 'raiz', '→', 'nascente'], text: 'A água entra no chão junto das raízes, fica guardada lá embaixo e sai bem devagar.', hint: 'Siga a água: cai da nuvem, entra no chão junto da raiz e só sai meses depois. Onde ela ficou?' },
      }],
      fact: 'Esse lugar é o berço de muitos rios.',
    },
    { ask: 'volta', fact: 'A raiz mais grossa é como um canudo comprido.' },
    {
      ask: [
        {
          k: 'lacuna', skill: 'ing_there', d: 1, ask: 'Complete a placa em inglês.',
          text: 'There ___ water here.', pt: 'Há água aqui.', right: 'is',
          wrong: [
            { text: 'are', trap: '"There are" é para várias coisas que dá para contar. Água é uma coisa só.' },
            { text: 'have', trap: '"Have" é ter na mão, ser dono. Para dizer "há", o inglês usa "there".' },
          ],
          rule: { rows: [['water', 'there is'], ['two trees', 'there are']], hit: 0 },
          why: 'Água é uma coisa só: "there is".',
        },
        {
          k: 'lacuna', skill: 'ing_onde', d: 2, ask: 'Complete a placa em inglês.',
          text: 'The water is ___ the tree.', pt: 'A água está embaixo da árvore.', right: 'under',
          wrong: [
            { text: 'on', trap: '"On" é em cima, encostado. A água está lá no fundo.' },
            { text: 'behind', trap: '"Behind" é atrás. A água está lá no fundo.' },
          ],
          rule: { rows: [['em cima', 'on'], ['embaixo', 'under'], ['atrás', 'behind']], hit: 1 },
          why: 'Embaixo é "under".',
        },
        {
          k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
          text: 'How ___ water does it need?', pt: 'De quanta água ela precisa?', right: 'much',
          wrong: [
            { text: 'many', trap: '"Many" é para o que dá para contar: uma, duas, três árvores.' },
            { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quanta".' },
          ],
          rule: { rows: [['1, 2, 3 trees', 'many'], ['water, time', 'much']], hit: 1 },
          why: 'Água não se conta em um, dois, três: pede "much".',
        },
      ],
      fact: 'Debaixo da terra, as raízes se espalham para todo lado atrás de água.',
    },
    {
      ask: [{
        k: 'escolha', skill: 'lei_aplica', d: 3, art: 'tronco-broto',
        ask: 'O fogo queimou as folhas todas. Semanas depois, a árvore brotou de novo. Como?',
        right: { text: 'A raiz continuou viva', art: 'raiz' },
        wrong: [
          { text: 'Nasceu outra no lugar', art: 'muda', trap: 'Árvore nova leva anos para ter tronco. Este já estava aqui: olhe a casca queimada.', show: ['muda', '≠', 'tronco-broto'] },
          { text: 'O fogo era frio', art: 'fogueira', trap: 'Todo fogo queima. Olhe a casca preta.', show: ['fogueira'] },
        ],
        teach: { art: ['raiz', '→', 'tronco-broto'], text: 'O fogo não chega lá embaixo. A raiz guardou força, e a árvore voltou.', hint: 'O fogo queima o que está em cima. Que parte desta planta fica bem longe dele?' },
      }],
      fact: 'A casca grossa também ajuda: é como um casaco contra o fogo.',
    },
    { ask: 'sonda', fact: 'Olhe só: a árvore é baixinha e toda torta!' },
    {
      ask: [{
        k: 'escolha', skill: 'por_mas', d: 2,
        ask: 'A árvore é baixinha, ___ a raiz é enorme.',
        right: { text: 'mas' },
        wrong: [
          { text: 'mais', trap: '"Mais" é de quantidade: mais água, mais um. Aqui é uma ideia contra a outra.' },
          { text: 'más', trap: '"Más" é o contrário de "boas".' },
        ],
        viz: { k: 'pairs', steps: [], rows: [['= porém', 'mas'], ['+ quantidade', 'mais']], hit: 0 },
        teach: { art: [], text: 'Se dá para trocar por "porém", é "mas".', hint: 'Ache a linha certa.' },
      }],
      fact: '',
    },
  ],
  plaque: {
    ask: 'Um homem disse: "Essa árvore é baixa e torta. Pode cortar, não faz falta." O que você responde?',
    title: 'Minha resposta para quem quer cortar',
    lesson: 'A árvore do Cerrado parece pequena, mas tem raízes de até 15 metros. Elas ajudam a guardar a água da chuva, que alimenta rios de quase todo o Brasil na época da seca. Ela também rebrota depois do fogo.',
  },
  // Visitas. Fatos conferidos: o lobo-guará come muita fruta (perto de metade da dieta, a lobeira) e espalha sementes no
  // cocô; pernas longas sobre o capim; "guará" e "tamanduá" vêm do tupi; tamanduá-bandeira come até 30 mil formigas e
  // cupins por dia; cupinzeiros abrigam outros bichos; o Cerrado é a savana mais rica do mundo; plantas com raízes que
  // guardam água e comida (xilopódio); o ipê perde as folhas e floresce na seca; seriema; Brasília fica no Cerrado.
  // Frutas: veredas com buritis em chão encharcado; pequi com espinhos sob a polpa, flores visitadas por morcegos, safra
  // nas chuvas; castanha de baru; quase metade do Cerrado já virou lavoura e pasto (MapBiomas); laranja veio da Ásia.
  visits: [
    {
      angle: 'os bichos do Cerrado',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o lobo-guará, que vive aqui, come o quê?',
        options: [
          { text: 'Só carne', art: 'carne' },
          { text: 'Muita fruta, e bichinhos também', art: 'laranja' },
          { text: 'Só capim', art: 'trigo' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Muita fruta! Quase metade do que ele come é fruta, como a fruta-do-lobo.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'laranja',
            ask: 'O lobo-guará engole a fruta com semente e tudo, e anda quilômetros. O que acontece com a semente?',
            right: { text: 'Sai no cocô e nasce longe', art: 'muda' },
            wrong: [
              { text: 'Some na barriga', trap: 'A semente é dura: atravessa a barriga inteira e sai inteirinha.', show: ['laranja'] },
              { text: 'Volta para a árvore', art: 'raiz', trap: 'Semente não anda sozinha. Ela fica onde o lobo deixou.', show: ['raiz'] },
            ],
            teach: { art: ['laranja', '→', 'muda'], text: 'A semente sai no cocô, longe da árvore-mãe. Ali nasce uma planta nova.', hint: 'A semente é dura e não se desmancha. Por onde ela sai, depois da barriga?' },
          }],
          fact: 'O lobo-guará tem pernas compridas para enxergar por cima do capim alto.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'galho', value: 24,
              ask: 'Imagine: um ipê tem 6 galhos, e cada galho tem 4 cachos de flor. Quantos cachos?',
              traps: { 10: 'Você somou 6 e 4. São 4 cachos em cada um dos 6 galhos.', 20: 'Isso são 5 galhos. Falta um.', 28: 'Isso são 7 galhos. São 6.' },
              show: { k: 'pulos', stops: ['0', '4', '8', '12', '16', '20', '24'], jumps: ['+4', '+4', '+4', '+4', '+4', '+4'], lines: ['Cada pulo é um galho com 4 cachos. Dê seis pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_cada', d: 2, art: 'muda', value: 9,
              ask: 'Imagine: o lobo espalhou 45 sementes em 5 lugares, o mesmo tanto em cada. Quantas em cada lugar?',
              traps: { 40: 'Você tirou 5 de 45. É repartir em 5 partes iguais.', 50: 'Somar faz crescer. Aqui as sementes são repartidas.', 5: '5 são os lugares. A pergunta é quantas sementes em cada um.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'grid', steps: [], thing: 'obj:muda', rows: 5, cols: 9, mark: 1 }, line: 'Uma fileira para cada lugar. Ponha uma semente de cada vez.' },
                { viz: { k: 'grid', steps: [], thing: 'obj:muda', rows: 5, cols: 9, mark: 1 }, step: 1, line: 'Conte as sementes de um lugar só.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_fracao_de', d: 4, art: 'muda', value: 48,
              ask: 'Imagine 60 sementes espalhadas. Só um quinto delas virou árvore. Quantas não viraram?',
              traps: { 12: '12 são as que viraram árvore. A pergunta é das outras.', 55: 'Você tirou 5. Um quinto é repartir em 5 partes iguais.', 5: '5 diz em quantas partes repartir.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 5 }, () => ({ label: '12', size: 12, tone: 'base' as const })) }, line: 'Reparta as 60 em 5 partes iguais.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '12', size: 12, tone: 'out' }, ...Array.from({ length: 4 }, () => ({ label: '12', size: 12, tone: 'win' as const }))] }, step: 1, line: 'Uma parte virou árvore. As outras quatro, não.' },
              ] },
            },
          ],
          fact: 'Os cupinzeiros duros viram casa de outros bichos, como lagartos e passarinhos.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'mun_geografia', d: 2, art: 'mapa-americas',
            ask: 'O Cerrado fica no meio do Brasil. Qual destas cidades foi construída nele?',
            right: { text: 'Brasília' },
            wrong: [
              { text: 'Manaus', trap: 'Manaus fica no meio da floresta Amazônica, lá no norte.', show: ['rio-cheia'] },
              { text: 'Salvador', trap: 'Salvador fica na beira do mar, no litoral da Bahia.', show: ['mar-fundo'] },
            ],
            teach: { art: ['mapa-americas'], text: 'A capital do Brasil foi construída bem no meio do Cerrado.', hint: 'Qual é a capital do Brasil? Ela fica bem no meio do país.' },
          }],
          fact: 'O Cerrado é a savana com mais tipos de planta e de bicho do mundo.',
        },
        { ask: 'volta', fact: 'Muitas plantas daqui guardam água e comida em raízes grossas, como uma despensa.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_be', d: 1, ask: 'Complete a placa em inglês.',
              text: 'The wolf ___ red.', pt: 'O lobo é vermelho.', right: 'is',
              wrong: [
                { text: 'are', trap: '"Are" é para mais de um. O lobo é um só.' },
                { text: 'am', trap: '"Am" só anda com I.' },
              ],
              rule: { rows: [['I', 'am'], ['the wolf', 'is'], ['the wolves', 'are']], hit: 1 },
              why: 'Um só pede "is".',
            },
            {
              k: 'lacuna', skill: 'ing_have', d: 2, ask: 'Complete a placa em inglês.',
              text: 'The wolf ___ long legs.', pt: 'O lobo tem pernas compridas.', right: 'has',
              wrong: [
                { text: 'have', trap: '"Have" anda com I, you, we e they. O lobo é "it".' },
                { text: 'is', trap: '"Is" quer dizer "é". Aqui o lobo tem.' },
              ],
              rule: { rows: [['I · you · we · they', 'have'], ['he · she · it', 'has']], hit: 1 },
              why: 'Um lobo só: "has".',
            },
            {
              k: 'lacuna', skill: 'ing_todo_dia', d: 3, ask: 'Complete a placa em inglês.',
              text: 'The wolf ___ fruit every day.', pt: 'O lobo come fruta todo dia.', right: 'eats',
              wrong: [
                { text: 'eat', trap: 'Com um lobo só ("it"), o verbo de todo dia ganha "s".' },
                { text: 'eating', trap: '"Eating" é agora, com "is" antes. Aqui é todo dia.' },
              ],
              rule: { rows: [['I · you · we · they', 'eat'], ['he · she · it', 'eats']], hit: 1 },
              why: 'Com "it", o verbo de todo dia ganha "s": eats.',
            },
          ],
          fact: 'O tamanduá-bandeira, daqui, come até 30 mil formigas e cupins por dia.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'folha',
            ask: 'Na seca, o ipê perde todas as folhas. Por que ficar sem folha ajuda?',
            right: { text: 'A folha gasta água, e falta água' },
            wrong: [
              { text: 'Para esfriar a árvore', art: 'sol', trap: 'Sem folha, ela fica até mais no sol. O motivo é guardar água.', show: ['sol'] },
              { text: 'Porque o vento arranca', trap: 'Elas caem até sem vento. A própria árvore solta as folhas.', show: ['folha'] },
            ],
            teach: { art: ['folha', '→', 'gota'], text: 'A folha solta água no ar o dia todo. Sem folha, a árvore guarda água até a chuva voltar.', hint: 'Quando falta água em casa, o que você fecha para não gastar?' },
          }],
          fact: 'Na seca, o ipê fica coberto de flores amarelas, roxas ou brancas.',
        },
        { ask: 'sonda', fact: 'Uma ave daqui, a seriema, tem um grito que se ouve de longe.' },
        {
          ask: [{
            k: 'escolha', skill: 'por_sentido', d: 2,
            ask: '"Guará" é uma palavra do tupi. Muitos nomes de bicho vieram de lá. Qual destes também?',
            right: { text: 'Tamanduá' },
            wrong: [
              { text: 'Leão', trap: 'Leão veio do latim, com os portugueses. Nem existe leão aqui.' },
              { text: 'Elefante', trap: 'Elefante veio do latim e do grego, de muito longe.' },
            ],
            teach: { art: ['tag-tatu'], text: 'Tamanduá, tatu, jacaré e capivara: bichos daqui com nomes do tupi.', hint: 'Qual deles é um bicho que só existe aqui na América?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'O lobo-guará planta árvores sem saber. Que coisa você faz que ajuda os outros sem perceber?',
        title: 'Ajudar sem saber',
        lesson: 'O lobo-guará come muita fruta e espalha as sementes pelo Cerrado. O tamanduá come cupins, o ipê guarda água perdendo as folhas, e cada bicho e planta ajuda o outro.',
      },
    },
    {
      angle: 'as frutas do Cerrado',
      mystery: {
        ask: 'Ele voltou! Hoje a pergunta é: o que dá para comer que nasce aqui?',
        options: [
          { text: 'Nada: só capim e galho', art: 'galho' },
          { text: 'Frutas como pequi e baru', art: 'laranja' },
          { text: 'Só frutas de outros países', art: 'caravela' },
        ],
        right: 1,
        bet: 'Seu palpite fica na parede. Vamos cavar e descobrir.',
      },
      reveal: 'Pequi, baru, buriti, mangaba... O Cerrado tem dezenas de frutas que nasceram aqui.',
      beats: [
        {
          ask: [{
            k: 'escolha', skill: 'mun_ciencias', d: 2, art: 'tronco-broto',
            ask: 'O buriti, uma palmeira, só cresce onde o chão fica molhado o ano todo. Se você vê buritis, o que tem ali?',
            right: { text: 'Água bem perto', art: 'gota' },
            wrong: [
              { text: 'Areia seca', art: 'deserto', trap: 'Na areia seca o buriti morreria. Ele precisa de chão encharcado.', show: ['deserto'] },
              { text: 'Pedra dura', art: 'pedra', trap: 'A raiz dele precisa de chão mole e molhado, e não de pedra.', show: ['pedra'] },
            ],
            teach: { art: ['tronco-broto', '→', 'gota'], text: 'Onde há buriti, há água. Esses brejos se chamam veredas.', hint: 'Ele só cresce em chão molhado o ano inteiro. Então, onde ele está, o que não falta?' },
          }],
          fact: 'Os brejos com buritis se chamam veredas. Deles nascem muitos riachos.',
        },
        {
          ask: [
            {
              k: 'rodas', skill: 'mat_duas_contas', d: 1, art: 'laranja', value: 27,
              ask: 'Imagine: cada galho de um pé de pequi tem 9 frutos. Você colheu 3 galhos. Quantos pequis?',
              traps: { 12: 'Você somou 9 e 3. São 9 frutos em cada um dos 3 galhos.', 18: 'Isso são 2 galhos. Falta um.', 9: '9 é um galho só.' },
              show: { k: 'pulos', stops: ['0', '9', '18', '27'], jumps: ['+9', '+9', '+9'], lines: ['Cada pulo é um galho com 9 frutos. Dê três pulos.'] },
            },
            {
              k: 'rodas', skill: 'mat_sobra', d: 3, art: 'caixa', value: 6,
              ask: 'Imagine 50 castanhas de baru para pôr em pacotes de 8. Quantos pacotes ficam cheios?',
              traps: { 7: '7 pacotes cheios precisariam de 56 castanhas. Não dá.', 2: '2 são as que sobram fora. A pergunta é dos pacotes cheios.', 42: 'Você tirou 8 uma vez só. É quantas vezes o 8 cabe no 50.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: [...Array.from({ length: 6 }, () => ({ label: '8', size: 8, tone: 'base' as const })), { label: '2', size: 2, tone: 'out' }] }, line: 'Encha um pacote de 8, depois outro. Os 2 que sobram não enchem mais nenhum.' },
              ] },
            },
            {
              k: 'rodas', skill: 'mat_porcento', d: 4, art: 'laranja', value: 60,
              ask: 'Imagine 80 frutos de mangaba. 25% ainda estavam verdes. Quantos estavam maduros?',
              traps: { 20: '20 são os verdes. A pergunta é dos maduros.', 55: 'Você tirou 25 de 80. 25% é um quarto.', 25: '25 é a porcentagem, não os frutos.' },
              show: { k: 'desenho', steps: [
                { viz: { k: 'bar', steps: [], parts: Array.from({ length: 4 }, () => ({ label: '20', size: 20, tone: 'base' as const })) }, line: '25% é um quarto. Reparta os 80 em 4 partes.' },
                { viz: { k: 'bar', steps: [], parts: [{ label: '20', size: 20, tone: 'out' }, ...Array.from({ length: 3 }, () => ({ label: '20', size: 20, tone: 'win' as const }))] }, step: 1, line: 'Uma parte estava verde. As outras três, maduras.' },
              ] },
            },
          ],
          fact: 'Do baru se come a castanha, torrada, parecida com amendoim.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'lei_aplica', d: 3, art: 'laranja',
            ask: 'O pequi tem espinhos finos escondidos logo embaixo da polpa. Qual o jeito certo de comer?',
            right: { text: 'Roer devagar, sem morder forte' },
            wrong: [
              { text: 'Morder com força', art: 'dente', trap: 'Mordendo fundo, o dente chega nos espinhos e eles espetam a boca.', show: ['dente'] },
              { text: 'Engolir inteiro', trap: 'Inteiro, com espinho e tudo? Ia machucar por dentro.', show: ['laranja'] },
            ],
            teach: { art: ['dente', '→', 'laranja'], text: 'Rói-se a polpa com cuidado, sem cravar os dentes, porque os espinhos estão logo embaixo.', hint: 'Se tem espinho escondido embaixo, o dente deve ir fundo ou de leve?' },
          }],
          fact: 'O povo do Cerrado põe pequi no arroz e no frango. O cheiro é forte!',
        },
        { ask: 'volta', fact: 'Quase metade do Cerrado já virou plantação e pasto.' },
        {
          ask: [
            {
              k: 'lacuna', skill: 'ing_plural', d: 1, ask: 'Complete a placa em inglês.',
              text: 'One tree, two ___.', pt: 'Uma árvore, duas árvores.', right: 'trees',
              wrong: [
                { text: 'tree', trap: '"Tree" é uma só. Para duas, ganha "s".' },
                { text: 'treees', trap: '"Tree" já tem os dois "e". Basta pôr o "s".' },
              ],
              rule: { rows: [['uma', 'tree'], ['mais de uma', 'trees']], hit: 1 },
              why: 'Mais de uma: põe "s".',
            },
            {
              k: 'lacuna', skill: 'ing_like', d: 2, ask: 'Complete a placa em inglês.',
              text: 'My sister ___ fruit.', pt: 'Minha irmã gosta de fruta.', right: 'likes',
              wrong: [
                { text: 'like', trap: 'Com "she" (minha irmã), o verbo ganha "s".' },
                { text: 'liking', trap: 'O "ing" é para o que está acontecendo agora. Gostar, o inglês diz sem ele.' },
              ],
              rule: { rows: [['I', 'like'], ['she', 'likes']], hit: 1 },
              why: 'Com "she", o verbo ganha "s": likes.',
            },
            {
              k: 'lacuna', skill: 'ing_many', d: 3, ask: 'Complete a placa em inglês.',
              text: 'How ___ trees are there?', pt: 'Quantas árvores há?', right: 'many',
              wrong: [
                { text: 'much', trap: '"Much" é para o que não se conta, como água. Árvore se conta: uma, duas, três.' },
                { text: 'more', trap: '"More" quer dizer "mais". Aqui a pergunta é "quantas".' },
              ],
              rule: { rows: [['1, 2, 3 trees', 'many'], ['water, time', 'much']], hit: 0 },
              why: 'Árvore se conta: pede "many".',
            },
          ],
          fact: 'Morcegos visitam as flores do pequi de noite e levam o pó de uma flor para outra.',
        },
        {
          ask: [{
            k: 'escolha', skill: 'por_concorda', d: 3, art: 'laranja',
            ask: 'Os frutos do pequi ___ cheiro forte.',
            right: { text: 'têm' },
            wrong: [
              { text: 'tem', trap: 'Sem acento é para um só: o fruto tem.' },
              { text: 'teem', trap: 'Assim, com dois "e", não existe. Para muitos, só muda o chapéu.' },
            ],
            viz: { k: 'pairs', steps: [], rows: [['o fruto', 'tem'], ['os frutos', 'têm']], hit: 1 },
            teach: { art: [], text: 'Para muitos, "têm" ganha o chapéu.', hint: 'Ache a linha certa.' },
          }],
          fact: 'O pequi dá fruto na época das chuvas, perto do Natal.',
        },
        { ask: 'sonda', fact: 'Araras e papagaios vêm comer frutos e sementes no alto das árvores.' },
        {
          ask: [{
            k: 'escolha', skill: 'log_intruso', d: 2, art: 'laranja',
            ask: 'Qual destas frutas NÃO nasceu no Cerrado: veio de longe?',
            right: { text: 'Laranja', art: 'laranja' },
            wrong: [
              { text: 'Pequi', trap: 'O pequi é daqui mesmo, a fruta mais famosa do Cerrado.', show: ['tronco-broto'] },
              { text: 'Baru', trap: 'O baru é uma árvore do Cerrado. A castanha é daqui.', show: ['tronco-broto'] },
            ],
            teach: { art: ['laranja', '→', 'caravela'], text: 'A laranja veio da Ásia, nos navios. Pequi e baru nasceram aqui.', hint: 'Qual delas você acha em quase qualquer país do mundo?' },
          }],
          fact: '',
        },
      ],
      plaque: {
        ask: 'Se você abrisse uma barraca de frutas do Cerrado, qual venderia primeiro? Por quê?',
        title: 'A barraca de frutas do Cerrado',
        lesson: 'O Cerrado tem frutas que nasceram aqui: pequi, baru, buriti e mangaba. O buriti mostra onde há água, e o pequi se come roendo, por causa dos espinhos. Quase metade do Cerrado já virou plantação.',
      },
    },
  ],
};
