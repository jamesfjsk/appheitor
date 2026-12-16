// ========================================
// O conserto do Recado: do que ele escreveu e do que o juiz corrigiu, sai um conserto por vez, com peças para encaixar.
// Também diz o que o pintor entendeu de cada coisa da cena. Módulo puro.
// ========================================
import { hearOf, type NoteScene } from '../../config/recados';
import type { NoteJudgement } from '../../types/english';
import { missingInfos, levenshtein } from './notePrecheck';
import { seededShuffle } from './shuffle';

/** falta: entra uma palavra; troca: sai uma e entra outra; final: só o fim da palavra; letra: uma letra; ordem; sobra: uma palavra a mais; ideia: a frase inteira não estava lá. */
export type FixKind = 'falta' | 'troca' | 'final' | 'letra' | 'ordem' | 'sobra' | 'ideia';

export interface Fix {
  kind: FixKind;
  /** Que coisa da cena ele conserta (0 a 2). */
  idea: number;
  /** O que cai do papel ('' quando nada cai). */
  wrong: string;
  /** O que fica no lugar, inteiro ('' na sobra). */
  right: string;
  /** Pedaços da palavra que ficam presos em volta do buraco (final e letra). */
  head: string;
  tail: string;
  /** A peça certa e as oferecidas. Na sobra, as palavras que ele pode tocar. */
  piece: string;
  options: string[];
  tip: string;
}

export interface Seg {
  text: string;
  fix?: number;
  /** Pontuação que vem colada depois da peça. */
  end?: string;
  /** Só aparece quando o conserto dela chega (frase que faltava). */
  late?: number;
}

export interface Repair {
  segs: Seg[];
  fixes: Fix[];
}

/** nada: a coisa não estava no papel; um: só uma; mancha: deu para ler, mas torto; ok: igual ao que a luneta mostrou. */
export type PaintState = 'nada' | 'um' | 'mancha' | 'ok';

const MAX_FIXES = 4;
const words = (s: string): string[] => s.split(/\s+/).filter(Boolean);
const key = (w: string): string => w.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9'à-ÿ]/g, '');
const bare = (w: string): string => w.replace(/^[^A-Za-z0-9À-ÿ']+|[^A-Za-z0-9À-ÿ']+$/g, '');
const same = (a: string[], b: string[]): boolean => a.length === b.length && [...a].map(key).sort().join(' ') === [...b].map(key).sort().join(' ');

type Op = { l: string[]; r: string[]; same: boolean };

/** Trechos iguais e trechos mudados, na ordem. */
function diff(a: string[], b: string[]): Op[] {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = cmp(a[i]!) === cmp(b[j]!) ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const ops: Op[] = [];
  const push = (l: string | null, r: string | null, eq: boolean): void => {
    const last = ops[ops.length - 1];
    const op = last && last.same === eq ? last : (ops.push({ l: [], r: [], same: eq }), ops[ops.length - 1]!);
    if (l !== null) op.l.push(l);
    if (r !== null) op.r.push(r);
  };
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && cmp(a[i]!) === cmp(b[j]!)) push(a[i++]!, b[j++]!, true);
    else if (j >= m || (i < n && dp[i + 1]![j]! >= dp[i]![j + 1]!)) push(a[i++]!, null, false);
    else push(null, b[j++]!, false);
  }
  return ops;
}

/** "the on bed" vira "on the bed": duas mudanças que são a mesma troca de lugar. */
function joinOrder(ops: Op[]): Op[] {
  const out: Op[] = [];
  for (let i = 0; i < ops.length; i++) {
    const [a, mid, b] = [ops[i]!, ops[i + 1], ops[i + 2]];
    if (!a.same && mid?.same && b && !b.same && mid.l.length <= 3) {
      const l = [...a.l, ...mid.l, ...b.l], r = [...a.r, ...mid.r, ...b.r];
      if (same(l, r)) { out.push({ l, r, same: false }); i += 2; continue; }
    }
    out.push(a);
  }
  return out;
}

const SETS = [['is', 'are', 'am'], ['in', 'on', 'under', 'at'], ['my', 'your', 'his'], ['i', 'he', 'they'], ['do', 'does'], ['have', 'has'], ['one', 'two', 'three', 'four']];
const NEXT_TO: Record<string, string[]> = { to: ['for', 'the'], a: ['an', 'is'], an: ['a', 'is'], the: ['to', 'is'], of: ['to', 'the'] };
const VOWELS = 'aeiou', CONS = 'nmbdptrslkgfcvhwy';

function near(letter: string, not: string): string[] {
  const pool = VOWELS.includes(letter) ? VOWELS : CONS;
  return [...pool].filter((c) => c !== letter && c !== not.toLowerCase()).slice(0, 2);
}

/** Uma letra trocada ou esquecida: o resto da palavra fica no papel. */
function oneLetter(wrong: string, right: string): { head: string; tail: string; letter: string; was: string } | null {
  const [w, r] = [wrong.toLowerCase(), right.toLowerCase()];
  if (w.length === r.length) {
    const at = [...r].map((c, i) => (c === w[i] ? -1 : i)).filter((i) => i >= 0);
    if (at.length === 1) return { head: right.slice(0, at[0]), tail: right.slice(at[0]! + 1), letter: r[at[0]!]!, was: w[at[0]!]! };
  }
  if (r.length === w.length + 1) for (let i = r.length - 1; i >= 0; i--) if (r.slice(0, i) + r.slice(i + 1) === w) return { head: right.slice(0, i), tail: right.slice(i + 1), letter: r[i]!, was: '' };
  return null;
}

// "to" + ação: no começo do pedaço ("to make") ou logo depois de want/need ("need to go"); nunca "go to the park"
const CAN = new Set(['can', "can't", 'cannot', 'cant']);
/** A ação com -s errado: cuts, washes, fries. */
const comS = (acao: string): string[] => [`${acao}s`, `${acao}es`, ...(/[^aeiou]y$/i.test(acao) ? [`${acao.slice(0, -1)}ies`] : [])];
/** No papel dele, o can vem logo antes, ou duas antes: "can not to", e na pergunta "Can I eat", "Can Dad cut". */
const depoisDoCan = (before: string, before2: string): boolean =>
  CAN.has(key(before)) || (CAN.has(key(before2)) && (key(before) === 'not' || ['i', 'you', 'we', 'they', 'he', 'she', 'it'].includes(key(before)) || /^[A-Z]/.test(before)));
const NAO_PODE = /\b(?:can['’]t|cant|cannot|can not)\b/gi;
/** can't, cannot e can not estão todos certos: o juiz trocar "can't" por "can not" não vira conserto (14/12). */
function mesmaForma(answer: string, corrected: string): string {
  const dele = answer.match(NAO_PODE) ?? [];
  // só quando são os mesmos lugares: o juiz não pôs nem tirou nenhum
  if (!dele.length || (corrected.match(NAO_PODE) ?? []).length !== dele.length) return corrected;
  let i = 0;
  return corrected.replace(NAO_PODE, () => dele[i++]!);
}
/** "cant" sem apóstrofo é o mesmo can't: o conserto ensina o "to" que sobra, não o apóstrofo. */
const cmp = (w: string): string => (key(w) === 'cant' ? "can't" : key(w));
const NAO_ACAO = new Set(['the', 'a', 'an', 'my', 'your', 'our', 'his', 'her', 'their', 'some']);
const isAction = (next: string, scene: NoteScene): boolean =>
  !NAO_ACAO.has(key(next)) && scene.ideas.some((i) => new RegExp(`(?:^|\\b(?:want|wants|need|needs) )to ${key(next)}(?: |$)`, 'i').test(i.chunk));

function makeFix(l: string[], r: string[], before: string, after: string, idea: number, scene: NoteScene, seed: number, before2 = ''): Fix {
  const wrong = l.map(bare).join(' '), right = r.map(bare).join(' ');
  const mk = (f: Partial<Fix> & Pick<Fix, 'kind' | 'piece' | 'tip'>, others: string[]): Fix => {
    // a peça de duas palavras só concorre com peças do mesmo tamanho
    const long = scene.ideas.map((i) => i.chunk).filter((c) => words(c).length > 1);
    const few = (): boolean => new Set([...others.filter(Boolean).map((o) => o.toLowerCase()), f.piece.toLowerCase(), wrong.toLowerCase()]).size < 4;
    // primeiro as do mesmo tamanho; as outras peças da cena só se ainda faltar opção
    if (few() && r.length > 1) others = [...others, ...long.filter((c) => words(c).length === r.length)];
    // palavra sozinha concorre com palavrinhas, não com uma frase da cena
    // (palavras que não cabem no lugar de um artigo ou de "my": a reserva nunca é outra resposta certa)
    if (few() && words(f.piece).length === 1) others = [...others, 'is', 'to', 'of', 'are'];
    if (few()) others = [...others, ...long];
    // a peça certa com maiúscula não pode se entregar: as outras vêm com maiúscula também
    const cap = (o: string): string => (/^[A-Z]/.test(f.piece) ? o.charAt(0).toUpperCase() + o.slice(1) : o);
    const options = seededShuffle([...new Set([f.piece, ...others.filter((o) => o && o.toLowerCase() !== wrong.toLowerCase() && o.toLowerCase() !== f.piece.toLowerCase()).map(cap)])].slice(0, 3), seed);
    return { idea, wrong, right, head: '', tail: '', options, ...f };
  };
  if (!right) {
    const row = [...new Set([before, wrong, after].map(bare).filter(Boolean))];
    return { kind: 'sobra', idea, wrong, right, head: '', tail: '', piece: wrong, options: row, tip: key(wrong) === 'to' ? (depoisDoCan(before, before2) ? 'Depois do can, a ação vem sem to. O que sobra?' : 'Depois vem coisa, não ação. O que sobra?') : 'Tem uma palavra sobrando. Toque nela.' };
  }
  if (same(l, r) && l.length > 1) {
    const flip = [...r].map(bare).reverse().join(' ');
    const turn = [...r.slice(1), r[0]!].map(bare).join(' ');
    return mk({ kind: 'ordem', piece: right, tip: 'As palavras trocaram de lugar.' }, [flip, turn]);
  }
  if (l.length === 1 && r.length === 1) {
    const suf = ['s', 'es'].find((x) => right.toLowerCase() === wrong.toLowerCase() + x);
    const who = ['he', 'she', 'it'].includes(key(before));
    if (suf) return { ...mk({ kind: 'final', piece: suf, tip: who ? 'He, she, it: a ação ganha um final.' : 'Mais de um? A palavra ganha um final.' }, ['s', 'es', '’s']), head: right.slice(0, -suf.length), options: seededShuffle(['s', 'es', '’s'], seed) };
    const one = right.length > 2 ? oneLetter(wrong, right) : null;
    if (one) return { ...mk({ kind: 'letra', piece: one.letter, tip: 'Olhe letra por letra.' }, near(one.letter, one.was)), head: one.head, tail: one.tail };
  }
  const k = key(right);
  const set = SETS.find((s) => s.includes(k));
  const chunks = scene.ideas.map((i) => i.chunk).filter((c) => words(c).length === r.length);
  // "wants to": as outras são o mesmo pedaço com o final ou o "to" trocado
  const sized = (xs: string[]): string[] => xs.filter((x) => words(x).length === r.length);
  const morph = r.length > 1 ? [...r.map((_, i) => r.map((w, n) => (n !== i || bare(w).length < 3 ? bare(w) : bare(w).endsWith('s') ? bare(w).slice(0, -1) : `${bare(w)}s`)).join(' ')), ...r.some((w) => key(w) === 'to') ? [r.filter((w) => key(w) !== 'to').map(bare).join(' ')] : []] : [];
  const others = NEXT_TO[k] ?? set ?? [...sized(scene.ideas[idea]!.decoys), ...morph, ...chunks, ...scene.ideas.flatMap((i) => words(hearOf(i)).map(bare)).filter((w) => w.length > 3 && r.length === 1), ...(r.length === 1 ? scene.extra : [])];
  const semFinal = depoisDoCan(before, before2) && comS(right.toLowerCase()).includes(wrong.toLowerCase());
  // can + ação: as outras opções são as formas erradas da mesma ação, não palavras soltas da cena
  if (semFinal) return mk({ kind: 'troca', piece: right, tip: 'Depois do can, a ação fica sem final.' }, [`to ${right}`, `${right}ing`]);
  // o can que faltou ou ganhou -s: a escolha é entre can, can't e to
  if (CAN.has(k) && (!wrong || key(wrong) === 'cans')) return mk({ kind: wrong ? 'troca' : 'falta', piece: right, tip: wrong ? 'O can nunca ganha final.' : 'Consegue ou não consegue? Falta o can.' }, ['can', "can't", 'to']);
  const tip = k === 'to' ? (isAction(after, scene) ? `“${bare(after)}” é ação. O que vem antes?` : 'Falta uma palavrinha aqui.')
    : k === 'a' || k === 'an' ? 'É uma coisa só: a ou an?'
      : NEXT_TO[k] ? 'Falta uma palavrinha aqui.'
        : SETS[1]!.includes(k) ? 'Onde está? Olhe a cena.'
          : SETS[0]!.includes(k) ? 'Quem é? am, is ou are.'
            : levenshtein(wrong.toLowerCase(), right.toLowerCase()) <= 2 && wrong ? 'Quase essa palavra.' : 'Olhe a cena: qual serve?';
  return mk({ kind: wrong ? 'troca' : 'falta', piece: right, tip }, others);
}

/** Frase do modelo a que cada palavra corrigida pertence (-1 quando não bate com nenhuma). */
function ideaOfWords(right: string[], scene: NoteScene): number[] {
  const model = scene.say.flatMap((s, i) => words(s).map((w) => ({ w, i })));
  const out = new Array<number>(right.length).fill(-1);
  const n = right.length, m = model.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = key(right[i]!) === key(model[j]!.w) ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (key(right[i]!) === key(model[j]!.w)) { out[i] = model[j]!.i; i++; j++; }
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  // a palavra que não bate segue a vizinha mais perto
  for (let x = 0; x < n; x++) if (out[x]! < 0) for (let d = 1; d < n; d++) { const v = out[x - d] ?? -1, u = out[x + d] ?? -1; if (v >= 0 || u >= 0) { out[x] = v >= 0 ? v : u; break; } }
  return out;
}

const ideaFix = (scene: NoteScene, idea: number, seed: number): Fix => {
  const it = scene.ideas[idea]!;
  return { kind: 'ideia', idea, wrong: '', right: it.chunk, head: '', tail: '', piece: it.chunk, options: seededShuffle([it.chunk, ...it.decoys], seed + idea), tip: 'Isto não estava no papel.' };
};

/** Que coisas da cena o texto dele diz, pelo juiz. */
function saidIdeas(j: NoteJudgement, scene: NoteScene): boolean[] {
  // pela posição: plano antigo pode guardar o pt de antes de uma revisão do texto
  if (j.ideas && j.ideas.length === scene.ideas.length) return j.ideas.map((i) => j.isEnglish && i.ok);
  const miss = new Set(j.missing.map((m) => m.toLowerCase()));
  return scene.ideas.map((i) => j.isEnglish && !miss.has(i.pt.toLowerCase()));
}

/** O juiz às vezes deixa passar uma palavrinha no texto corrigido. O papel nunca termina errado: to antes da ação da cena, a e an, e o plural depois do número. */
function mend(text: string, scene: NoteScene): string {
  let out = text;
  for (const { chunk } of scene.ideas) {
    const w = words(chunk);
    // "to go" na peça: "want go" ou "wants go" vira "wants to go"
    const t = w.indexOf('to');
    const verb = w[t + 1];
    if (t >= 0 && verb) out = out.replace(new RegExp(`\\b(want|need|wants|needs) ${verb}\\b`, 'gi'), `$1 to ${verb}`);
    // "can cut" na peça: "can to cut" e "can cuts" voltam a "can cut" (e o mesmo com can't e na pergunta "Can I eat")
    const c = w.findIndex((x) => CAN.has(key(x)));
    const quem = ['i', 'you', 'we', 'they', 'he', 'she', 'it'];
    const nome = c >= 0 && /^[A-Z][a-z]+$/.test(bare(w[c + 1] ?? '')) && !quem.includes(key(w[c + 1] ?? '')) ? bare(w[c + 1]!) : '';
    const vi = c >= 0 && (quem.includes(key(w[c + 1] ?? '')) || nome) ? c + 2 : c + 1;
    const acao = c >= 0 ? bare(w[vi] ?? '') : '';
    if (/^[a-z]+$/i.test(acao)) {
      // "cant" sem apóstrofo e "can not" separado também (é como se escreve "não pode" palavra por palavra)
      // quem pode ser o nome da peça ("Can Dad to cut"); "the can to" é a lata, não o poder: fica
      const pode = `(?<!\\b(?:the|a|an|this|that|my|your|his|her|our|their) )\\b(can|can['’]t|cant|cannot|can not)((?: (?:i|you|we|they|he|she|it${nome ? `|${nome}` : ''}))?)`;
      out = out.replace(new RegExp(`${pode} to ${acao}\\b`, 'gi'), `$1$2 ${acao}`);
      // o -s só sai quando vem a mesma palavra da peça depois ("can cuts the"): "Can pets eat" fica como está
      const prox = bare(w[vi + 1] ?? '');
      if (prox) out = out.replace(new RegExp(`${pode} (?:${comS(acao).join('|')}) ${prox}\\b`, 'gi'), `$1$2 ${acao} ${prox}`);
    }
    w.forEach((x, i) => {
      const next = w[i + 1];
      const lx = x.toLowerCase();
      // "A pink cake" na peça: o artigo do texto dele vira o certo, com a maiúscula que ele usou
      if (next && (lx === 'a' || lx === 'an')) out = out.replace(new RegExp(`\\b(?:a|an) ${next}\\b`, 'gi'), (m) => `${m[0] === m[0]!.toUpperCase() ? lx[0]!.toUpperCase() + lx.slice(1) : lx} ${next}`);
      // "three eggs": "three egg" ou "3 egg" ganha o plural (só o algarismo do mesmo número: "1 egg" fica)
      const digit = SETS[6]!.indexOf(lx) + 1;
      if (next && digit > 1 && next.endsWith('s')) out = out.replace(new RegExp(`\\b(${lx}|${digit}) ${next.slice(0, -1)}\\b`, 'gi'), `$1 ${next}`);
    });
  }
  return out;
}

/** "ned boot" vira dois consertos, quando cada palavra é quase a certa. */
const splitPairs = (ops: Op[]): Op[] => ops.flatMap((o) => (!o.same && o.l.length > 1 && o.l.length === o.r.length && o.l.every((w, i) => levenshtein(key(w), key(o.r[i]!)) <= 2) && !same(o.l, o.r)
  ? o.l.map((w, i) => ({ l: [w], r: [o.r[i]!], same: key(w) === key(o.r[i]!) })) : [o]));

export function repairOf(answer: string, j: NoteJudgement, scene: NoteScene, seed: number): Repair {
  const empty: Seg[] = [];
  const missing = (has: string): number[] => {
    const infos = scene.ideas.map((i) => ({ pt: i.pt, en: i.keys }));
    const absent = new Set(missingInfos(has, infos).map((m) => m.pt));
    return saidIdeas(j, scene).flatMap((ok, i) => (!ok && absent.has(scene.ideas[i]!.pt) ? [i] : []));
  };
  const addIdea = (segs: Seg[], fixes: Fix[], i: number): void => {
    const [head, tail] = scene.say[i]!.split(scene.ideas[i]!.chunk);
    const last = segs[segs.length - 1];
    // a frase de antes ganha o ponto que faltava
    if (last && !/[.,!?]$/.test(last.text + (last.end ?? ''))) { if (last.fix === undefined) last.text += '.'; else last.end = '.'; }
    const at = fixes.push(ideaFix(scene, i, seed)) - 1;
    // o que vem depois da peça: o ponto cola nela; palavra ("first.") vem com espaço
    const rest = (tail ?? '').trim();
    segs.push({ text: head!.trim(), late: at }, { text: '', fix: at, late: at, end: !rest || /^[.,!?]/.test(rest) ? rest : ` ${rest}` });
  };
  const addIdeas = (segs: Seg[], fixes: Fix[], which: number[]): void => which.forEach((i) => addIdea(segs, fixes, i));
  if (!j.isEnglish) {
    const fixes: Fix[] = [];
    addIdeas(empty, fixes, [0, 1, 2]);
    return { segs: empty, fixes };
  }
  if (j.score >= 3) return { segs: [{ text: answer }], fixes: [] };

  // pontuação solta e emoji colam na palavra de antes ou saem: nunca viram peça
  const tidy = (s: string): string[] => words(s.replace(/\s+([.,!?;:]+)/g, '$1')).filter((w) => key(w));
  const left = tidy(answer), right = tidy(mend(mesmaForma(answer, (j.corrected || answer).trim()), scene));
  // "An" no começo da frase dele vira "A", não "a": a maiúscula que ele usou fica
  // só no começo da frase: "I need I lamp" vira "my lamp", nunca "My lamp"
  const ops = splitPairs(joinOrder(diff(left, right))).map((o, n, all) => {
    const prev = all[n - 1];
    const opens = !prev || /[.!?]$/.test(prev.l[prev.l.length - 1] ?? prev.r[prev.r.length - 1] ?? '');
    return opens && !o.same && /^[A-Z]/.test(o.l[0] ?? '') && /^[a-z]/.test(o.r[0] ?? '')
      ? { ...o, r: [o.r[0]![0]!.toUpperCase() + o.r[0]!.slice(1), ...o.r.slice(1)] } : o;
  });
  // sobrou quase nada do que ele escreveu: o papel começa limpo
  const kept = ops.reduce((n, o) => n + (o.same ? o.r.length : 0), 0);
  if (kept < right.length * 0.34) {
    const fixes: Fix[] = [];
    addIdeas(empty, fixes, [0, 1, 2]);
    return { segs: empty, fixes };
  }
  const ideas = ideaOfWords(right, scene);
  const segs: Seg[] = [];
  const fixes: Fix[] = [];
  // trocar a frase inteira não é uma peça: ela sai do papel e ele monta de novo
  const broken = new Set<number>();
  let pos = 0;
  for (const op of ops) { if (!op.same && op.r.length > 3) for (let k = 0; k < op.r.length; k++) if ((ideas[pos + k] ?? -1) >= 0) broken.add(ideas[pos + k]!); pos += op.r.length; }
  let at = 0; // posição no texto corrigido
  ops.forEach((op, n) => {
    if (!op.same && op.r.length > 3) { at += op.r.length; return; }
    if (broken.size) {
      const own = op.r.map((_, k) => broken.has(ideas[at + k] ?? -1));
      if (own.some(Boolean) || (!op.r.length && broken.has(ideas[at] ?? ideas[at - 1] ?? -1))) {
        if (op.same) { const rest = op.l.filter((_, k) => !own[k]).join(' '); if (rest) segs.push({ text: rest }); }
        at += op.r.length;
        return;
      }
    }
    if (op.same) { segs.push({ text: op.l.join(' ') }); at += op.r.length; return; }
    // "But", "And" ou "So" que o juiz pôs no começo é estilo: a frase dele já está certa sem
    if (!op.l.length && op.r.length === 1 && LINKS.has(key(op.r[0]!))) { at += 1; return; }
    const prev = ops[n - 1]?.l.slice(-1)[0] ?? '', next = ops[n + 1]?.l[0] ?? '';
    const idea = ideas[at] ?? ideas[at - 1] ?? -1;
    at += op.r.length;
    if (fixes.length >= MAX_FIXES) { segs.push({ text: op.r.join(' ') }); return; }
    // palavra a mais perto do fim pertence à coisa de antes
    const prev2 = prev ? (ops[n - 1]!.l.length > 1 ? ops[n - 1]!.l[ops[n - 1]!.l.length - 2]! : ops[n - 2]?.l.slice(-1)[0] ?? '') : '';
    fixes.push(makeFix(op.l, op.r, prev, next, Math.max(0, idea), scene, seed + n, prev2));
    // o ponto vem da correção; se o juiz o tirou, fica o que ele tinha escrito
    const mark = (w?: string): string | undefined => /[.,!?]+$/.exec(w ?? '')?.[0];
    let end = mark(op.r[op.r.length - 1]) ?? mark(op.l[op.l.length - 1]) ?? '';
    // a palavra que sobra leva o ponto dela para o que vem antes: nunca "hands.." nem "eggs,."
    const before = segs[segs.length - 1];
    if (!op.r.length && end && before) {
      const tail = mark(before.fix === undefined ? before.text : before.end);
      if (tail && /[.!?]/.test(tail)) end = '';
      else if (tail && before.fix === undefined) before.text = before.text.slice(0, -tail.length);
    }
    segs.push({ text: op.l.join(' '), fix: fixes.length - 1, end });
  });
  addIdeas(segs, fixes, [...new Set([...broken, ...missing(right.join(' '))])].sort());
  return { segs, fixes };
}

const LINKS = new Set(['and', 'but', 'so', 'then', 'also']);

const isSmall = (w: string): boolean => !w || words(w).every((x) => key(x) in NEXT_TO || SETS.some((s) => s.includes(key(x))));

/**
 * A nota do pagamento, presa ao que ele vê na pintura. O juiz às vezes dá 1 para quem só errou letra ou palavrinha;
 * se as três coisas estão na pintura e faltou só isso, vale 2. Nunca baixa a nota.
 */
export function fairScore(j: NoteJudgement, repair: Repair): NoteJudgement['score'] {
  // o juiz tirou ponto só por um "But" ou "And" que o conserto não pede: nada a consertar e nada faltando vale 3
  // (só quando todo erro que o juiz listou é esse: um "But" ou "And" na frente de uma frase que já estava certa)
  const onlyLink = (e: NoteJudgement['errors'][number]): boolean => {
    const a = words(e.wrong).map(key).filter(Boolean), b = words(e.fix).map(key).filter(Boolean);
    return b.length === a.length + 1 && LINKS.has(b[0]!) && b.slice(1).join(' ') === a.join(' ');
  };
  if (j.isEnglish && j.score === 2 && repair.fixes.length === 0 && !j.missing.length && j.errors.every(onlyLink)) return 3;
  if (!j.isEnglish || j.score !== 1 || repair.fixes.length > 2) return j.score;
  const light = repair.fixes.every((f) => f.kind !== 'ideia' && (f.kind === 'falta' || f.kind === 'troca' ? (isSmall(f.right) && isSmall(f.wrong)) || (f.wrong !== '' && levenshtein(f.wrong.toLowerCase(), f.right.toLowerCase()) <= 2) : true));
  return light ? 2 : 1;
}

/** O que está pintado agora: `done` consertos já feitos. */
export function paintingOf(scene: NoteScene, repair: Repair, done: number): PaintState[] {
  return scene.ideas.map((idea, i) => {
    const left = repair.fixes.filter((f, n) => n >= done && f.idea === i);
    if (!left.length) return 'ok';
    if (left.some((f) => f.kind === 'ideia')) return 'nada';
    if (idea.um && left.some((f) => f.kind === 'final')) return 'um';
    return 'mancha';
  });
}

/** O papel inteiro depois de tudo consertado. */
export function finalText(repair: Repair): string {
  // a palavra que sobrou sai, mas o ponto que ela levava fica
  return repair.segs.map((s) => (s.fix === undefined ? s.text : (repair.fixes[s.fix]!.right || '') + (s.end ?? ''))).filter(Boolean).join(' ').replace(/\s+([.,!?])/g, '$1').trim();
}
