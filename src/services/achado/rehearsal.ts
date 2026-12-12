// Ensaio do museu (só em desenvolvimento, ?museu=1): o dia fica neste navegador no mesmo formato do banco,
// e nada vai para o banco nem é pago. ?museu=zera esvazia o museu para jogar o dia outra vez.
import type { AnswerItem } from '../answers/answers';
import { readDay, type AchadoDay } from './record';
import type { DayStore } from './dayStore';

const KEY = (uid: string): string => `mm_achado_ensaio_${uid}`;

/** Peça do ensaio antigo ({find, date, text}): vira um dia feito. */
function fromOld(raw: unknown, uid: string): AchadoDay | null {
  const e = raw as { find?: unknown; date?: unknown; text?: unknown } | null;
  if (!e || typeof e.find !== 'string' || typeof e.date !== 'string' || typeof e.text !== 'string') return null;
  return { kind: 'achado', v: 1, userId: uid, date: e.date, find: e.find, rev: '', plan: [], steps: [], items: [], completed: true, status: 'completed', reflection: e.text };
}

export function readRehearsal(uid: string): AchadoDay[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY(uid)) || '[]');
    return Array.isArray(raw) ? raw.flatMap((x) => readDay(x) ?? fromOld(x, uid) ?? []) : [];
  } catch {
    return [];
  }
}

function keep(uid: string, days: AchadoDay[]): void {
  try {
    localStorage.setItem(KEY(uid), JSON.stringify(days));
  } catch { /* sem espaço: o ensaio dura até fechar a aba */ }
}

function patchDay(uid: string, date: string, f: (d: AchadoDay) => AchadoDay): void {
  keep(uid, readRehearsal(uid).map((d) => (d.date === date ? f(d) : d)));
}

/** Regras em que ele errou no Túnel, deste aparelho: uma delas volta no meio do achado. */
export function weakRules(uid: string | null | undefined): string[] {
  try {
    const { weak } = JSON.parse(localStorage.getItem(`mm_tunnel_${uid}`) || '{}') as { weak?: unknown };
    return Array.isArray(weak) ? weak.filter((r): r is string => typeof r === 'string') : [];
  } catch {
    return [];
  }
}

/** O que o ensaio teria pago e mandado ao registro: os roteiros de teste conferem aqui. */
interface Spy { pago: Array<{ date: string; gold: number; xp: number }>; registro: AnswerItem[][] }
const spy = (): Spy => {
  const w = window as unknown as { __achadoEnsaio?: Spy };
  w.__achadoEnsaio ??= { pago: [], registro: [] };
  return w.__achadoEnsaio;
};

export const rehearsalStore: DayStore = {
  async load(uid) {
    if (new URLSearchParams(window.location.search).get('museu') === 'zera' && !sessionStorage.getItem('mm_achado_zerou')) {
      // uma vez por aba: recarregar no meio do dia não pode apagar o dia
      sessionStorage.setItem('mm_achado_zerou', '1');
      localStorage.removeItem(KEY(uid));
    }
    return { days: readRehearsal(uid), oldDone: false };
  },
  async begin(day) {
    const found = readRehearsal(day.userId).find((d) => d.date === day.date);
    if (found) return found;
    keep(day.userId, [...readRehearsal(day.userId), day]);
    return day;
  },
  async save(uid, date, patch) {
    // dia terminado não muda mais: uma aba antiga não reescreve as respostas
    patchDay(uid, date, (d) => (d.completed ? d : { ...d, ...patch }));
  },
  async resumed(uid, date) {
    patchDay(uid, date, (d) => ({ ...d, resumes: (d.resumes ?? 0) + 1 }));
  },
  async finish(day, patch, log) {
    const now = readRehearsal(day.userId).find((d) => d.date === day.date);
    if (now?.completed) return;
    spy().pago.push({ date: day.date, gold: patch.goldEarned ?? 0, xp: patch.xpEarned ?? 0 });
    patchDay(day.userId, day.date, (d) => ({ ...d, ...patch, afterDone: true }));
    spy().registro.push(log);
    console.info('Achado ensaio: pagaria', patch.goldEarned, 'gold e', patch.xpEarned, 'XP; registro com', log.length, 'respostas');
  },
};
