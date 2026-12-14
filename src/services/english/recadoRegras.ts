// Regras do Recado escrito pela IA (fábrica em scripts/recado/fabrica.mts). Sem IA e sem banco: o que a regra
// consegue conferir, ela confere aqui, antes de gastar com os leitores. Veio do protótipo de 12/12/2026
// (design/recado-2026-12/v2/gerador.cjs), que passou no teste lado a lado das IAs.

/** x, y, largura e altura, em 800 avos do quadro. */
export type Zone = [number, number, number, number];

export interface Objeto {
  en: string;
  pt: string;
  /** Quantos estão desenhados (só nas coisas contáveis). */
  conta?: number;
  o_que: string;
  onde: string;
  /** O que está acontecendo com ela no desenho ("is cooking / is boiling"). Sem isso, ela só está ali. */
  acao?: string;
  contavel: boolean;
  zone: Zone;
  /** Como o pintor mostra "um só" quando falta o plural: a parte da zona, ou a arte inteira com um só. */
  um?: 'arte' | Zone;
}

export interface Lugar {
  /** O lugar, em inglês, para a IA ("a cozy village kitchen"). */
  lugar: string;
  objetos: Record<string, Objeto>;
}

export type Tipo = 'bilhete' | 'conversa';

export interface Pedido {
  unit: string;
  level: 1 | 2 | 3;
  tipo: Tipo;
  para: string;
  motivo: string;
}

export interface IdeiaEscrita {
  obj: string;
  pt: string;
  keys: string[];
  chunk: string;
  decoys?: string[];
  tipo?: 'assunto' | 'livre';
  /** O que a voz do selo diz (ouvir()). */
  ouvir?: string;
}

export interface Escrito {
  to: string;
  ask: string;
  voz: string;
  brief: string;
  say: string[];
  ideas: IdeiaEscrita[];
}

export interface Historico {
  frases: Set<string>;
  pecas: Set<string>;
  trios: Set<string>;
}

// ---------- palavras ----------
const limpa = (w: string): string => w.toLowerCase().replace(/[.,!?;:"’']/g, '');
export const tok = (s: string): string[] => s.split(/\s+/).map(limpa).filter(Boolean);
const temPalavra = (s: string, w: string): boolean => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`, 'i').test(s);

const NUMS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
for (let n = 1; n <= 99; n++) NUMS[String(n)] = n;
const NUM_RE = 'two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[2-9]|[1-9][0-9]';
const PARADA = new Set(['of', 'the', 'my', 'our', 'your', 'and', 'all', 'these', 'those', 'some', 'in', 'on', 'for', 'to', 'with']);
/** Quem vem entre o can e a ação na pergunta ("Can I eat"). */
const QUEM = new Set(['i', 'you', 'we', 'they', 'he', 'she', 'it']);
/** Palavra que não é ação: depois do can ela não leva to nem -s. */
const NAO_ACAO = new Set([...PARADA, 'a', 'an', 'not', 'be', 'please', 'also', 'really', 'still', 'too']);
/** Palavras que não servem de chave: a chave precisa acender com o inglês certo dito de outro jeito. */
const SEM_CHAVE = new Set(['the', 'a', 'an', 'some', 'my', 'your', 'our', 'his', 'her', 'their', 'this', 'that']);
const BE = new Set(['am', 'is', 'are']);
const ART = new Set(['a', 'an']);
const CONTAINER = new Set(['jar', 'loaf', 'pot', 'board', 'basket', 'jug', 'glass', 'slice', 'piece', 'bowl', 'cup', 'plate']);
const DOBRA = new Set(['run', 'sit', 'get', 'swim', 'stop', 'put', 'cut', 'shop', 'hop', 'dig', 'pop', 'chop', 'nap', 'clap', 'drop', 'plan', 'skip', 'step', 'hug', 'wag', 'rub', 'tap', 'grab', 'jog', 'set', 'let', 'hit', 'win', 'beg', 'sip', 'spin', 'trot', 'pat', 'knit', 'plug', 'bat', 'mop', 'stir', 'drip', 'nod', 'bob', 'hum']);
const COM_E = new Set(['doze', 'snooze', 'make', 'bake', 'take', 'use', 'smile', 'come', 'give', 'move', 'dance', 'write', 'ride', 'shake', 'taste', 'serve', 'have', 'wake', 'slide', 'bite', 'hide', 'close', 'hope', 'love', 'live', 'share', 'prepare', 'wave', 'race', 'chase', 'smoke', 'dive', 'drive', 'shine', 'bounce', 'stare', 'snore', 'glide', 'sneeze', 'breathe', 'rise', 'arrive', 'skate', 'save', 'change', 'squeeze', 'tickle', 'sparkle', 'bubble', 'sizzle', 'wiggle', 'giggle', 'cuddle', 'nibble']);

/** Tira o -ing do verbo: running → run, baking → bake, lying → lie. */
export function semIng(w: string): string {
  const b = w.replace(/ing$/i, '');
  if (b.length >= 3 && b[b.length - 1] === b[b.length - 2] && DOBRA.has(b.slice(0, -1).toLowerCase())) return b.slice(0, -1);
  if (COM_E.has(`${b.toLowerCase()}e`)) return `${b}e`;
  if (/^(l|d|t)y$/i.test(b)) return `${b.slice(0, -1)}ie`;
  return b;
}
export const singular = (w: string): string => (/ies$/.test(w) ? w.replace(/ies$/, 'y') : /(ch|sh|x|ss|o)es$/.test(w) ? w.replace(/es$/, '') : /ss$/.test(w) ? w : w.replace(/s$/, ''));
const plural = (w: string): string => (/(ch|sh|x|s)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? w.replace(/y$/, 'ies') : `${w}s`);
const verboS = (w: string): string => (/(ch|sh|x|s|o)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? w.replace(/y$/, 'ies') : `${w}s`);
const formas = (w: string): Set<string> => new Set([`${w}s`, `${w}es`, w.replace(/y$/, 'ies'), `${w}ing`, w.replace(/e$/, 'ing'), `${w}${w[w.length - 1]}ing`]);
const mesmaRaiz = (a: string, b: string): boolean => a !== b && (formas(a).has(b) || formas(b).has(a));

/** As ações que o desenho mostra acontecendo ("cooking", "sleeping"). */
export function acoesDe(l: Lugar): Set<string> {
  return new Set(Object.values(l.objetos).flatMap((o) => (o.acao || '').split('/')).map((a) => a.trim().split(/\s+/).pop() ?? '').filter(Boolean));
}

// ---------- assuntos ----------
export interface Assunto {
  name: string;
  lesson: string;
  /** O erro típico, para o leitor julgar as peças erradas. */
  erros: string;
  /** Exemplo de peça, para quem escreve. */
  dica: string;
  usa: (s: string, acoes: Set<string>) => boolean;
}

export const ASSUNTOS: Record<string, Assunto> = {
  u3: {
    name: 'plural with -s',
    lesson: 'More than one: the noun takes -s and the number comes first (two dogs, three eggs).',
    erros: 'singular instead of plural after a number (three egg), -s on the adjective like in Portuguese (three whites cups), "is" with a plural (there is three eggs), number that does not match the noun (one eggs)',
    dica: 'number + (color/size word) + the thing, e.g. "three white cups", "four apples"',
    usa: (s) => new RegExp(`\\b(${NUM_RE})\\s+(\\w+\\s+){0,2}\\w+s\\b`, 'i').test(s),
  },
  u5: {
    name: 'want to / need to',
    lesson: 'After want/need, an ACTION takes "to" (I want to play); a THING does not (I want water).',
    erros: 'missing to before an action (want play), extra to before a thing (want to some milk), want/wants mix-up (I wants), -s on the verb after to (want to eats)',
    dica: 'want/need + what follows, e.g. "want to taste the honey", "need some milk"',
    usa: (s) => /\b(want|wants|need|needs)\b/i.test(s),
  },
  u6: {
    name: "can / can't",
    lesson: "can / can't + the ACTION, with no \"to\" and no -s (I can ride the bike; Grandma can't find her glasses).",
    erros: 'to after can (can to cut), -s on the action after can (she can cuts), cans instead of can (he cans cut)',
    dica: `can/can't + action + the thing, e.g. "can ride the bike", "can't find the ball"`,
    usa: (s) => /\b(can|can't|cannot)\b/i.test(s),
  },
  u13: {
    name: 'present continuous (I am playing)',
    lesson: 'What is happening now: am/is/are + verb-ing (The cat is sleeping).',
    erros: 'missing -ing (is cook), missing am/is/are (the cat sleeping), wrong be form (the cat are sleeping)',
    dica: 'the thing + am/is/are + verb-ing, e.g. "soup is cooking"',
    usa: (s, acoes) => [...s.matchAll(/\b(am|is|are)\s+(not\s+)?(\w+ing)\b/gi)].some((m) => acoes.has(m[3]!.toLowerCase())),
  },
};

export const NIVEIS: Record<1 | 2 | 3, { maxWords: number; how: string }> = {
  1: { maxWords: 7, how: 'very short and simple sentences, one idea each' },
  2: { maxWords: 10, how: 'slightly longer sentences; you may use and, but, because, first, then' },
  3: { maxWords: 12, how: 'natural sentences with a small reason or detail (because, so, when, after)' },
};

// ---------- peças erradas por regra ----------
/** A peça errada é a certa com UM tropeço: um -s/-ing, um to ou am/is/are a mais ou a menos, ou a troca de a/an, de am/is/are ou do número. */
export function umTropeco(certa: string, errada: string): boolean {
  const a = tok(certa), b = tok(errada);
  if (a.length === b.length) {
    const d = a.map((w, i) => [w, b[i]!] as const).filter(([x, y]) => x !== y);
    if (d.length !== 1) return false;
    const [c, e] = d[0]!;
    if ((/ing$/.test(c) || singular(c) !== c) && e.length > c.length && /s$/.test(e)) return false; // eggses, tickings (glass → glasses vale)
    return mesmaRaiz(c, e) || (BE.has(c) && BE.has(e)) || (ART.has(c) && ART.has(e)) || (!!NUMS[c] && !!NUMS[e] && !ART.has(c) && !ART.has(e)) || semIng(c) === e;
  }
  if (Math.abs(a.length - b.length) !== 1) return false;
  const [lo, hi] = a.length < b.length ? [a, b] : [b, a];
  for (let i = 0; i < hi.length; i++) if (hi.slice(0, i).concat(hi.slice(i + 1)).join(' ') === lo.join(' ')) return hi[i] === 'to' || BE.has(hi[i]!);
  return false;
}
const capital = (orig: string, w: string): string => (/^[A-Z]/.test(orig) ? w[0]!.toUpperCase() + w.slice(1) : w);
function ferramentas(chunk: string) {
  const t = chunk.split(/\s+/); const lo = t.map(limpa);
  return {
    t, lo,
    troca: (i: number, w: string) => t.map((x, k) => (k === i ? capital(x, w) : x)).join(' '),
    tira: (i: number) => { const r = t.filter((_, k) => k !== i); if (i === 0 && r[0] && /^[A-Z]/.test(t[0]!)) r[0] = r[0][0]!.toUpperCase() + r[0].slice(1); return r.join(' '); },
    poe: (i: number, w: string) => [...t.slice(0, i), w, ...t.slice(i)].join(' '),
  };
}
const final = (chunk: string, c: string[]): string[] => [...new Set(c)].filter((d) => d.toLowerCase() !== chunk.toLowerCase() && umTropeco(chunk, d)).slice(0, 2);

/** Peças erradas do assunto do dia. Vazio = a peça não carrega o assunto. */
export function pecasAssunto(chunk: string, unit: string, o: Objeto, acoes: Set<string>): string[] {
  const { t, lo, troca, tira, poe } = ferramentas(chunk); const c: string[] = [];
  const nome = new Set([o.en, singular(o.en)]);
  if (unit === 'u3') {
    const iN = lo.findIndex((w) => (NUMS[w] ?? 0) > 1); if (iN < 0) return [];
    let iPl = -1; for (let k = iN + 1; k <= Math.min(iN + 3, lo.length - 1); k++) if (lo[k] === o.en && /s$/.test(lo[k]!)) { iPl = k; break; }
    if (iPl < 0) return [];
    // "two of the eggs" não é número + coisa: entre o número e a coisa só cabem cor e tamanho
    if (lo.slice(iN + 1, iPl).some((w) => PARADA.has(w) || ART.has(w) || !/^[a-z]+$/.test(w))) return [];
    c.push(troca(iPl, singular(t[iPl]!)));
    for (let k = iN + 1; k < iPl; k++) if (!/s$/.test(lo[k]!)) { c.push(troca(k, `${t[k]}s`)); break; } // three whites cups
    if (lo[iN - 1] === 'are') c.push(troca(iN - 1, 'is'));
    if (!PARADA.has(lo[iN - 1] || '')) c.push(troca(iN, 'one'));
  } else if (unit === 'u5') {
    const iW = lo.findIndex((w) => /^(want|wants|need|needs)$/.test(w)); if (iW < 0) return [];
    const outra = lo[iW]!.endsWith('s') ? t[iW]!.slice(0, -1) : `${t[iW]}s`;
    if (lo[iW + 1] === 'to') { c.push(tira(iW + 1)); c.push(troca(iW, outra)); if (lo[iW + 2]) c.push(troca(iW + 2, verboS(t[iW + 2]!))); }
    else if (lo[iW + 1]) { c.push(poe(iW + 1, 'to')); c.push(troca(iW, outra)); }
  } else if (unit === 'u6') {
    // can/can't + ação: "can to cut" (to a mais) e "can cuts" (-s na ação); na pergunta, a ação vem depois de quem ("Can I eat")
    const iC = lo.findIndex((w) => w === 'can' || w === 'cant' || w === 'cannot'); if (iC < 0) return [];
    // quem pode ser um nome: "Can Dad cut the bread"
    const v = QUEM.has(lo[iC + 1] ?? '') || /^[A-Z]/.test(t[iC + 1] ?? '') ? iC + 2 : iC + 1;
    if (!lo[v] || NAO_ACAO.has(lo[v]!) || !/^[a-z]+$/.test(lo[v]!)) return [];
    if (!lo.slice(v + 1).some((w) => nome.has(w))) return []; // a peça precisa ter a coisa depois da ação
    c.push(poe(v, 'to'));
    c.push(troca(v, verboS(t[v]!)));
  } else if (unit === 'u13') {
    // só conta ação que o desenho mostra acontecendo ("is amazing" não é ação)
    const iBe = lo.findIndex((w, k) => BE.has(w) && acoes.has(lo[k + 1] || '')); if (iBe < 0) return [];
    if (!lo.slice(0, iBe).some((w) => nome.has(w)) && lo[0] !== 'i' && lo[0] !== 'we') return []; // a peça precisa ter a coisa
    c.push(troca(iBe + 1, semIng(t[iBe + 1]!)));
    c.push(troca(iBe, lo[iBe] === 'is' ? 'are' : 'is'));
    c.push(tira(iBe));
  }
  return final(chunk, c);
}

/** Peças erradas da frase que não usa o assunto: a/an trocado e o -s na coisa contável ou no pote. */
export function pecasLivres(chunk: string, o: Objeto): string[] {
  const { t, lo, troca } = ferramentas(chunk); const c: string[] = [];
  const iA = lo.findIndex((w) => ART.has(w)); if (iA < 0) return []; // sem a/an não há erro seguro ("the cakes" é inglês certo)
  c.push(troca(iA, lo[iA] === 'a' ? 'an' : 'a'));
  // o -s só vale logo depois do a/an (só cor e tamanho no meio): "a cakes" é errado, "the cakes" não
  const depois = (ok: (w: string) => boolean): number => { for (let k = iA + 1; k < lo.length && k <= iA + 3; k++) { if (ok(lo[k]!)) return k; if (PARADA.has(lo[k]!)) return -1; } return -1; };
  const iO = depois((w) => w === singular(o.en) || w === o.en); if (iO >= 0 && lo[iO] === singular(lo[iO]!)) c.push(troca(iO, plural(t[iO]!)));
  const iC = depois((w) => CONTAINER.has(w)); if (iC >= 0) c.push(troca(iC, plural(t[iC]!)));
  return final(chunk, c);
}

/** Palavras da peça para a voz: tira só a pontuação da ponta; guarda o apóstrofo (I'm, Dad's). "I" fica maiúsculo. */
const palavrasDaPeca = (chunk: string): string[] =>
  chunk.split(/\s+/).map((w) => w.replace(/^["“(]+|[.,!?;:"”)]+$/g, '')).filter(Boolean).map((w) => (/^I($|')/.test(w) ? w : w.toLowerCase()));

/** A peça fala de UMA coisa só de algo que está desenhado mais de uma vez ("a red apple" com quatro maçãs)? */
export function umSo(chunk: string, o: Objeto): boolean {
  if ((o.conta ?? 1) <= 1) return false;
  const lo = tok(chunk);
  const k = lo.findIndex((w) => w === singular(o.en) && w !== o.en);
  if (k < 0) return false;
  // a/an/one até três palavras antes, sem "of" no meio (a jar of honey não é uma)
  for (let j = k - 1; j >= Math.max(0, k - 3); j--) { if (lo[j] === 'of') return false; if (ART.has(lo[j]!) || lo[j] === 'one') return true; }
  return false;
}

/**
 * O que a voz do selo diz: o pedaço da coisa sem o que o assunto ensina, para não virar ditado.
 * u5 tira want/need e o to logo depois deles ("want to eat bread" → "eat bread"; "need to go to the shop" → "go to the shop");
 * u3 tira o número e põe a coisa no singular ("three cups of milk" → "cup of milk"); u13 diz a coisa e o verbo sem am/is/are
 * e sem -ing ("soup is cooking" → "soup cook"); a frase livre tira o a/an.
 */
export function ouvir(chunk: string, unit: string, tipo: 'assunto' | 'livre', o?: Objeto): string {
  const w = palavrasDaPeca(chunk);
  const lo = w.map((x) => x.toLowerCase());
  if (tipo === 'livre') return w.filter((_, k) => !ART.has(lo[k]!)).join(' ');
  if (unit === 'u5') {
    const iW = lo.findIndex((x) => /^(want|wants|need|needs)$/.test(x));
    if (iW < 0) return w.join(' ');
    const fora = new Set([iW, ...(lo[iW + 1] === 'to' ? [iW + 1] : [])]);
    return w.filter((_, k) => !fora.has(k)).join(' ');
  }
  if (unit === 'u6') {
    // u6 tira o can/can't ("can't reach the cups" → "reach the cups"; "Can I eat the apple" → "I eat the apple")
    const iC = lo.findIndex((x) => ['can', "can't", 'can’t', 'cant', 'cannot'].includes(x));
    if (iC < 0) return w.join(' ');
    // "can not reach" → "reach"; na pergunta sai também quem ("Can I eat the apple" → "eat the apple")
    const fora = new Set([iC, ...(lo[iC + 1] === 'not' ? [iC + 1] : []), ...(iC === 0 && (QUEM.has(lo[1] ?? '') || /^[A-Z]/.test(chunk.trim().split(/\s+/)[1] ?? '')) ? [1] : [])]);
    return w.filter((_, k) => !fora.has(k)).join(' ');
  }
  if (unit === 'u3') {
    const iN = lo.findIndex((x) => (NUMS[x] ?? 0) > 1);
    // a coisa contada: a que vem antes de "of" ("three cups of milk"), ou a da cena, ou a última palavra
    const depois = (f: (x: string, k: number) => boolean): number => (iN < 0 ? -1 : lo.findIndex((x, k) => k > iN && f(x, k)));
    let iCoisa = depois((_, k) => lo[k + 1] === 'of');
    if (iCoisa < 0 && o) iCoisa = depois((x) => x === o.en);
    if (iCoisa < 0 && iN >= 0) iCoisa = lo.length - 1;
    // "there are three eggs" vira "egg", não "there egg"
    return w.map((x, k) => (k === iCoisa ? singular(x) : x)).filter((_, k) => k !== iN && !BE.has(lo[k]!) && !(lo[k] === 'there' && BE.has(lo[k + 1] ?? ''))).join(' ');
  }
  if (unit === 'u13') {
    const iBe = lo.findIndex((x) => BE.has(x));
    if (iBe < 0) return w.join(' ');
    const coisa = w.slice(0, iBe).filter((x) => !['the', 'my', 'our'].includes(x.toLowerCase()));
    return [...coisa, semIng(lo[iBe + 1] ?? '')].filter(Boolean).join(' ');
  }
  return w.join(' ');
}

// ---------- o verificador sem IA ----------
/** Número que não bate com o desenho: "three apples" quando há quatro, "two cakes" quando há um. */
export function confereNumero(s: string, o: Objeto): string | null {
  const t = tok(s); const nomes = new Set([o.en, singular(o.en), plural(singular(o.en))]);
  for (let k = 0; k < t.length; k++) {
    if (!nomes.has(t[k]!)) continue;
    // olha até 5 palavras antes; para no "of" (two cups of milk) e no a/an (I want an apple é certo com 4 maçãs)
    for (let j = k - 1; j >= Math.max(0, k - 5); j--) {
      if (t[j] === 'of' || ART.has(t[j]!)) break;
      if (!(t[j]! in NUMS)) continue;
      const n = NUMS[t[j]!]!;
      if (o.conta && n !== o.conta) return `diz ${t[j]} ${t[k]}, mas o desenho tem ${o.conta}`;
      if (!o.conta && n > 1) return `diz ${t[j]} ${t[k]}, mas o desenho tem um só`;
      break;
    }
  }
  return null;
}

/** O brief diz o recado, nunca dá aula. */
export const AULA = /(?<![\p{L}])(frases?|palavras?|plural|singular|presente cont[ií]nuo|cont[ií]nuo|continuous|gram[aá]tica|verbos?|-s|-ing|ingl[eê]s|praticar|treinar|lembre-se|número certinho|assunto)(?![\p{L}])/iu;

/** Tudo o que a regra pega. Preenche decoys e tipo de cada ideia quando dá. Lista vazia = passou. */
export function confere(r: Escrito, p: Pedido, l: Lugar, hist: Historico): string[] {
  const out: string[] = []; const objs = l.objetos; const u = ASSUNTOS[p.unit]; const lv = NIVEIS[p.level]; const acoes = acoesDe(l);
  if (!u) return [`assunto ${p.unit} sem regras`];
  if (!Array.isArray(r.say) || r.say.length !== 3 || !Array.isArray(r.ideas) || r.ideas.length !== 3) return ['precisa de 3 frases e 3 ideias'];
  const ids = r.ideas.map((i) => i.obj);
  if (new Set(ids).size !== 3) out.push('as 3 ideias precisam ser de 3 coisas diferentes');
  let doAssunto = 0;
  r.say.forEach((s, i) => {
    const idea = r.ideas[i]!; const o = objs[idea.obj];
    if (!o) { out.push(`"${idea.obj}" não está na cena`); return; }
    if (tok(s).length > lv.maxWords) out.push(`frase ${i + 1} tem ${tok(s).length} palavras (máx ${lv.maxWords})`);
    if (!s.includes(idea.chunk)) out.push(`a peça "${idea.chunk}" não está na frase ${i + 1}, exatamente assim (com as mesmas maiúsculas)`);
    const chaveRuim = (idea.keys ?? []).find((k) => tok(k).length > 2 || tok(k).some((x) => SEM_CHAVE.has(x)));
    if (chaveRuim) out.push(`a chave "${chaveRuim}" da frase ${i + 1} é estreita demais: use 1 ou 2 palavras de conteúdo, sem the/a/some/my`);
    // a chave prova que ele falou DA COISA: "come" ou "meet" sozinhos acenderiam a ideia sem o bolo ou o gato
    const semCoisa = (idea.keys ?? []).find((k) => !tok(k).some((w) => w === o.en || w === singular(o.en)));
    if (semCoisa) out.push(`a chave "${semCoisa}" da frase ${i + 1} não diz a coisa (${o.en}); toda chave tem a palavra da coisa`);
    if (umSo(idea.chunk, o) && o.um === 'arte') out.push(`a frase ${i + 1} fala de um só ${singular(o.en)}, mas o desenho tem ${o.conta}; diga todos ou escolha outra coisa`);
    if (!idea.keys?.length || !idea.keys.some((k) => tok(k).every((w) => temPalavra(s, w)))) out.push(`as chaves da frase ${i + 1} não aparecem nela`);
    if (!temPalavra(s, singular(o.en)) && !temPalavra(s, o.en)) out.push(`a frase ${i + 1} não fala de ${o.en}`);
    for (const [id, x] of Object.entries(objs)) if (id !== idea.obj && (temPalavra(s, x.en) || temPalavra(s, singular(x.en)))) out.push(`a frase ${i + 1} fala de duas coisas (${o.en} e ${x.en}); o pintor só pinta uma`);
    const num = confereNumero(s, o); if (num) out.push(`frase ${i + 1} ${num}`);
    const assunto = pecasAssunto(idea.chunk, p.unit, o, acoes);
    if (assunto.length === 2 && u.usa(s, acoes)) {
      idea.decoys = assunto; idea.tipo = 'assunto'; doAssunto++;
      // can/can't: o português tem de pedir o "consigo/posso"; "eu alcanço o queijo" deixa ele escrever "I reach the cheese" e acertar sem o assunto
      if (p.unit === 'u6' && !/(consig|conseg|poss|pode|podemos|n[aã]o d[aá])/i.test(idea.pt)) out.push(`o português da frase ${i + 1} ("${idea.pt}") não diz consigo/posso/pode; sem isso ele acerta sem usar can`);
      // e o sim e o não batem: "can't" pede "não" no português, "can" não pode ter
      if (p.unit === 'u6' && /\b(can't|can’t|cannot|cant|can not)\b/i.test(idea.chunk) !== /\b(n[aã]o|nem)\b/i.test(idea.pt)) out.push(`frase ${i + 1}: o can/can't não bate com o português ("${idea.pt}")`);
    }
    else {
      const livres = pecasLivres(idea.chunk, o);
      if (livres.length === 2) { idea.decoys = livres; idea.tipo = 'livre'; }
      else out.push(`frase ${i + 1}: a peça "${idea.chunk}" não dá para errar do jeito certo; use o assunto (${u.dica}) ou a coisa com a/an`);
    }
    if (hist.frases.has(s.toLowerCase())) out.push(`frase ${i + 1} repete um recado anterior`);
    if (hist.pecas.has(idea.chunk.toLowerCase())) out.push(`a peça "${idea.chunk}" já foi usada em outro recado; diga outra coisa`);
  });
  if (doAssunto < 2) out.push(`só ${doAssunto} frase(s) usam o assunto do dia (${u.name}) com a coisa na peça; precisa de 2`);
  if (hist.trios.has([...ids].sort().join('+'))) out.push('mesmas 3 coisas de um recado anterior');
  const firsts = r.say.map((s) => tok(s)[0]);
  const two = r.say.map((s) => tok(s).slice(0, 2).join(' '));
  if (new Set(firsts).size === 1 || new Set(two).size < 3) out.push('as frases começam do mesmo jeito');
  if (!r.voz || /\b(the|is|are|want|need|please)\b/i.test(r.voz)) out.push('a voz precisa ser só a situação, em português');
  if (p.tipo === 'conversa') {
    if (!r.ask) out.push('conversa sem a pergunta');
    else if (/^(do|does|are|is|can|could|would|will|did|have|shall)\b/i.test(r.ask.trim()) && !/^(yes|no|sure|of course|yeah|yep|not)\b/i.test(r.say[0]!.trim())) out.push('a pergunta é de sim ou não e a primeira frase não responde');
  } else if (r.ask) out.push('bilhete não tem pergunta');
  if (AULA.test(r.brief || '')) out.push('o brief dá instrução de aula; ele deve dizer o recado, como nos exemplos');
  // quem joga pode ser menino ou menina: o português não marca o gênero de quem escreve
  // (erra para o lado seguro: "sozinho" quase sempre é de quem fala, e "o gato fica sozinho" só custa outra tentativa;
  //  os adjetivos, só depois de estou/fico/sou: "a vovó está cansada" e "o bolo estava pronto" passam;
  //  para a mamãe ou a vovó, "juntos/juntas" já diz se é menino ou menina)
  const pts = [r.voz || '', r.brief || '', ...r.ideas.map((x) => x.pt)].join(' ');
  const praEla = /^(mom|grandma)$/i.test(p.para);
  if (/\b(sozinh[oa]s?|obrigad[oa]|eu mesm[oa]|n[oó]s d(?:ois|uas))(?![a-zà-ÿ])/i.test(pts)
    || /\b(?:estou|fico|sou|eu estava|fiquei)\s+(?:muito\s+|t[aã]o\s+|bem\s+|um pouco\s+)?(?:cansad|pequen|baix|ocupad|animad|pront|assustad|sentad)(?:inh)?[oa]s?(?![a-zà-ÿ])/i.test(pts)
    || (praEla && /\bjunt[oa]s(?![a-zà-ÿ])/i.test(pts))) {
    out.push('o português marca menino ou menina (sozinho, obrigado, estou cansado, sou pequeno, juntos/juntas com a mamãe); use "sem ajuda", "valeu", "estou com sono", "não alcanço", "você e eu"... sem gênero');
  }
  // "cut the cheese" é gíria de pum em inglês: a voz do selo e a pergunta falam alto
  if (/\bcut(?:s|ting)?\s+(?:up\s+)?(?:\w+\s+){0,3}?cheese\b/i.test([r.ask || '', ...r.say].join(' '))) out.push('"cut" com "cheese" é gíria de pum em inglês; use outra ação com o queijo');
  // a mesma conta duas vezes ("the three cups ... the three carrots") soa como lista de exercício; "3" e "three" são o mesmo.
  // No plural (u3) o número é o assunto e as coisas da cozinha têm quase todas 3: lá não vale.
  if (p.unit !== 'u3') {
    const contas = [...r.say.join(' ').toLowerCase().matchAll(new RegExp(`\\b(${NUM_RE})\\s+(?!of\\b|o['’]?clock\\b|years?\\b)[a-z]`, 'g'))].map((m) => NUMS[m[1]!] ?? Number(m[1]));
    if (contas.length !== new Set(contas).size) out.push('o mesmo número aparece duas vezes no recado; deixe só um');
  }
  return out;
}
