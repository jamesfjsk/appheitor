// ========================================
// Túnel: matemática e lógica por molde. Cada molde sorteia os números e monta os erros típicos
// (parar na metade, trocar a conta, somar em vez de multiplicar), com a explicação de cada um.
// Nada de conta solta de uma etapa: sempre tem um passo para pensar. Módulo puro.
// ========================================

import type { TunnelDifficulty, TunnelSeed, TunnelSubject } from '../../data/tunnel/types';

export type Rng = () => number;
const int = (r: Rng, a: number, b: number): number => a + Math.floor(r() * (b - a + 1));
const pick = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
const reais = (n: number): string => `R$ ${n}`;
const dec = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',');

export interface Mold {
  rule: string;
  subject: TunnelSubject;
  d: TunnelDifficulty;
  make: (r: Rng) => Omit<TunnelSeed, 'rule' | 'subject' | 'd'>;
}

/** Só erros diferentes da certa e entre si. Vizinho sem frase não entra: não ensina. */
function num(right: number, wrong: Array<[number, string]>, fmt: (n: number) => string = String): Pick<TunnelSeed, 'right' | 'wrong'> {
  const seen = new Set([right]);
  const out: Array<[string, string]> = [];
  for (const [n, why] of wrong) {
    if (seen.has(n) || n < 0 || out.length === 3) continue;
    seen.add(n);
    out.push([fmt(n), why]);
  }
  if (out.length < 3) throw new Error(`faltam erros distintos para ${fmt(right)}`);
  return { right: fmt(right), wrong: out };
}

/** As três primeiras opções que não repetem a certa nem umas às outras. */
function wrongs(right: number, choices: Array<[number, string]>): Array<[number, string]> {
  const seen = new Set<number>([right]);
  const out: Array<[number, string]> = [];
  for (const [n, why] of choices) {
    if (!why || n < 0 || seen.has(n)) continue;
    seen.add(n);
    out.push([n, why]);
    if (out.length === 3) return out;
  }
  throw new Error(`faltam erros para ${right}`);
}

const THINGS = ['pedras', 'tochas', 'moedas', 'cordas', 'balas'] as const;
const NAMES = ['Bia', 'Léo', 'Rui', 'Nina', 'Caio', 'Duda', 'Teo', 'Lia'] as const;
const names = (r: Rng, n: number): string[] => {
  const bag = [...NAMES] as string[];
  return Array.from({ length: n }, () => bag.splice(Math.floor(r() * bag.length), 1)[0] as string);
};

/** Primeira opção que não repete a certa nem as já escolhidas. */
function other(right: number, taken: number[], choices: Array<[number, string]>): [number, string] {
  const ban = new Set<number>([right, ...taken]);
  const hit = choices.find(([n, why]) => why && n >= 0 && !ban.has(n));
  if (!hit) throw new Error(`distrator repetido perto de ${right}`);
  return hit;
}

/** Erro sem motivo próprio quebra o molde: a pedra vizinha com "Quase!" não ensina. */
const teach = (make: Mold['make']): Mold['make'] => (r) => {
  const q = make(r);
  return {
    ...q,
    wrong: q.wrong.map(([text, trap]): [string, string] => {
      if (!trap) throw new Error(`armadilha vazia: ${q.prompt} / ${text}`);
      return [text, trap];
    }),
  };
};
const M = (rule: string, d: TunnelDifficulty, make: Mold['make']): Mold => ({ rule, subject: 'matematica', d, make: teach(make) });
const L = (rule: string, d: TunnelDifficulty, make: Mold['make']): Mold => ({ rule, subject: 'logica', d, make: teach(make) });

const MATH: Mold[] = [
  M('número que falta', 1, (r) => {
    const a = int(r, 3, 9), b = int(r, 4, 9), c = int(r, 2, 9), t = a * b + c;
    return {
      prompt: `? × ${a} + ${c} = ${t}`,
      ...num(b, [[a * b, `${a * b} é o resultado de ? × ${a}. Falta descobrir quantas vezes o ${a} cabe nele.`], [b + 1, `${b + 1} × ${a} = ${(b + 1) * a}, e mais ${c} dá ${(b + 1) * a + c}. Passou.`], [b - 1, `${b - 1} × ${a} = ${(b - 1) * a}, e mais ${c} dá ${(b - 1) * a + c}. Faltou.`]]),
      viz: { k: 'grid', thing: 'gema', rows: b, cols: a, extra: c, leave: true, steps: [`${t} − ${c} = ${a * b}`, `${a * b} ÷ ${a} = ${b}`] }, why: `Tire o ${c}: ${t} − ${c} = ${a * b}. E ${b} × ${a} = ${a * b}.`,
    };
  }),
  M('duas contas', 1, (r) => {
    const a = int(r, 3, 8), b = int(r, 3, 9), c = int(r, 4, 9), answer = a * b + c;
    const third = other(answer, [a * b, a * (b + c)], [
      [a + b + c, `Você somou os três: ${a} + ${b} + ${c} = ${a + b + c}. O ${a} multiplica o ${b}.`],
      [a * b * c, `Você multiplicou os três. Primeiro é ${a} × ${b}.`],
    ]);
    return { prompt: `${a} × ${b} + ${c}`, ...num(answer, [[a * b, `Faltou somar o ${c} no fim.`], [a * (b + c), `Você somou antes. Primeiro vem a multiplicação.`], third]), viz: { k: 'grid', thing: 'gema', rows: a, cols: b, extra: c, steps: [`${a} × ${b} = ${a * b}`, `${a * b} + ${c} = ${a * b + c}`] }, why: `Primeiro ${a} × ${b} = ${a * b}, depois + ${c} = ${a * b + c}.` };
  }),
  M('a vezes vem primeiro', 2, (r) => {
    const a = int(r, 2, 9), b = int(r, 3, 8), c = int(r, 3, 8), answer = a + b * c;
    const third = other(answer, [(a + b) * c, b * c], [
      [a + b + c, `Você somou os três: ${a} + ${b} + ${c} = ${a + b + c}. O ${b} multiplica o ${c}.`],
      [a * b * c, `Você multiplicou os três. O ${a} é somado no fim.`],
    ]);
    return { prompt: `${a} + ${b} × ${c}`, ...num(answer, [[(a + b) * c, `Você somou primeiro. A multiplicação vem antes: ${b} × ${c}.`], [b * c, `Faltou somar o ${a} do começo.`], third]), viz: { k: 'grid', thing: 'gema', rows: b, cols: c, extra: a, steps: [`${b} × ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`] }, why: `Primeiro ${b} × ${c} = ${b * c}, depois + ${a} = ${a + b * c}.` };
  }),
  M('troco', 1, (r) => {
    const p = int(r, 3, 6), q = int(r, 2, 4), nota = p * q < 18 ? 20 : 50, t = p * q, troco = nota - t;
    const item = pick(r, ['pães de queijo', 'sucos', 'gibis', 'sorvetes']);
    const erros = wrongs(troco, [
      [t, 'Esse é o total da compra. Falta tirar da nota.'],
      [nota - p, `Você tirou só um. São ${q}.`],
      [troco + 10, 'Você pôs 10 reais a mais no troco.'],
      [troco - 1, 'Faltou 1 real no troco.'],
      [p, 'Esse é o preço de um só.'],
      [q, 'Isso é quantos você comprou, não o troco.'],
      [nota, 'Essa é a nota inteira. Falta tirar a compra.'],
    ]);
    return { prompt: `${q} ${item} de ${reais(p)} cada. Pagou com ${reais(nota)}. Troco?`, ...num(troco, erros, reais), viz: { k: 'bar', parts: [...Array.from({ length: q }, () => ({ label: String(p), size: p, tone: 'out' as const })), { label: String(troco), size: troco, tone: 'win' as const }], steps: [`${q} × ${p} = ${t}`, `${nota} − ${t} = ${troco}`] }, why: `${q} × ${p} = ${t}. ${nota} − ${t} = ${troco}.` };
  }),
  M('metade e dobro', 1, (r) => {
    const x = int(r, 12, 45), th = pick(r, THINGS);
    return { prompt: `Dei metade das minhas ${th} e fiquei com ${x}. Quantas eu tinha?`, ...num(x * 2, [[Math.round(x / 2), 'Você dividiu de novo. Se sobrou a metade, antes tinha o dobro.'], [x, 'Isso foi o que sobrou. Antes tinha o dobro.'], [x * 2 + 10, 'Você somou 10 a mais.']]), viz: { k: 'bar', parts: [{ label: String(x), size: 1, tone: 'base' }, { label: String(x), size: 1, tone: 'base' }], steps: [`metade = ${x}`, `${x} + ${x} = ${2 * x}`] }, why: `Sobrou a metade, então antes tinha o dobro: 2 × ${x} = ${x * 2}.` };
  }),
  M('dividir com sobra', 2, (r) => {
    const c = pick(r, [4, 5, 6, 8]), q = int(r, 4, 8), s = int(r, 1, c - 1), n = c * q + s, answer = q + 1;
    const sobra = other(answer, [q], [
      [s, 'Isso é o que sobra, não o número de caixas.'],
      [n, 'Esse é o número de tochas, não de caixas.'],
    ]);
    const extra = other(answer, [q, sobra[0]], [
      [q + 2, 'Uma caixa a mais do que precisa.'],
      [n, 'Esse é o número de tochas, não de caixas.'],
      [q + 3, 'Duas caixas a mais do que precisa.'],
    ]);
    return { prompt: `${n} tochas em caixas de ${c}. Quantas caixas para guardar todas?`, ...num(answer, [[q, `${q} caixas guardam ${c * q}. ${s === 1 ? 'Sobra 1 tocha' : `Sobram ${s} tochas`} para fora.`], sobra, extra]), viz: { k: 'crates', full: q, per: c, rest: s, steps: [`${q} × ${c} = ${q * c}`, `${s === 1 ? 'sobra 1' : `sobram ${s}`}: mais uma caixa`] }, why: `${c} × ${q} = ${c * q} e ${s === 1 ? 'sobra 1' : `sobram ${s}`}: precisa de mais uma caixa.` };
  }),
  M('fração de uma quantidade', 2, (r) => {
    const [a, b] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [3, 8]] as const), k = int(r, 3, 8), n = b * k, th = pick(r, ['pedras', 'tochas', 'moedas']), answer = a * k;
    const rest = other(answer, [k], [
      [n - a * k, `Isso é o que sobra. Pediram ${a}/${b}.`],
      [n, `Esse é o total de ${th}. Pediram ${a}/${b}.`],
    ]);
    const cut = other(answer, [k, rest[0]], [
      [n - b, `Fração não é tirar. Divida em ${b} partes.`],
      [n, `Esse é o total de ${th}. Pediram ${a}/${b}.`],
      [answer + 1, `Você contou uma a mais. São ${a} partes de ${k}.`],
    ]);
    return { prompt: `Quanto é ${a}/${b} de ${n} ${th}?`, ...num(answer, [[k, `Isso é só 1/${b}. Faltou pegar ${a} partes.`], rest, cut]), viz: { k: 'grid', thing: th === 'pedras' ? 'pedra' : th === 'tochas' ? 'tocha' : 'moeda', rows: b, cols: k, mark: a, steps: [`${n} ÷ ${b} = ${k}`, `${a} × ${k} = ${a * k}`] }, why: `${n} ÷ ${b} = ${k}. Pegue ${a} partes: ${a} × ${k} = ${a * k}.` };
  }),
  M('que horas termina', 2, (r) => {
    const h = int(r, 13, 18), m = pick(r, [35, 40, 45, 50]), d = pick(r, [30, 35, 40, 45]), tot = m + d;
    const rest = tot - 60;
    const f = (hh: number, mm: number): string => {
      if (mm < 0 || mm > 59 || hh < 0 || hh > 23) throw new Error(`hora impossível: ${hh}h${mm}`);
      return `${hh}h${String(mm).padStart(2, '0')}`;
    };
    const end = f(h + 1, rest);
    return {
      prompt: `O treino começa às ${f(h, m)} e dura ${d} minutos. Termina às…`,
      right: end,
      wrong: [
        [f(h, rest), 'Os minutos passaram de 60, então a hora sobe uma.'],
        [f(h, m), `Esse é o começo. Falta somar os ${d} minutos.`],
        [f(h + 1, (rest + 10) % 60), 'Passou 10 minutos do horário certo.'],
      ],
      viz: { k: 'jumps', stops: [f(h, m), f(h + 1, 0), end], jumps: [`+${60 - m} min`, `+${rest} min`], steps: [`${60 - m} + ${rest} = ${d} min`] },
      why: `${m} + ${d} = ${tot} minutos: 1 hora e mais ${rest}. Termina às ${end}.`,
    };
  }),
  M('cerca e área', 3, (r) => {
    const a = int(r, 5, 12), b = int(r, 3, a - 1), volta = 2 * (a + b), chao = a * b;
    return r() < 0.5
      ? { prompt: `Um campo tem ${a} m por ${b} m. Quantos metros de cerca em volta?`, ...num(volta, [other(volta, [a + b, 2 * a + b], [[chao, 'Isso é a área, o chão de dentro. A cerca dá a volta.'], [a, 'Isso é só um lado. A cerca dá a volta inteira.']]), [a + b, 'Isso é só meia volta. São quatro lados.'], [2 * a + b, 'Faltou um lado.']]), viz: { k: 'rect', w: a, h: b, mode: 'volta', steps: [`${a} + ${b} + ${a} + ${b} = ${volta}`] }, why: `A volta tem quatro lados: ${a} + ${b} + ${a} + ${b} = ${volta}.` }
      : { prompt: `Um quarto tem ${a} m por ${b} m. Quantos pisos de 1 m² cobrem o chão?`, ...num(chao, [other(chao, [a + b, chao - a], [[volta, 'Isso é a volta do quarto. O piso cobre o chão.'], [a, `Isso é só uma fileira. São ${b} fileiras.`]]), [a + b, `O chão são ${b} fileiras de ${a}: é de vezes.`], [chao - a, 'Faltou uma fileira.']]), viz: { k: 'rect', w: a, h: b, mode: 'chao', steps: [`${a} × ${b} = ${chao}`] }, why: `São ${b} fileiras de ${a} pisos: ${a} × ${b} = ${chao}.` };
  }),
  M('qual fração é maior', 3, (r) => {
    const n = int(r, 1, 4), g = int(r, 1, 2), ds = [n + g, n + g + 1, n + g + 3, n + g + 5];
    const f = (d: number): string => `${n}/${d}`;
    return { prompt: `Qual fração é a maior? Todas têm ${n} em cima.`, right: f(ds[0] as number), wrong: ds.slice(1).map((d) => [f(d), `Dividir em ${d} deixa cada pedaço menor do que dividir em ${ds[0]}.`] as [string, string]), viz: { k: 'fractions', bars: ds.map((d, i) => ({ n, d: d as number, win: i === 0 })), steps: [f(ds[0] as number)] }, why: `Com o mesmo número em cima, dividir em menos pedaços dá pedaços maiores: ${f(ds[0] as number)}.` };
  }),
  M('fração igual', 3, (r) => {
    const [a, b] = pick(r, [[1, 2], [1, 3], [2, 3], [3, 4], [2, 5]] as const), k = int(r, 2, 5);
    return { prompt: `Qual fração vale o mesmo que ${a}/${b}?`, right: `${a * k}/${b * k}`, wrong: [[`${a + k}/${b + k}`, 'Somar nos dois muda o valor. É preciso multiplicar os dois.'], [`${a * k}/${b}`, 'Você multiplicou só o de cima. Tem que ser os dois.'], [`${a}/${b * k}`, 'Você multiplicou só o de baixo. Tem que ser os dois.']], viz: { k: 'fractions', bars: [{ n: a, d: b }, { n: a * k, d: b * k, win: true }], steps: [`${a} × ${k} = ${a * k}`, `${b} × ${k} = ${b * k}`] }, why: `Multiplique os dois por ${k}: ${a * k}/${b * k}.` };
  }),
  M('quanto custa cada', 3, (r) => {
    const u = int(r, 3, 9), a = int(r, 2, 4), b = a + int(r, 2, 4), answer = b * u;
    const erros = wrongs(answer, [
      [a * u + (b - a), `Não é somar ${b - a}. Cada picareta gasta ${u}.`],
      [a * u * 2, `Você dobrou. De ${a} para ${b} não é o dobro.`],
      [(a + 1) * u, `Isso é para ${a + 1} picaretas.`],
      [(b + 1) * u, `Isso é para ${b + 1} picaretas, uma a mais.`],
      [a * u, `Isso é só das ${a} primeiras. Faltam as outras ${b - a}.`],
      [u, `Isso é o ferro de uma só. São ${b}.`],
    ]);
    return { prompt: `${a} picaretas gastam ${a * u} ferros. ${b} picaretas gastam…`, ...num(answer, erros), viz: { k: 'grid', thing: 'pedra', rows: b, cols: u, first: a, steps: [`${a * u} ÷ ${a} = ${u} em cada`, `${b} × ${u} = ${b * u}`] }, why: `Cada uma gasta ${a * u} ÷ ${a} = ${u}. Então ${b} × ${u} = ${b * u}.` };
  }),
  M('números com vírgula', 4, (r) => {
    const i = int(r, 0, 3), a = int(r, 5, 9), b = int(r, 11, 49), c = int(r, 1, 4);
    return { prompt: 'Qual número é o maior?', right: `${i},${a}`, wrong: [[`${i},${b}`, `${b} parece maior que ${a}, mas compare ${a}0 com ${b}: ${i},${a} ganha.`], [`${i},${c}`, `Depois da vírgula, ${a} é maior que ${c}.`], [`${i},0${a}`, 'O zero depois da vírgula faz ele ficar bem pequeno.']], viz: { k: 'pillars', items: [{ label: `${i},${a}`, v: a * 10, win: true }, { label: `${i},${b}`, v: b }, { label: `${i},${c}`, v: c * 10 }, { label: `${i},0${a}`, v: a }], steps: [`${i},${a} = ${i},${a}0`] }, why: `${i},${a} é o mesmo que ${i},${a}0, e ${a}0 é maior que ${b}.` };
  }),
  M('somar com vírgula', 4, (r) => {
    const a = int(r, 1, 6) + 0.5, b = int(r, 1, 5) + pick(r, [0.25, 0.75]), s = a + b;
    return { prompt: `${dec(a)} + ${dec(b)}`, right: dec(s), wrong: [[dec(Math.floor(a) + Math.floor(b) + (5 + Math.round((b % 1) * 100)) / 100), `Você juntou o 5 como se fosse centavo. ${dec(a)} é ${dec(a)}0.`], [dec(s - 1), 'Faltou um inteiro na soma.'], [dec(s + 1), 'Contou um inteiro a mais.']], viz: { k: 'stack', a: `${dec(a)}0`, b: dec(b), sum: s.toFixed(2).replace('.', ','), steps: [`${dec(a)} = ${dec(a)}0`, `${dec(a)}0 + ${dec(b)} = ${s.toFixed(2).replace('.', ',')}`] }, why: `Coloque vírgula embaixo de vírgula: ${dec(a)}0 + ${dec(b)} = ${dec(s)}.` };
  }),
  M('porcentagem', 4, (r) => {
    const [p, q] = pick(r, [[50, 2], [25, 4], [10, 10], [20, 5]] as const), n = q * int(r, 4, 12), part = n / q;
    const erros = wrongs(part, [
      [n - part, `Isso é o que sobra tirando ${p}%.`],
      [n, `Esse é o total, ${n}. Pediram só ${p}%.`],
      [p, `${p}% não é ${p} pontos. É uma parte de ${n}.`],
      [part * 2, 'Isso é o dobro do pedido.'],
      [part + q, `Não é somar ${q}. É dividir ${n} por ${q}.`],
    ]);
    return { prompt: `${p}% de ${n} pontos são…`, ...num(part, erros), viz: { k: 'bar', parts: Array.from({ length: q }, (_, i) => ({ label: String(part), size: 1, tone: i === 0 ? ('win' as const) : ('base' as const) })), steps: [`100% = ${n}`, `${p}%: ${n} ÷ ${q} = ${part}`] }, why: `${p}% é dividir por ${q}: ${n} ÷ ${q} = ${part}.` };
  }),
  M('desconto', 5, (r) => {
    const [p, q] = pick(r, [[10, 10], [20, 5], [25, 4]] as const), n = q * 2 * int(r, 3, 9), d = n / q, pay = n - d;
    const cash = other(pay, [d, n + d], [
      [n - p, `${p}% não é ${reais(p)}. É uma parte do preço.`],
      [n, 'Esse é o preço sem desconto. Falta tirar a parte.'],
    ]);
    return { prompt: `Uma bola de ${reais(n)} está com ${p}% de desconto. Quanto você paga?`, ...num(pay, [[d, 'Esse é o desconto. Falta tirar do preço.'], [n + d, 'Desconto diminui o preço, não aumenta.'], cash], reais), viz: { k: 'bar', parts: Array.from({ length: q }, (_, i) => ({ label: String(d), size: 1, tone: i === q - 1 ? ('out' as const) : ('win' as const) })), steps: [`${p}%: ${n} ÷ ${q} = ${d}`, `${n} − ${d} = ${pay}`] }, why: `${p}% de ${n} é ${d}. ${n} − ${d} = ${pay}.` };
  }),
  M('média', 5, (r) => {
    const m = int(r, 6, 12), x = int(r, 1, 3), y = int(r, 1, 3), v = [m - x, m + x + y, m - y];
    return { prompt: `Pontos em três jogos: ${v[0]}, ${v[1]} e ${v[2]}. Qual a média por jogo?`, ...num(m, [[3 * m, 'Essa é a soma. A média divide pelos três jogos.'], [v[1] as number, 'Esse é o maior, não a média.'], [m + 1, 'Passou um ponto da média.']]), viz: { k: 'pillars', items: v.map((x) => ({ label: String(x), v: x })), level: m, steps: [`${v[0]} + ${v[1]} + ${v[2]} = ${3 * m}`, `${3 * m} ÷ 3 = ${m}`] }, why: `Some tudo: ${3 * m}. Divida por 3 jogos: ${m}.` };
  }),
];

const seq = (list: number[]): string => `${list.join(', ')}, ?`;
const LOGIC: Mold[] = [
  L('sequência que pula', 1, (r) => {
    const a = int(r, 2, 20), k = int(r, 3, 9), s = [0, 1, 2, 3].map((i) => a + i * k), n = a + 4 * k;
    return { prompt: seq(s), ...num(n, [[n - 1, `O pulo é sempre de ${k}. Conte de novo a partir de ${s[3]}.`], [(s[3] as number) + 1, `Não é de um em um: o pulo é de ${k}.`], [n + k, 'Você pulou duas vezes.']]), viz: { k: 'jumps', stops: [...s, n].map(String), jumps: s.map(() => `+${k}`), steps: [`${s[3]} + ${k} = ${n}`] }, why: `Sempre soma ${k}: ${s[3]} + ${k} = ${n}.` };
  }),
  L('sequência que dobra', 2, (r) => {
    const a = int(r, 2, 9), s = [a, a * 2, a * 4, a * 8], n = a * 16;
    return { prompt: seq(s), ...num(n, [[a * 12, `Você somou ${a * 4} de novo. O pulo também cresce: é o dobro.`], [a * 8 + a, `Não é somar ${a}. Cada um é o dobro do anterior.`], [a * 24, 'Passou: é o dobro, não o triplo.']]), viz: { k: 'jumps', stops: [...s, n].map(String), jumps: s.map(() => '×2'), steps: [`${a * 8} × 2 = ${n}`] }, why: `Cada número é o dobro: ${a * 8} × 2 = ${n}.` };
  }),
  L('sequência que desce', 2, (r) => {
    const k = int(r, 4, 9), a = 5 * k + int(r, 12, 30), s = [0, 1, 2, 3].map((i) => a - i * k), n = a - 4 * k;
    return { prompt: seq(s), ...num(n, [[(s[3] as number) + k, 'A sequência está descendo, não subindo.'], [n + 1, `É um a mais. A sequência desce de ${k} em ${k}.`], [n - k, 'Você desceu duas vezes.']]), viz: { k: 'jumps', stops: [...s, n].map(String), jumps: s.map(() => `−${k}`), steps: [`${s[3]} − ${k} = ${n}`] }, why: `Sempre tira ${k}: ${s[3]} − ${k} = ${n}.` };
  }),
  L('sequência com dois pulos', 3, (r) => {
    const a = int(r, 1, 9), p = int(r, 2, 4), q = p + int(r, 2, 4), s = [a, a + p, a + p + q, a + 2 * p + q, a + 2 * p + 2 * q], n = a + 3 * p + 2 * q;
    return { prompt: seq(s), ...num(n, [[(s[4] as number) + q, `Agora é a vez do pulo de ${p}, não do de ${q}.`], [(s[4] as number) + p + q, 'Você deu os dois pulos juntos.'], [n + 1, `É um a mais. Agora o pulo é de ${p}.`]]), viz: { k: 'jumps', stops: [...s, n].map(String), jumps: s.map((_, i) => `+${i % 2 ? q : p}`), steps: [`${s[4]} + ${p} = ${n}`] }, why: `Os pulos se revezam: +${p}, +${q}. Agora é +${p}: ${n}.` };
  }),
  L('sequência em que o pulo cresce', 4, (r) => {
    const a = int(r, 1, 6), s = [a, a + 1, a + 3, a + 6, a + 10], n = a + 15;
    return { prompt: seq(s), ...num(n, [[a + 14, 'O último pulo foi 4. O próximo é 5, não 4.'], [a + 13, 'Você repetiu o pulo de 3. O próximo é 5.'], [a + 16, 'O próximo pulo é 5, não 6.']]), viz: { k: 'jumps', stops: [...s, n].map(String), jumps: s.map((_, i) => `+${i + 1}`), steps: [`${a + 10} + 5 = ${n}`] }, why: `Os pulos crescem: +1, +2, +3, +4, agora +5 = ${n}.` };
  }),
  L('o intruso', 2, (r) => {
    const k = int(r, 3, 9), m = [2, 3, 4, 5, 6, 7, 8, 9].sort(() => r() - 0.5).slice(0, 3).map((x) => x * k), bad = (m[0] as number) + pick(r, [1, 2]);
    return { prompt: `Três destes estão na tabuada do ${k}. Quem é o intruso?`, right: String(bad), wrong: m.map((x) => [String(x), `${x} é ${x / k} × ${k}. Está na tabuada.`] as [string, string]), viz: { k: 'pairs', rows: [...m, bad].sort((x, y) => x - y).map((x): [string, string] => [String(x), x % k ? `${Math.floor(x / k)} × ${k} + ${x % k}` : `${x / k} × ${k}`]), hit: [...m, bad].sort((x, y) => x - y).indexOf(bad), steps: [] }, why: `${bad} não é resultado de nenhum número × ${k}.` };
  }),
  L('pôr em ordem', 1, (r) => {
    const [a, b, c] = names(r, 3), hi = r() < 0.5;
    return { prompt: `${a} é maior que ${b}. ${b} é maior que ${c}. Quem é o ${hi ? 'maior' : 'menor'} dos três?`, right: (hi ? a : c) as string, wrong: [[b as string, `${b} fica no meio: é menor que ${a} e maior que ${c}.`], [(hi ? c : a) as string, hi ? `${c} é menor que ${b}. É o contrário.` : `${a} é maior que ${b}. É o contrário.`]], viz: { k: 'pillars', items: [{ label: a as string, v: 3, win: hi }, { label: b as string, v: 2 }, { label: c as string, v: 1, win: !hi }], steps: [] }, why: `Em fila, do maior para o menor: ${a}, ${b}, ${c}.` };
  }),
  L('fila de quatro', 4, (r) => {
    const [a, b, c, d] = names(r, 4);
    return { prompt: `Na fila, ${b} está logo atrás de ${a}. ${c} está na frente de ${a}. ${d} fecha a fila. Quem está em segundo?`, right: a as string, wrong: [[c as string, `${c} está na frente de ${a}: é o primeiro.`], [b as string, `${b} vem logo atrás de ${a}: é o terceiro.`], [d as string, `A frase diz que ${d} fecha a fila: fica em quarto.`]], viz: { k: 'queue', names: [c, a, b, d] as string[], win: 1, steps: [] }, why: `A fila é ${c}, ${a}, ${b}, ${d}.` };
  }),
  L('balança', 3, (r) => {
    const x = int(r, 3, 9), y = int(r, 2, 8);
    const both = 2 * x, total = 2 * x + y;
    const third = other(x, [both, total], [
      [x + y, `Primeiro tire o 🔶, que vale ${y}.`],
      [4 * x, 'Isso é o dobro das duas gemas juntas.'],
    ]);
    return { prompt: `🔷 + 🔷 + 🔶 = ${total}. Se 🔶 = ${y}, quanto vale 🔷?`, ...num(x, [[both, 'Isso são os dois 🔷 juntos. Divida por 2.'], [total, 'Esse é o total da conta.'], third]), viz: { k: 'balance', x, y, steps: [`${total} − ${y} = ${both}`, `${both} ÷ 2 = ${x}`] }, why: `Tire ${y}: sobra ${both} para dois 🔷. Cada um vale ${x}.` };
  }),
  L('dias da semana', 2, (r) => {
    const D = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], h = int(r, 0, 6), k = int(r, 8, 12), at = (n: number): string => D[(h + n + 14) % 7] as string;
    return { prompt: `Hoje é ${D[h]}. Que dia será daqui a ${k} dias?`, right: at(k), wrong: [[at(k - 1), 'Faltou um dia. Comece a contar amanhã.'], [at(k + 1), 'Passou um dia. Comece a contar amanhã.'], [at(-(k % 7)) === at(k) || at(-(k % 7)) === at(k - 1) || at(-(k % 7)) === at(k + 1) ? at(k + 2) : at(-(k % 7)), 'Conte para a frente, um dia de cada vez.']], viz: { k: 'jumps', stops: Array.from({ length: k - 5 }, (_, i) => at(i ? 6 + i : 0).slice(0, 3)), jumps: Array.from({ length: k - 6 }, (_, i) => (i ? '+1' : '+7')), steps: [k === 8 ? '7 + 1 = 8 dias' : `7 + ${k - 7} = ${k} dias`] }, why: `7 dias depois é ${D[h]} de novo. Faltam ${k - 7}: ${at(k)}.` };
  }),
  L('se… então', 3, (r) => {
    const n = pick(r, ['Zig', 'Tuco', 'Pipo', 'Bolota']);
    const [bicho, cor, outra] = pick(r, [['morcego', 'roxo', 'verde'], ['golem', 'cinza', 'azul'], ['sapo', 'verde', 'vermelho']] as const);
    return { prompt: `Aqui, todo ${bicho} é ${cor}. ${n} é ${outra}. Então…`, right: `${n} não é ${bicho}`, wrong: [[`${n} é ${bicho}`, `Se fosse ${bicho}, seria ${cor}. E ${n} é ${outra}.`], [`Todo bicho ${cor} é ${bicho}`, `A regra não diz isso. Pode haver outro bicho ${cor}.`]], viz: { k: 'pairs', rows: [[`todo ${bicho}`, cor], [n, outra]], hit: 1, steps: [`${outra} ≠ ${cor}`] }, why: `Se fosse ${bicho}, seria ${cor}. Como é ${outra}, não é.` };
  }),
  L('verdade ou mentira', 5, (r) => {
    const [a, b, c] = names(r, 3);
    return { prompt: `Só um pegou o bolo. ${a}: "Foi ${b}." ${b}: "Não fui eu." ${c}: "Não fui eu." Só um falou a verdade. Quem pegou?`, right: c as string, wrong: [[b as string, `Se fosse ${b}, ${a} e ${c} falariam a verdade: seriam dois.`], [a as string, `Se fosse ${a}, ${b} e ${c} falariam a verdade: seriam dois.`]], viz: { k: 'truth', heads: [a, b, c] as string[], rows: [{ label: a as string, marks: [false, true, true] }, { label: b as string, marks: [true, false, true] }, { label: c as string, marks: [false, true, false], win: true }], steps: [] }, why: `Se foi ${c}, só ${b} falou a verdade. É o único jeito.` };
  }),
];

export const TUNNEL_MOLDS: Mold[] = [...MATH, ...LOGIC];
