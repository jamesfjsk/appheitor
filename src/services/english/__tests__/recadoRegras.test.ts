import { expect, run, test } from './harness';
import lugares from '../../../data/recados/lugares.json';
import {
  acoesDe, AULA, confere, confereNumero, ouvir, pecasAssunto, pecasLivres, semIng, umTropeco, type Escrito, type Lugar, type Pedido,
} from '../recadoRegras';

const L = (lugares as unknown as Record<string, Lugar>).cozinha!;
const O = L.objetos;
const ac = acoesDe(L);
const J = (v: unknown): string => JSON.stringify(v);

test('recado: as peças erradas do assunto são a certa com um tropeço', () => {
  expect(J(pecasAssunto('want to eat some cheese', 'u5', O.queijo!, ac))).toBe(J(['want eat some cheese', 'wants to eat some cheese']));
  expect(J(pecasAssunto('need some milk', 'u5', O.leite!, ac))).toBe(J(['need to some milk', 'needs some milk']));
  expect(J(pecasAssunto('three white cups', 'u3', O.xicaras!, ac))).toBe(J(['three white cup', 'three whites cups']));
  expect(J(pecasAssunto('cat is sleeping', 'u13', O.gato!, ac))).toBe(J(['cat is sleep', 'cat are sleeping']));
  // "two of the eggs" não é número + coisa; "cake is amazing" não é ação desenhada
  expect(J(pecasAssunto('two of the eggs', 'u3', O.ovos!, ac))).toBe('[]');
  expect(J(pecasAssunto('cake is amazing', 'u13', O.bolo!, ac))).toBe('[]');
  // u6: to a mais e -s na ação; na pergunta a ação vem depois de quem; sem a coisa depois da ação, não serve
  expect(J(pecasAssunto('can cut the bread', 'u6', O.pao!, ac))).toBe(J(['can to cut the bread', 'can cuts the bread']));
  expect(J(pecasAssunto("can't reach the cups", 'u6', O.xicaras!, ac))).toBe(J(["can't to reach the cups", "can't reaches the cups"]));
  expect(J(pecasAssunto('Can I eat the apples', 'u6', O.macas!, ac))).toBe(J(['Can I to eat the apples', 'Can I eats the apples']));
  expect(J(pecasAssunto('I can milk', 'u6', O.leite!, ac))).toBe('[]');
  expect(J(pecasAssunto('can be hot soup', 'u6', O.sopa!, ac))).toBe('[]');
});

test('recado: a frase sem o assunto erra no a/an e no -s, nunca em "the cakes"', () => {
  expect(J(pecasLivres('A pink cake', O.bolo!))).toBe(J(['An pink cake', 'A pink cakes']));
  expect(J(pecasLivres('a jar of honey', O.mel!))).toBe(J(['an jar of honey', 'a jars of honey']));
  expect(J(pecasLivres('the cake', O.bolo!))).toBe('[]');
});

test('recado: um tropeço só, e de verdade', () => {
  expect(umTropeco('three eggs', 'three egg')).toBe(true);
  expect(umTropeco('want to play', 'want play')).toBe(true);
  expect(umTropeco('three eggs', 'three eggses')).toBe(false);
  expect(umTropeco('three eggs', 'two apples')).toBe(false);
  expect(semIng('running') + semIng('baking') + semIng('lying')).toBe('runbakelie');
});

test('recado: a voz do selo não entrega o que o assunto ensina', () => {
  expect(ouvir('want to eat bread', 'u5', 'assunto')).toBe('eat bread');
  expect(ouvir('need some milk', 'u5', 'assunto')).toBe('some milk');
  expect(ouvir('three white cups', 'u3', 'assunto', O.xicaras)).toBe('white cup');
  expect(ouvir('three cups of milk', 'u3', 'assunto', O.xicaras)).toBe('cup of milk');
  expect(ouvir('three cups of milk', 'u3', 'assunto', O.leite)).toBe('cup of milk');
  expect(ouvir('there are three eggs', 'u3', 'assunto', O.ovos)).toBe('egg');
  expect(ouvir('are four apples', 'u3', 'assunto', O.macas)).toBe('apple');
  expect(ouvir('soup is cooking', 'u13', 'assunto')).toBe('soup cook');
  expect(ouvir("can't reach the cups", 'u6', 'assunto')).toBe('reach the cups');
  expect(ouvir('can not reach the cups', 'u6', 'assunto')).toBe('reach the cups');
  expect(ouvir('Can I eat the apples', 'u6', 'assunto')).toBe('eat the apples');
  expect(ouvir('Can Dad cut the bread', 'u6', 'assunto')).toBe('cut the bread');
  expect(ouvir('we can cut four apples', 'u6', 'assunto')).toBe('we cut four apples');
  expect(ouvir('need to go to the shop', 'u5', 'assunto')).toBe('go to the shop');
  expect(ouvir("I'm hungry", 'u5', 'livre')).toBe("I'm hungry");
  expect(ouvir('A pink cake', 'u5', 'livre')).toBe('pink cake');
});

test('recado: o número tem de bater com o desenho', () => {
  expect(confereNumero('I see three apples.', O.macas!)).toBe('diz three apples, mas o desenho tem 4');
  expect(confereNumero('Two cakes!', O.bolo!)).toBe('diz two cakes, mas o desenho tem 1');
  expect(confereNumero('I want an apple.', O.macas!)).toBe(null);
  expect(confereNumero('Two cups of milk.', O.leite!)).toBe(null);
});

test('recado: o brief diz o recado, não dá aula', () => {
  expect(AULA.test('Peça para a mamãe: quero leite')).toBe(false);
  expect(AULA.test('Use quero/preciso + ação para praticar o inglês')).toBe(true);
});

test('recado: confere aprova um bom e aponta o que falta num ruim', () => {
  const p: Pedido = { unit: 'u5', level: 1, tipo: 'bilhete', para: 'Mom', motivo: 'ask for breakfast' };
  const bom: Escrito = {
    to: 'Mom', ask: '', voz: 'Hora do café da manhã. Escreva um bilhete para a mamãe.',
    brief: 'Peça para a mamãe: quero comer pão. Preciso de leite. E quero provar o mel!',
    say: ['Mom, I want to eat bread.', 'Please, I need some milk.', 'And I want to try the honey!'],
    ideas: [
      { obj: 'pao', pt: 'quero comer pão', keys: ['eat bread'], chunk: 'want to eat bread' },
      { obj: 'leite', pt: 'preciso de leite', keys: ['need milk'], chunk: 'need some milk' },
      { obj: 'mel', pt: 'quero provar o mel', keys: ['try honey'], chunk: 'want to try the honey' },
    ],
  };
  const vazio = { frases: new Set<string>(), pecas: new Set<string>(), trios: new Set<string>() };
  expect(J(confere(bom, p, L, vazio))).toBe('[]');
  expect(bom.ideas.every((i) => i.decoys?.length === 2 && i.tipo === 'assunto')).toBe(true);
  // a mesma coisa de novo: repete frase, peça e trio
  const hist = { frases: new Set(bom.say.map((s) => s.toLowerCase())), pecas: new Set(bom.ideas.map((i) => i.chunk)), trios: new Set(['leite+mel+pao']) };
  const de_novo = confere(structuredClone(bom), p, L, hist);
  expect(de_novo.some((x) => x.includes('repete'))).toBe(true);
  expect(de_novo.some((x) => x.includes('mesmas 3 coisas'))).toBe(true);
  // coisa que não está na cena e número errado
  const ruim: Escrito = structuredClone(bom);
  ruim.say[2] = 'I want three apples.'; ruim.ideas[2] = { obj: 'macas', pt: 'quero três maçãs', keys: ['apples'], chunk: 'want three apples' };
  ruim.ideas[1]!.obj = 'banana';
  const prob = confere(ruim, p, L, vazio);
  expect(prob.some((x) => x.includes('"banana" não está na cena'))).toBe(true);
  expect(prob.some((x) => x.includes('o desenho tem 4'))).toBe(true);
  // o português não diz se quem escreve é menino ou menina
  const genero = (f: (e: Escrito) => void): boolean => { const e: Escrito = structuredClone(bom); f(e); return confere(e, p, L, vazio).some((x) => x.includes('menino ou menina')); };
  expect(genero((e) => { e.ideas[0]!.pt = 'quero comer pão sozinho'; })).toBe(true);
  expect(genero((e) => { e.brief = 'Conte para a mamãe: estou cansada, quero comer pão.'; })).toBe(true);
  expect(genero((e) => { e.voz = 'Você está sozinha na cozinha.'; })).toBe(true);
  expect(genero((e) => { e.ideas[0]!.pt = 'quero comer pão sem ajuda'; })).toBe(false);
  // de outra pessoa pode: "a vovó está cansada"
  expect(genero((e) => { e.brief = 'Conte para a mamãe: a vovó está cansada, quero comer pão.'; })).toBe(false);
  expect(genero((e) => { e.brief = 'Conte para a mamãe: o bolo estava pronto, quero comer pão.'; })).toBe(false);
  expect(genero((e) => { e.brief = 'Conte para a mamãe: estou cansadinha, quero comer pão.'; })).toBe(true);
  expect(genero((e) => { e.ideas[2]!.pt = 'quero provar o mel com você, eu mesmo'; })).toBe(true);
  // "cut" com "cheese", também com outras palavras no meio e na pergunta
  const queijo = (say2: string, ask = ''): boolean => { const e: Escrito = structuredClone(bom); e.say[2] = say2; e.ask = ask; return confere(e, p, L, vazio).some((x) => x.includes('gíria')); };
  expect(queijo('And I can cut some yellow cheese!')).toBe(true);
  expect(queijo('And I want to try the honey!', 'Can you cut cheese?')).toBe(true);
  expect(queijo('And I can put the cheese on a plate!')).toBe(false);
  // o mesmo número duas vezes, também com algarismo; números diferentes e "the two of us" passam
  const conta = (say: string[]): boolean => { const e: Escrito = structuredClone(bom); e.say = say; return confere(e, p, L, vazio).some((x) => x.includes('mesmo número')); };
  expect(conta(['Mom, I want three eggs.', 'Please, I need three cups.', 'And I want to try the honey!'])).toBe(true);
  expect(conta(['Mom, I want 3 eggs.', 'Please, I need three cups.', 'And I want to try the honey!'])).toBe(true);
  expect(conta(['Mom, I want three eggs.', 'Please, I need two cups.', 'And the two of us can eat!'])).toBe(false);
  expect(conta(['Mom, I want three eggs at three o’clock.', 'Please, I need two cups.', 'And I want to try the honey!'])).toBe(false);
  expect(conta(["Mom, I want three eggs at three o'clock.", 'Please, I need two cups.', 'And I want to try the honey!'])).toBe(false);
  // no plural (u3) o número é o assunto: pode repetir
  const u3 = structuredClone(bom); u3.say = ['Mom, I want three eggs.', 'Please, I need three cups.', 'And I want to try the honey!'];
  expect(confere(u3, { ...p, unit: 'u3' }, L, vazio).some((x) => x.includes('mesmo número'))).toBe(false);
});

void run();
