import { expect, run, test } from './harness';
import { existsSync } from 'node:fs';
import { findForbiddenTokens } from '../../../config/englishLevels';
import { unitById } from '../../../config/englishUnits';
import { DRAFT_SCENES, hearOf, NOTE_SCENES, noteFromScene, noteScene, sceneArt, STOCK_SCENES, type NoteScene } from '../../../config/recados';
import type { NoteJudgement } from '../../../types/english';
import { fairScore, finalText, paintingOf, repairOf } from '../noteRepair';
import { gapCount } from '../notePlay';
import { NIVEIS, tok } from '../recadoRegras';
import { RECADOS_GERADOS } from '../../../data/recados/estoque';
import { ideasByPt as parseIdeas, missingInfos } from '../notePrecheck';

const judged = (corrected: string, o: Partial<NoteJudgement> = {}): NoteJudgement => ({ isEnglish: true, errors: [], missing: [], corrected, note: '', score: 2, ...o });
// O conserto se testa com cenas fixas do teste: as cenas reais mudam quando o pai troca as frases.
const scene = (id: string, say: [string, string, string], ideas: [string, string[], string, string[]][], um?: NoteScene['ideas'][number]['um'][]): NoteScene => {
  const real = noteScene(id)!;
  return { ...real, ask: undefined, say, brief: ideas.map((i) => i[0]).join('. '), ideas: ideas.map(([pt, keys, chunk, decoys], n) => ({ pt, keys, chunk, decoys, zone: real.ideas[n]!.zone, um: um?.[n] })) as NoteScene['ideas'], extra: ['play', 'a', 'the'] };
};
const noite = scene('noite', ['I want to read a book.', 'I need my lamp.', 'I need to brush my teeth first.'], [['quero ler um livro', ['read book'], 'to read a book', ['read a book', 'a read book']], ['preciso do meu abajur', ['lamp'], 'my lamp', ['to my lamp', 'my lamps']], ['preciso escovar os dentes antes', ['brush teeth'], 'to brush my teeth', ['brush my teeth', 'to my teeth']]]);
const bolo = scene('bolo', ['I want to make a cake.', 'I need three eggs.', 'I need to wash my hands first.'], [['quero fazer um bolo', ['make cake'], 'to make a cake', ['make a cake', 'to a cake']], ['preciso de três ovos', ['three eggs', '3 eggs'], 'three eggs', ['three egg', 'to three eggs']], ['preciso lavar as mãos antes', ['wash hands'], 'to wash my hands', ['wash my hands', 'to my hands']]], [undefined, 'arte', undefined]);
const dog = scene('cachorro', ['I want to walk the dog.', 'I need my boots.', 'I need to take an umbrella.'], [['quero passear com o cachorro', ['walk dog'], 'to walk the dog', ['walk the dog', 'to the dog']], ['preciso das minhas botas', ['boots'], 'my boots', ['to my boots', 'my boot']], ['preciso levar um guarda-chuva', ['take umbrella'], 'to take an umbrella', ['take an umbrella', 'to an umbrella']]]);

test('cada cena fecha: modelo no nível, três ideias, molde com três buracos e arte no lugar', () => {
  const ids = new Set<string>();
  for (const s of NOTE_SCENES) {
    ids.add(s.id);
    const c = noteFromScene(s), unit = unitById(s.unit);
    expect(findForbiddenTokens(c.model, unit.level, unit.beyond ?? [])).toEqual([]);
    expect(missingInfos(c.model, c.mustInclude)).toEqual([]);
    expect(gapCount(c.templates[0]!)).toBe(3);
    // recado de verdade: o assunto aparece, mas as frases não saem da mesma fôrma
    expect(/\b(want|wants|need|needs) to\b/.test(c.model)).toBe(true);
    expect(new Set(s.say.map((l) => l.split(' ').slice(0, 2).join(' '))).size).toBe(3);
    if (s.ask) expect(findForbiddenTokens(s.ask, unit.level, unit.beyond ?? [])).toEqual([]);
    expect(s.say.every((l) => l.split(' ').length <= 9)).toBe(true);
    expect(s.voz.length > 0 && s.ideas.every((i) => !s.voz.toLowerCase().includes(i.pt.toLowerCase()))).toBe(true);
    s.ideas.forEach((i, n) => {
      expect(s.say[n]!.includes(i.chunk)).toBe(true);
      expect(i.decoys.includes(i.chunk)).toBe(false);
      expect(i.decoys.length).toBe(2);
      // a voz do selo diz o pedaço sem o to, e o pedaço não é a frase inteira
      expect(hearOf(i).startsWith('to ')).toBe(false);
      expect(s.say[n]!.toLowerCase().startsWith(hearOf(i).toLowerCase())).toBe(false);
      expect(s.brief.toLowerCase().includes(i.pt.toLowerCase())).toBe(true);
      // só a frase daquela coisa acende o selo dela
      s.say.forEach((line, k) => expect(missingInfos(line, [{ pt: i.pt, en: i.keys }]).length === 0).toBe(k === n));
    });
    for (const v of ['', '-vazia', ...(s.ideas.some((i) => i.um === 'arte') ? ['-um'] : [])] as const) expect(existsSync(`public${sceneArt(s, v as '')}`)).toBe(true);
  }
  expect(ids.size).toBe(NOTE_SCENES.length);
  // os dois jeitos aparecem: bilhete e conversa
  expect(NOTE_SCENES.some((s) => s.ask) && NOTE_SCENES.some((s) => !s.ask)).toBe(true);
});

test('recados da fábrica (aprovados e rascunhos) fecham como os feitos à mão', () => {
  const ids = new Set(NOTE_SCENES.map((s) => s.id));
  // nenhum recado do estoque some no caminho (lugar ou coisa que não existe, peça errada faltando)
  expect(STOCK_SCENES.length + DRAFT_SCENES.length).toBe(RECADOS_GERADOS.length);
  for (const s of [...STOCK_SCENES, ...DRAFT_SCENES]) {
    s.say.forEach((line) => expect(tok(line).length <= NIVEIS[s.level as 1 | 2 | 3].maxWords).toBe(true));
    expect(ids.has(s.id)).toBe(false); ids.add(s.id);
    const c = noteFromScene(s), unit = unitById(s.unit);
    expect(findForbiddenTokens([s.ask ?? '', ...s.say].join(' '), unit.level, unit.beyond ?? [])).toEqual([]);
    expect(missingInfos(c.model, c.mustInclude)).toEqual([]);
    expect(gapCount(c.templates[0]!)).toBe(3);
    expect([1, 2, 3].includes(s.level ?? 0)).toBe(true);
    s.ideas.forEach((i, n) => {
      expect(s.say[n]!.includes(i.chunk)).toBe(true);
      expect(i.decoys.length).toBe(2);
      expect(i.decoys.includes(i.chunk)).toBe(false);
      expect(s.say[n]!.toLowerCase().includes(hearOf(i).toLowerCase()) && hearOf(i).toLowerCase() === i.chunk.toLowerCase()).toBe(false);
      s.say.forEach((line, k) => expect(missingInfos(line, [{ pt: i.pt, en: i.keys }]).length === 0).toBe(k === n));
    });
    for (const v of ['', '-vazia', ...(s.ideas.some((i) => i.um === 'arte') ? ['-um'] : [])] as const) expect(existsSync(`public${sceneArt(s, v as '')}`)).toBe(true);
  }
});

test('plural esquecido: um ovo só, e a peça é o final da palavra', () => {
  const wrote = 'I want to make a cake I need three egg I need to wash my hands';
  const j = judged('I want to make a cake I need three eggs I need to wash my hands');
  const r = repairOf(wrote, j, bolo, 7);
  expect(r.fixes.length).toBe(1);
  expect([r.fixes[0]!.kind, r.fixes[0]!.idea, r.fixes[0]!.head, r.fixes[0]!.piece]).toEqual(['final', 1, 'egg', 's']);
  expect([...r.fixes[0]!.options].sort()).toEqual(['es', 's', '’s']);
  expect(paintingOf(bolo, r, 0)).toEqual(['ok', 'um', 'ok']);
  expect(paintingOf(bolo, r, 1)).toEqual(['ok', 'ok', 'ok']);
  expect(finalText(r)).toBe(j.corrected);
});

const N = 'I want to read a book. I need my lamp. I need to brush my teeth first.';

test('faltou o to antes da ação: entra uma peça', () => {
  const r = repairOf('I want read a book. I need my lamp. I need brush my teeth first.', judged(N), noite, 3);
  expect(r.fixes.map((f) => [f.kind, f.idea, f.piece])).toEqual([['falta', 0, 'to'], ['falta', 2, 'to']]);
  expect(r.fixes[0]!.tip).toContain('ação');
  expect(r.fixes.every((f) => f.options.includes('to') && f.options.length === 3)).toBe(true);
  expect(paintingOf(noite, r, 0)).toEqual(['mancha', 'ok', 'mancha']);
  expect(paintingOf(noite, r, 1)).toEqual(['ok', 'ok', 'mancha']);
  expect(finalText(r)).toBe(N);
});

test('to a mais antes de uma coisa: ele toca na palavra que sobra', () => {
  const r = repairOf('I want to read a book. I need to my lamp. I need to brush my teeth first.', judged(N), noite, 3);
  expect(r.fixes.map((f) => [f.kind, f.idea, f.piece, f.options.join(' ')])).toEqual([['sobra', 1, 'to', 'need to my']]);
  expect(finalText(r)).toBe(N);
});

test('ordem trocada vira um conserto só', () => {
  const j = judged('I want to walk the dog I need my boots I need to take an umbrella');
  const r = repairOf('I want to walk dog the I need my boots I need to take an umbrella', j, dog, 5);
  expect(r.fixes.map((f) => [f.kind, f.piece])).toEqual([['ordem', 'the dog']]);
  expect(r.fixes[0]!.options.includes('dog the')).toBe(false);
  expect(r.fixes[0]!.options.length).toBe(3);
  expect(finalText(r)).toBe(j.corrected);
});

test('letra trocada ou esquecida: só a letra é peça', () => {
  const r = repairOf('I want to read a bok. I need my lamb. I need to brush my teeth first.', judged(N), noite, 5);
  expect(r.fixes.map((f) => [f.kind, f.head, f.piece, f.tail, f.idea])).toEqual([['letra', 'bo', 'o', 'k', 0], ['letra', 'lam', 'p', '', 1]]);
  expect(r.fixes[1]!.options.includes('b')).toBe(false);
  expect(finalText(r)).toBe(N);
});

test('faltou uma coisa inteira: a pintura fica vazia ali e a frase entra no fim', () => {
  const j = judged('I want to read a book. I need to brush my teeth first.', { missing: ['preciso do meu abajur'], score: 1 });
  const r = repairOf('I want to read a book. I need to brush my teeth first.', j, noite, 5);
  expect(r.fixes.map((f) => [f.kind, f.idea, f.piece])).toEqual([['ideia', 1, 'my lamp']]);
  expect(paintingOf(noite, r, 0)).toEqual(['ok', 'nada', 'ok']);
  expect(finalText(r)).toBe('I want to read a book. I need to brush my teeth first. I need my lamp.');
});

test('frase que entra no papel com palavra depois da peça não gruda', () => {
  const j = judged('I want to read a book. I need my lamp.', { missing: ['preciso escovar os dentes antes'], score: 1 });
  expect(finalText(repairOf('I want to read a book. I need my lamp', j, noite, 5))).toBe(N);
});

test('não é inglês: papel em branco e as três coisas para montar', () => {
  const r = repairOf('eu quero ler', judged('', { isEnglish: false, score: 0 }), noite, 5);
  expect(r.fixes.length).toBe(3);
  expect(r.segs.some((s) => s.text.includes('ler'))).toBe(false);
  expect(paintingOf(noite, r, 0)).toEqual(['nada', 'nada', 'nada']);
  expect(finalText(r)).toBe(noteFromScene(noite).model);
});

test('recado certo não tem conserto, e erro de palavra para em 4', () => {
  expect(repairOf('i want to read a book', judged('I want to read a book', { score: 3 }), noite, 1).fixes.length).toBe(0);
  const r = repairOf('I wont red a bok. I ned my lamb. I need brush my teeth first.', judged(N, { score: 1 }), noite, 1);
  expect(r.fixes.filter((f) => f.kind !== 'ideia').length).toBe(4);
  expect(finalText(r)).toBe(N);
  expect(r.fixes.every((f) => f.options.includes(f.piece) && f.options.length >= 2)).toBe(true);
});

test('o juiz reescreveu tudo: o papel começa limpo, sem peça gigante', () => {
  const j = judged('i want to read a book and brush my teeth', { score: 1, missing: ['preciso do meu abajur'] });
  const r = repairOf('eu quero ler um livro e escovar os dentes', j, noite, 5);
  expect(r.fixes.map((f) => f.kind)).toEqual(['ideia', 'ideia', 'ideia']);
  expect(finalText(r)).toBe(N);
});

test('frase quebrada no meio do recado: sai do papel e ele monta de novo', () => {
  const r = repairOf('I want to read a book. I need my lamp. teeth me first very brush.', judged(N, { score: 1 }), noite, 5);
  expect(r.fixes.map((f) => [f.kind, f.idea])).toEqual([['ideia', 2]]);
  expect(finalText(r)).toBe(N);
  expect(r.fixes.every((f) => f.options.every((o) => o.split(' ').length <= 5))).toBe(true);
});

test('o papel nunca termina errado, mesmo se o juiz deixou passar', () => {
  const j = judged('I want to walk the dog. I need my boots. I need take a umbrella.', { score: 1 });
  const r = repairOf('I want to walk the dog. I ned my boot. I need take a umbrela.', j, dog, 5);
  expect(finalText(r)).toBe(noteFromScene(dog).model);
  const b = 'I want to make a cake. I need three egg. I need wash my hands first.';
  expect(finalText(repairOf(b, judged(b), bolo, 1))).toBe(noteFromScene(bolo).model);
});

test('pontuação solta ou emoji não viram peça impossível', () => {
  for (const wrote of ['I want read a book . I need my lamp. I need to brush my teeth first.', 'I want read a book 📖 I need my lamp. I need to brush my teeth first.', 'I want read a book - I need my lamp . I need to brush my teeth first']) {
    const r = repairOf(wrote, judged(N), noite, 2);
    expect(r.fixes.every((f) => f.options.includes(f.piece) && f.piece !== '')).toBe(true);
  }
  expect(finalText(repairOf('I want to read a book to. I need my lamp. I need to brush my teeth first.', judged(N), noite, 2))).toBe(N);
});

test('nota do pagamento segue a pintura: letra e palavrinha valem 2; coisa faltando ou trocada, não', () => {
  const of = (wrote: string, o: Partial<NoteJudgement> = {}) => { const j = judged(N, { score: 1, ...o }); return fairScore(j, repairOf(wrote, j, noite, 3)); };
  expect(of('I want read a bok. I need my lamp. I need to brush my teeth first.')).toBe(2);
  expect(of('I want read a bok. I need my lamp. I need brush my teeth first.')).toBe(1);
  expect(of('I want to read a book. I need my cat. I need to brush my teeth first.')).toBe(1);
  expect(of('I want to read a book. I need to brush my teeth first.', { missing: ['preciso do meu abajur'], corrected: 'I want to read a book. I need to brush my teeth first.' })).toBe(1);
  expect(of(N, { score: 3 })).toBe(3);
  expect(of('quero ler', { isEnglish: false, score: 0 })).toBe(0);
});

test('a ideia que a IA devolve sem o "!" ou o "?" continua sendo a mesma', () => {
  const infos = [{ pt: 'sim, um bolo rosa!', en: ['cake'] }, { pt: 'precisamos de três ovos', en: ['three eggs'] }, { pt: 'onde está o meu lápis?', en: ['pencil'] }];
  const loose = parseIdeas([{ pt: 'Sim, um bolo rosa', ok: true }, { pt: 'precisamos de tres ovos.', ok: false }, { pt: 'onde esta o meu lapis', ok: true }], infos);
  expect(loose.map((i) => i.ok)).toEqual([true, false, true]);
  // texto trocado, mas uma por ideia e na ordem: vale a posição
  const byOrder = parseIdeas([{ pt: 'sim! bolo rosa', ok: true }, { pt: 'três ovos', ok: true }, { pt: 'lápis', ok: false }], infos);
  expect(byOrder.map((i) => i.ok)).toEqual([true, true, false]);
  expect(parseIdeas([{ pt: 'outra', ok: true }], infos).map((i) => i.ok)).toEqual([false, false, false]);
});

test('o juiz pôr "But" no começo não vira conserto', () => {
  const s = scene('cachorro', ['Yes! The dog wants to go out.', 'But I need my boots.', 'Can I take an umbrella?'], [['o cachorro quer sair', ['dog go out'], 'wants to go out', ['want to go out', 'wants go out']], ['preciso das botas', ['boots'], 'my boots', ['to my boots', 'my boot']], ['posso levar o guarda-chuva', ['take umbrella'], 'take an umbrella', ['to take an umbrella', 'take a umbrella']]]);
  const N = 'Yes! The dog wants to go out. I need my boots. Can I take an umbrella?';
  const r = repairOf(N, judged('Yes! The dog wants to go out. But I need my boots. Can I take an umbrella?', { score: 2 }), s, 5);
  expect(r.fixes).toHaveLength(0);
  expect(finalText(r)).toBe(N);
});

test('peça de duas palavras tem opções do mesmo tamanho', () => {
  const s = scene('cachorro', ['Yes! The dog wants to go out.', 'But I need my boots.', 'Can I take an umbrella?'], [['o cachorro quer sair', ['dog go out'], 'wants to go out', ['want to go out', 'wants go out']], ['preciso das botas', ['boots'], 'my boots', ['to my boots', 'my boot']], ['posso levar o guarda-chuva', ['take umbrella'], 'take an umbrella', ['to take an umbrella', 'take a umbrella']]]);
  const r = repairOf('Yes the dog want go out. I need my boots. Can I take an umbrella?', judged('Yes the dog wants to go out. I need my boots. Can I take an umbrella?'), s, 3);
  const f = r.fixes[0]!;
  expect(f.right).toBe('wants to');
  expect(f.options).toContain('wants to');
  expect(f.options).toContain('want to');
  expect(f.options.includes('my boots')).toBeFalsy();
});

const cake = scene('bolo', ['Yes! A pink cake, please.', 'We need three eggs.', 'And I need to wash my hands.'], [['sim, um bolo rosa!', ['cake'], 'A pink cake', ['An pink cake', 'A pink cakes']], ['precisamos de três ovos', ['three eggs', '3 eggs'], 'three eggs', ['three egg', 'to three eggs']], ['e eu preciso lavar as mãos', ['wash hands'], 'to wash my hands', ['wash my hands', 'to my hands']]], [undefined, 'arte', undefined]);

test('o papel não termina errado: "An pink cake" e "3 egg" se consertam; "1 egg" fica', () => {
  const bad = 'Yes! An pink cake, please. We need 3 egg. And I need to wash my hands.';
  const r = repairOf(bad, judged(bad), cake, 2);
  expect(finalText(r)).toBe('Yes! A pink cake, please. We need 3 eggs. And I need to wash my hands.');
  const one = 'Yes! A pink cake, please. We need 1 egg. And I need to wash my hands.';
  expect(repairOf(one, judged(one), cake, 2).fixes).toHaveLength(0);
});

test('o juiz devolveu sem pontuação: o ponto e a maiúscula dele ficam', () => {
  const wrote = 'Yes! An pink cake, please. We need three egg. I need to wash my hands.';
  const r = repairOf(wrote, judged('Yes a pink cake please We need three eggs I need to wash my hands', { score: 1 }), cake, 6);
  const an = r.fixes.find((f) => f.wrong === 'An')!;
  expect(an.right).toBe('A');
  expect(an.options.every((o) => /^[A-Z]/.test(o) && !o.includes(' '))).toBeTruthy();
  expect(finalText(r)).toBe('Yes! A pink cake, please. We need three eggs. I need to wash my hands.');
});

test('sem conserto e sem nada faltando, o "But" que o juiz queria não tira ponto', () => {
  const N = 'Yes! A pink cake, please. We need three eggs. I need to wash my hands.';
  const j = judged('Yes! A pink cake, please. We need three eggs. And I need to wash my hands.', { score: 2 });
  const r = repairOf(N, j, cake, 4);
  expect(r.fixes).toHaveLength(0);
  expect(fairScore(j, r)).toBe(3);
  expect(fairScore({ ...j, missing: ['e eu preciso lavar as mãos'] }, r)).toBe(2);
});

test('a maiúscula dele só vale no começo da frase; a sobra não deixa ponto dobrado', () => {
  const mid = 'I want to read a book. I need I lamp. I need to brush my teeth first.';
  const r = repairOf(mid, judged('I want to read a book. I need my lamp. I need to brush my teeth first.'), noite, 2);
  expect(r.fixes[0]!.right).toBe('my');
  expect(r.fixes[0]!.options.every((o) => /^[a-z]/.test(o))).toBeTruthy();
  const left = 'Yes! A pink cake, please. We need three eggs. And I need to wash my hands. the.';
  const s = repairOf(left, judged('Yes! A pink cake, please. We need three eggs. And I need to wash my hands.'), cake, 2);
  expect(finalText(s)).toBe('Yes! A pink cake, please. We need three eggs. And I need to wash my hands.');
  const comma = 'Yes! A pink cake, please. We need three eggs, the. And I need to wash my hands.';
  const c = repairOf(comma, judged('Yes! A pink cake, please. We need three eggs. And I need to wash my hands.'), cake, 2);
  expect(finalText(c)).toBe('Yes! A pink cake, please. We need three eggs. And I need to wash my hands.');
});

test('erro de verdade que o conserto não mostrou não vira 3; palavra sozinha só concorre com palavra', () => {
  const N = 'Yes! A pink cake, please. We need three eggs. And I need to wash my hands.';
  const j = judged(N, { score: 2, errors: [{ wrong: 'want', fix: 'wants', tag: 'verb', meaningLost: false }] });
  expect(fairScore(j, repairOf(N, j, cake, 1))).toBe(2);
  const but = judged(N, { score: 2, errors: [{ wrong: 'I need to wash my hands.', fix: 'And I need to wash my hands.', tag: 'other', meaningLost: false }] });
  expect(fairScore(but, repairOf(N, but, cake, 1))).toBe(3);
  const pen = 'Yes! A pink cake, please. We need three eggs. And I need to wash my pen.';
  const one = repairOf(pen, judged(N), cake, 1).fixes[0]!;
  expect(one.options.every((o) => !o.includes(' '))).toBeTruthy();
});

test('a IA trocou a ordem das ideias: a posição não casa a ideia errada', () => {
  const infos = [{ pt: 'sim! o cachorro quer sair', en: ['dog'] }, { pt: 'mas eu preciso das minhas botas', en: ['boots'] }, { pt: 'posso levar um guarda-chuva?', en: ['umbrella'] }];
  const got = parseIdeas([{ pt: 'mas eu preciso das minhas botas', ok: true }, { pt: 'o cachorro quer sair', ok: false }, { pt: 'posso levar um guarda-chuva', ok: true }], infos);
  expect(got.map((i) => i.ok)).toEqual([false, true, true]);
  // repetiu uma e esqueceu outra: a esquecida não vale
  const dup = parseIdeas([{ pt: 'mas eu preciso das minhas botas', ok: true }, { pt: 'mas eu preciso das minhas botas', ok: true }, { pt: 'posso levar um guarda-chuva', ok: true }], infos);
  expect(dup[0]!.ok).toBeFalsy();
});

test('can / cant: o papel termina certo mesmo com "cant", "can not", "fries" e o juiz deixando passar; "Can pets eat" fica', () => {
  // cena fixa do teste (os rascunhos u6 mudam quando o pai troca)
  const base = scene('bolo', ['I can check the clock.', 'I can feed the cat.', "But I can't reach the cups."], [['posso olhar o relógio', ['check clock'], 'can check the clock', ['can to check the clock', 'can checks the clock']], ['posso dar comida ao gato', ['feed cat'], 'can feed the cat', ['can to feed the cat', 'can feeds the cat']], ['não consigo alcançar os copos', ['reach cups'], "can't reach the cups", ["can't to reach the cups", "can't reaches the cups"]]]);
  // uma ação de -ies no lugar da primeira
  const cena: NoteScene = { ...base, say: ['So we can fry the cat food.', base.say[1]!, base.say[2]!], ideas: [{ ...base.ideas[0]!, pt: 'podemos fritar a comida do gato', keys: ['fry food'], chunk: 'can fry the cat food' }, base.ideas[1]!, base.ideas[2]!] };
  const fim = (txt: string, s: NoteScene = base): string => finalText(repairOf(txt, judged(txt, { score: 1 }), s, 3));
  expect(fim('I can check the clock. I can feed the cat. But I cant to reach the cups.')).toContain('cant reach the cups');
  expect(fim('I can check the clock. I can feed the cat. But I cant reaches the cups.')).toContain('cant reach the cups');
  expect(fim("I can not to check the clock. I can feed the cat. But I can't reach the cups.")).toContain('can not check the clock');
  expect(fim("So we can fries the cat food. I can feed the cat. But I can't reach the cups.", cena)).toContain('can fry the cat food');
  expect(fim("Can pets eat cheese? I can feed the cat. But I can't reach the cups.")).toContain('Can pets eat cheese?');
  // o juiz trocou o "can't" certo dele por "can not" (14/12): não vira conserto
  const forma = repairOf("I can check the clock. I can feed the cat. But I can't reach the cups.", judged('I can check the clock. I can feed the cat. But I can not reach the cups.', { score: 2 }), base, 3);
  expect(forma.fixes.length).toBe(0);
  expect(finalText(forma)).toContain("can't reach the cups");
  // plano antigo guardou o pt de antes da revisão (olhar → conferir, 15/12): a falta vale pela posição
  const antigo = repairOf("I can feed the cat. But I can't reach the cups.", judged("I can feed the cat. But I can't reach the cups.", { score: 1, missing: ['texto antigo do relógio'], ideas: [{ pt: 'texto antigo do relógio', ok: false }, { pt: base.ideas[1]!.pt, ok: true }, { pt: base.ideas[2]!.pt, ok: true }] }), base, 3);
  expect(antigo.fixes.some((x) => x.kind === 'ideia' && x.idea === 0)).toBeTruthy();
  expect(finalText(antigo)).toContain('can check the clock');
  // a dica do -s depois do can, também quando o juiz já consertou
  const r = repairOf("I can checks the clock. I can feed the cat. But I can't reach the cups.", judged("I can check the clock. I can feed the cat. But I can't reach the cups.", { score: 2 }), base, 3);
  const semFinal = r.fixes.find((x) => x.tip === 'Depois do can, a ação fica sem final.');
  expect(semFinal?.options.slice().sort().join('|')).toBe('check|checking|to check');
  // o juiz de verdade conserta "cant to" para "can't": a lição do "to" que sobra continua
  const certo = "I can check the clock. I can feed the cat. But I can't reach the cups.";
  const dicas = (txt: string, s: NoteScene = base): string[] => repairOf(txt, judged(certo, { score: 1 }), s, 3).fixes.map((x) => x.tip);
  expect(dicas('I can check the clock. I can feed the cat. But I cant to reach the cups.')).toEqual(['Depois do can, a ação vem sem to. O que sobra?']);
  const naoPode = "I can not check the clock. I can feed the cat. But I can't reach the cups.";
  expect(repairOf("I can not to check the clock. I can feed the cat. But I can't reach the cups.", judged(naoPode, { score: 1 }), base, 3).fixes[0]?.tip).toBe('Depois do can, a ação vem sem to. O que sobra?');
  expect(dicas('I can check the clock. I can feed the cat. But I cant reaches the cups.')).toEqual(['Depois do can, a ação fica sem final.']);
  // o can que faltou: a escolha é can, can't ou to
  const falta = repairOf("I check the clock. I can feed the cat. But I can't reach the cups.", judged(certo, { score: 1 }), base, 3).fixes[0]!;
  expect(falta.tip).toBe('Consegue ou não consegue? Falta o can.');
  expect(falta.options.slice().sort().join('|')).toBe("can|can't|to");
  // sem can no papel dele, o "to" que sobra não fala de can
  expect(dicas("I to check the clock. I can feed the cat. But I can't reach the cups.")[0]).not.toBe('Depois do can, a ação vem sem to. O que sobra?');
  // nome depois do Can, e a lata ("the can") fica
  const dad = scene('bolo', ['Can Dad cut the bread?', 'I can feed the cat.', "But I can't reach the cups."], [['o papai pode cortar o pão?', ['cut bread'], 'Can Dad cut the bread', ['Can Dad to cut the bread', 'Can Dad cuts the bread']], ['posso dar comida ao gato', ['feed cat'], 'can feed the cat', ['can to feed the cat', 'can feeds the cat']], ['não consigo alcançar os copos', ['reach cups'], "can't reach the cups", ["can't to reach the cups", "can't reaches the cups"]]]);
  expect(fim("Can Dad to cut the bread? I can feed the cat. But I can't reach the cups.", dad)).toContain('Can Dad cut the bread?');
  expect(fim("Can Dad cuts the bread? I can feed the cat. But I can't reach the cups.", dad)).toContain('Can Dad cut the bread?');
  expect(fim("I can check the clock. Use the can to feed the cat. But I can't reach the cups.")).toContain('the can to feed the cat');
});

run();
