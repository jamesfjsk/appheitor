// ========================================
// Túnel: português do 5º ano. Cada item: uma frase curta, uma resposta, erro típico da idade.
// Módulo puro.
// ========================================

import type { TunnelDifficulty, TunnelSeed } from './types';

type Row = [string, string, Array<[string, string]>, string, TunnelDifficulty?];
const rows = (rule: string, d: TunnelDifficulty, list: Row[]): TunnelSeed[] =>
  list.map(([prompt, right, wrong, why, own]) => ({ subject: 'portugues', rule, d: own ?? d, prompt, right, wrong, why }));

// ---------- mas / mais ----------
const mas = (s: string): Row => [s, 'mas', [['mais', '"Mais" é quantidade, o contrário de "menos". Aqui dá para trocar por "porém": mas.'], ['más', '"Más" é o plural de "má". Aqui dá para trocar por "porém": mas.']], 'Dá para trocar por "porém"? Então é "mas".'];
const mais = (s: string): Row => [s, 'mais', [['mas', '"Mas" quer dizer "porém". Aqui é quantidade, o contrário de "menos": mais.'], ['más', '"Más" é o plural de "má". Aqui é quantidade: mais.']], 'É o contrário de "menos"? Então é "mais".'];
const MAS = rows('mas ou mais', 1, [
  mas('Eu queria jogar, ___ choveu.'),
  mais('Quero ___ suco, por favor.'),
  mas('O golem é grande, ___ é bonzinho.'),
  mais('Hoje acertei ___ perguntas do que ontem.'),
  mas('Estudei bastante, ___ ainda tenho dúvida.'),
  mais('Essa pedra é a ___ pesada de todas.'),
  mas('Corri muito, ___ perdi o ônibus.'),
]);

// ---------- escrita ----------
/** `own` = motivo só daquele erro, quando a regra da palavra não explica o que ele fez. */
const spell = (s: string, right: string, wrong: [string, string], why: string, d: 1 | 2 | 3 | 4 = 1, own: Record<string, string> = {}): Row =>
  [s, right, wrong.map((w) => [w, own[w] ?? `Quase! ${why}`] as [string, string]), why, d];
const ORTO = rows('como se escreve', 1, [
  spell('O ___ fez um ninho na árvore.', 'pássaro', ['pásaro', 'páçaro'], 'Entre duas vogais, o som forte de S se escreve com SS: pássaro.'),
  spell('A ___ comeu as folhas mais altas.', 'girafa', ['jirafa', 'guirafa'], 'Antes de E e I, o G já tem som de J: girafa, gelo.', 1, { guirafa: 'GUI tem o som de "guitarra". Para o som de "gi" é só G: girafa.' }),
  spell('Guardei o lanche na ___.', 'mochila', ['moxila', 'mossila'], 'Mochila se escreve com CH, como "chave" e "chuva".'),
  spell('Dormi abraçado no ___.', 'travesseiro', ['traveseiro', 'travisseiro'], 'Entre duas vogais, o som forte de S se escreve com SS: travesseiro.', 2, { travisseiro: 'A gente fala com I, mas escreve com E: travesseiro.' }),
  spell('Fiz uma ___ sobre morcegos.', 'pesquisa', ['pesquiza', 'pisquisa'], 'S entre duas vogais tem som de Z: pesquisa, casa, mesa.', 2, { pisquisa: 'A gente fala com I, mas escreve com E: pesquisa.' }),
  spell('O mineiro cavou com a ___.', 'enxada', ['enchada', 'ensada'], 'Depois de EN, quase sempre vem X: enxada, enxame, enxugar.', 3, { ensada: 'Assim teria som de S, como "ensino". O som de CH aqui se escreve com X: enxada.' }),
  spell('A ___ foi longa, dormi no carro.', 'viagem', ['viajem', 'viaje'], 'O passeio é "viagem", com G. Com J é só o verbo: "que eles viajem".', 4, { viaje: '"Viaje" é do verbo: "quero que ele viaje". O passeio é a viagem.' }),
  spell('A ___ dela é enorme: ajuda todo mundo.', 'gentileza', ['gentilesa', 'jentileza'], 'Nome que vem de um jeito de ser termina em -EZA: gentil, gentileza.', 3, { jentileza: 'A palavra vem de "gentil", com G: gentileza.' }),
  spell('Nadamos a tarde inteira na ___.', 'piscina', ['picina', 'pissina'], 'Piscina tem SC, como "nascer" e "crescer".', 2),
  spell('Bebi leite na ___.', 'tigela', ['tijela', 'tiguela'], 'Antes de E e I, o G já tem som de J: tigela, gelo.', 3, { tiguela: 'GUE tem o som de "guerra". Para o som de "ge" é só G: tigela.' }),
  spell('O lutador fez um ___ difícil.', 'exercício', ['ezercício', 'exersício'], 'Exercício tem X com som de Z e depois C: e-xer-cí-cio.', 3),
  spell('O bolo leva duas xícaras de ___.', 'açúcar', ['assúcar', 'açucar'], 'Açúcar tem Ç e acento no U.', 2),
  spell('Hoje bateu uma ___ de levantar.', 'preguiça', ['preguissa', 'priguiça'], 'Preguiça termina em -iça, como "justiça".', 2, { priguiça: 'A gente fala com I, mas escreve com E: preguiça.' }),
  spell('O chocolate está bem ___.', 'quente', ['quenti', 'qente'], 'A gente fala "quenti", mas no fim se escreve com E: quente.', 1, { qente: 'O Q nunca anda sozinho: depois dele vem sempre o U: quente.' }),
  spell('O time jogou ___ bem ontem.', 'muito', ['muinto', 'mutio'], 'O som parece ter N, mas não se escreve: muito.', 1, { mutio: 'As letras trocaram de lugar. Fale devagar: mui-to.' }),
  spell('O sol vai ___ às seis horas.', 'nascer', ['nacer', 'nasser'], 'Nascer se escreve com SC, como "crescer" e "descer".', 2),
]);

// ---------- por que / porque ----------
const PQ = rows('por que ou porque', 3, [
  ['___ você chegou tarde?', 'Por que', [['Porque', '"Porque" junto é resposta. Aqui é pergunta: por que, separado.'], ['Porquê', '"Porquê" com acento é nome: "o porquê". Na pergunta é por que.']], 'Pergunta: "por que", separado.'],
  ['Cheguei tarde ___ choveu.', 'porque', [['por que', '"Por que" separado é de pergunta. Aqui é a resposta: porque.'], ['por quê', '"Por quê" vem no fim da pergunta. Aqui é a resposta: porque.']], 'Resposta: "porque", junto.'],
  ['Você está rindo ___?', 'por quê', [['porque', '"Porque" junto é resposta. No fim da pergunta é por quê.'], ['por que', 'Quase! Encostado no ponto de interrogação ele ganha acento: por quê.']], 'No fim da pergunta, ganha acento: "por quê".', 4],
  ['Não sei o ___ da briga.', 'porquê', [['por que', 'Depois de "o" ele vira nome: o porquê, junto e com acento.'], ['porque', 'Depois de "o" ele vira nome e ganha acento: o porquê.']], 'Com "o" na frente vira nome: "o porquê".', 5],
  ['O bicho fugiu ___ teve medo da luz.', 'porque', [['por que', '"Por que" separado é de pergunta. Aqui explica: porque.'], ['porquê', '"Porquê" com acento é nome: "o porquê". Aqui explica: porque.']], 'Explica o motivo: "porque", junto.'],
]);

// ---------- concordância ----------
const CONC = rows('combinar o verbo', 2, [
  ['A turma ___ animada hoje.', 'está', [['estão', 'São muitas crianças, mas a palavra "turma" é uma só: está.'], ['estam', '"Estam" não existe. E "turma" é uma só: está.']], '"Turma" é uma palavra só, mesmo com muita gente: está.', 3],
  ['Os mineiros ___ cedo ontem.', 'chegaram', [['chegou', '"Chegou" é para um. São vários mineiros: chegaram.'], ['chegarão', '"Chegarão" ainda vai acontecer. A frase diz ontem: chegaram.']], 'São vários, e foi ontem: chegaram.', 2],
  ['Nós ___ ao mercado ontem.', 'fomos', [['foi', '"Foi" combina com "a gente". Com "nós" é fomos.'], ['vamos', '"Vamos" ainda vai acontecer. A frase diz ontem: fomos.']], 'Com "nós", ontem: fomos.', 1],
  ['A gente ___ jogar bola agora.', 'vai', [['vamos', '"Vamos" combina com "nós". Com "a gente" é vai.'], ['vão', '"Vão" combina com "eles". Com "a gente" é vai.']], '"A gente" combina como "ele": a gente vai.', 2],
  ['As pedras ___ do teto.', 'caíram', [['caiu', '"Caiu" é para uma. São várias pedras: caíram.'], ['cairão', '"Cairão" ainda vai acontecer. Para o que já foi: caíram.']], 'São várias e já aconteceu: caíram.', 3],
  ['Eu e meu pai ___ um bolo.', 'fizemos', [['fiz', '"Fiz" é só eu. Eu e meu pai somos nós: fizemos.'], ['fizeram', '"Fizeram" é eles. Como eu também fiz, é nós: fizemos.']], 'Eu + outra pessoa = nós: fizemos.', 3],
  ['O cardume ___ para o fundo.', 'nadou', [['nadaram', 'São muitos peixes, mas "cardume" é uma palavra só: nadou.'], ['nadarão', 'São muitos peixes, mas "cardume" é uma palavra só: nadou.']], '"Cardume" é uma palavra só: nadou.', 4],
]);

// ---------- -ram / -rão ----------
const rao = (s: string, right: string, past: string, sing: string): Row => [s, right, [[past, `"${past}" já aconteceu. A frase fala do futuro: ${right}.`], [sing, `"${sing}" é de um só. Aqui são vários: ${right}.`]], `Ainda vai acontecer: termina em -rão: ${right}.`];
const ram = (s: string, right: string, fut: string, sing: string): Row => [s, right, [[fut, `"${fut}" ainda vai acontecer. A frase fala do passado: ${right}.`], [sing, `"${sing}" é de um só. Aqui são vários: ${right}.`]], `Já aconteceu: termina em -ram: ${right}.`];
const RAM = rows('-ram ou -rão', 3, [
  rao('Amanhã eles ___ a final.', 'jogarão', 'jogaram', 'jogará'),
  ram('Ontem eles ___ a final.', 'jogaram', 'jogarão', 'jogou'),
  rao('Semana que vem as aulas ___.', 'voltarão', 'voltaram', 'voltará'),
  ram('Ano passado meus primos ___ aqui.', 'moraram', 'morarão', 'morou'),
  ram('Ontem os golens ___ a ponte.', 'quebraram', 'quebrarão', 'quebrou'),
]);

// ---------- acento muda o sentido ----------
const ACENTO = rows('acento muda a palavra', 2, [
  ['O mapa ___ na mochila.', 'está', [['esta', '"Esta" aponta: esta mochila. Aqui é onde ele fica: está.'], ['estar', '"Estar" é o nome do verbo. Aqui é ele está.']], '"Está" com acento é o verbo: ele está.', 1],
  ['O ___ cantou bem cedo na janela.', 'sabiá', [['sabia', '"Sabia" é do verbo saber. O passarinho é sabiá.'], ['sábia', '"Sábia" é quem sabe muito. O passarinho é sabiá.']], 'O passarinho é "sabiá", com acento no último A.'],
  ['O Brasil é um ___ enorme.', 'país', [['pais', '"Pais" são o pai e a mãe. O Brasil é um país.'], ['paes', '"Paes" não é essa palavra. O Brasil é um país.']], '"País" com acento é o lugar. "Pais" são o pai e a mãe.'],
  ['Minha ___ fez pão de queijo. Ela cozinha bem.', 'avó', [['avô', '"Avô" é o pai do pai ou da mãe. A frase diz "ela": avó.'], ['avo', 'Sem acento não é ninguém da família. Ela é a avó.']], '"Avó" (som aberto) é ela. "Avô" (som fechado) é ele.', 1],
  ['Leve o bilhete na ___ da escola.', 'secretaria', [['secretária', '"Secretária" é a pessoa. O lugar é a secretaria.'], ['secretario', 'Falta o acento e muda o sentido. O lugar é a secretaria.']], 'Sem acento é o lugar: secretaria. Com acento é a pessoa.', 3],
  ['Nadei com meu ___ azul.', 'maiô', [['maio', '"Maio" é o mês. A roupa é o maiô.'], ['maior', '"Maior" é o contrário de menor. A roupa é o maiô.']], 'A roupa de nadar tem acento: maiô.'],
]);

// ---------- plural de -ão ----------
const AO_WHY = {
  oes: 'A maioria das palavras com -ão vira -ões:',
  aos: 'Algumas, curtas e muito usadas, só ganham -s:',
  aes: 'Umas poucas viram -ães (pães, cães, capitães):',
};
const ao = (s: string, right: string, wrong: [string, string], kind: keyof typeof AO_WHY, d: 2 | 3 | 4 = 3): Row => [s, right, wrong.map((w) => [w, `"${w}" não existe. ${AO_WHY[kind]} ${right}.`] as [string, string]), `${AO_WHY[kind]} ${right}.`, d];
const AO = rows('plural de -ão', 3, [
  ao('Comprei cinco ___ na padaria.', 'pães', ['pãos', 'pões'], 'aes', 2),
  ao('Lave as ___ antes do almoço.', 'mãos', ['mões', 'mães'], 'aos', 2),
  ao('Espremi três ___ no suco.', 'limões', ['limãos', 'limães'], 'oes', 2),
  ao('Dois ___ latiram a noite toda.', 'cães', ['cãos', 'cões'], 'aes'),
  ao('Tenho dois ___ mais velhos.', 'irmãos', ['irmões', 'irmães'], 'aos'),
  ao('A festa tinha muitos ___ coloridos.', 'balões', ['balãos', 'balães'], 'oes', 2),
  ao('Os dois ___ nasceram em Berlim.', 'alemães', ['alemãos', 'alemões'], 'aes', 4),
]);
AO[1].wrong[1][1] = '"Mães" são as mamães. Mais de uma mão: mãos.';

// ---------- sentido na frase ----------
const sin = (s: string, right: string, wrong: [string, string], why: string, d: 1 | 2 | 3 | 4 = 2): Row => [s, right, wrong.map((w) => [w, `Leia de novo trocando a palavra por "${w}": muda o que a frase conta. ${why}`] as [string, string]), why, d];
const SIN = rows('o que a palavra quer dizer', 2, [
  sin('"O caminho era estreito: só passava um por vez." Estreito é…', 'apertado', ['comprido', 'escuro'], 'Só passava um por vez, então era apertado.'),
  sin('"O golem ficou furioso e bateu o pé." Furioso é…', 'muito bravo', ['muito triste', 'muito cansado'], 'Quem bate o pé assim está muito bravo.', 1),
  sin('"Essa flor é rara: só achei uma em dez anos." Rara é…', 'difícil de achar', ['muito bonita', 'muito pequena'], 'Só uma em dez anos: difícil de achar.'),
  sin('"Ele foi generoso e dividiu o lanche." Generoso é quem…', 'gosta de dividir', ['tem muita fome', 'come depressa'], 'Ele dividiu o lanche: é quem gosta de dividir.'),
  sin('"A ponte era frágil e balançava com o vento." Frágil é…', 'fácil de quebrar', ['muito alta', 'bem comprida'], 'Balança até com o vento: é fácil de quebrar.'),
  sin('"O macaco, ágil, pulou de galho em galho." Ágil é…', 'rápido e leve', ['faminto', 'distraído'], 'Pular de galho em galho pede um corpo rápido e leve.', 3),
  sin('"Ela hesitou antes de pular." Hesitar é…', 'parar em dúvida', ['correr mais', 'gritar alto'], 'Antes de pular ela parou, em dúvida.', 4),
  sin('"A água estava turva, não dava para ver o fundo." Turva é…', 'suja, sem clareza', ['muito gelada', 'bem funda'], 'Não dava para ver o fundo: a água não estava clara.', 4),
]);

// ---------- ler o que não está escrito ----------
const INF = rows('ler nas entrelinhas', 3, [
  ['Bia entrou com o guarda-chuva pingando. O que dá para saber?', 'Estava chovendo', [['Bia foi nadar', 'Ninguém leva guarda-chuva para nadar. Ele pinga porque chovia.'], ['Fazia muito sol', 'No sol ele não ficaria molhado. Ele pinga porque chovia.']], 'Guarda-chuva pingando mostra que chovia lá fora.', 2],
  ['Léo apagou as velas e todos bateram palmas. Onde ele estava?', 'Numa festa de aniversário', [['Numa casa sem luz', 'Sem luz ele acenderia as velas, e ninguém bateria palmas.'], ['Na missa', 'Na missa ninguém aplaude quem apaga a vela.']], 'Velas apagadas + palmas = aniversário.', 2],
  ['"Só mais cinco minutos", disse Ana, e puxou o cobertor. Ana queria…', 'dormir mais um pouco', [['brincar mais', 'Ela puxou o cobertor: ainda está na cama, com sono.'], ['chegar mais cedo', 'Pedir mais tempo na cama faz chegar mais tarde.']], 'Ela puxou o cobertor: queria continuar dormindo.', 2],
  ['O goleiro saiu de cabeça baixa enquanto o outro time pulava. O que houve?', 'O time dele perdeu', [['O time dele ganhou', 'Quem pulava de alegria era o outro time.'], ['O jogo empatou', 'No empate, um time não pularia de alegria.']], 'O outro time comemorava, então o dele perdeu.', 3],
  ['A fila dava a volta no quarteirão e o padeiro sorria. Por quê?', 'A venda estava boa', [['O pão tinha acabado', 'Se tivesse acabado, não teria fila nem sorriso.'], ['Ele queria fechar', 'Com tanto freguês ele não sorriria por fechar.']], 'Muita fila na padaria é muita venda.', 3],
  ['"Que bom, choveu no dia do piquenique!", disse Rui, fechando a cesta. Rui estava…', 'sendo irônico', [['feliz com a chuva', 'Ele fechou a cesta: a chuva acabou com o piquenique.'], ['com fome', 'A frase fala da chuva, não da fome.']], 'Ele disse o contrário do que sentia: isso é ironia.', 5],
]);

// ---------- há / a ----------
const HA = rows('há ou a', 5, [
  ['Moro aqui ___ dois anos.', 'há', [['a', '"A" é para o que ainda vem. Dois anos já passaram: há.'], ['à', '"À" com crase não conta tempo. Tempo que passou: há.']], 'Dá para trocar por "faz"? Então é "há".'],
  ['O jogo começa daqui ___ dez minutos.', 'a', [['há', '"Há" é tempo que já passou. Aqui ainda vai chegar: a.'], ['à', '"À" com crase não conta tempo. Tempo que vem: a.']], 'Tempo que ainda vai chegar: "a".'],
  ['Vi esse filme ___ muito tempo.', 'há', [['a', '"A" é para o que ainda vem. Já faz tempo: há.'], ['à', '"À" com crase não conta tempo. Tempo que passou: há.']], 'Dá para trocar por "faz"? Então é "há".'],
]);

export const TUNNEL_PORTUGUES: TunnelSeed[] = [...MAS, ...ORTO, ...PQ, ...CONC, ...RAM, ...ACENTO, ...AO, ...SIN, ...INF, ...HA];
