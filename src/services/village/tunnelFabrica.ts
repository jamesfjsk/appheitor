// Regras da fábrica de perguntas do Túnel (scripts/tunel/fabrica.mts): o que dá para conferir sem IA antes
// de pagar os leitores. Uma pergunta nova segue o jeito das escritas à mão da mesma regra: o mesmo número de
// erradas, a lacuna quando elas têm, o desenho da lição quando elas têm, botões curtos e nada repetido. Módulo puro.

import type { TunnelSeed } from '../../data/tunnel/types';
import { vizFor } from './tunnelViz';

/** Texto de botão: cabe nos golpes em 360 px de largura. */
export const OPCAO_MAX = 34;
export const POR_QUE_MAX = 150;

/** Para comparar perguntas: sem acento, sem pontuação, sem espaço a mais. */
export const normaliza = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_ ]/g, ' ').replace(/\s+/g, ' ').trim();

const MIUDAS = new Set(['the', 'and', 'for', 'with', 'que', 'para', 'com', 'uma', 'dos', 'das', 'nos', 'nas', 'por', 'pelo', 'pela', 'mais', 'years', 'old']);
/** Palavras que contam, pela raiz: "cidade"/"cidades" e "nasceu"/"nasceram" são a mesma. */
const palavras = (s: string): Set<string> =>
  new Set(normaliza(s).split(' ').filter((w) => w.length >= 3 && w !== '___' && !MIUDAS.has(w)).map((w) => w.replace(/s$/, '').slice(0, 5)));
/** Quantas palavras as duas perguntas dividem, e que parte da menor isso é (0 a 1). */
export function parecenca(a: string, b: string): { comum: number; parte: number } {
  const x = palavras(a), y = palavras(b);
  const comum = [...x].filter((w) => y.has(w)).length;
  return { comum, parte: comum / Math.max(1, Math.min(x.size, y.size)) };
}
/** Uma pergunta quase igual a esta: 3+ palavras em comum e 80% da menor, ou 60% com a mesma resposta.
 *  Em outra regra da matéria, só conta com a mesma resposta (a mesma pergunta de rio pode cair em geografia e em história). */
export function quaseIgual(s: Pick<TunnelSeed, 'rule' | 'prompt' | 'right'>, outras: Array<Pick<TunnelSeed, 'rule' | 'prompt' | 'right'>>): string | null {
  const x = outras.find((o) => {
    if (o.prompt === s.prompt) return false;
    const { comum, parte } = parecenca(o.prompt, s.prompt);
    const mesma = normaliza(o.right) === normaliza(s.right);
    // pergunta curta (até 3 palavras que contam): todas iguais e a mesma resposta já é cópia ("Grandma is ___ a cake")
    const curta = o.rule === s.rule && mesma && comum >= 2 && parte === 1;
    return curta || (comum >= 3 && (o.rule === s.rule ? parte >= 0.8 || (parte >= 0.6 && mesma) : parte >= 0.6 && mesma));
  });
  return x ? x.prompt : null;
}

/** O desenho existe e não tem casa vazia (uma regra que não achou a armadilha que procura monta o par com ''). */
function desenhoInteiro(v: ReturnType<typeof vizFor>): boolean {
  if (!v) return false;
  if (v.k === 'pairs') return v.rows.every(([a, b]) => a.trim() !== '' && b.trim() !== '');
  if (v.k === 'pillars') return v.items.every((i) => i.label.trim() !== '');
  return true;
}

/** A pergunta tem desenho de lição inteiro, seja qual for a errada que ele tocar? */
export function temDesenho(s: Pick<TunnelSeed, 'rule' | 'prompt' | 'right' | 'wrong'>): boolean {
  const options = [{ text: s.right }, ...s.wrong.map(([text, trap]) => ({ text, trap }))];
  return s.wrong.every(([t]) => desenhoInteiro(vizFor({ rule: s.rule, prompt: s.prompt, options, answer: 0 }, t)));
}

/** Problemas de uma pergunta nova. `irmas` = as escritas à mão da mesma regra; `usadas` = prompts já existentes, normalizados;
 *  `todas` = as perguntas da matéria que já existem (à mão e do estoque), para barrar a quase igual. */
export function confereSemente(s: TunnelSeed, irmas: TunnelSeed[], usadas: Set<string>, todas: TunnelSeed[] = []): string[] {
  const out: string[] = [];
  const opcoes = [s.right, ...s.wrong.map(([t]) => t)].map((t) => t.trim());
  if (!s.prompt.trim()) out.push('pergunta vazia');
  if (![1, 2, 3, 4, 5].includes(s.d)) out.push(`dificuldade ${s.d} fora de 1 a 5`);
  const nErradas = irmas[0]?.wrong.length ?? 2;
  if (s.wrong.length !== nErradas) out.push(`precisa de ${nErradas} opções erradas`);
  if (opcoes.some((t) => !t)) out.push('opção vazia');
  if (new Set(opcoes.map((t) => t.toLowerCase())).size !== opcoes.length) out.push('opções repetidas');
  const longa = opcoes.find((t) => t.length > OPCAO_MAX);
  if (longa) out.push(`opção longa demais para o botão (máx ${OPCAO_MAX} letras): "${longa}"`);
  if (s.wrong.some(([, trap]) => !trap.trim())) out.push('toda errada precisa dizer por que é armadilha');
  if (s.wrong.some(([, trap]) => trap.length > POR_QUE_MAX) || s.why.length > POR_QUE_MAX) out.push(`explicação longa demais (máx ${POR_QUE_MAX} letras)`);
  if (!s.why.trim()) out.push('falta o porquê da certa');
  // a lacuna: se as irmãs têm ___, esta também tem uma, e só uma
  const lacuna = irmas.length > 0 && irmas.every((x) => x.prompt.includes('___'));
  if (lacuna && s.prompt.split('___').length !== 2) out.push('a frase precisa de uma lacuna ___ (só uma)');
  if (!lacuna && s.prompt.includes('___')) out.push('esta regra não usa lacuna');
  // a resposta não pode aparecer escrita na própria pergunta (dá a resposta de graça)
  if (lacuna && new RegExp(`(^|[^\\p{L}])${s.right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu').test(s.prompt.replace('___', ' '))) out.push('a resposta já aparece escrita na frase');
  if (usadas.has(normaliza(s.prompt))) out.push('pergunta repetida');
  const parecida = quaseIgual(s, todas);
  if (parecida) out.push(`quase igual a uma que já existe: "${parecida}"`);
  // o desenho da lição: se toda irmã tem, esta também precisa ter
  if (irmas.length > 0 && irmas.every(temDesenho) && !temDesenho(s)) out.push('a lição desenhada desta regra não consegue mostrar esta pergunta (siga o jeito das armadilhas dos exemplos)');
  // a cena: se toda irmã traz a cena em português (preposição), esta também traz
  if (irmas.length > 0 && irmas.every((x) => x.hint?.trim()) && !s.hint?.trim()) out.push('falta a cena em português (hint), como nos exemplos desta regra');
  return out;
}
