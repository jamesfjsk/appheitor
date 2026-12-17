// Museu: saguão, sala das peças e o achado do dia. O dia fica no banco (dayBank.ts) ou, no ensaio, neste
// navegador (rehearsal.ts): os dois guardam igual, e o museu não sabe qual está usando.
import React, { useEffect, useRef, useState } from 'react';
import { ACHADO_BANK } from '../../../config/achado';
import { useAuth } from '../../../contexts/AuthContext';
import { useClock } from '../../../contexts/ClockContext';
import { useData } from '../../../contexts/DataContext';
import { useSound } from '../../../contexts/SoundContext';
import { FINDS } from '../../../data/achados';
import type { Find, FindPlace } from '../../../data/achados/types';
import { angleOf, nextVisit, openPlaces, pickFind, roomOf, shelfOf, visitOf } from '../../../services/achado/museum';
import { bankStore } from '../../../services/achado/dayBank';
import type { DayStore } from '../../../services/achado/dayStore';
import { entriesOf, finishPatch, logItems, newDay, planOf, resumeOf, revOf, stepsFromPlan, stepsSummary, type AchadoDay, type Resume } from '../../../services/achado/record';
import { rehearsalStore, weakRules } from '../../../services/achado/rehearsal';
import { buildDay, type Step } from '../../../services/achado/session';
import { setAppBusy } from '../../../services/appUpdate';
import { getLevels } from '../../../services/answers/answerLog';
import { emptyLevels, type Levels } from '../../../services/answers/answers';
import { seedFromString } from '../../../services/english/shuffle';
import FindGame from './FindGame';
import MuseumHall from './MuseumHall';
import MuseumRoom from './MuseumRoom';
import '../../../styles/achado.css';

type View = { k: 'fora' } | { k: 'saguao' } | { k: 'sala'; place: FindPlace } | { k: 'jogo'; find: Find; shelf: string[]; day: AchadoDay; steps: Step[]; resume: Resume | null; seed: number };

const store: DayStore = ACHADO_BANK ? bankStore : rehearsalStore;

interface Props {
  /** Cada pedido da Vila abre o saguão. */
  openRequested: number;
  onComplete: () => void;
  onPending: () => void;
}

const Museum: React.FC<Props> = ({ openRequested, onComplete, onPending }) => {
  const { childUid } = useAuth();
  const { today } = useClock();
  const { setMusicDuck } = useSound();
  const { progress } = useData();
  const off = progress.quizEnabled === false;
  const [view, setView] = useState<View>({ k: 'fora' });
  const [days, setDays] = useState<AchadoDay[] | null>(null);
  /** Dia da troca: o dia em que ele já tinha feito a prova antiga. Guarda a data: aba aberta depois da meia-noite não vale para o dia seguinte. */
  const [oldDone, setOldDone] = useState<string | null>(null);
  const [levels, setLevels] = useState<Levels>(emptyLevels);
  const asked = useRef(openRequested);
  const starting = useRef(false);

  useEffect(() => {
    if (!childUid) return undefined;
    let alive = true;
    let again = 0;
    // sem as peças o museu não abre nem mexe no portão da Vila: museu vazio seria mentira
    const read = (): void => {
      void store.load(childUid, today).then((r) => {
        if (!alive) return;
        setDays(r.days);
        setOldDone(r.oldDone ? today : null);
      }).catch((e) => {
        console.error('Museu: não leu as peças', e);
        if (alive) again = window.setTimeout(read, 5000);
      });
    };
    read();
    void getLevels(childUid).then(setLevels).catch(() => undefined);
    return () => {
      alive = false;
      window.clearTimeout(again);
    };
    // o museu lê uma vez; o que muda depois, ele mesmo guarda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childUid]);
  const entries = days ? entriesOf(days) : null;
  const todayDay = days?.find((d) => d.date === today);
  // enquanto as peças não chegam, o portão da Vila não muda
  const doneToday = days ? oldDone === today || todayDay?.completed === true : undefined;
  useEffect(() => {
    if (doneToday !== undefined) (doneToday ? onComplete : onPending)();
  }, [doneToday, onComplete, onPending]);
  useEffect(() => {
    if (asked.current === openRequested) return;
    asked.current = openRequested;
    setView((v) => (v.k === 'fora' ? { k: 'saguao' } : v));
  }, [openRequested]);
  const open = view.k !== 'fora';
  useEffect(() => {
    setMusicDuck('achado', open);
    // versão nova não recarrega a página no meio do achado
    setAppBusy('achado', open);
    return () => {
      setMusicDuck('achado', false);
      setAppBusy('achado', false);
    };
  }, [open, setMusicDuck]);

  if (!childUid || !entries || view.k === 'fora') return null;
  const started = todayDay ? FINDS.find((f) => f.id === todayDay.find) : undefined;
  const base = doneToday || off ? null : started ?? pickFind(FINDS, entries, today);
  // a visita de hoje: a gravada, se o dia já começou; senão, a próxima depois das que ele terminou
  const visit = base ? (started ? todayDay?.visit ?? 0 : nextVisit(base, entries, today)) : 0;
  const waiting = base ? { find: visitOf(base, visit), base, visit } : null;

  /** Abre o dia: o que já estava gravado volta igual; senão, o dia novo é gravado antes da primeira pergunta. */
  const play = async ({ find: want, base: wantBase, visit: wantVisit }: NonNullable<typeof waiting>): Promise<void> => {
    if (starting.current) return;
    starting.current = true;
    try {
      const fresh = (f: Find): { steps: Step[]; seed: number } => {
        const seed = seedFromString(`${childUid}:${today}:${f.id}`);
        return { seed, steps: buildDay(f, seed, { levels, weak: weakRules(childUid) }) };
      };
      const mine = fresh(want);
      const day = await store.begin(newDay(childUid, today, want, mine.steps, wantVisit, angleOf(wantBase, wantVisit)));
      // outra aba ou outro aparelho já terminou o dia: nada de jogar de novo por cima
      if (day.completed) {
        setDays((all) => [...(all ?? []).filter((d) => d.date !== today), day]);
        return;
      }
      // outro aparelho pode ter aberto outro achado hoje: vale o que está gravado
      const dayBase = FINDS.find((f) => f.id === day.find);
      const find = dayBase ? visitOf(dayBase, day.visit ?? 0) : want;
      const built = find.id === want.id && (day.visit ?? 0) === wantVisit ? mine : fresh(find);
      const steps = stepsFromPlan(find, day.plan, built.steps);
      // pergunta trocada porque o texto foi corrigido: o documento passa a dizer o que ele vê agora
      const plan = planOf(find, steps);
      if (JSON.stringify(plan) !== JSON.stringify(day.plan)) {
        Object.assign(day, { plan, steps: stepsSummary(steps), rev: revOf(find) });
        void store.save(childUid, today, { plan, steps: day.steps, rev: day.rev }).catch((e) => console.warn('Museu: plano corrigido', e));
      }
      const resume = resumeOf(day, steps.length);
      if (resume) void store.resumed(childUid, today, resume.at).catch((e) => console.warn('Museu: volta', e));
      setDays((all) => [...(all ?? []).filter((d) => d.date !== today), day]);
      setView({ k: 'jogo', find, shelf: shelfOf(FINDS, entries, find.id), day, steps, resume, seed: built.seed });
    } catch (e) {
      console.error('Museu: não abriu o dia', e);
    } finally {
      starting.current = false;
    }
  };

  if (view.k === 'jogo') {
    const { find, day } = view;
    return (
      <FindGame
        find={find} levels={levels} seed={view.seed} shelf={view.shelf} steps={view.steps} resume={view.resume}
        onSave={(patch) => { void store.save(childUid, day.date, patch).catch((e) => console.warn('Museu: passo não gravou', e)); }}
        onFinish={async (r) => {
          const patch = finishPatch(day, { items: r.answers, guess: r.guess, text: r.text, seconds: r.seconds, pays: r.pays, spell: r.spell }, find.plaque.ask);
          await store.finish(day, patch, logItems(day, r.answers, r.spell?.tries));
          setDays((all) => (all ?? []).map((d) => (d.date === day.date ? { ...d, ...patch } : d)));
        }}
        onClose={() => setView({ k: 'fora' })}
      />
    );
  }
  if (view.k === 'sala') return <MuseumRoom pieces={roomOf(FINDS, entries, view.place)} onBack={() => setView({ k: 'saguao' })} />;
  return (
    <MuseumHall
      key={today} waiting={waiting?.find.place ?? null} off={off} open={openPlaces(FINDS, entries)}
      onPlay={() => { if (waiting) void play(waiting); }}
      onRoom={(place) => setView({ k: 'sala', place })} onClose={() => setView({ k: 'fora' })}
    />
  );
};

export default Museum;
