// ========================================
// Túnel: o que o Sábio fala enquanto o desenho da lição se monta. A tela mostra a conta em
// símbolos ("2/3 de 15"); aqui ela vira fala ("dois terços de quinze"), um trecho por momento, para
// a voz andar junto com o desenho. Frases curtas e iguais se repetem: o áudio guardado serve de novo.
// Módulo puro.
// ========================================

import type { TunnelQuestion, TunnelViz } from '../../data/tunnel/types';

const ONES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const TENS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const HUNDREDS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const PARTS = ['', '', 'meio', 'terço', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono', 'décimo'];

/** Número por extenso (até 999.999). `fem`: "uma tocha", "duas caixas". */
export function inWords(n: number, fem = false): string {
  if (n >= 1_000_000) return String(n);
  if (n >= 1000) {
    const k = Math.floor(n / 1000);
    const r = n % 1000;
    const link = r === 0 ? '' : r <= 100 || r % 100 === 0 ? ' e ' : ' ';
    return `${k === 1 ? 'mil' : `${inWords(k, fem)} mil`}${link}${r ? inWords(r, fem) : ''}`;
  }
  if (n === 100) return 'cem';
  if (n > 100) return `${HUNDREDS[Math.floor(n / 100)]}${n % 100 ? ` e ${inWords(n % 100, fem)}` : ''}`;
  if (n >= 20) return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` e ${inWords(n % 10, fem)}` : ''}`;
  if (fem && n === 1) return 'uma';
  if (fem && n === 2) return 'duas';
  return ONES[n] ?? String(n);
}

function fraction(a: number, b: number): string {
  if (a === 0 || b < 2) return `${inWords(a)} sobre ${inWords(b)}`;
  const part = PARTS[b] ?? `${inWords(b)} avos`;
  return `${inWords(a)} ${a > 1 && PARTS[b] ? `${part}s` : part}`;
}

/** Terminam em "a" mas não são coisa feminina que se conta. */
const NOT_FEM = new Set(['para', 'cada', 'dia', 'dias', 'mapa', 'mapas', 'planeta', 'planetas', 'sobra', 'falta', 'passa', 'vira', 'fica', 'era', 'seria']);
const FEM = new Set(['partes', 'parte', 'vezes', 'vez', 'noites', 'tardes', 'frações', 'cidades']);
const isFem = (w: string | undefined): boolean => Boolean(w && (FEM.has(w) || (w.length > 2 && w !== 'mas' && /as?$/.test(w) && !NOT_FEM.has(w))));
const digits = (s: string): string => {
  const zeros = /^0+/.exec(s)?.[0].length ?? 0;
  const rest = s.slice(zeros);
  return [...Array.from({ length: zeros }, () => 'zero'), ...(rest ? [inWords(Number(rest))] : [])].join(' ');
};

/** Troca símbolo e algarismo pela palavra que um professor diria. */
export function spoken(text: string): string {
  return text
    .replace(/(\d\S*)\s*=\s*/g, '$1 dá ')
    .replace(/\s*=\s*/g, ' vira ')
    .replace(/🔷/gu, 'a gema')
    .replace(/🔶/gu, 'a pepita')
    .replace(/\bo a (gema|pepita)/g, 'a $1')
    .replace(/\bos dois a gema/g, 'as duas gemas')
    .replace(/\bdois a gema/g, 'duas gemas')
    .replace(/R\$\s?(\d+)/g, (_, n: string) => (n === '1' ? 'um real' : `${inWords(Number(n))} reais`))
    .replace(/(\d+)h(\d\d)/g, (_, h: string, m: string) => `${inWords(Number(h), true)} ${h === '1' ? 'hora' : 'horas'}${m === '00' ? '' : ` e ${inWords(Number(m))}`}`)
    .replace(/(\d+)\/(\d+)/g, (_, a: string, b: string) => fraction(Number(a), Number(b)))
    .replace(/(\d+)\s?%/g, (_, n: string) => `${inWords(Number(n))} por cento`)
    .replace(/(\d+),(\d+)/g, (_, i: string, d: string) => `${inWords(Number(i))} vírgula ${digits(d)}`)
    .replace(/(\d)\.(\d{3})\b/g, '$1$2')
    .replace(/(\d+) m²/g, (_, n: string) => `${inWords(Number(n))} ${n === '1' ? 'metro quadrado' : 'metros quadrados'}`)
    .replace(/(\d+) m\b/g, (_, n: string) => `${inWords(Number(n))} ${n === '1' ? 'metro' : 'metros'}`)
    .replace(/(\d+) km\b/g, (_, n: string) => `${inWords(Number(n))} quilômetros`)
    .replace(/(\d+) cm\b/g, (_, n: string) => `${inWords(Number(n))} ${n === '1' ? 'centímetro' : 'centímetros'}`)
    .replace(/\bcm\b/g, 'centímetros')
    .replace(/(\d+) min\b/g, (_, n: string) => `${inWords(Number(n))} ${n === '1' ? 'minuto' : 'minutos'}`)
    .replace(/(\d+)(?=(?:\s+([a-zà-ú]+))?)/gi, (_, n: string, next?: string) => inWords(Number(n), isFem(next)))
    .replace(/\s*×\s*/g, ' vezes ')
    .replace(/\s*÷\s*/g, ' dividido por ')
    .replace(/\s*[−–]\s*(?=[a-zà-ú])/gi, ' menos ')
    .replace(/\s*\+\s*/g, ' mais ')
    .replace(/\s*≠\s*/g, ' não é ')
    .replace(/_{2,}/g, '…')
    .replace(/\s+([.,:;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const n = (v: number, fem = false): string => inWords(v, fem);

/**
 * Um trecho por momento do desenho. Quadro parado (nenhuma etapa) não ganha fala:
 * a armadilha já disse o erro, e repetir o motivo por cima do desenho não ensina.
 */
function steps(q: Pick<TunnelQuestion, 'why' | 'rule'>, viz: TunnelViz | null): string[] {
  if (viz && viz.steps.length === 0) return [];
  const count = Math.max(1, viz?.steps.length ?? 1);
  const own = viz ? ownWords(q, viz) : null;
  if (own && own.length === count) return own;
  return [q.why, ...Array.from({ length: count - 1 }, (_, i) => `${viz!.steps[i + 1]}.`)].map(spoken);
}

function ownWords(q: Pick<TunnelQuestion, 'rule'>, viz: TunnelViz): string[] | null {
  const formula = (i: number): string => spoken(viz.steps[i] ?? '');
  switch (viz.k) {
    case 'grid': {
      const { rows, cols, extra = 0, mark, first, leave } = viz;
      const all = rows * cols;
      if (leave) return [`Primeiro, tire ${extra === 1 ? 'o que sobrou' : `os ${n(extra)} que sobraram`}: ficam ${n(all)}.`, `Agora, conte os grupos de ${n(cols)}. São ${n(rows)}.`];
      if (mark) return [`Divida ${n(all)} em ${n(rows, true)} partes iguais. Fica ${n(cols)} em cada parte.`, `Agora pegue ${n(mark, true)} partes: ${n(mark)} vezes ${n(cols)} dá ${n(mark * cols)}.`];
      if (first) return [`Descubra quanto gasta uma só: ${n(first * cols)} dividido por ${n(first)} dá ${n(cols)}.`, `Agora faça para ${n(rows, true)}: ${n(rows)} vezes ${n(cols)} dá ${n(all)}.`];
      return [`A multiplicação vem primeiro: ${n(rows)} vezes ${n(cols)} dá ${n(all)}.`, `Depois, some ${n(extra)}. Dá ${n(all + extra)}.`];
    }
    case 'crates':
      return [`${n(viz.full, true)} caixas cheias guardam ${n(viz.full * viz.per, true)} tochas.`, viz.rest === 1 ? 'Sobrou uma tocha. Ela também precisa de uma caixa.' : `Sobraram ${n(viz.rest, true)} tochas. Elas também precisam de uma caixa.`];
    case 'bar':
      if (q.rule === 'troco') return [`Primeiro, o total da compra: ${formula(0)}.`, `Agora, tire da nota: ${formula(1)}.`];
      if (q.rule === 'metade e dobro') return [`Esta é a metade que sobrou: ${n(Number(viz.parts[0]!.label))}.`, `A outra metade é igual. ${formula(1)}.`];
      if (q.rule === 'porcentagem') return [`A barra inteira vale ${n(viz.parts.length * Number(viz.parts[0]!.label))}.`, `Divida em ${n(viz.parts.length, true)} partes iguais. Cada uma vale ${n(Number(viz.parts[0]!.label))}.`];
      if (q.rule === 'desconto') return [`Primeiro, o desconto de ${formula(0)}.`, `Agora, tire do preço: ${formula(1)}.`];
      return null;
    case 'fractions':
      return viz.steps.length === 2 ? [`Multiplique o número de cima: ${formula(0)}.`, `E o de baixo, pelo mesmo número: ${formula(1)}. O tamanho ficou igual.`] : null;
    case 'pillars':
      return viz.level !== undefined ? [`Primeiro, some os três jogos: ${formula(0)}.`, `Agora, divida igual entre os três: ${formula(1)}.`] : null;
    case 'stack':
      return [`Deixe os dois com o mesmo tamanho: ${spoken(viz.steps[0]!.split(' = ')[0]!)} é igual a ${spoken(viz.a)}.`, `Vírgula embaixo de vírgula, e some. Dá ${spoken(viz.sum)}.`];
    case 'balance':
      return [`Tire a pepita, que vale ${n(viz.y)}. Sobram ${n(2 * viz.x)}.`, `São duas gemas iguais. ${n(2 * viz.x)} dividido por dois dá ${n(viz.x)}.`];
    default:
      return null;
  }
}

export interface LessonVoice {
  /** Por que a escolha dele não serve. */
  trap: string;
  /** Um trecho por momento do desenho. */
  steps: string[];
  /** Quando a esmeralda nasce. Vazio no inglês: ali quem fala é a frase certa, em inglês. */
  end: string;
}

/** Maiúscula no começo e depois de cada ponto. */
const cap = (s: string): string => s.replace(/(^|[.!?]\s+)([a-zà-ú])/g, (_, a: string, b: string) => a + b.toUpperCase());

/**
 * No inglês, a resposta solta no fim ("uma só: is.") sai com sotaque e vira outra palavra ("isso").
 * O Sábio explica em português; quem fala a resposta é a voz em inglês, na frase certa inteira.
 */
function noLooseEnglish(text: string, right: string): string {
  const word = right.toLowerCase();
  const at = text.lastIndexOf(': ');
  const tail = at < 0 ? '' : text.slice(at + 2).replace(/[."]/g, '').toLowerCase();
  if (tail && text[at - 1] !== '"' && tail.split(' ').length < 3 && tail.split(' ').includes(word) && at > 20) return `${text.slice(0, at)}.`;
  for (const end of [` é ${word}.`, ` é "${word}".`]) {
    if (!text.toLowerCase().endsWith(end)) continue;
    const head = text.slice(0, -end.length).replace(/\s+aqui$/i, '').replace(/[,:;]\s*$/, '').trim();
    if (head.length > 12) return /[.!?]$/.test(head) ? head : `${head}.`;
  }
  return text;
}

export function lessonVoice(q: Pick<TunnelQuestion, 'why' | 'rule' | 'options' | 'answer' | 'subject' | 'say'>, chosen: number, viz: TunnelViz | null): LessonVoice {
  const right = q.options[q.answer]?.text ?? '';
  const plain = (t: string): string => (q.subject === 'ingles' ? noLooseEnglish(t, right) : t);
  // A tela mostra a armadilha. A voz fala o mesmo texto. "Quase!" no lugar dela deixa ele lendo uma coisa e ouvindo outra.
  const trap = plain(q.options[chosen]?.trap || q.why);
  return {
    trap: cap(spoken(trap)),
    steps: steps({ ...q, why: plain(q.why) }, viz).map((s) => cap(s.replace(/\.\.+$/, '.'))),
    end: q.subject === 'ingles' && q.say ? '' : right.length > 40 ? 'É esta aqui!' : `A resposta é: ${spoken(right)}.`,
  };
}
