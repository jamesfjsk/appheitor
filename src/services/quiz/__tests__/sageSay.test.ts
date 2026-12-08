import { expect, run, test } from '../../english/__tests__/harness';
import { SAGE_LOCAL_OK, clipSage, parseSageSay } from '../sageSay';
import { hasGibberish, reflectionGate, reflectionLocalSay, REFLECT_GIBBERISH } from '../provaRules';

test('aceite sem say cai na fala local', () => {
  expect(parseSageSay({ ok: true })).toEqual({ ok: true, say: SAGE_LOCAL_OK });
  expect(parseSageSay({ ok: true, say: '   ' })).toEqual({ ok: true, say: SAGE_LOCAL_OK });
  const said = parseSageSay({ ok: true, say: 'Esperar para juntar mais: foi isso mesmo. Que brinquedo você esperaria uma semana?' });
  expect(said !== null && said.say.startsWith('Esperar')).toBe(true);
  expect(parseSageSay({ ok: false })).toEqual({ ok: false, say: '' });
  expect(parseSageSay(null)).toBe(null);
  expect(parseSageSay({ say: 'oi' })).toBe(null);
});

test('fala longa corta no fim de uma frase, nunca no meio', () => {
  const long = 'Você percebeu que tirar um bicho muda a cadeia toda, e as plantas sentem primeiro. Que outras ações das pessoas você acha que podem mudar o rio, as árvores e os bichos também?';
  expect(clipSage(long)).toBe('Você percebeu que tirar um bicho muda a cadeia toda, e as plantas sentem primeiro.');
  const noStop = 'Você contou que sem a luz ninguém ia conseguir estudar de noite nem andar de carro depois que escurece e isso mudaria a cidade inteira de um jeito bem grande para todo mundo que mora nela';
  const cut = clipSage(noStop);
  expect(cut.length <= 161).toBe(true);
  expect(cut.endsWith('…')).toBe(true);
  expect(clipSage('Curta e certa.')).toBe('Curta e certa.');
});

test('palavras inventadas no teclado caem antes da IA (pai, 08/12)', () => {
  const about = { prompt: 'Como a descoberta de fósseis pode mudar o que sabemos do passado?', title: 'A caçadora de fósseis', lesson: 'Fósseis mostram bichos que viveram há muito tempo.' };
  const junk = 'hoje eu nao sei pq seilada dasdsadas dad asadd d sda dasd adad adad d ada pq ela era legal';
  expect(hasGibberish(junk)).toBe(true);
  expect(reflectionLocalSay(junk, about)).toBe(REFLECT_GIBBERISH);
  // Mesmo depois do "liga com o tema", a segunda entrega não passa.
  const gate = reflectionGate(junk, about, null, undefined, true);
  expect(gate.ok).toBe(false);
  // Erros de ortografia de criança não são palavra inventada.
  const kid = 'se ajente achase um fosil no quintal ia levar para os ciemtistas porque ele mostra um bicho que viveu ha muito tenpo';
  expect(hasGibberish(kid)).toBe(false);
  expect(hasGibberish('eu fiquei na sala e a fala dele foi legal kkk mas o dado caiu')).toBe(false);
  expect(hasGibberish('tem 350 milhoes de segundos e eu fiquei impressionado com isso')).toBe(false);
});

void run();
