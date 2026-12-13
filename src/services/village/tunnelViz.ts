// ========================================
// Túnel: que desenho explica cada pergunta. Matemática e lógica já trazem o seu (tunnelMath.ts);
// inglês e português ganham aqui a regra em pares, o lugar da pedra ou as letras que mudam.
// Sem desenho possível (leitura, ciências), a lição mostra só a frase certa e o motivo. Módulo puro.
// ========================================

import type { TunnelQuestion, TunnelViz } from '../../data/tunnel/types';

type Pair = [string, string];

/** A linha da regra cujo lado direito é (ou contém) a resposta. */
function pairs(rows: Pair[], right: string): TunnelViz | null {
  const want = right.toLowerCase();
  const hit = rows.findIndex(([, b]) => b.toLowerCase().split(' · ').includes(want));
  return hit < 0 ? null : { k: 'pairs', rows, hit, steps: [] };
}

/** Onde a palavra certa difere do que ele escolheu: só esse trecho acende. */
export function diffRange(right: string, chosen: string): [number, number] {
  let from = 0;
  while (from < right.length && from < chosen.length && right[from] === chosen[from]) from++;
  let end = 0;
  while (end < right.length - from && end < chosen.length - from && right[right.length - 1 - end] === chosen[chosen.length - 1 - end]) end++;
  const to = right.length - end;
  // faltou uma letra (sem trecho próprio): acende a vizinha
  return to > from ? [from, to] : [Math.max(0, from - 1), Math.max(1, from)];
}

const letters = (right: string, chosen: string): TunnelViz | null => {
  if (right.includes(' ')) return null;
  const [from, to] = diffRange(right, chosen);
  return { k: 'letters', word: right, from, to, steps: [] };
};

const ending = (word: string, list: string[]): number => list.findIndex((e) => word.endsWith(e));

/** `chosen` = o texto que ele tocou. */
export function vizFor(q: Pick<TunnelQuestion, 'viz' | 'rule' | 'prompt' | 'options' | 'answer'>, chosen: string): TunnelViz | null {
  if (q.viz) return q.viz;
  const right = q.options[q.answer]?.text ?? '';
  const wrong = q.options.filter((_, i) => i !== q.answer).map((o) => o.text);
  switch (q.rule) {
    case 'verbo to be: am, is, are':
      return pairs([['I', 'am'], ['he · she · it', 'is'], ['you · we · they', 'are']], right);
    case 'ter: have ou has':
      return pairs([['I · you · we · they', 'have'], ['he · she · it', 'has']], right);
    case 'do ou does':
      return pairs([['I · you · we · they', "do · don't"], ['he · she · it', "does · doesn't"]], right);
    case 'a ou an':
      return { k: 'pairs', rows: [['dog, bat, new…', 'a'], ['apple, egg, old…', 'an']], hit: right === 'an' ? 1 : 0, steps: [] };
    case 'idade em inglês':
      return { k: 'pairs', rows: [['português', 'eu tenho 10'], ['English', 'I am 10']], hit: 1, steps: [] };
    case 'tem: there is, there are':
      return pairs([['1', 'is'], ['2, 3, 4…', 'are']], right);
    case 'onde está: in, on, under':
      return { k: 'place', where: right, steps: [] };
    case 'many ou much':
      return pairs([['1, 2, 3 apples', 'many'], ['water, time', 'much']], right);
    case 'palavras de pergunta':
      return pairs([['lugar', 'where'], ['pessoa', 'who'], ['tempo', 'when'], ['coisa', 'what'], ['motivo', 'why'], ['idade, jeito', 'how'], ['quantos', 'many']].filter(([, b]) => b !== 'many' || right === 'many').slice(-6) as Pair[], right);
    case 'agora: is + -ing': {
      const base = wrong.find((w) => !w.endsWith('ing') && !w.endsWith('s')) ?? wrong[0] ?? '';
      return { k: 'pairs', rows: [['sem o -ing', base], ['agora', right]], hit: 1, steps: [] };
    }
    case 'todo dia: he plays':
      return { k: 'pairs', rows: [['I · you · we · they', q.options.find((o) => o.trap?.startsWith('Com he'))?.text ?? ''], ['he · she · it', right]], hit: 1, steps: [] };
    case 'can + verbo puro': {
      const s = wrong.find((w) => w.endsWith('s')) ?? '';
      return { k: 'pairs', rows: [['he', s], ['he can', right]], hit: 1, steps: [] };
    }
    case 'mais de um: plural': {
      const one = q.options.find((o) => o.trap?.includes('é um só'))?.text ?? '';
      return { k: 'pairs', rows: [['1', one], ['2, 3, 4…', right]], hit: 1, steps: [] };
    }
    case 'contrários em inglês': {
      const not = /not (\w+)/.exec(q.prompt)?.[1];
      return not ? { k: 'pairs', rows: [[not, right]], hit: 0, steps: [] } : null;
    }
    case 'ontem: passado': {
      const base = q.options.find((o) => o.trap?.includes('todo dia'))?.text ?? '';
      return base ? { k: 'pairs', rows: [['todo dia', base], ['ontem', right]], hit: 1, steps: [] } : null;
    }
    case 'comparar: bigger than': {
      const most = wrong.find((w) => w.endsWith('est') || w === 'best');
      // a palavra de base vem do "more X" errado; só "better" (que muda inteiro) usa "good". Sem base, sem desenho.
      const more = wrong.find((w) => w.startsWith('more '))?.slice(5) ?? (right === 'better' ? 'good' : '');
      return most && more ? { k: 'pillars', items: [{ label: more, v: 1 }, { label: right, v: 2, win: true }, { label: most, v: 3 }], steps: [] } : null;
    }
    case 'mas ou mais':
      return pairs([['= porém', 'mas'], ['+ quantidade', 'mais']], right);
    case 'por que ou porque':
      return pairs([['pergunta', 'por que'], ['resposta', 'porque'], ['fim da pergunta', 'por quê'], ['depois de "o"', 'porquê']], right);
    case '-ram ou -rão':
      return { k: 'pairs', rows: [['ontem', '-ram'], ['amanhã', '-rão']], hit: right.endsWith('rão') ? 1 : 0, steps: [] };
    case 'plural de -ão': {
      const at = ending(right, ['ões', 'ãos', 'ães']);
      return at < 0 ? null : { k: 'pairs', rows: [['balão', 'balões'], ['mão', 'mãos'], ['pão', 'pães']], hit: at, steps: [] };
    }
    case 'há ou a':
      return pairs([['já passou', 'há'], ['ainda vem', 'a']], right);
    case 'como se escreve':
    case 'acento muda a palavra':
      return letters(right, chosen);
    default:
      return null;
  }
}
