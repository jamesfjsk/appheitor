import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useSound } from '../../contexts/SoundContext';
import { dueTasksOn } from '../../services/village/schedule';
import { getTodayBrazil } from '../../utils/clock';
import { getLevelFromXP } from '../../utils/levelSystem';
import { LEVEL_CAP } from '../../config/rules';
import { isTestAccount, setBenchFree, setTestBauLocks, setTestHour, TEST_QUIZ_EVENT, testBauLocks, testHour } from '../../services/testBench';
import { clearSeenLocks } from '../../services/village/bauSeen';
import { grantTestGold, grantTestMaterial, setTestFarm, setTestForge, setTestLevel, setTestNote, skipTestQuiz } from '../../services/testBenchActions';
import { useBenchFree, useTestHour } from '../../hooks/useTestBench';
import type { Material } from '../../types/english';
import type { Task } from '../../types';
import type { Medal } from '../../services/english/review';
import { MIX, MIX_NAME, UNIT_ORDER, unitById } from '../../config/englishUnits';
import { DRAFT_SCENES, NOTE_SCENES, STOCK_SCENES } from '../../config/recados';

const PACK: Array<{ id: Material; label: string }> = [
  { id: 'madeira', label: 'Madeira' },
  { id: 'pedra', label: 'Pedra' },
  { id: 'ferro', label: 'Ferro' },
  { id: 'redstone', label: 'Redstone' },
];

const HOURS: Array<{ hour: number; label: string }> = [
  { hour: 8, label: '8h' },
  { hour: 14, label: '14h' },
  { hour: 20, label: '20h' },
];

// só existe no desenvolvimento: o site publicado não leva nada daqui
const LabTest = import.meta.env.DEV ? React.lazy(() => import('../../dev/LabTest')) : null;

const SealScene = React.lazy(() => import('./english/base/SealScene'));
/** Prancha de exemplo: 4 medalhas e a quinta na bigorna. */
const RACK = (won: number): Medal[] => UNIT_ORDER.map((unit, i) => ({ unit, state: i < won ? 'won' : i === won ? 'now' : 'todo', days: i === won && won === 4 ? 2 : 0 }));

const ORDER = { morning: 0, afternoon: 1, evening: 2 } as const;

function pendingToday(tasks: Task[], today: string): Task[] {
  const due = new Set(dueTasksOn(tasks, today).map((task) => task.id));
  return tasks
    .filter((task) => due.has(task.id) && !(task.status === 'done' && task.lastCompletedDate === today))
    .sort((a, b) => ORDER[a.period] - ORDER[b.period]);
}

const TestBench: React.FC = () => {
  const { user, childUid } = useAuth();
  const { tasks, progress, completeTask } = useData();
  const { playClick } = useSound();
  const free = useBenchFree();
  const hour = useTestHour();
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [levelDraft, setLevelDraft] = useState('');
  const [seal, setSeal] = useState(false);
  const [forgeUnit, setForgeUnit] = useState<string>('u5');
  const [noteId, setNoteId] = useState(NOTE_SCENES[0]!.id);
  const [bauFake, setBauFake] = useState<number | null>(() => testBauLocks(user?.email));

  if (!isTestAccount(user?.email) || !childUid) return null;

  const email = user?.email;
  const uid = childUid;
  const nowLevel = getLevelFromXP(progress.totalXP || 0);

  const run = async (job: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await job();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não deu.');
    } finally {
      setBusy(false);
    }
  };

  const closeDay = () => run(async () => {
    const today = getTodayBrazil();
    const pending = pendingToday(tasks, today);
    if (pending.length === 0) {
      toast('O dia já está fechado.');
      return;
    }
    const prev = testHour();
    setTestHour(20);
    try {
      for (const task of pending) await completeTask(task.id);
      toast.success(pending.length === 1 ? '1 missão fechada.' : `${pending.length} missões fechadas.`);
    } finally {
      setTestHour(prev);
    }
  });

  const applyLevel = () => run(async () => {
    const level = Math.trunc(Number(levelDraft));
    if (!Number.isFinite(level) || level < 1) {
      toast.error('Escreve um nível de 1 a 100.');
      return;
    }
    const next = await setTestLevel(email, uid, level);
    toast.success(`Nível ${next}.`);
  });

  if (!open) {
    return (
      <>
      {LabTest && <React.Suspense fallback={null}><LabTest uid={uid} email={email} closed /></React.Suspense>}
      <button
        type="button"
        data-testid="test-bench-open"
        className="fixed top-20 right-2 z-[80] mc-btn mc-btn-stone min-h-[44px] px-3"
        onClick={() => { playClick(); setOpen(true); }}
      >
        Teste
      </button>
      </>
    );
  }

  return (
    <aside
      data-testid="test-bench"
      className="fixed top-16 right-2 z-[80] w-[220px] max-h-[calc(100vh-96px)] overflow-y-auto mc-panel rounded-lg p-3 space-y-3 text-white"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="mc-lbl">Teste</p>
        <button type="button" className="mc-btn mc-btn-dark min-h-[36px] px-2 text-sm" onClick={() => { playClick(); setOpen(false); }}>
          Fechar
        </button>
      </div>

      <button type="button" data-testid="test-close-day" className="mc-btn mc-btn-green min-h-[44px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void closeDay(); }}>
        Fechar missões do dia
      </button>
      <button
        type="button"
        data-testid="test-close-quiz"
        className="mc-btn mc-btn-green min-h-[44px] w-full px-2 text-sm"
        disabled={busy}
        onClick={() => {
          playClick();
          void run(async () => {
            const today = getTodayBrazil();
            await skipTestQuiz(email, uid, today);
            localStorage.setItem(`quiz_completed_${uid}_${today}`, '1');
            window.dispatchEvent(new Event(TEST_QUIZ_EVENT));
            toast.success('Prova fechada.');
          });
        }}
      >
        Fechar a prova
      </button>

      {LabTest && <React.Suspense fallback={null}><LabTest uid={uid} email={email} /></React.Suspense>}

      <div className="space-y-1">
        <p className="mc-lbl">Baú do Dia</p>
        {/* só a tela: abrir nesse modo não grava nada */}
        <div className="grid grid-cols-5 gap-1">
          {([null, 0, 1, 2, 3] as const).map((n) => (
            <button key={String(n)} type="button" data-testid={`test-bau-${n ?? 'real'}`} className={`mc-btn min-h-[36px] px-0 text-sm ${bauFake === n ? 'mc-btn-gold' : 'mc-btn-stone'}`} title={n === null ? 'Cadeados de verdade' : `${n} cadeado(s) cheio(s), de mentira`} onClick={() => { playClick(); clearSeenLocks(uid, getTodayBrazil(), true); setTestBauLocks(email, n); setBauFake(n); }}>
              {n === null ? 'R' : n}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Recado</p>
        <select className="mc-slot w-full min-h-[36px] px-1 text-sm text-white" aria-label="Cena do Recado" data-testid="test-note-scene" value={noteId} onChange={(e) => setNoteId(e.target.value)}>
          {NOTE_SCENES.map((s) => <option key={s.id} value={s.id} className="text-black">{s.ideas[0].pt}</option>)}
          {STOCK_SCENES.map((s) => <option key={s.id} value={s.id} className="text-black">{`${s.unit} n${s.level} · ${s.ideas[0].pt}`}</option>)}
          {/* rascunhos da fábrica: o pai joga aqui antes de aprovar */}
          {DRAFT_SCENES.map((s) => <option key={s.id} value={s.id} className="text-black">{`? ${s.unit} n${s.level} · ${s.ideas[0].pt}`}</option>)}
        </select>
        {([['Montar', 0], ['Com palavras', 1], ['Escrever livre', 2]] as const).map(([label, rung]) => (
          <button key={rung} type="button" data-testid={`test-note-${rung}`} className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void run(async () => { await setTestNote(email, uid, getTodayBrazil(), noteId, rung); toast.success('Abra a Mina e toque no Recado.'); }); }}>
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Ferraria</p>
        <select className="mc-slot w-full min-h-[36px] px-1 text-sm text-white" aria-label="Assunto da Ferraria" data-testid="test-forge-unit" value={forgeUnit} onChange={(e) => setForgeUnit(e.target.value)}>
          {UNIT_ORDER.map((u) => <option key={u} value={u} className="text-black">{unitById(u).name}</option>)}
          <option value={MIX} className="text-black">{MIX_NAME}</option>
        </select>
        <button type="button" data-testid="test-forge" className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void run(async () => { await setTestForge(email, uid, getTodayBrazil(), forgeUnit); toast.success('Abra a Mina: acertando 5, sai o selo.'); }); }}>
          Quase um selo
        </button>
        <button type="button" data-testid="test-forge-new" className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void run(async () => { await setTestForge(email, uid, getTodayBrazil(), forgeUnit, true); toast.success('Abra a Mina: acertando as 6, sai o selo.'); }); }}>
          Assunto novo
        </button>
        <button type="button" data-testid="test-seal" className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm" onClick={() => { playClick(); setSeal(true); }}>
          Cena do selo
        </button>
        {seal && <React.Suspense fallback={null}><SealScene unit="u5" before={RACK(4)} after={RACK(5)} onDone={() => setSeal(false)} /></React.Suspense>}
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Fazenda</p>
        <button type="button" data-testid="test-farm" className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void run(async () => { await setTestFarm(email, uid, getTodayBrazil()); toast.success('Fazenda montada e pedido do Comerciante aberto.'); }); }}>
          Fazenda de teste
        </button>
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Recurso</p>
        <button type="button" className="mc-btn mc-btn-gold min-h-[36px] w-full px-2 text-sm" disabled={busy} onClick={() => { playClick(); void run(async () => { await grantTestGold(email, uid, 50); toast.success('+50 gold'); }); }}>
          +50 gold
        </button>
        {PACK.map((item) => (
          <button
            key={item.id}
            type="button"
            className="mc-btn mc-btn-stone min-h-[36px] w-full px-2 text-sm"
            disabled={busy}
            onClick={() => { playClick(); void run(async () => { await grantTestMaterial(email, uid, item.id, 10); toast.success(`+10 ${item.label.toLowerCase()}`); }); }}
          >
            +10 {item.label.toLowerCase()}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Nível agora {nowLevel}</p>
        <div className="flex gap-1">
          <input
            type="number"
            min={1}
            max={LEVEL_CAP}
            inputMode="numeric"
            value={levelDraft}
            placeholder={String(nowLevel)}
            aria-label="Nível"
            className="w-full min-h-[36px] rounded bg-white px-2 text-sm text-black"
            onChange={(e) => setLevelDraft(e.target.value)}
          />
          <button type="button" data-testid="test-set-level" className="mc-btn mc-btn-wood min-h-[36px] px-2 text-sm shrink-0" disabled={busy} onClick={() => { playClick(); void applyLevel(); }}>
            Aplicar
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <p className="mc-lbl">Hora</p>
        <div className="flex flex-wrap gap-1">
          {HOURS.map((item) => (
            <button
              key={item.hour}
              type="button"
              className={`mc-btn min-h-[36px] px-2 text-sm ${hour === item.hour ? 'mc-btn-gold' : 'mc-btn-stone'}`}
              onClick={() => { playClick(); setTestHour(item.hour); }}
            >
              {item.label}
            </button>
          ))}
          <button type="button" className={`mc-btn min-h-[36px] px-2 text-sm ${hour === null ? 'mc-btn-gold' : 'mc-btn-stone'}`} onClick={() => { playClick(); setTestHour(null); }}>
            Agora
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm min-h-[44px]">
        <input
          type="checkbox"
          data-testid="test-free"
          checked={free}
          onChange={(e) => { playClick(); setBenchFree(email, e.target.checked); }}
        />
        Soltar travas
      </label>
      <p className="text-xs text-white/70">Prova, hora do baú, período, punição, reflexão e o limite de descidas do Túnel deixam de barrar.</p>
    </aside>
  );
};

export default TestBench;
