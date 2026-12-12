// O resumo da semana para o pai (Telegram: "semana"). Só o texto, a partir do que week.ts leu do banco:
// o registro único de respostas (answerLog), os dias (dailyQuizzes) e o nível (learning). Sem Firebase.
import { SKILL_MAP } from './skillMap';

export interface WeekItem {
  date: string;
  game: string;
  skill: string;
  ok: boolean;
  /** Pensada mesmo: nem rápida demais, nem sempre no mesmo lugar. */
  valid: boolean;
  why?: string;
  key: number;
  trap?: string;
}

export interface WeekDay {
  date: string;
  achado: boolean;
  completed: boolean;
  /** Começou e não terminou. */
  opened: boolean;
  name?: string;
  score?: number;
  total?: number;
  reflection?: string;
  resumes?: number;
}

export interface WeekLevel { th: number; sd: number; n: number }

export interface WeekInput {
  child: string;
  from: string;
  to: string;
  items: WeekItem[];
  /** A semana anterior, para comparar. */
  before: WeekItem[];
  days: WeekDay[];
  levels?: Partial<Record<string, WeekLevel>>;
}

const AREA: Record<string, string> = {
  matematica: 'Matemática', logica: 'Lógica', ingles: 'Inglês', portugues: 'Português',
  mundo: 'Ciências, história e geografia', leitura: 'Leitura', sistemas: 'Aparelhos', escolhas: 'Escolhas',
};
const GAME: Record<string, string> = { achado: 'Achado', prova: 'Prova', tunel: 'Túnel', mina: 'Mina', laboratorio: 'Laboratório' };

const dm = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const pct = (a: number, b: number): string => (b ? `${Math.round((a / b) * 100)}%` : '—');
const areaOf = (skill: string): string => SKILL_MAP[skill]?.[0] ?? 'outros';
const ruleOf = (skill: string): string => SKILL_MAP[skill]?.[1] ?? skill;
const words = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;
/** Só conta o que tem certa e foi pensado. */
const counted = (x: WeekItem): boolean => x.key >= 0 && x.valid;

function byArea(items: WeekItem[]): Map<string, { ok: number; n: number }> {
  const m = new Map<string, { ok: number; n: number }>();
  for (const x of items.filter(counted)) {
    const a = areaOf(x.skill);
    const r = m.get(a) ?? { ok: 0, n: 0 };
    r.n += 1;
    if (x.ok) r.ok += 1;
    m.set(a, r);
  }
  return m;
}

function misses(items: WeekItem[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of items.filter(counted)) if (!x.ok) m.set(x.skill, (m.get(x.skill) ?? 0) + 1);
  return m;
}

export function weekText(w: WeekInput): string {
  const out: string[] = [`Semana de ${w.child}, ${dm(w.from)} a ${dm(w.to)}`];

  // ---- o dia ----
  const days = [...w.days].sort((a, b) => a.date.localeCompare(b.date));
  const done = days.filter((d) => d.completed);
  const label = days.some((d) => d.achado) ? 'Achado do dia' : 'Prova do dia';
  out.push(`${label}: feito em ${done.length} de 7 dias${days.some((d) => d.opened && !d.completed) ? ` (${days.filter((d) => d.opened && !d.completed).length} começado e não terminado)` : ''}.`);
  for (const d of done) out.push(`- ${dm(d.date)} ${d.name ?? ''}: ${d.score ?? 0} de ${d.total ?? 0} de primeira${d.resumes ? `, saiu e voltou ${d.resumes}x` : ''}`.replace(' :', ':'));

  // ---- respostas ----
  const scored = w.items.filter((x) => x.key >= 0);
  const valid = scored.filter((x) => x.valid);
  const hurried = scored.filter((x) => !x.valid);
  if (!scored.length) {
    out.push('', 'Nenhuma resposta registrada nesta semana.');
    return out.join('\n');
  }
  const games = new Map<string, number>();
  for (const x of scored) games.set(x.game, (games.get(x.game) ?? 0) + 1);
  out.push('', `Respostas: ${scored.length} (${[...games].map(([g, n]) => `${GAME[g] ?? g} ${n}`).join(', ')}).`);
  const prev = w.before.filter(counted);
  out.push(`Certas de primeira: ${pct(valid.filter((x) => x.ok).length, valid.length)}${prev.length ? ` (semana anterior: ${pct(prev.filter((x) => x.ok).length, prev.length)})` : ''}.`);
  if (hurried.length) {
    const fast = hurried.filter((x) => x.why === 'rapida').length;
    out.push(`Não contaram: ${hurried.length} (${pct(hurried.length, scored.length)})${fast ? `, ${fast} ${fast === 1 ? 'rápida' : 'rápidas'} demais para ter lido` : ''}${hurried.length - fast ? `, ${hurried.length - fast} sempre no mesmo lugar` : ''}.`);
  }

  // ---- por matéria ----
  const now = byArea(w.items);
  const then = byArea(w.before);
  out.push('', 'Por matéria (certas de primeira, das que contaram):');
  for (const [a, r] of [...now].sort((x, y) => y[1].n - x[1].n)) {
    const b = then.get(a);
    const lv = w.levels?.[a];
    const level = lv && lv.n ? ` · nível ${lv.th.toFixed(1).replace('.', ',')} de 5${lv.n >= 12 && lv.sd <= 0.6 ? '' : ' (ainda pouco dado)'}` : '';
    out.push(`- ${AREA[a] ?? a}: ${r.ok} de ${r.n}, ${pct(r.ok, r.n)}${b?.n ? ` (antes ${pct(b.ok, b.n)})` : ''}${level}`);
  }

  // ---- o que voltou e o que melhorou ----
  const miss = misses(w.items);
  const missBefore = misses(w.before);
  const hard = [...miss].sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (hard.length) out.push('', `Errou mais: ${hard.map(([s, n]) => `${ruleOf(s)} (${n}x)`).join('; ')}.`);
  const fixed = [...missBefore.keys()].filter((s) => !miss.has(s) && valid.some((x) => x.skill === s && x.ok));
  if (fixed.length) out.push(`Melhorou: ${fixed.slice(0, 4).map(ruleOf).join('; ')} (errou na semana anterior, nesta acertou de primeira).`);
  const again = [...missBefore.keys()].filter((s) => miss.has(s));
  if (again.length) out.push(`Continua difícil: ${again.slice(0, 4).map(ruleOf).join('; ')}.`);

  // ---- escrita ----
  const plaques = done.filter((d) => d.reflection);
  if (plaques.length) {
    const avg = Math.round(plaques.reduce((a, d) => a + words(d.reflection!), 0) / plaques.length);
    out.push('', `Placas que ele escreveu: ${plaques.length}, em média ${avg} palavras.`);
    for (const d of plaques) out.push(`- ${dm(d.date)}: "${d.reflection!.length > 110 ? `${d.reflection!.slice(0, 107)}...` : d.reflection}"`);
  }

  // ---- ajustes ----
  const tips: string[] = [];
  for (const [a, r] of now) {
    if (r.n >= 10 && r.ok / r.n >= 0.85) tips.push(`${AREA[a] ?? a} está fácil para ele: o jogo sobe a dificuldade sozinho; se continuar assim, vale um degrau a mais.`);
    if (r.n >= 8 && r.ok / r.n <= 0.5) tips.push(`${AREA[a] ?? a} está difícil: o jogo já desce o nível; vale ver as perguntas no painel.`);
  }
  if (hurried.length >= 5 && hurried.length / scored.length >= 0.2) tips.push('Muita resposta com pressa: vale conversar sobre ler antes de tocar.');
  if (done.length < 5) tips.push(`O dia foi feito em ${done.length} de 7: com menos de 5, o nível demora mais para ficar certo.`);
  if (tips.length) out.push('', 'Ajustes:', ...tips.map((t) => `- ${t}`));

  return out.join('\n');
}
