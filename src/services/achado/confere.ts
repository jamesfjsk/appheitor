// ========================================
// Conferência de um dia de Achado escrito pela IA (scripts/achado/fabrica.mts). As mesmas regras de
// src/services/quiz/__tests__/achado.test.ts, devolvidas como lista de problemas para a IA consertar.
// O teste continua sendo o juiz final: o que for aprovado entra em FINDS e passa por ele. Módulo puro.
// ========================================

import type { Find, FindAsk } from '../../data/achados/types';
import { SKILLS } from '../answers/skills';
import { emptyLevels, START, type Levels } from '../answers/answers';
import { TUNNEL_MOLDS } from '../village/tunnelMath';
import { BOXED, buildDay, datesShown, dialTrap, isRight, trapOf, type Reply } from './session';

const SIGNS = new Set(['=', '→', '≠', '+', 'heroi']);
/** Igual para comparar: sem acento, sem pontuação, sem maiúscula. */
export const normaliza = (t: string): string =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

const rightOf = (a: FindAsk): Reply => (a.k === 'escolha' ? a.right.text : a.k === 'lacuna' ? a.right : a.k === 'rodas' ? a.value : a.items.map((x) => x.text));
/** O que conta como "a mesma pergunta" entre dias. */
export const askKey = (a: FindAsk): string => normaliza(a.ask + (a.k === 'lacuna' ? a.text : ''));
export const asksOf = (f: Pick<Find, 'beats'>): FindAsk[] => f.beats.flatMap((b) => (typeof b.ask === 'string' ? [] : b.ask));

export interface Contexto {
  /** Desenhos que existem em obj/ (e os que a IA pediu para desenhar, num achado novo). */
  objs: ReadonlySet<string>;
  /** Perguntas que já existem em qualquer achado (askKey), para não repetir. */
  usadas: ReadonlySet<string>;
  /** Achado novo: o nome não pode aparecer antes do fim. */
  novo?: boolean;
}

/** Os problemas do dia (vazio = passou). `f` é o achado como ele chega naquele dia (visitOf). */
export function confereDia(f: Find, c: Contexto): string[] {
  const p: string[] = [];
  const obj = (id: string | undefined, onde: string): void => { if (id && !SIGNS.has(id) && !c.objs.has(id)) p.push(`${onde}: o desenho "${id}" não existe (use só os da lista)`); };

  if (f.beats.length !== 8) p.push(`são ${f.beats.length} passos; têm de ser 8`);
  if (f.beats.filter((b) => b.ask === 'volta').length !== 1 || f.beats.filter((b) => b.ask === 'sonda').length !== 1) p.push('tem de haver exatamente um passo "volta" e um "sonda"');
  if (f.beats[f.beats.length - 1]?.fact !== '') p.push('o último passo tem fact vazio ("")');
  f.beats.forEach((b, i) => { if (i < 7 && !b.fact.trim()) p.push(`passo ${i + 1}: falta o fact`); });
  if (f.mystery.options.length !== 3) p.push('o mistério tem 3 opções');
  if (!f.mystery.options[f.mystery.right]) p.push('mystery.right não aponta para uma opção');
  f.mystery.options.forEach((o) => obj(o.art, 'mistério'));
  if (new Set(f.mystery.options.map((o) => o.text)).size !== f.mystery.options.length) p.push('mistério com opção repetida');
  if (c.novo) {
    const early = JSON.stringify([f.mystery, f.beats]).toLowerCase();
    if (new RegExp(`${f.name.toLowerCase()}(?!-)`).test(early)) p.push(`o nome "${f.name}" aparece antes do fim`);
  }
  if (!f.plaque.ask.trim() || !f.plaque.title.trim() || !f.plaque.lesson.trim()) p.push('placa incompleta');
  if (f.plaque.sides && f.plaque.sides.length !== 2) p.push('placa: sides tem 2 começos');

  const vistas = new Set<string>();
  for (const a of asksOf(f)) {
    const onde = `"${a.ask}"`;
    const k = askKey(a);
    if (c.usadas.has(k) || vistas.has(k)) p.push(`${onde}: essa pergunta já existe`);
    vistas.add(k);
    if (!SKILLS[a.skill]) p.push(`${onde}: a habilidade ${a.skill} não existe`);
    if (![1, 2, 3, 4, 5].includes(a.d)) p.push(`${onde}: d vai de 1 a 5`);
    if ('art' in a) obj(a.art, onde);
    if (a.k === 'escolha' || a.k === 'lacuna') {
      const names = [rightOf(a) as string, ...a.wrong.map((w) => w.text)];
      if (new Set(names).size !== names.length) p.push(`${onde}: opção repetida`);
      if (a.wrong.length !== 2) p.push(`${onde}: são 2 opções erradas`);
      if (a.wrong.some((w) => w.trap.length < 12)) p.push(`${onde}: erro sem explicação`);
    }
    if (a.k === 'escolha') {
      [a.right.art, ...a.wrong.flatMap((w) => [w.art, ...(w.show ?? [])]), ...a.teach.art, a.teach.hide].forEach((x) => obj(x, onde));
      // português: a regra em pares no lugar dos objetos
      if (a.viz && (a.viz.k !== 'pairs' || !a.viz.rows[a.viz.hit])) p.push(`${onde}: viz só de pares (pairs), com hit numa linha`);
      if (!a.viz && !a.teach.art.length) p.push(`${onde}: a lição não tem desenho`);
      const line = (a.teach.hint ?? a.teach.text).toLowerCase();
      if (line.includes(a.right.text.toLowerCase())) p.push(`${onde}: a dica do primeiro erro diz a resposta`);
      if (!a.teach.hint) p.push(`${onde}: falta teach.hint (a dica do primeiro erro)`);
      for (const w of a.wrong) if (a.right.art && a.right.art !== a.art && w.show?.includes(a.right.art)) p.push(`${onde}: "${w.text}" mostra o desenho da resposta`);
    }
    if (a.k === 'lacuna') {
      if (a.text.split('___').length !== 2) p.push(`${onde}: a frase tem um só ___`);
      if (!a.rule.rows[a.rule.hit]) p.push(`${onde}: rule.hit fora das linhas`);
    }
    if (a.k === 'ordem') {
      a.items.forEach((x) => obj(x.art, onde));
      if (a.items.length < 3 || a.items.length > 5) p.push(`${onde}: ordem com 3 a 5 itens`);
      if (a.spans.length !== a.items.length - 1) p.push(`${onde}: spans tem um a menos que items`);
      // sem a data na placa, a ordem não pode pedir um número que o dia não contou antes (16/12/2026)
      if (!datesShown(a)) {
        const i = f.beats.findIndex((b) => Array.isArray(b.ask) && b.ask.includes(a));
        const antes = JSON.stringify([f.mystery, f.beats.slice(0, Math.max(0, i))]).replace(/(\d)\.(\d)/g, '$1$2');
        for (const x of a.items) if (!/º/.test(x.when)) for (const n of x.when.replace(/(\d)\.(\d)/g, '$1$2').match(/\d+/g) ?? [])
          if (!antes.includes(n)) p.push(`${onde}: "${x.text}" pede ${x.when}, que o dia não contou antes (ou use datas em todas as placas)`);
      }
    }
    if (a.k === 'rodas') {
      if (!Number.isInteger(a.value) || a.value < 1 || a.value > 99) p.push(`${onde}: ${a.value} não cabe nas rodas (1 a 99)`);
      if (a.traps?.[a.value]) p.push(`${onde}: a certa está marcada como erro`);
      for (const [n, t] of Object.entries(a.traps ?? {})) if (t.length < 12) p.push(`${onde}: o erro ${n} sem explicação`);
      const s = a.show;
      if (s.k === 'caixas') {
        if (Math.ceil(s.total / s.per) !== a.value) p.push(`${onde}: ${s.total} em caixas de ${s.per} não dá ${a.value}`);
        if (!BOXED[s.thing ?? 'dente']) p.push(`${onde}: caixas só de ${Object.keys(BOXED).join(' ou ')}`);
      } else if (s.k === 'pulos') {
        if (s.jumps.length !== s.stops.length - 1) p.push(`${onde}: pulos: jumps tem um a menos que stops`);
      } else if (s.k === 'desenho') {
        for (const st of s.steps) {
          if (st.viz.k === 'grid') { const t = st.viz.thing; if (t.startsWith('obj:')) obj(t.slice(4), onde); }
          else if (st.viz.k !== 'bar') p.push(`${onde}: desenho só de grid ou bar`);
        }
      } else p.push(`${onde}: show.k é caixas, pulos ou desenho`);
      for (let n = 0; n < 100; n++) if (n !== a.value && !dialTrap(a, n)) { p.push(`${onde}: ${n} sem explicação`); break; }
    }
  }
  if (p.length) return p;

  // jogar: cada nível de criança, a certa passa e cada erro tem explicação
  const kid = (th: number): Levels => ({ ...emptyLevels(), areas: Object.fromEntries(['matematica', 'ingles', 'portugues', 'mundo', 'leitura', 'logica'].map((ar) => [ar, { ...START, th, n: 30 }])) });
  const kids = [undefined, kid(1.2), kid(2.6), kid(4.4)];
  for (let seed = 1; seed <= 40; seed++) {
    let steps;
    try { steps = buildDay(f, seed, { levels: kids[seed % 4], weak: seed % 2 ? [TUNNEL_MOLDS[seed % TUNNEL_MOLDS.length]!.rule] : [] }); } catch (e) { p.push(`não monta o dia: ${(e as Error).message}`); break; }
    for (const s of steps) {
      const right = rightOf(s.ask);
      if (!isRight(s.ask, right)) { p.push(`"${s.ask.ask}": a certa não passa`); break; }
      for (const t of s.ask.k === 'escolha' || s.ask.k === 'lacuna' ? s.options : []) if (t !== right && !trapOf(s.ask, t)) p.push(`"${s.ask.ask}": "${t}" sem explicação`);
    }
    if (p.length) break;
  }
  return p;
}
