// ========================================
// Túnel: inglês. Cada regra tem nome, exemplo em português e erro típico de brasileiro
// (lei do professor, .cursor/rules/lei-excelencia-aaa.mdc). Frases do mundo dele: mina, escola,
// futebol, casa. `right` é a certa; quem sorteia a ordem é tunnelQuestions.ts. Módulo puro.
// ========================================

import type { TunnelDifficulty, TunnelSeed } from './types';

/** [frase com ___, certa, [[errada, armadilha]], explicação, dificuldade própria, cena em português] */
type Row = [string, string, Array<[string, string]>, string, TunnelDifficulty?, string?];

const rows = (rule: string, d: TunnelDifficulty, list: Row[]): TunnelSeed[] =>
  list.map(([prompt, right, wrong, why, own, hint]) => ({
    subject: 'ingles',
    rule,
    d: own ?? d,
    prompt,
    right,
    wrong,
    why,
    ...(hint ? { hint } : {}),
    say: prompt.replace(/— /g, '').replace('___', right),
  }));

// ---------- am, is, are ----------
const BE_WHY = { am: '"I" só anda com "am": I am.', is: 'Um só (he, she, it) usa "is".', are: 'Com "you" ou mais de um, é "are".' };
const BE_USE = { am: '"Am" só serve para "I" (eu).', is: '"Is" é para um só: he, she, it.', are: '"Are" é para "you" e para mais de um.' };
/** `tip` explica a pista da frase (o -s do plural, duas pessoas juntas...). */
const be = (s: string, right: 'am' | 'is' | 'are', d: 1 | 2 = 1, tip = ''): Row => [
  s,
  right,
  (['am', 'is', 'are'] as const).filter((o) => o !== right).map((o) => [o, `${BE_USE[o]} ${tip || `Aqui é ${right}.`}`] as [string, string]),
  tip || BE_WHY[right],
  d,
];
const BE = rows('verbo to be: am, is, are', 1, [
  be('The bat ___ purple.', 'is'),
  be('I ___ in the mine.', 'am'),
  be('We ___ hungry.', 'are'),
  be('She ___ my sister.', 'is'),
  be('You ___ a good player.', 'are'),
  be('The torches ___ hot.', 'are', 2, 'O -s em "torches" mostra que são várias: are.'),
  be('My dog ___ under the table.', 'is'),
  be('The boys ___ in the park.', 'are', 1, 'O -s em "boys" mostra que são vários: are.'),
  be('Tom and Ana ___ friends.', 'are', 2, 'Tom e Ana juntos são dois: are.'),
  be('I ___ ready for the game.', 'am'),
  be('My shoes ___ dirty.', 'are', 2, 'O -s em "shoes" mostra que são dois: are.'),
  be('The door of the castle ___ open.', 'is', 2, 'Quem está aberta é a porta, uma só: is.'),
]);

// ---------- is/are + -ing ----------
const ing = (s: string, base: string, third: string, gerund: string, aux: 'is' | 'are' | 'am', d: 1 | 2 = 1): Row => [
  s,
  gerund,
  [
    [base, `Falta mostrar que é agora. Depois de "${aux}" o verbo ganha -ing: ${gerund}.`],
    [third, `"${third}" é do dia a dia e não anda com "${aux}". O certo é ${aux} ${gerund}.`],
  ],
  `Está acontecendo agora: "${aux}" + verbo com -ing = ${aux} ${gerund}.`,
  d,
];
const ING = rows('agora: is + -ing', 1, [
  ing('The miner is ___ a tunnel.', 'dig', 'digs', 'digging', 'is', 2),
  ing('They are ___ football.', 'play', 'plays', 'playing', 'are'),
  ing('The cat is ___ on the bed.', 'sleep', 'sleeps', 'sleeping', 'is'),
  ing('She is ___ a letter.', 'write', 'writes', 'writing', 'is', 2),
  ing('We are ___ pizza.', 'eat', 'eats', 'eating', 'are'),
  ing('I am ___ a book.', 'read', 'reads', 'reading', 'am'),
  ing('The bats are ___ in the cave.', 'fly', 'flies', 'flying', 'are'),
  ing('My father is ___ dinner.', 'cook', 'cooks', 'cooking', 'is'),
  ing('The dog is ___ in the river.', 'swim', 'swims', 'swimming', 'is', 2),
  ing('He is ___ to the goal.', 'run', 'runs', 'running', 'is', 2),
  ing('The king is ___ his crown.', 'wear', 'wears', 'wearing', 'is', 2),
  ing('You are ___ very fast.', 'walk', 'walks', 'walking', 'are'),
]);

// ---------- a / an ----------
const TWO = '"Two" é dois, e a palavra teria -s no fim. Aqui é um só.';
const up = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const an = (s: string, d: TunnelDifficulty, next: string, why?: string, trap?: string): Row => [
  s,
  'an',
  [['a', trap ?? `A é para dog, bat, new. ${up(next)} começa com som de vogal.`], ['two', TWO]],
  why ?? `"${next}" começa com som de vogal: an ${next}.`,
  d,
];
const a = (s: string, d: TunnelDifficulty, next: string, why?: string, trap?: string): Row => [
  s,
  'a',
  [['an', trap ?? `A outra linha é apple, egg, old. ${up(next)} começa com som de consoante.`], ['two', TWO]],
  why ?? `"${next}" começa com som de consoante: a ${next}.`,
  d,
];
const ARTICLE = rows('a ou an', 1, [
  an('She has ___ apple.', 1, 'apple'),
  a('I have ___ dog.', 1, 'dog'),
  an('He eats ___ egg every day.', 1, 'egg'),
  a('There is ___ bat in the cave.', 1, 'bat'),
  an('I need ___ umbrella.', 2, 'umbrella'),
  an('It is ___ old map.', 2, 'old', 'Quem vem logo depois é "old", com som de vogal: an old map.', 'A palavra logo depois é old, e old começa com som de vogal.'),
  a('It is ___ new orange ball.', 3, 'new', 'Quem vem logo depois é "new", não "orange": a new orange ball.', 'A palavra logo depois é new, não orange. New começa com consoante.'),
  an('We wait for ___ hour.', 4, 'hour', 'O H de "hour" não tem som, então começa com som de vogal: an hour.', 'O H de hour não tem som. Hour começa com som de vogal.'),
  a('He has ___ red umbrella.', 3, 'red', 'Quem vem logo depois é "red", não "umbrella": a red umbrella.', 'A palavra logo depois é red, não umbrella. Red começa com consoante.'),
  an('The elephant is ___ animal.', 1, 'animal'),
]);

// ---------- plural ----------
const pl = (s: string, right: string, one: string, bad: string, why: string, d: 1 | 2 | 3 | 4): Row => [
  s,
  right,
  [[one, `"${one}" é um só. Aqui são vários: ${right}.`], [bad, `"${bad}" não é plural em inglês. ${why}`]],
  why,
  d,
];
const PLURAL = rows('mais de um: plural', 2, [
  pl('I have two ___.', 'cats', 'cat', 'cates', 'Mais de um? Quase sempre é só colocar -s: cats.', 1),
  pl('There are three ___ on the cart.', 'boxes', 'box', 'boxs', 'Palavra que termina em X ganha -es: boxes.', 2),
  pl('The ___ are in the school bus.', 'children', 'child', 'childs', '"Child" muda inteiro no plural: children.', 3),
  pl('My two ___ are cold.', 'feet', 'foot', 'foots', '"Foot" troca as letras do meio: feet.', 3),
  pl('I brush all my ___ at night.', 'teeth', 'tooth', 'tooths', '"Tooth" troca as letras do meio: teeth.', 3),
  pl('Two ___ live in the mine.', 'mice', 'mouse', 'mouses', '"Mouse" muda no plural: mice.', 4),
  pl('Three ___ work in the tunnel.', 'men', 'man', 'mans', '"Man" troca o A por E: men.', 3),
  pl('We have two ___ for lunch.', 'sandwiches', 'sandwich', 'sandwichs', 'Palavra que termina em CH ganha -es: sandwiches.', 2),
  pl('I see five ___ in the sky.', 'birds', 'bird', 'birdes', 'Mais de um? Coloque -s: birds.', 1),
  pl('London and Paris are big ___.', 'cities', 'city', 'citys', 'Consoante + Y vira -ies: cities.', 4),
  pl('The wizard has four ___.', 'potions', 'potion', 'potiones', 'Mais de um? Coloque -s: potions.', 1),
]);

// ---------- preposições, sempre com a cena em português ----------
const P_PT: Record<string, string> = {
  in: 'dentro',
  on: 'em cima, encostado',
  under: 'embaixo',
  behind: 'atrás',
  'next to': 'ao lado',
  between: 'no meio de dois',
};
const pos = (hint: string, s: string, right: string, wrong: string[], d: 1 | 2 | 3 = 1): Row => [
  s,
  right,
  wrong.map((w) => [w, `"${w}" é ${P_PT[w]}. O certo aqui é "${right}": ${P_PT[right]}.`] as [string, string]),
  `"${right}" é ${P_PT[right]}.`,
  d,
  hint,
];
const PREP = rows('onde está: in, on, under', 1, [
  pos('A picareta está embaixo da mesa.', 'The pickaxe is ___ the table.', 'under', ['on', 'in']),
  pos('O mapa está em cima da mesa.', 'The map is ___ the table.', 'on', ['in', 'under']),
  pos('O ouro está dentro do baú.', 'The gold is ___ the chest.', 'in', ['on', 'next to']),
  pos('O golem está atrás da porta.', 'The golem is ___ the door.', 'behind', ['under', 'in'], 2),
  pos('A tocha está ao lado da cama.', 'The torch is ___ the bed.', 'next to', ['under', 'on'], 2),
  pos('A bola está embaixo da cadeira.', 'The ball is ___ the chair.', 'under', ['behind', 'in']),
  pos('O gato está em cima do telhado.', 'The cat is ___ the roof.', 'on', ['in', 'behind']),
  pos('O peixe está dentro do lago.', 'The fish is ___ the lake.', 'in', ['on', 'under']),
  pos('A escola fica no meio, com o banco de um lado e o parque do outro.', 'The school is ___ the bank and the park.', 'between', ['behind', 'under'], 3),
  pos('O livro está dentro da mochila.', 'The book is ___ the backpack.', 'in', ['on', 'behind']),
]);

// ---------- have / has e idade ----------
const has = (s: string, who: string, d: 1 | 2 = 1): Row => [
  s,
  'has',
  [['have', `"Have" é para I, you, we, they. "${who}" é um só: has.`], ['is', '"Is" é "é" ou "está". Para dizer que tem uma coisa, é has.']],
  `"${who}" é um só, então tem = has.`,
  d,
];
const have = (s: string, who: string, d: 1 | 2 = 1): Row => [
  s,
  'have',
  [['has', `"Has" é para um só (he, she, it). Com "${who}" é have.`], ['are', '"Are" é "são" ou "estão". Para dizer que tem uma coisa, é have.']],
  'Com I, you, we, they: tem = have.',
  d,
];
const HAVE = rows('ter: have ou has', 1, [
  has('The king ___ a gold crown.', 'The king'),
  have('I ___ two cats.', 'I'),
  has('My sister ___ a blue bike.', 'My sister'),
  have('We ___ a new teacher.', 'we'),
  has('The spider ___ eight legs.', 'The spider'),
  have('The players ___ red shirts.', 'the players', 2),
  has('This house ___ a big garden.', 'This house', 2),
  have('You ___ a good idea.', 'you'),
]);
const AGE = rows('idade em inglês', 3, [
  ['I ___ ten years old.', 'am', [['have', 'Em português a gente "tem" dez anos. Em inglês a gente "é": I am ten.'], ['has', 'Idade em inglês não usa "ter". É I am ten.']], 'Idade em inglês usa o verbo to be: I am ten.'],
  ['My brother ___ five years old.', 'is', [['has', 'Em português ele "tem" cinco anos. Em inglês ele "é": he is five.'], ['have', 'Idade em inglês não usa "ter". É he is five.']], 'Idade em inglês usa o verbo to be: he is five.'],
  ['My grandparents ___ seventy years old.', 'are', [['have', 'Idade em inglês não usa "ter". E os avós são dois: are.'], ['is', 'São dois avós, mais de um: are.']], 'Idade usa o verbo to be, e eles são dois: are.', 4],
]);

// ---------- dia a dia: he plays ----------
const third = (s: string, right: string, base: string, gerund: string, d: 2 | 3 | 4 = 2, bad?: [string, string]): Row => [
  s,
  right,
  [[base, `Com he, she, it o verbo do dia a dia ganha -s: ${right}.`], bad ?? [gerund, `"${gerund}" precisa de "is" antes. Sem "is", o dia a dia é ${right}.`]],
  `Coisa de todo dia com he, she, it: o verbo ganha -s: ${right}.`,
  d,
];
const THIRD = rows('todo dia: he plays', 2, [
  third('My brother ___ football on Sundays.', 'plays', 'play', 'playing'),
  third('She ___ milk every morning.', 'drinks', 'drink', 'drinking'),
  third('The miner ___ at six every day.', 'wakes up', 'wake up', 'waking up'),
  third('My father ___ the news every night.', 'watches', 'watch', 'watching', 3, ['watchs', 'O -s está certo, mas depois de CH entra -es: watches.']),
  third('She ___ to school by bus.', 'goes', 'go', 'going', 3, ['gos', 'O -s está certo, mas "go" ganha -es: goes.']),
  third('He ___ math every day.', 'studies', 'study', 'studying', 4, ['studys', 'O -s está certo, mas consoante + Y vira -ies: studies.']),
  third('The owl ___ at night.', 'hunts', 'hunt', 'hunting'),
  third('My mother ___ in a hospital.', 'works', 'work', 'working'),
]);

// ---------- perguntas ----------
const WH = rows('palavras de pergunta', 2, [
  ['— ___ is the key? — It is on the door.', 'Where', [['What', '"What" é "o quê". A resposta diz um lugar: where.'], ['Who', '"Who" é "quem". A resposta diz um lugar: where.']], 'A resposta é um lugar: where (onde).'],
  ['— ___ is that man? — He is my teacher.', 'Who', [['Where', '"Where" é "onde". A resposta diz quem ele é: who.'], ['When', '"When" é "quando". A resposta diz quem ele é: who.']], 'A resposta é uma pessoa: who (quem).'],
  ['— ___ is your birthday? — In May.', 'When', [['Where', '"Where" é "onde". Maio não é lugar, é tempo: when.'], ['Who', '"Who" é "quem". Maio é tempo: when.']], 'A resposta é uma data: when (quando).'],
  ['— ___ are you sad? — Because I lost my ball.', 'Why', [['What', '"What" é "o quê". "Because" responde "por quê": why.'], ['Where', '"Where" é "onde". "Because" responde "por quê": why.']], '"Because" responde "why" (por quê).', 3],
  ['— ___ old are you? — I am ten.', 'How', [['What', 'Para idade o inglês não pergunta "what". É "how old".'], ['When', '"When" é "quando". A resposta é a idade: how old.']], 'Para perguntar a idade: How old are you?'],
  ['— How ___ bats are there? — Seven.', 'many', [['old', '"How old" pergunta a idade. A resposta é uma quantidade.'], ['big', '"How big" pergunta o tamanho. A resposta é uma quantidade.']], 'Quantos, para contar um por um: how many.', 3],
  ['— ___ do you want? — A glass of water.', 'What', [['Where', '"Where" é "onde". Um copo de água é uma coisa: what.'], ['Who', '"Who" é "quem". Um copo de água é uma coisa: what.']], 'A resposta é uma coisa: what (o quê).'],
]);
const DO = rows('do ou does', 3, [
  ['___ you like pizza?', 'Do', [['Does', '"Does" é para he, she, it. Com "you" é do.'], ['Are', '"Are" não anda com "like", que já é um verbo. A pergunta usa do.']], 'Pergunta com verbo e "you": Do you like?'],
  ['___ she play chess?', 'Does', [['Do', '"Do" é para I, you, we, they. Com "she" é does.'], ['Is', '"Is" pediria "playing". Com "play" a pergunta usa does.']], 'Pergunta com verbo e "she": Does she play?'],
  ['___ your friends live here?', 'Do', [['Does', 'Amigos são vários (they): do.'], ['Are', '"Are" pediria "living". Com "live" a pergunta usa do.']], '"Your friends" são eles (they): Do they live?', 4],
  ['He ___ like milk.', "doesn't", [["don't", '"Don\'t" é para I, you, we, they. Com "he" é doesn\'t.'], ["isn't", '"Isn\'t" não anda com "like". Para negar um verbo é doesn\'t.']], "Ele não gosta: he doesn't like."],
  ['We ___ play in the rain.', "don't", [["doesn't", '"Doesn\'t" é para he, she, it. Com "we" é don\'t.'], ["aren't", '"Aren\'t" pediria "playing". Com "play" é don\'t.']], "Nós não jogamos: we don't play."],
  ['My cat ___ like water.', "doesn't", [["don't", "O gato é um só (it): doesn't."], ["isn't", '"Isn\'t" não anda com "like". Para negar um verbo é doesn\'t.']], "O gato é um só (it): it doesn't like.", 4],
]);

// ---------- can, there is ----------
const can = (s: string, right: string, s3: string, g: string): Row => [
  s,
  right,
  [[s3, `Depois de "can" o verbo não ganha -s: can ${right}.`], [g, `Depois de "can" o verbo não ganha -ing: can ${right}.`]],
  `Depois de "can" o verbo fica puro: can ${right}.`,
];
const CAN = rows('can + verbo puro', 2, [
  can('Birds can ___.', 'fly', 'flies', 'flying'),
  can('My sister can ___ very well.', 'swim', 'swims', 'swimming'),
  can('The dragon can ___ fire.', 'breathe', 'breathes', 'breathing'),
  can('I can ___ the mountain from here.', 'see', 'sees', 'seeing'),
  can('He can ___ three languages.', 'speak', 'speaks', 'speaking'),
  can('A spider can ___ on the wall.', 'walk', 'walks', 'walking'),
]);
const THERE = rows('tem: there is, there are', 2, [
  ['There ___ two bats in the cave.', 'are', [['is', '"Is" é para um só. São dois morcegos: are.'], ['have', 'Em português a gente diz "tem". Em inglês é there are, não have.']], 'Tem vários? There are.'],
  ['There ___ a golem behind you!', 'is', [['are', '"Are" é para mais de um. É um golem só: is.'], ['has', 'Em português a gente diz "tem". Em inglês é there is, não has.']], 'Tem um só? There is.'],
  ['There ___ many trees in the forest.', 'are', [['is', '"Many trees" são muitas: are.'], ['have', 'Em português a gente diz "tem". Em inglês é there are.']], 'Tem vários? There are.'],
  ['There ___ a cake on the table.', 'is', [['are', 'É um bolo só: is.'], ['have', 'Em português a gente diz "tem". Em inglês é there is.']], 'Tem um só? There is.'],
  ['There ___ ten players in the bus.', 'are', [['is', 'São dez jogadores: are.'], ['has', 'Em português a gente diz "tem". Em inglês é there are.']], 'Tem vários? There are.'],
]);

// ---------- contrários dentro de uma frase ----------
const opp = (s: string, right: string, pt: string, wrong: Array<[string, string]>, d: 1 | 2 | 3 = 1): Row => [
  s,
  right,
  wrong.map(([w, m]) => [w, `"${w}" é ${m}. O contrário que falta é "${right}", ${pt}.`] as [string, string]),
  `"${right}" é ${pt}.`,
  d,
];
const OPP = rows('contrários em inglês', 1, [
  opp('The soup is not cold. It is ___.', 'hot', 'quente', [['old', 'velho'], ['tall', 'alto']]),
  opp('The golem is not small. It is ___.', 'big', 'grande', [['sad', 'triste'], ['fast', 'rápido']]),
  opp('The bottle is not full. It is ___.', 'empty', 'vazio', [['heavy', 'pesado'], ['clean', 'limpo']], 2),
  opp('The door is not open. It is ___.', 'closed', 'fechado', [['new', 'novo'], ['long', 'comprido']], 2),
  opp('The turtle is not fast. It is ___.', 'slow', 'lento', [['young', 'jovem'], ['tall', 'alto']]),
  opp('The test is not easy. It is ___.', 'difficult', 'difícil', [['different', 'diferente'], ['funny', 'engraçado']], 2),
  opp('My room is not dirty. It is ___.', 'clean', 'limpo', [['dark', 'escuro'], ['cheap', 'barato']], 2),
  opp('The diamond is not cheap. It is ___.', 'expensive', 'caro', [['beautiful', 'bonito'], ['strong', 'forte']], 3),
  opp('I am not sad today. I am ___.', 'happy', 'feliz', [['hungry', 'com fome'], ['ugly', 'feio']]),
  opp('The giraffe is not short. It is ___.', 'tall', 'alto', [['thin', 'magro'], ['slow', 'lento']]),
]);

// ---------- ontem ----------
const past = (s: string, right: string, base: string, bad: string, d: 3 | 4 | 5 = 4): Row => [
  s,
  right,
  [[base, `"${base}" é agora ou todo dia. A frase fala do passado: ${right}.`], [bad, `Esse verbo não ganha -ed. No passado ele muda: ${right}.`]],
  `No passado, "${base}" muda para "${right}".`,
  d,
];
const PAST = rows('ontem: passado', 4, [
  past('Yesterday I ___ to the beach.', 'went', 'go', 'goed'),
  past('Last night we ___ a big bat.', 'saw', 'see', 'seed'),
  past('Yesterday she ___ two sandwiches.', 'ate', 'eat', 'eated'),
  past('Last week he ___ a new bike.', 'bought', 'buy', 'buyed', 5),
  past('Yesterday my mother ___ a cake.', 'made', 'make', 'maked'),
  past('Last year our team ___ the cup.', 'won', 'win', 'winned'),
  ['Yesterday we ___ football at school.', 'played', [['play', '"Play" é agora ou todo dia. A frase fala de ontem: played.'], ['playing', '"Playing" precisa de um "be" antes. Ontem, simples: played.']], 'No passado, "play" ganha -ed: played.', 3],
  ['Last night I ___ TV with my dad.', 'watched', [['watch', '"Watch" é agora ou todo dia. A frase fala de ontem: watched.'], ['watching', '"Watching" precisa de um "be" antes. Ontem, simples: watched.']], 'No passado, "watch" ganha -ed: watched.', 3],
]);

// ---------- comparar ----------
const comp = (s: string, right: string, base: string, most: string, bad?: string, d: 4 | 5 = 4): Row => [
  s,
  right,
  [
    [bad ?? `more ${base}`, bad ? `"${bad}" não existe. "Good" muda inteiro: ${right}.` : `Palavra curta não usa "more". Ela ganha -er: ${right}.`],
    [most, `"${most}" é o campeão de todos. Para comparar dois, com "than", é ${right}.`],
  ],
  `Para comparar dois: ${right} than.`,
  d,
];
const COMP = rows('comparar: bigger than', 4, [
  comp('The lion is ___ than the cat.', 'bigger', 'big', 'biggest'),
  comp('My brother is ___ than me.', 'taller', 'tall', 'tallest'),
  comp('The car is ___ than the bike.', 'faster', 'fast', 'fastest'),
  comp('The rock is ___ than the feather.', 'heavier', 'heavy', 'heaviest'),
  comp('Today is ___ than yesterday.', 'hotter', 'hot', 'hottest'),
  comp('This pickaxe is ___ than that one.', 'better', 'good', 'best', 'gooder', 5),
]);
const MUCH = rows('many ou much', 5, [
  ['How ___ apples do you want?', 'many', [['much', '"Much" é para o que não se conta um por um. Maçãs se contam: many.'], ['any', '"Any" não anda com "how". Para perguntar quantas: how many.']], 'Dá para contar uma por uma: many.'],
  ['How ___ water is in the bottle?', 'much', [['many', '"Many" é para o que se conta. Água não se conta uma por uma: much.'], ['any', '"Any" não anda com "how". Para perguntar quanta: how much.']], 'Água não se conta uma por uma: much.'],
  ['There are too ___ people here.', 'many', [['much', 'Pessoas se contam uma por uma: many.'], ['more', '"Too more" não existe. Gente demais é too many.']], 'Pessoas se contam uma por uma: many.'],
  ['We do not have ___ time.', 'much', [['many', 'Tempo não se conta um por um (as horas, sim): much.'], ['a', '"A time" seria uma vez só. Muito tempo é much time.']], 'Tempo não se conta um por um: much.'],
]);

export const TUNNEL_ENGLISH: TunnelSeed[] = [
  ...BE, ...ING, ...ARTICLE, ...PLURAL, ...PREP, ...HAVE, ...AGE, ...THIRD, ...WH, ...DO, ...CAN, ...THERE, ...OPP, ...PAST, ...COMP, ...MUCH,
];
