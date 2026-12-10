// ========================================
// Túnel: ciências, geografia e história. Só fato de consenso; a pergunta pede pensar na causa,
// não decorar nome. Módulo puro.
// ========================================

import type { TunnelDifficulty, TunnelSeed } from './types';

type Row = [string, string, Array<[string, string]>, string, TunnelDifficulty?];
const rows = (rule: string, d: TunnelDifficulty, list: Row[]): TunnelSeed[] =>
  list.map(([prompt, right, wrong, why, own]) => ({ subject: 'mundo', rule, d: own ?? d, prompt, right, wrong, why }));

const CIE = rows('ciências: por que acontece', 2, [
  ['Por que o copo gelado fica molhado por fora?', 'A água do ar vira gota nele', [['A água atravessa o vidro', 'O vidro não deixa passar. A água já estava no ar, invisível.'], ['O gelo derrete para fora', 'O gelo está dentro. A água de fora veio do ar.']], 'O vapor de água do ar esfria no copo e vira gota.', 2],
  ['A roupa molhada secou no varal. Para onde foi a água?', 'Virou vapor no ar', [['Sumiu para sempre', 'A água não some. Ela virou vapor e um dia volta como chuva.'], ['Entrou no tecido', 'Se estivesse no tecido, a roupa ainda estaria molhada.']], 'A água evaporou: virou vapor e foi para o ar.', 1],
  ['Por que temos dia e noite?', 'A Terra gira em torno dela mesma', [['O Sol apaga à noite', 'O Sol não apaga. Quem vira de costas para ele somos nós.'], ['A Lua cobre o Sol', 'Isso é um eclipse, e é raro. Dia e noite é a Terra girando.']], 'A Terra gira: o lado virado para o Sol tem dia.', 1],
  ['A planta ficou um mês no armário escuro e murchou. O que faltou?', 'Luz', [['Vento', 'Planta vive sem vento. Sem luz ela não faz seu alimento.'], ['Companhia', 'Planta não precisa de companhia. Precisa de luz.']], 'A planta usa a luz para fazer o próprio alimento.', 1],
  ['Se todos os sapos do brejo sumirem, o que aumenta?', 'Os mosquitos', [['As cobras', 'Cobra come sapo: sem sapo, ela passa fome.'], ['Os peixes', 'O sapo não come peixe. Quem aumenta é o mosquito, que o sapo comia.']], 'Sapo come mosquito. Sem sapo, sobra mosquito.', 3],
  ['Por que a colher de metal na sopa quente esquenta o cabo?', 'O metal leva o calor', [['A sopa sobe pela colher', 'A sopa fica no prato. O que sobe pelo metal é o calor.'], ['O metal faz calor', 'O metal não faz calor. Ele só leva o calor da sopa.']], 'O calor passa pelo metal até o cabo.', 2],
  ['Uma bola de ferro e uma de isopor, do mesmo tamanho. Qual afunda?', 'A de ferro', [['A de isopor', 'O isopor é leve para o tamanho dele: boia.'], ['As duas', 'Têm o mesmo tamanho, mas o isopor é muito mais leve: boia.']], 'Para o mesmo tamanho, o ferro pesa muito mais.', 1],
  ['Por que a gente vê o raio antes de ouvir o trovão?', 'A luz é mais rápida que o som', [['O trovão acontece depois', 'Os dois acontecem juntos. A luz é que chega primeiro.'], ['O olho é melhor que o ouvido', 'Não é o olho nem o ouvido. A luz viaja mais rápido.']], 'Os dois saem juntos, mas a luz chega primeiro.', 3],
  ['Por que o coração bate mais rápido na corrida?', 'Os músculos pedem mais oxigênio', [['O coração fica com medo', 'Não é medo. O sangue leva o oxigênio que o músculo pede.'], ['O sangue fica mais grosso', 'O sangue não engrossa. Ele precisa circular mais depressa.']], 'O sangue leva oxigênio, e o músculo correndo pede mais.', 3],
  ['Qual destes é um mamífero?', 'Morcego', [['Pinguim', 'Pinguim é ave: tem penas e bota ovo.'], ['Tubarão', 'Tubarão é peixe: respira por brânquias.']], 'O morcego tem pelos e mama quando filhote.', 2],
  ['O gelo boia na água. Então, para o mesmo tamanho, o gelo é…', 'mais leve que a água', [['mais pesado que a água', 'Se fosse mais pesado, ele afundava.'], ['igual à água', 'Se fosse igual, ele não boiaria para cima.']], 'O que boia é mais leve que a água do mesmo tamanho.', 4],
  ['Por que a Lua brilha à noite?', 'Ela reflete a luz do Sol', [['Ela pega fogo', 'A Lua é pedra, sem fogo. A luz vem do Sol.'], ['Ela tem luz própria', 'Quem tem luz própria é estrela. A Lua só reflete o Sol.']], 'A Lua funciona como um espelho de pedra para o Sol.', 2],
  ['Um ímã puxa qual destes?', 'Prego de ferro', [['Anel de ouro', 'Ouro é metal, mas o ímã não puxa ouro.'], ['Lata de alumínio', 'Alumínio é metal, mas o ímã não puxa alumínio.']], 'O ímã puxa ferro, não qualquer metal.', 4],
  ['Sacudi o refrigerante e abri: espirrou. O que empurrou?', 'O gás', [['O açúcar', 'Suco com açúcar não espirra. Quem empurra é o gás.'], ['O calor da mão', 'A mão quase não esquenta. Quem empurra é o gás preso.']], 'Sacudir solta o gás, que sai correndo e leva o líquido.', 3],
]);

const GEO = rows('geografia: ler o mundo', 2, [
  ['O Sol nasce na sua frente. O que está atrás de você?', 'Oeste', [['Norte', 'O norte fica à sua esquerda. Atrás, onde o Sol se põe, é oeste.'], ['Sul', 'O sul fica à sua direita. Atrás, onde o Sol se põe, é oeste.']], 'O Sol nasce no leste. O contrário do leste é o oeste.', 3],
  ['No mapa, 1 cm vale 10 km. Duas cidades estão a 4 cm. Qual a distância?', '40 km', [['14 km', 'Não é somar 10 com 4. Cada um dos 4 cm vale 10 km.'], ['4 km', 'Cada centímetro vale 10 km, não 1.']], 'São 4 pedaços de 10 km: 40 km.', 3],
  ['Em qual lugar faz mais frio?', 'No topo da montanha', [['Na praia', 'Perto do mar é baixo. Quanto mais alto, mais frio.'], ['No pé da montanha', 'Embaixo é mais quente. Quanto mais alto, mais frio.']], 'Quanto mais alto o lugar, mais frio o ar.', 1],
  ['Qual fica dentro do outro?', 'A cidade fica no estado', [['O estado fica na cidade', 'É o contrário: um estado tem muitas cidades.'], ['O país fica no estado', 'É o contrário: um país tem muitos estados.']], 'Cidade dentro do estado, estado dentro do país.', 1],
  ['Por que quase toda cidade antiga nasceu perto de um rio?', 'Água para beber e plantar', [['Para ficar mais longe', 'Rio aproxima: serve de caminho para os barcos.'], ['O rio esquenta o lugar', 'Rio não esquenta a cidade. Ele dá água, peixe e caminho.']], 'O rio dava água, comida e caminho para os barcos.', 2],
  ['Desmataram a beira do rio. O que pode acontecer com a chuva forte?', 'A terra cair no rio', [['O rio ficar mais limpo', 'É o contrário: a terra solta suja o rio.'], ['O rio parar de correr na hora', 'Ele continua correndo, só que cheio de terra.']], 'A raiz segura a terra. Sem árvore, a chuva leva a terra.', 3],
  ['Quando é verão no Brasil, em Portugal é…', 'inverno', [['verão', 'Portugal fica na outra metade da Terra: as estações são trocadas.'], ['primavera', 'Verão e inverno são opostos: lá é inverno.']], 'Nas duas metades da Terra, as estações são trocadas.', 4],
  ['Qual a diferença entre um mapa e uma foto da rua?', 'O mapa é visto de cima', [['O mapa é sempre maior', 'O mapa é bem menor que o lugar. A diferença é ser visto de cima.'], ['A foto tem legenda', 'Quem costuma ter legenda é o mapa.']], 'O mapa mostra o lugar visto de cima, com símbolos.', 1],
  ['São 12h em Brasília. Em Manaus, mais a oeste, é…', '11h', [['13h', 'A oeste o Sol aparece depois: lá é mais cedo, não mais tarde.'], ['12h', 'O Brasil é largo e tem mais de um horário. Manaus é mais cedo.']], 'O Sol chega depois ao oeste, então lá é uma hora mais cedo.', 5],
]);

const HIS = rows('história: antes e depois', 2, [
  ['O que veio primeiro?', 'A roda', [['O carro', 'O carro precisa de rodas, então a roda veio antes.'], ['A bicicleta', 'A bicicleta precisa de rodas, então a roda veio antes.']], 'Carro e bicicleta usam roda: ela veio primeiro.', 1],
  ['Antes da geladeira, como guardavam a carne?', 'Com sal', [['No congelador', 'Congelador é parte da geladeira. Ainda não existia.'], ['Na água morna', 'Na água morna a carne estraga mais rápido.']], 'O sal tira a água da carne, e ela demora a estragar.', 2],
  ['Quem já morava no Brasil antes de 1500?', 'Os povos indígenas', [['Os portugueses', 'Os portugueses chegaram em 1500. Já havia gente aqui.'], ['Ninguém', 'Havia milhões de indígenas, de muitos povos.']], 'Milhões de indígenas viviam aqui havia milhares de anos.', 1],
  ['O Brasil ficou independente em 1822. Estamos no século 21. Isso foi no século…', '19', [['18', '1822 já passou de 1800, então é o século seguinte: 19.'], ['20', 'O século 20 começou em 1901. 1822 é do século 19.']], 'De 1801 a 1900 é o século 19.', 5],
  ['A princesa Isabel assinou a Lei Áurea em 1888. O que ela fez?', 'Acabou com a escravidão', [['Deu a independência', 'A independência foi em 1822, com Dom Pedro.'], ['Criou a República', 'A República veio em 1889, um ano depois.']], 'A Lei Áurea acabou com a escravidão na lei.', 3],
  ['Como sabemos da vida de quem viveu antes da escrita?', 'Por objetos e pinturas', [['Pelos livros deles', 'Sem escrita não havia livros. Sobraram objetos e pinturas.'], ['Pelas fotos', 'A foto só surgiu muito depois, no século 19.']], 'Ossos, ferramentas e pinturas contam a história deles.', 2],
  ['Por que os faraós eram enterrados com comida e joias?', 'Para usar em outra vida', [['Para esconder dos ladrões', 'Os ladrões iam lá justamente por causa das joias.'], ['Por falta de lugar em casa', 'Faraó tinha palácio. Eles acreditavam em vida depois da morte.']], 'Eles acreditavam que a vida continuava depois da morte.', 3],
  ['Antes do relógio, como sabiam a hora de dia?', 'Pela sombra do Sol', [['Pelo celular', 'O celular é muito mais novo que o relógio.'], ['Pelas estrelas', 'De dia não dá para ver as estrelas. Usavam a sombra.']], 'A sombra muda de lugar conforme o Sol anda no céu.', 1],
  ['Os navegadores usavam a bússola para…', 'saber a direção', [['medir o tempo', 'Quem mede o tempo é relógio. Bússola mostra o norte.'], ['ver de longe', 'Para ver longe era a luneta. Bússola mostra o norte.']], 'A agulha da bússola aponta para o norte.', 2],
  ['Pedro nasceu em 2015. O avô nasceu 50 anos antes. Em que ano?', '1965', [['1975', 'De 1975 a 2015 são só 40 anos.'], ['2065', '2065 ainda vai chegar. Antes é tirar 50 anos: 1965.']], '2015 menos 50 = 1965.', 2],
]);

export const TUNNEL_WORLD: TunnelSeed[] = [...CIE, ...GEO, ...HIS];
