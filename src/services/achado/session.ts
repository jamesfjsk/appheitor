// ========================================
// Achado do Dia: monta o dia de um achado para ESTA criança. A versão de cada pergunta segue o nível
// dela na matéria; "volta" traz uma regra em que ela errou e "sonda" testa um degrau acima, as duas
// do banco do Túnel. Módulo puro: sem Firebase, sem React.
// ========================================

import { vizFor } from '../village/tunnelViz';
import { lessonVoice, spoken } from '../village/tunnelVoice';
import { finish, mulberry, newDeck, nextQuestion, TUNNEL_SEEDS, type TunnelDeck } from '../village/tunnelQuestions';
import { TUNNEL_MOLDS } from '../village/tunnelMath';
import type { TunnelQuestion, TunnelSubject } from '../../data/tunnel/types';
import type { Beat, Choose, Dial, Find, FindAsk, Wrong } from '../../data/achados/types';
import { START, comfort, type AnswerItem, type Levels } from '../answers/answers';
import { SKILLS, skillOfRule } from '../answers/skills';

/** Uma pergunta pronta para a tela. */
export interface Step {
  ask: FindAsk;
  fact: string;
  /** Placas embaralhadas (escolha, lacuna) ou objetos fora de ordem. */
  options: string[];
  from: 'achado' | 'volta' | 'sonda';
  /** Erro que voltou: a cena avisa com a seta de retorno. */
  why?: string;
}

const MAX_PROMPT = 92;

function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** A versão mais perto do nível dele naquela matéria. Empate: a mais fácil. */
export function pickVersion(list: FindAsk[], levels?: Levels): FindAsk {
  const want = (a: FindAsk): number => comfort(levels?.areas[SKILLS[a.skill]?.area ?? 'mundo'] ?? START) + 0.35;
  return [...list].sort((a, b) => Math.abs(a.d - want(a)) - Math.abs(b.d - want(b)) || a.d - b.d)[0]!;
}

/** As placas de cada pergunta, fora de ordem. Na de ordenar, nunca sai já resolvida. */
export function optionsOf(ask: FindAsk, rng: () => number): string[] {
  if (ask.k === 'rodas') return [];
  if (ask.k === 'ordem') {
    const names = ask.items.map((x) => x.text);
    for (let i = 0; i < 12; i++) {
      const mix = shuffle(rng, names);
      if (mix.some((t, k) => t !== names[k])) return mix;
    }
    return [...names].reverse();
  }
  return shuffle(rng, [ask.k === 'escolha' ? ask.right.text : ask.right, ...ask.wrong.map((w) => w.text)]);
}

/** A pergunta do Túnel no formato daqui. */
export function fromTunnel(q: TunnelQuestion): FindAsk {
  const skill = skillOfRule(q.rule) ?? 'lei_ideia';
  const right = q.options[q.answer]!.text;
  const wrong: Wrong[] = q.options.filter((_, i) => i !== q.answer).map((o) => ({ text: o.text, trap: o.trap ?? q.why }));
  const viz = vizFor(q, wrong[0]?.text ?? '') ?? undefined;
  const lines = viz ? lessonVoice(q, q.options.findIndex((_, i) => i !== q.answer), viz).steps : undefined;
  return {
    k: 'escolha', skill, d: q.d, ask: q.prompt, right: { text: right }, wrong, teach: { art: [], text: q.why },
    ...(viz ? { viz } : {}), ...(lines?.length ? { lines } : {}),
  } satisfies Choose;
}

/** Só entram regras que se leem bem soltas na cena, e nunca a matéria que o achado já cobre naquele dia. */
const fits = (q: TunnelQuestion): boolean => q.prompt.length <= MAX_PROMPT && q.options.every((o) => o.text.length <= 34) && !/[🔷🔶]/u.test(q.prompt);

/** No Achado o erro ensina com desenho: pergunta que o Túnel só explica com frase não é sorteada. */
const drawable = (q: TunnelQuestion): boolean => fits(q) && vizFor(q, q.options.find((_, i) => i !== q.answer)?.text ?? '') !== null;

/** Uma regra que ele errou antes; sem erro guardado, uma pergunta no nível dele. */
export function comeback(deck: TunnelDeck, weak: string[]): TunnelQuestion {
  for (const rule of weak) {
    const made = TUNNEL_MOLDS.filter((m) => m.rule === rule).map((m) => ({ ...m.make(deck.rng), rule: m.rule, subject: m.subject, d: m.d }));
    const list = [...TUNNEL_SEEDS.filter((s) => s.rule === rule && !deck.seen.has(`${s.rule}|${s.prompt}`)), ...made];
    const seed = list[Math.floor(deck.rng() * list.length)];
    if (!seed) continue;
    const q = finish(seed, deck.rng);
    if (fits(q)) { deck.seen.add(q.id); return { ...q, comeback: true }; }
  }
  return drawn(deck, 0);
}

/** `up` = degraus acima do confortável. `skip` = matéria que o dia já teve: o banco entra para variar. */
export function drawn(deck: TunnelDeck, up: number, skip?: TunnelSubject): TunnelQuestion {
  let best: TunnelQuestion | null = null;
  for (let i = 0; i < 80; i++) {
    const q = nextQuestion(deck, 1, false);
    if (!drawable(q) || (q.subject === skip && i < 60)) continue;
    const gap = q.d - (Math.round(comfort(deck.levels[q.subject as TunnelSubject] ?? START)) + up);
    if (gap === 0) return q;
    if (!best || Math.abs(gap) < Math.abs(best.d - (Math.round(comfort(deck.levels[best.subject] ?? START)) + up))) best = q;
  }
  return best ?? nextQuestion(deck, 1, false);
}

export function buildDay(find: Find, seed: number, opts: { levels?: Levels; weak?: string[]; seen?: string[] } = {}): Step[] {
  const deck = newDeck(seed, opts.seen ?? [], opts.weak ?? [], opts.levels);
  // o achado já traz conta e inglês escritos para ele; o banco completa com as outras matérias
  const rng = mulberry(seed ^ 0x5f3759df);
  let last: TunnelSubject | undefined;
  return find.beats.map((b: Beat): Step => {
    if (b.ask === 'volta' || b.ask === 'sonda') {
      const q = b.ask === 'volta' ? comeback(deck, opts.weak ?? []) : drawn(deck, 1, last);
      last = q.subject;
      const ask = fromTunnel(q);
      return { ask, fact: b.fact, options: optionsOf(ask, rng), from: b.ask };
    }
    const ask = pickVersion(b.ask, opts.levels);
    return { ask, fact: b.fact, options: optionsOf(ask, rng), from: 'achado' };
  });
}

// ---------- corrigir ----------

/** A lição mostra o caminho e para antes do fim: "Dá vinte e quatro." vira "Dá quanto?". */
export function withoutAnswer(line: string, right: string): string {
  if (!/\d/.test(right)) return line;
  for (const word of [right, spoken(right)]) {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const out = line.replace(new RegExp(`(\\b|^)(d[áã]o?|é|são|vale|=|ficam?|sobram?|sobraram)\\s+${safe}(?![\\wà-ú,]|\\s+e\\s)([^.]*)\\.?$`, 'i'), (_, pre: string, verb: string) => `${pre}${verb} quanto?`);
    if (out !== line) return out;
  }
  return line;
}

export type Reply = string | number | string[];

export function isRight(ask: FindAsk, reply: Reply): boolean {
  switch (ask.k) {
    case 'escolha': return reply === ask.right.text;
    case 'lacuna': return reply === ask.right;
    case 'rodas': return reply === ask.value;
    case 'ordem': return Array.isArray(reply) && reply.every((t, i) => t === ask.items[i]?.text);
  }
}

const many = (n: number, one: string, more: string): string => (n === 1 ? `1 ${one}` : `${n} ${more}`);

/** As palavras da lição de caixas, pelo que vai dentro delas. */
export const BOXED: Record<string, { none: string; one: string; many: string; left: string; empty: string; they: string }> = {
  dente: { none: 'Sem nenhuma caixa, os dentes ficam todos no chão.', one: 'caixa guarda', many: 'caixas guardam', left: 'Ainda tem dente no chão.', empty: 'Tem caixa vazia. Dá para usar menos.', they: 'Eles também precisam de caixa.' },
  'pedra-fechada': { none: 'Sem nenhuma caixa, as pedras ficam todas no chão.', one: 'caixa guarda', many: 'caixas guardam', left: 'Ainda tem pedra no chão.', empty: 'Tem caixa vazia. Dá para usar menos.', they: 'Elas também precisam de caixa.' },
};

/** Por que o número dele não serve. Conta de novo com o número DELE, sem dizer a resposta. */
export function dialTrap(ask: Dial, n: number): string {
  const known = ask.traps?.[n];
  if (known) return known;
  if (ask.show.k === 'caixas') {
    const { total, per } = ask.show;
    const w = BOXED[ask.show.thing ?? 'dente'] ?? BOXED.dente!;
    if (n === 0) return w.none;
    if (n * per < total) return `${many(n, w.one, w.many)} ${n * per}. ${w.left}`;
    return w.empty;
  }
  if (ask.show.k === 'desenho') return n < ask.value ? 'É mais que isso. Vamos contar juntos.' : 'É menos que isso. Vamos contar juntos.';
  return n < ask.value ? 'Falta. Vamos pular juntos.' : 'Passou. Vamos pular juntos.';
}

export function trapOf(ask: FindAsk, reply: Reply): string {
  switch (ask.k) {
    case 'escolha':
    case 'lacuna': return ask.wrong.find((w) => w.text === reply)?.trap ?? '';
    case 'rodas': return dialTrap(ask, Number(reply));
    case 'ordem': return 'Olhe quando foi cada um. Nesta ordem, o tempo volta para trás.';
  }
}

/**
 * A de ordem é uma linha do tempo de datas ("em 1500", "há uns 2 mil anos", "hoje")? Então a data vai na placa:
 * o desafio é LER o tempo e pôr na ordem, não lembrar uma data que o dia nunca contou (16/12: o Heitor errou 3 de 4
 * assim, chutando). Quando a ordem é uma história ("depois", "no começo") ou um lugar na fila ("o 3º planeta"),
 * a marca entregaria a resposta, e ela fica escondida até a lição.
 */
export function datesShown(ask: FindAsk): boolean {
  return ask.k === 'ordem' && ask.items.every((x) => /^(em |há |por volta de |uns |até |hoje|\d)/i.test(x.when) && !/depois|antes/i.test(x.when));
}

/** O que cada descoberta paga. */
export interface FindPay { gold: number; xp: number }

/** A regra da prova continua: cada acerto de primeira paga gold e XP. Quem erra, aprende e conserta leva metade do XP, sem gold. */
export function payOf(answers: ReadonlyArray<Pick<AnswerItem, 'ok'>>, goldPerHit: number, xpPerHit: number): FindPay[] {
  return answers.map((a) => (a.ok ? { gold: goldPerHit, xp: xpPerHit } : { gold: 0, xp: Math.ceil(xpPerHit / 2) }));
}

/** A linha que vai para o registro único de respostas (docs/NIVEL_POR_CRIANCA.md §2). */
export function answerItem(step: Step, first: Reply, ms: number, second: boolean): AnswerItem {
  const { ask, options } = step;
  const ok = isRight(ask, first);
  const q = ask.k === 'lacuna' ? ask.text : ask.ask;
  const base = { skill: ask.skill, d: ask.d, q, ms: Math.round(ms), ok, ...(second ? { second } : {}), ...(ok ? {} : { trap: trapOf(ask, first).slice(0, 160) }) };
  if (ask.k === 'rodas') return { ...base, opts: [String(ask.value), String(first)], key: 0, pick: ok ? 0 : 1, left: 20 };
  if (ask.k === 'ordem') return { ...base, opts: [ask.items.map((x) => x.text).join(' > '), (first as string[]).join(' > ')], key: 0, pick: ok ? 0 : 1, left: 6 };
  return { ...base, opts: options, key: options.indexOf(ask.k === 'escolha' ? ask.right.text : ask.right), pick: options.indexOf(String(first)) };
}
