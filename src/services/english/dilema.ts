// ========================================
// Dilema do Sábio (pai, 12/12/2026): sorteio do banco, filtro da frase e a leitura do Sábio.
// Não existe lado certo. Vale se o motivo explica a escolha e se, depois do "e se...?", ele pensou de novo
// (mantendo ou mudando de lado). A IA só lê (dilemaJudge.ts); sem ela, a leitura sai em código e nunca trava o jogo.
// Módulo puro, com teste.
// ========================================

import { DILEMAS, type Dilema } from '../../data/dilemas';
import type { DailyPlan, DilemaAnswer, DilemaContent, DilemaJudgement } from '../../types/english';
import { contentWords, hasGibberish, hasKeyMash, hasRepeatedWord, reflectionWordCount } from '../quiz/provaRules';

/** Palavras mínimas de um motivo: uma frase de verdade, não um "porque sim". */
export const DILEMA_MIN_WORDS = 4;
export const DILEMA_MAX = 3;

export const dilemaContentOf = (d: Dilema): DilemaContent => ({
  dilemaId: d.id,
  titulo: d.titulo,
  conta: d.conta,
  lados: { ...d.lados },
  ese: { ...d.ese },
  pistas: { a: [...d.pistas.a], b: [...d.pistas.b] },
});

/** Quando cada dilema saiu por último, pelos planos recentes. */
export function dilemaLastSeen(plans: Pick<DailyPlan, 'date' | 'contracts'>[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of plans) for (const c of Object.values(p.contracts)) {
    if (c.type !== 'dilema') continue;
    const id = c.content.dilemaId;
    if (!out[id] || out[id] < p.date) out[id] = p.date;
  }
  return out;
}

/**
 * O dilema do dia: primeiro os que ele nunca viu, na ordem do banco embaralhada pela semente; depois o que
 * saiu há mais tempo. `skip` tira um da roda (regenerar no painel não devolve o mesmo).
 */
export function pickDilema(seed: number, lastSeen: Record<string, string>, skip: string | null = null, bank: readonly Dilema[] = DILEMAS): Dilema {
  const pool = bank.filter((d) => d.id !== skip);
  const list = pool.length ? pool : [...bank];
  const never = list.filter((d) => !lastSeen[d.id]);
  if (never.length) return never[(seed >>> 0) % never.length]!;
  const oldest = list.reduce((min, d) => (lastSeen[d.id]! < min ? lastSeen[d.id]! : min), lastSeen[list[0]!.id]!);
  const tied = list.filter((d) => lastSeen[d.id] === oldest);
  return tied[(seed >>> 0) % tied.length]!;
}

export const DILEMA_SHORT = 'Diz o porquê numa frase inteira.';
export const DILEMA_MASH = 'Isso não é frase. Escreve o seu motivo de verdade.';
export const DILEMA_COPY = 'Essa é a minha frase. Quero a sua: por que esse lado?';
export const DILEMA_SAME = 'Essa você já escreveu. O que o "e se" muda para você?';

const norm = (s: string): string => ` ${s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const words = (s: string): string[] => norm(s).trim().split(' ').filter(Boolean);

/** O que sobra da frase dele tirando as frases do Sábio que ele repetiu (repetir a pergunta é normal, aos 10 anos). */
function ownPart(text: string, sources: string[]): string {
  let t = norm(text);
  for (const s of sources) {
    const n = norm(s);
    if (words(s).length >= 3) t = t.split(n).join(' ');
  }
  return t;
}

/** A segunda frase repete a primeira: quase nenhuma palavra nova. */
export function dilemaRepeats(first: string, second: string): boolean {
  const before = new Set(words(first));
  const fresh = words(second).filter((w) => w.length > 2 && !before.has(w));
  return fresh.length < 2;
}

/**
 * Filtro na hora, antes do Sábio ler: frase curta, tecla apertada, cópia ou a primeira frase de novo não passam.
 * `first`: na segunda volta, o que ele escreveu na primeira. null = pode seguir.
 */
export function dilemaLocalSay(text: string, c: Pick<DilemaContent, 'conta' | 'ese'>, first: string | null = null): string | null {
  const t = text.trim();
  if (reflectionWordCount(t) < DILEMA_MIN_WORDS) return DILEMA_SHORT;
  if (hasKeyMash(t) || hasGibberish(t)) return DILEMA_MASH;
  if (hasRepeatedWord(t, 4)) return DILEMA_MASH;
  if (contentWords(t).length < 1) return DILEMA_SHORT;
  const own = ownPart(t, [c.conta, c.ese.a, c.ese.b]);
  if (own !== norm(t) && reflectionWordCount(own) < DILEMA_MIN_WORDS) return DILEMA_COPY;
  if (first !== null && dilemaRepeats(first, t)) return DILEMA_SAME;
  return null;
}

/** Material: 1 por ter terminado com frases de verdade, +1 por motivo que explica, +1 por ter pensado no "e se". */
export function dilemaScore(j: Pick<DilemaJudgement, 'motivo1' | 'motivo2'>): number {
  return 1 + (j.motivo1 ? 1 : 0) + (j.motivo2 ? 1 : 0);
}

const SAY_KEEP = (lado: string) => `Você pesou de novo e ficou com “${lado}”. Mudar ou ficar, o que vale é o porquê.`;
const SAY_TURN = (lado: string) => `O "e se" mexeu na balança: você foi para “${lado}”. Pensar de novo também é coragem.`;

/** Leitura sem IA: as frases já passaram no filtro, então contam; a segunda só se trouxe algo novo. */
export function localDilemaJudgement(c: DilemaContent, a: DilemaAnswer): DilemaJudgement {
  const lado = c.lados[a.lado2];
  return { motivo1: true, motivo2: !dilemaRepeats(a.motivo1, a.motivo2), fala: a.lado1 === a.lado2 ? SAY_KEEP(lado) : SAY_TURN(lado), ia: false };
}
