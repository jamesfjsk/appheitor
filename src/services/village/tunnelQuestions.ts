// ========================================
// Túnel: escolhe a próxima pergunta. Alterna as matérias, respeita o nível, não repete e traz de
// volta a regra que ele errou (outra pergunta, um pouco depois). Módulo puro.
// ========================================

import { TUNNEL_ENGLISH } from '../../data/tunnel/english';
import { TUNNEL_PORTUGUES } from '../../data/tunnel/portugues';
import { TUNNEL_WORLD } from '../../data/tunnel/mundo';
import { TUNNEL_APROVADAS } from '../../data/tunnel/aprovadas';
import type { TunnelDifficulty, TunnelQuestion, TunnelSeed, TunnelSubject } from '../../data/tunnel/types';
import { TUNNEL_MOLDS, type Rng } from './tunnelMath';
import { START, comfort, learn, type Levels, type LevelState } from '../answers/answers';

// As da fábrica entram só depois que o pai aprova (src/data/tunnel/aprovadas.json); o estoque nem é importado.
export const TUNNEL_SEEDS: TunnelSeed[] = [...TUNNEL_ENGLISH, ...TUNNEL_PORTUGUES, ...TUNNEL_WORLD, ...TUNNEL_APROVADAS];
/** Inglês aparece em dobro: é onde ele mais precisa. */
const BAG: TunnelSubject[] = ['matematica', 'ingles', 'logica', 'portugues', 'ingles', 'matematica', 'mundo'];
/** Quantas perguntas depois a regra errada volta. */
export const REVISIT_AFTER = 3;

export interface TunnelDeck {
  rng: Rng;
  /** Já apareceram (desta descida e das últimas). */
  seen: Set<string>;
  bag: TunnelSubject[];
  /** Regras erradas esperando a volta. */
  due: Array<{ rule: string; d: TunnelDifficulty; at: number }>;
  asked: number;
  /** Regras em que ele erra mais (de descidas anteriores): entram primeiro. */
  weak: string[];
  /** Nível dele em cada matéria; muda a cada resposta, já nesta descida. */
  levels: Partial<Record<TunnelSubject, LevelState>>;
}

export function mulberry(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newDeck(seed: number, seen: Iterable<string> = [], weak: string[] = [], levels?: Levels): TunnelDeck {
  return { rng: mulberry(seed), seen: new Set(seen), bag: [], due: [], asked: 0, weak: [...weak], levels: { ...(levels?.areas ?? {}) } };
}

function shuffle<T>(r: Rng, list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Uma em cada tantas perguntas testa um degrau acima: é assim que o nível dele é conferido sempre. */
export const PROBE_RATE = 0.15;

/**
 * Dificuldade da próxima pergunta, pelo nível DELE naquela matéria (docs/NIVEL_POR_CRIANCA.md §5):
 * o alvo é ele acertar perto de 3 em cada 4. Descer puxa um pouco, o chefe também.
 */
export function difficultyFor(state: LevelState | undefined, level: number, boss: boolean, r: number): TunnelDifficulty {
  const deep = Math.min(0.75, (Math.max(1, level) - 1) * 0.15);
  const d = Math.round(comfort(state) + deep + (boss ? 0.4 : 0) + (r < PROBE_RATE ? 1 : 0));
  return Math.max(1, Math.min(5, d)) as TunnelDifficulty;
}

/** Resposta pensada ensina o nível na hora: a primeira descida já se ajusta enquanto ele joga. */
export function learned(deck: TunnelDeck, q: TunnelQuestion, ok: boolean, left: number, today: string): void {
  deck.levels[q.subject] = learn(deck.levels[q.subject] ?? START, { d: q.d, ok, opts: [], left }, today);
}

export function finish(seed: TunnelSeed, r: Rng): TunnelQuestion {
  const options = shuffle(r, [{ text: seed.right }, ...seed.wrong.map(([text, trap]) => ({ text, trap }))]);
  return {
    id: `${seed.rule}|${seed.prompt}`,
    subject: seed.subject,
    rule: seed.rule,
    d: seed.d,
    prompt: seed.prompt,
    ...(seed.hint ? { hint: seed.hint } : {}),
    options,
    answer: options.findIndex((o) => o.text === seed.right),
    why: seed.why,
    ...(seed.say ? { say: seed.say } : {}),
    ...(seed.viz ? { viz: seed.viz } : {}),
  };
}

/** Perguntas possíveis: banco escrito + uma amostra de cada molde. */
function candidates(deck: TunnelDeck, test: (x: { subject: TunnelSubject; rule: string; d: TunnelDifficulty }) => boolean): TunnelSeed[] {
  const fixed = TUNNEL_SEEDS.filter((s) => test(s) && !deck.seen.has(`${s.rule}|${s.prompt}`));
  const made: TunnelSeed[] = [];
  for (const m of TUNNEL_MOLDS) {
    if (!test(m)) continue;
    for (let k = 0; k < 6; k++) {
      const s = { ...m.make(deck.rng), rule: m.rule, subject: m.subject, d: m.d };
      if (deck.seen.has(`${s.rule}|${s.prompt}`)) continue;
      made.push(s);
      break;
    }
  }
  return [...fixed, ...made];
}

/** Uma regra de cada vez (senão a regra com mais frases dominaria). */
function pickByRule(deck: TunnelDeck, list: TunnelSeed[]): TunnelSeed | null {
  if (!list.length) return null;
  const rules = [...new Set(list.map((s) => s.rule))];
  const weak = rules.filter((r) => deck.weak.includes(r));
  const rule = weak.length && deck.rng() < 0.5 ? weak[Math.floor(deck.rng() * weak.length)] : rules[Math.floor(deck.rng() * rules.length)];
  const same = list.filter((s) => s.rule === rule);
  return same[Math.floor(deck.rng() * same.length)] ?? null;
}

export function nextQuestion(deck: TunnelDeck, level: number, boss: boolean): TunnelQuestion {
  deck.asked++;
  let seed: TunnelSeed | null = null;
  let comeback = false;

  const back = deck.due.findIndex((x) => deck.asked >= x.at);
  if (back >= 0) {
    const [want] = deck.due.splice(back, 1);
    const list = candidates(deck, (x) => x.rule === want!.rule);
    list.sort((a, b) => Math.abs(a.d - want!.d) - Math.abs(b.d - want!.d));
    seed = list[0] ?? null;
    comeback = seed !== null;
  }

  if (!seed) {
    if (!deck.bag.length) deck.bag = shuffle(deck.rng, BAG);
    const subject = deck.bag.pop()!;
    const d = difficultyFor(deck.levels[subject], level, boss, deck.rng());
    // no alvo; sem nada novo ali, um degrau para o lado; por fim, qualquer matéria
    for (let gap = 0; gap <= 4 && !seed; gap++) seed = pickByRule(deck, candidates(deck, (x) => x.subject === subject && Math.abs(x.d - d) === gap));
    for (let gap = 0; gap <= 4 && !seed; gap++) seed = pickByRule(deck, candidates(deck, (x) => Math.abs(x.d - d) === gap));
  }
  if (!seed) {
    // viu tudo: começa a repetir
    deck.seen.clear();
    seed = pickByRule(deck, candidates(deck, () => true))!;
  }
  deck.seen.add(`${seed.rule}|${seed.prompt}`);
  const q = finish(seed, deck.rng);
  return comeback ? { ...q, comeback } : q;
}

/** Errou: a mesma regra volta com outra pergunta, de preferência um degrau mais fácil. */
export function missed(deck: TunnelDeck, q: TunnelQuestion): void {
  if (deck.due.some((x) => x.rule === q.rule)) return;
  deck.due.push({ rule: q.rule, d: Math.max(1, q.d - 1) as TunnelDifficulty, at: deck.asked + REVISIT_AFTER });
}
