// Resumo da semana (Telegram: "semana"): lê os últimos 7 dias e os 7 antes deles e monta o texto em weekText.ts.
import { getFirestore } from 'firebase-admin/firestore';
import { addDays } from './clock';
import { childName } from './telegramApi';
import { weekText, type WeekDay, type WeekItem, type WeekLevel } from './weekText';

type Row = Record<string, unknown>;

/** A semana que termina em `today` (inclusive). */
export async function weekReportText(uid: string, today: string): Promise<string> {
  const db = getFirestore();
  const from = addDays(today, -6);
  const early = addDays(from, -7);
  // por userId só: com a data junto o Firestore pediria um índice novo, e são poucas sessões por dia
  const log = await db.collection('answerLog').where('userId', '==', uid).get();
  const items: WeekItem[] = [];
  const before: WeekItem[] = [];
  for (const doc of log.docs) {
    const s = doc.data();
    const date = String(s.date ?? '');
    if (date < early || date > today) continue;
    const rows = (Array.isArray(s.items) ? s.items : []) as Row[];
    const list = rows.map((x): WeekItem => ({
      date, game: String(s.game ?? ''), skill: String(x.skill ?? ''), ok: x.ok === true, valid: x.valid === true,
      ...(typeof x.why === 'string' ? { why: x.why } : {}), key: typeof x.key === 'number' ? x.key : -1,
      ...(typeof x.trap === 'string' ? { trap: x.trap } : {}),
    }));
    (date >= from ? items : before).push(...list);
  }
  const dates = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const snaps = await Promise.all(dates.map((d) => db.doc(`dailyQuizzes/${uid}_${d}`).get()));
  const days: WeekDay[] = snaps.filter((s) => s.exists).map((s) => {
    const q = s.data() as Row;
    const achado = q.kind === 'achado';
    const opened = achado ? typeof q.guess === 'number' : Array.isArray(q.answers) && q.answers.length > 0;
    return {
      date: String(q.date ?? ''), achado, completed: q.completed === true, opened,
      ...(achado && typeof q.name === 'string' ? { name: q.name } : {}),
      ...(typeof q.score === 'number' ? { score: q.score } : {}),
      ...(typeof q.totalQuestions === 'number' ? { total: q.totalQuestions } : {}),
      ...(typeof q.reflection === 'string' && q.reflection ? { reflection: q.reflection } : {}),
      ...(typeof q.resumes === 'number' ? { resumes: q.resumes } : {}),
    };
  });
  const learning = (await db.doc(`learning/${uid}`).get()).data();
  const levels = (learning?.levels as { areas?: Record<string, WeekLevel> } | undefined)?.areas;
  return weekText({ child: await childName(uid), from, to: today, items, before, days, ...(levels ? { levels } : {}) });
}
