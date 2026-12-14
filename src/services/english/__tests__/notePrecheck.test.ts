import { expect, run, test } from './harness';
import { levenshtein, matchesInfo, missingInfos, normalize, recadoMash, singularize, tokenMatches, wordDistance } from '../notePrecheck';
import { NOTE_SCENES } from '../../../config/recados';
import { RECADOS_GERADOS } from '../../../data/recados/estoque';
import { OFFLINE_NOTES } from '../../../data/englishOfflineContracts';

test('normalize: minúsculas, sem acento/pontuação, número por extenso vira dígito, plural sai', () => {
  expect(normalize('Two Swords!')).toBe('2 sword');
  expect(normalize('  I need TWENTY torches, please. ')).toBe('i need 20 torch please');
  expect(normalize('maçã e ação')).toBe('maca e acao');
  expect(normalize("Don't stop the boxes")).toBe('dont stop the box');
  expect(normalize('This is his glass')).toBe('this is his glass');
  expect(singularize('cherries')).toBe('cherry');
  expect(singularize('keys')).toBe('key');
});

test('levenshtein e tokenMatches (curtos exigem igualdade)', () => {
  expect(levenshtein('sword', 'sword')).toBe(0);
  expect(levenshtein('sword', 'swordz')).toBe(1);
  expect(levenshtein('sword', 'sowrd')).toBe(1);
  expect(levenshtein('abcd', 'badc')).toBe(2);
  expect(levenshtein('sword', 'swrd')).toBe(1);
  expect(tokenMatches('sword', 'swordz')).toBeTruthy();
  expect(tokenMatches('2', '3')).toBeFalsy();
  expect(tokenMatches('in', 'on')).toBeFalsy();
  expect(tokenMatches('cave', 'cav')).toBeTruthy();
});

const swords = { pt: '2 espadas', en: ['two swords', '2 swords'] };
const pickaxe = { pt: '1 picareta', en: ['one pickaxe', 'a pickaxe'] };
const cave = { pt: 'para a caverna', en: ['for the cave', 'in the cave'] };

const pairs: [string, boolean][] = [
  ['I need two swords', true],
  ['I need 2 swords', true],
  ['I need 2 sword', true],
  ['i need TWO SWORDS.', true],
  ['I need two swordz', true],
  ['I need three swords', false],
  ['I need swords two', false],
  ['I need two big swords', true],
  ['I need two', false],
  ['', false],
];

test('matchesInfo: tabela de pares (variantes, dígito, plural, erro de 1 letra, ordem)', () => {
  for (const [text, expected] of pairs) {
    expect(matchesInfo(text, swords)).toBe(expected);
  }
});

test('matchesInfo: acento e artigo', () => {
  expect(matchesInfo('Coloque a maçã', { pt: 'maçã', en: ['maca'] })).toBeTruthy();
  expect(matchesInfo('It is for the cave.', cave)).toBeTruthy();
  expect(matchesInfo('I have a torch in the cave', cave)).toBeTruthy();
  expect(matchesInfo('It is for my cave.', cave)).toBeFalsy();
  expect(matchesInfo('I need two torches', { pt: '2 tochas', en: ['two torch'] })).toBeTruthy();
});

test('missingInfos devolve o que faltou, na ordem', () => {
  const all = [swords, pickaxe, cave];
  expect(missingInfos('I need two swords and one pickaxe. The pickaxe is for the cave.', all)).toEqual([]);
  expect(missingInfos('I need two swords. It is for the cave.', all)).toEqual([pickaxe]);
  expect(missingInfos('Hello', all)).toEqual(all);
  expect(missingInfos('I need a pickaxe', all).map((m) => m.pt)).toEqual(['2 espadas', 'para a caverna']);
});

test('wordDistance conta palavras trocadas, ignora maiúscula e pontuação', () => {
  expect(wordDistance('I need two sword.', 'I need two swords.')).toBe(1);
  expect(wordDistance('i need two swords', 'I need two swords!')).toBe(0);
  expect(wordDistance('need two swords', 'I need two swords')).toBe(1);
  expect(wordDistance('I want the sword for dog', 'I want the sword for the dog')).toBe(1);
});

test('R1 (22/09): o prego não acende para o contrário do pedido', () => {
  const n202 = OFFLINE_NOTES[2].find((n) => n.id === 'n2-02');
  if (!n202) throw new Error('n2-02 sumiu do banco');
  const info = n202.content.mustInclude;
  expect(missingInfos('I want the screen now. Dinner is first.', info).map((i) => i.pt)).toEqual(['não quero a tela']);
  expect(missingInfos("I don't want the screen now. I wait because dinner is first.", info)).toEqual([]);
  expect(missingInfos('I do not want the screen now. Dinner is first.', info)).toEqual([]);
  expect(missingInfos('I do not want screen now. Dinner is first.', info)).toEqual([]);
  expect(missingInfos('I dont want the screen now because dinner is first', info)).toEqual([]);
  // sem "screen" o prego não pode acender, mesmo com "don't want"
  expect(missingInfos("I don't want dinner. Dinner is first.", info).map((i) => i.pt)).toEqual(['não quero a tela']);
  expect(missingInfos("I don't want to wait. Dinner is first.", info).map((i) => i.pt)).toEqual(['não quero a tela']);
  const n104 = OFFLINE_NOTES[1].find((n) => n.id === 'n1-04');
  if (!n104) throw new Error('n1-04 sumiu do banco');
  expect(missingInfos('water please thirsty', n104.content.mustInclude).map((i) => i.pt)).toEqual(['quero água']);
  expect(missingInfos('Please, I want water. I am thirsty.', n104.content.mustInclude)).toEqual([]);
  expect(missingInfos('I want water please. I am thirsty', n104.content.mustInclude)).toEqual([]);
  const n204 = OFFLINE_NOTES[2].find((n) => n.id === 'n2-04');
  if (!n204) throw new Error('n2-04 sumiu do banco');
  expect(missingInfos('I drink water after soccer because I am thirsty.', n204.content.mustInclude).map((i) => i.pt)).toEqual(['no jogo', 'porque estou com calor']);
  expect(missingInfos('I drink water at the game because I am hot.', n204.content.mustInclude)).toEqual([]);
  expect(missingInfos('I drink water in the game. I am hot.', n204.content.mustInclude).map((i) => i.pt)).toEqual(['porque estou com calor']);
  expect(n204.content.mustInclude[0].en.includes('water')).toBeFalsy();
  expect(missingInfos('water at the game because I am hot', n204.content.mustInclude).map((i) => i.pt)).toContain('bebo água');
  const n201 = OFFLINE_NOTES[2].find((n) => n.id === 'n2-01');
  const n203 = OFFLINE_NOTES[2].find((n) => n.id === 'n2-03');
  const n205 = OFFLINE_NOTES[2].find((n) => n.id === 'n2-05');
  if (!n201 || !n203 || !n205) throw new Error('n2-01, n2-03 ou n2-05 sumiu');
  expect(n201.content.model).toBe('Can I play soccer now? Please, because my homework is ready.');
  expect(missingInfos(n201.content.model, n201.content.mustInclude)).toEqual([]);
  expect(n201.content.brief).toContain('permissão');
  expect(n201.content.brief).toContain('lição já está pronta');
  expect(n203.content.mustInclude.some((i) => i.en.includes('because I am new'))).toBeFalsy();
  expect(n205.content.model).toBe('The bed is ready. I do this because I want a clean room.');
  expect(missingInfos(n205.content.model, n205.content.mustInclude)).toEqual([]);
  expect(n205.content.brief).toContain('quer o quarto limpo');
  expect(n205.content.model).toContain('because');
});


test('recadoMash: teclado batido não vai ao juiz; nenhum recado de verdade é barrado', () => {
  // os do incidente e os que a revisão de 14/12 achou passando
  const rabiscos = ['DDJDKDLDLDKDJD KDKD', 'asdasd sdfsdf', 'kkkkkkk', 'jjj kkk lll', 'hdhd jsjs', 'aaaaaa', 'kd kd kd kd', 'dk dk dk', 'jd jd jd jd jd',
    'Hi dad hdhdhd', 'dad had djdjdj', 'I like asdfasd', 'qwerty', 'qwertyuiop', 'qweqwe', 'wasd wasd', 'asdfasdf', 'dkdkdk ksks',
    // segunda revisão: dedo de celular, teclado de trás para a frente e em coluna, sem letra, letras soltas
    'fhdjsiekdh', 'jdjeieiekdkd ndjdiekdjdbd', 'poiuytrewq poiu', 'ytrewq ytrewq', 'qazwsx edcrfv', '!!! ???', '123 456', 's d f g'];
  for (const s of rabiscos) if (!recadoMash(s)) throw new Error('deixou passar: ' + s);
  const certos = [
    'Dad, I had a glass of milk.', 'I want to ask Dad for a salad.', 'Can I have half of the cake?', 'Yes! Shall we go?',
    // a revisão de 14/12 achou estas barradas
    'I see eels', 'I see Eevee', 'Look at all llamas', 'Hmm, ok', 'Hmm yes', 'Grr, Dad', 'Brrr cold', 'Mrs Kim', 'Hi! DVD?', 'BMX bike', 'Mmm yummy',
    'Hi Hal', 'Go Alaska', 'Salsa, Dad!', 'Lala land', 'Jaja', 'hahahaha dad', 'Mrs Kim, Mrs Lee and Mrs Park came', "I'm ok, I can't, don't, Dad's, I'll",
    // no meio da palavra, enquanto ele digita
    'thr', 'My str', 'We sch', 'Chr', 'gla', 'I thr', 'Mom, pls pls', 'I can swim. Can you?',
    // segunda revisão: vogal esticada, apelido, letra dobrada, interjeição, "erty"
    'Pleeeease Dad!', 'Sooooo cool', 'Noooo dad', 'Ahhhh help', 'Wooooow Dad', 'Yesssss Dad', 'Heeeelp me', 'Hi Lulu', 'Hi Jojo', 'Hi Dudu',
    'Hi Kiki', 'Hi Gigi', 'Hi Mimi', 'Lady Gaga', 'Go Kaka', 'Booboo Dad', 'Snow falls', 'Rain falls', 'Dad adds', 'Pfft, Dad', 'Tsk tsk',
    'Hmph, Dad', 'Hi Liberty', 'My property',
    // palavras compostas com quatro consoantes seguidas
    'Happy birthday, Dad!', 'I need my toothbrush.', 'Where is my lunchbox?', 'I want a milkshake.', 'The bathtub is full.', 'My nightstand lamp.',
    ...NOTE_SCENES.flatMap((s) => s.say), ...RECADOS_GERADOS.flatMap((r) => r.say),
    ...Object.values(OFFLINE_NOTES).flat().map((n) => String((n as { content?: { model?: string } }).content?.model ?? '')),
  ].filter(Boolean);
  for (const s of certos) if (recadoMash(s)) throw new Error('barrou inglês de verdade: ' + s);
  expect(certos.length > 40).toBe(true);
});

void run();
