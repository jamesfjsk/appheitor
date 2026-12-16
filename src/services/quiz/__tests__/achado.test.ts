// Achado do Dia: conteúdo e montagem do dia (docs/ACHADO_DO_DIA.md).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FINDS } from '../../../data/achados';
import type { FindAsk } from '../../../data/achados/types';
import { answerItem, buildDay, datesShown, dialTrap, isRight, payOf, trapOf, withoutAnswer, type Reply } from '../../achado/session';
import { nextVisit, pickFind, visitOf, visitsOf } from '../../achado/museum';
import { revOf } from '../../achado/record';
import { findNames, joinPlaque } from '../../../components/hero/achado/plaqueFit';
import { applyAnswers, checkAnswers, emptyLevels, START, type Levels } from '../../answers/answers';
import { TUNNEL_MOLDS } from '../../village/tunnelMath';
import { SKILLS } from '../../answers/skills';
import { expect, run, test } from '../../english/__tests__/harness';

const PUB = join(process.cwd(), 'public', 'assets', 'village', 'achado');
const SIGNS = ['=', '→', '≠', '+', 'heroi'];
const obj = (id: string): void => {
  if (!SIGNS.includes(id) && !existsSync(join(PUB, 'obj', `${id}.png`))) throw new Error(`falta o desenho obj/${id}.png`);
};
// cada visita é um dia inteiro: a 1ª e os outros ângulos passam pelas mesmas conferências
const finds = FINDS.flatMap((f) => Array.from({ length: visitsOf(f) }, (_, n) => visitOf(f, n)));
const asks = finds.flatMap((f) => f.beats.flatMap((b) => (typeof b.ask === 'string' ? [] : b.ask.map((a) => [f, a] as const))));
const rightOf = (a: FindAsk): Reply => (a.k === 'escolha' ? a.right.text : a.k === 'lacuna' ? a.right : a.k === 'rodas' ? a.value : a.items.map((x) => x.text));

test('cada achado tem 8 passos, peça, troféu e um palpite certo', () => {
  for (const f of finds) {
    expect(f.beats).toHaveLength(8);
    for (const file of [`${f.id}.webp`, `trofeu-${f.id}.png`]) if (!existsSync(join(PUB, 'pecas', file))) throw new Error(`${f.id}: falta ${file}`);
    f.mystery.options.forEach((o) => obj(o.art));
    expect(Boolean(f.mystery.options[f.mystery.right])).toBe(true);
    // a abertura zero é a dica e a última descobre tudo
    if (['sitio', 'ruinas', 'misturas', 'fogueira'].includes(f.place)) expect(f.spots).toHaveLength(9);
    // na oficina: a dica e as sete partes; o que sobra desce no fim
    if (f.place === 'invencoes') expect(f.boxes ?? []).toHaveLength(9);
    // a peça de cada lugar novo tem o fundo do lugar e o que ele usa (ladrilhos, registro, fogo)
    if (f.place !== 'sitio' && f.place !== 'observatorio') for (const file of [`${f.place}-l.webp`, `${f.place}-p.webp`]) if (!existsSync(join(PUB, file))) throw new Error(`${f.place}: falta ${file}`);
  }
});

test('o nome da peça só aparece no fim (na 1ª visita; depois ele já sabe)', () => {
  for (const f of FINDS) {
    const early = JSON.stringify([f.mystery, f.beats]).toLowerCase();
    // "saturno-anel" é nome de arquivo de desenho, ele não lê
    if (new RegExp(`${f.name.toLowerCase()}(?!-)`).test(early)) throw new Error(`${f.id}: o nome escapou antes da hora`);
  }
});

test('a lição do primeiro erro não mostra nem diz a resposta', () => {
  for (const [f, a] of asks) {
    if (a.k !== 'escolha') continue;
    const line = (a.teach.hint ?? a.teach.text).toLowerCase();
    if (line.includes(a.right.text.toLowerCase())) throw new Error(`${f.id}: a lição diz "${a.right.text}"`);
    // o desenho da resposta vai na sombra; nas placas erradas ele não aparece
    for (const w of a.wrong) if (a.right.art && a.right.art !== a.art && a.k === 'escolha' && w.show?.includes(a.right.art) && a.right.art !== 'luneta') throw new Error(`${f.id}: "${w.text}" mostra a resposta`);
  }
});

test('toda pergunta tem habilidade de verdade, opções diferentes e explicação para cada erro', () => {
  for (const [f, a] of asks) {
    const where = `${f.id}: ${a.ask}`;
    if (!SKILLS[a.skill]) throw new Error(`${where}: habilidade ${a.skill} não existe`);
    if ('art' in a && a.art) obj(a.art);
    if (a.k === 'escolha' || a.k === 'lacuna') {
      const names = [rightOf(a) as string, ...a.wrong.map((w) => w.text)];
      if (new Set(names).size !== names.length) throw new Error(`${where}: opção repetida`);
      if (a.wrong.some((w) => w.trap.length < 12)) throw new Error(`${where}: erro sem explicação`);
    }
    if (a.k === 'escolha') {
      [a.right.art, ...a.wrong.flatMap((w) => [w.art, ...(w.show ?? [])]), ...a.teach.art].forEach((x) => x && obj(x));
      if (!a.viz && !a.teach.art.length) throw new Error(`${where}: a lição não tem desenho`);
    }
    if (a.k === 'lacuna') expect(a.text.split('___')).toHaveLength(2);
    if (a.k === 'ordem') { a.items.forEach((x) => obj(x.art)); expect(a.spans).toHaveLength(a.items.length - 1); }
    if (a.k === 'rodas') {
      if (a.value < 1 || a.value > 99) throw new Error(`${where}: ${a.value} não cabe nas rodas`);
      if (a.show.k === 'caixas') expect(Math.ceil(a.show.total / a.show.per)).toBe(a.value);
      if (a.traps?.[a.value]) throw new Error(`${where}: a certa está marcada como erro`);
      for (let n = 0; n < 100; n++) if (n !== a.value && !dialTrap(a, n)) throw new Error(`${where}: ${n} sem explicação`);
    }
  }
});

test('200 dias por achado: sempre 8 perguntas jogáveis, com desenho na lição', () => {
  const kid = (th: number): Levels => ({ ...emptyLevels(), areas: Object.fromEntries(['matematica', 'ingles', 'portugues', 'mundo', 'leitura', 'logica'].map((a) => [a, { ...START, th, n: 30 }])) });
  const kids = [undefined, kid(1.2), kid(2.6), kid(4.4)];
  for (const f of finds) for (let seed = 1; seed <= 200; seed++) {
    const steps = buildDay(f, seed, { levels: kids[seed % 4], weak: seed % 2 ? [TUNNEL_MOLDS[seed % TUNNEL_MOLDS.length]!.rule] : [] });
    expect(steps).toHaveLength(8);
    for (const s of steps) {
      const right = rightOf(s.ask);
      const where = `${f.id} #${seed}: ${s.ask.ask}`;
      if (!isRight(s.ask, right)) throw new Error(`${where}: a certa não passa`);
      if (s.ask.k === 'ordem' && isRight(s.ask, s.options)) throw new Error(`${where}: já sai na ordem`);
      if (s.ask.k === 'escolha' && s.from === 'sonda' && !s.ask.viz) throw new Error(`${where}: sonda sem desenho`);
      for (const t of s.ask.k === 'escolha' || s.ask.k === 'lacuna' ? s.options : []) if (t !== right && !trapOf(s.ask, t)) throw new Error(`${where}: "${t}" sem explicação`);
    }
    const day = applyAnswers(emptyLevels(), checkAnswers(steps.map((s, i) => answerItem(s, rightOf(s.ask), 6000 + i * 700, false))), '2026-12-11');
    for (const [area, l] of Object.entries(day.areas)) if (!Number.isFinite(l.th) || !l.n) throw new Error(`${f.id} #${seed}: nível de ${area} quebrou`);
  }
});

test('cada visita é outro dia: outro mistério, outras perguntas, outra placa', () => {
  for (const f of FINDS) {
    const all = Array.from({ length: visitsOf(f) }, (_, n) => visitOf(f, n));
    expect(new Set(all.map((v) => v.mystery.ask)).size).toBe(all.length);
    expect(new Set(all.map((v) => v.plaque.ask)).size).toBe(all.length);
    const written = all.map((v) => v.beats.flatMap((b) => (typeof b.ask === 'string' ? [] : b.ask.map((a) => a.ask + (a.k === 'lacuna' ? a.text : '')))));
    for (let i = 0; i < written.length; i++) for (let j = 0; j < i; j++) {
      const same = written[i]!.filter((q) => written[j]!.includes(q));
      if (same.length) throw new Error(`${f.id}: a visita ${i + 1} repete "${same[0]}" da visita ${j + 1}`);
    }
    // a arte é a mesma: só o que a visita escreve muda
    for (const v of all) { expect(v.id).toBe(f.id); expect(v.place).toBe(f.place); expect(v.name).toBe(f.name); }
    if (f.place === 'sitio') for (const v of all) expect(v.spots).toHaveLength(9);
  }
});

// Os dias jogados guardam a visita pela posição (entry.visit). Visita nova só entra no FIM da lista de cada achado:
// pôr uma no meio (ou tirar uma) faz os dias antigos apontarem para a visita errada. Ao acrescentar, acrescente aqui.
const VISITAS: Record<string, string[]> = {"trex":["idade e crescimento","o fim dos dinossauros"],"saturno":["as luas","o planeta que boiaria"],"formigueiro":["o corpo da formiga","juntas elas mudam a terra"],"lua":["a luz e as marés","morar na Lua"],"marajo":["a vida na ilha das águas","como o vaso foi feito"],"etna":["vulcões do mundo e do Brasil","a pedra que boia"],"preguica":["a família da preguiça","por que ela sumiu"],"estacao":["a vida lá dentro","a Terra vista de lá"],"cerrado":["os bichos do Cerrado","as frutas do Cerrado"],"nebulosa":["as cores das estrelas","os olhos que veem o céu"],"escaravelho":["a escrita de desenhos","as pirâmides e os faraós"],"eclipse":["o eclipse da Lua","o eclipse de Sobral"],"mosaico":["o polvo do desenho","a cidade de Roma"],"marte":["o céu e a viagem","procurando vida"],"espada":["a forja do ferreiro","a mesa do cavaleiro"],"halley":["a poeira que ele deixa","as sondas que foram ver"],"amonite":["a espiral","os fósseis do Brasil"],"jupiter":["as quatro luas de Galileu","o dia em que um cometa bateu"],"astrolabio":["como se media o Sol","o navio do fundo do mar"],"cruzeiro":["achar o sul de verdade","o céu dos povos indígenas"],"farol":["pistas: como sabemos como ele era"],"14bis":["a hélice e o motor"],"geodo":["as cores das pedras"],"troia":["Ulisses e a volta para casa"]};

test('visita nova só entra no fim: as que já existem não mudam de lugar (14/12/2026)', () => {
  for (const [id, antes] of Object.entries(VISITAS)) {
    const f = FINDS.find((x) => x.id === id);
    if (!f) throw new Error(`${id}: o achado sumiu (os dias jogados apontam para ele)`);
    const agora = (f.visits ?? []).map((v) => v.angle);
    if (antes.some((a, i) => agora[i] !== a)) throw new Error(`${id}: as visitas mudaram de lugar: ${JSON.stringify(agora)}; a ordem guardada é ${JSON.stringify(antes)}`);
  }
});

test('a visita de hoje: depois de cada vez terminada vem a próxima, e o ciclo recomeça', () => {
  const trex = FINDS.find((f) => f.id === 'trex')!;
  const done = (days: Array<[string, number]>) => days.map(([date, visit]) => ({ find: 'trex', date, text: '', visit }));
  const two = { ...trex, visits: [trex.visits![0]!, { ...trex.visits![0]!, angle: 'outro' }] };
  expect(nextVisit(two, done([]), '2026-12-13')).toBe(0);
  // o dia de hoje não conta: ainda é a mesma visita
  expect(nextVisit(two, done([['2026-12-13', 0]]), '2026-12-13')).toBe(0);
  expect(nextVisit(two, done([['2026-12-01', 0]]), '2026-12-22')).toBe(1);
  expect(nextVisit(two, done([['2026-12-01', 0], ['2026-12-22', 1]]), '2027-01-15')).toBe(2);
  expect(nextVisit(two, done([['2026-12-01', 0], ['2026-12-22', 1], ['2027-01-15', 2]]), '2027-02-08')).toBe(0);
  // visita escrita depois entra na próxima volta, sem esperar o ciclo
  const late = { ...trex, visits: [] };
  const old = done([['2026-12-01', 0], ['2026-12-22', 0]]);
  expect(nextVisit(late, old, '2027-01-15')).toBe(0);
  expect(nextVisit(two, old, '2027-01-15')).toBe(1);
  // a 1ª visita é o achado de sempre: o registro dos dias antigos continua batendo
  const first: Partial<typeof trex> = { ...trex };
  delete first.visits;
  expect(revOf(visitOf(trex, 0))).toBe(revOf(first as typeof trex));
  expect(visitOf(trex, visitsOf(trex)).mystery.ask).toBe(trex.mystery.ask);
  if (visitsOf(trex) > 1) expect(visitOf(trex, 1).mystery.ask === trex.mystery.ask).toBe(false);
  // vistos os 20, volta o que faz mais tempo
  const entries = FINDS.map((f, i) => ({ find: f.id, date: `2026-11-${String(i + 1).padStart(2, '0')}`, text: '' }));
  expect(pickFind(FINDS, entries, '2026-12-13')!.id).toBe(FINDS[0]!.id);
});

test('a lição da conta para antes do resultado', () => {
  expect(withoutAnswer('Depois, some oito. Dá vinte e quatro.', '24')).toBe('Depois, some oito. Dá quanto?');
  expect(withoutAnswer('Agora faça para cinco: cinco vezes quatro dá vinte.', '20')).toBe('Agora faça para cinco: cinco vezes quatro dá quanto?');
  expect(withoutAnswer('A multiplicação vem primeiro: quatro vezes quatro dá dezesseis.', '24')).toBe('A multiplicação vem primeiro: quatro vezes quatro dá dezesseis.');
  // vinte não é pedaço de vinte e quatro
  expect(withoutAnswer('Dá vinte e quatro.', '20')).toBe('Dá vinte e quatro.');
});

test('prêmio: de primeira paga tudo; consertou depois, metade do XP e sem gold', () => {
  const pays = payOf([{ ok: true }, { ok: false }, { ok: true }], 1, 6);
  expect(pays).toEqual([{ gold: 1, xp: 6 }, { gold: 0, xp: 3 }, { gold: 1, xp: 6 }]);
  // um dia perfeito paga igual à prova de antes
  const perfect = payOf(Array.from({ length: 8 }, () => ({ ok: true })), 1, 6);
  expect(perfect.reduce((a, p) => a + p.gold, 0)).toBe(8);
  expect(perfect.reduce((a, p) => a + p.xp, 0)).toBe(48);
});

test('a placa junta o lado e o texto sem maiúscula no meio, mas guarda nome próprio do achado (12/12/2026)', () => {
  const side = 'Eu traria, porque ';
  // com os achados de verdade: palavra que só começa frase (Ele, É, Isso, Eu) não conta como nome
  for (const f of FINDS) {
    const names = findNames(JSON.stringify(f));
    for (const w of ['Ele', 'É', 'Isso', 'Eu', 'Aprendi', 'Ela']) expect(joinPlaque(side, w + ' legal', names)).toBe(side + w.toLowerCase() + ' legal');
  }
  const jup = findNames(JSON.stringify(FINDS.find((f) => f.id === 'jupiter')));
  expect(joinPlaque(side, 'Júpiter é grande', jup)).toBe(side + 'Júpiter é grande');
  const trex = findNames(JSON.stringify(FINDS.find((f) => f.id === 'trex')));
  expect(joinPlaque(side, 'T. rex era forte', trex)).toBe(side + 'T. rex era forte');
  expect(joinPlaque(side, 'NASA mandou', '')).toBe(side + 'NASA mandou');
  expect(joinPlaque('', '  Aprendi muito ', '')).toBe('Aprendi muito');
  expect(joinPlaque(side, '', '')).toBe('Eu traria, porque');
});


test('ordem: data na placa só na linha do tempo de datas; o que não é data foi ensinado ou é história (16/12/2026)', () => {
  const ordem = (items: string[]): FindAsk => ({ k: 'ordem', skill: 'mun_historia', d: 2, ask: 'x', items: items.map((when, i) => ({ text: String(i), art: 'a', when })), spans: [], why: '' });
  expect(datesShown(ordem(['há uns 2 mil anos', 'em 1500', 'hoje']))).toBe(true);
  expect(datesShown(ordem(['por volta de 1305', 'em 1705', 'em 1986']))).toBe(true);
  expect(datesShown(ordem(['há 150 milhões de anos', 'milhões de anos depois', 'até hoje']))).toBe(false);
  expect(datesShown(ordem(['o 3º planeta', 'o 4º planeta', 'o 5º planeta']))).toBe(false);
  expect(datesShown(ordem(['no começo', 'depois', 'no fim']))).toBe(false);
  // quando a data fica escondida, a ordem não pode depender de lembrar um número que o dia não contou
  for (const f of FINDS) for (let n = 0; n < visitsOf(f); n++) {
    const d = visitOf(f, n);
    d.beats.forEach((b, i) => {
      if (!Array.isArray(b.ask)) return;
      const dia = JSON.stringify([d.mystery, d.beats.slice(0, i)]).replace(/(\d)\.(\d)/g, '$1$2');
      for (const a of b.ask) if (a.k === 'ordem' && !datesShown(a)) for (const it of a.items)
        for (const x of it.when.replace(/(\d)\.(\d)/g, '$1$2').match(/\d+/g) ?? []) if (!/º/.test(it.when)) expect(`${f.id}#${n} ${it.text}: ${dia.includes(x)}`).toBe(`${f.id}#${n} ${it.text}: true`);
    });
  }
});

run();
