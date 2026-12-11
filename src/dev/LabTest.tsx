// Parte do Laboratório no painel Teste: joga a profissão do Inspetor dos dois lados, sem gravar no banco.
// O código do jogo e do painel do pai é o de verdade; só o banco é o deste navegador (bank.ts).
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import CareerPanel, { CareerSync } from '../components/parent/CareerPanel';
import EncomendasConferir from '../components/parent/EncomendasConferir';
import InspectorPanel from '../components/parent/InspectorPanel';
import { approveAssignment, subscribeAssignments } from '../services/assignmentsService';
import { approveCase, hireInspector } from '../services/casesService';
import { createAiAssignmentId, startCareer, trainingAssignmentId } from '../services/careerService';
import { grantTestGold } from '../services/testBenchActions';
import { strength, type Envelopes, type Grade, type VillageCase } from '../services/village/cases';
import type { Assignment } from '../types/assignment';
import { addDays, getTodayBrazil } from '../utils/clock';
import { bank, onBank, saveBank } from './bank';
import { labOn, setLab } from './mode';
import { clearPhotos } from './storage';

/** O painel do pai abre por cima do jogo e fora do <body>: assim não sai na foto da lupa. */
const HOST = document.getElementById('lab-teste') ?? document.createElement('div');
HOST.id = 'lab-teste';
document.documentElement.append(HOST);

async function begin(uid: string): Promise<void> {
  await clearPhotos();
  saveBank({
    [`progress/${uid}`]: { availableGold: 0, totalGoldEarned: 0, totalXP: 0 },
    [`village/${uid}`]: { claimed: {} },
    [`englishBase/${uid}`]: { materials: { madeira: 0, pedra: 0, ferro: 0, redstone: 0 } },
  });
  await startCareer(uid, getTodayBrazil());
  await hireInspector(uid, getTodayBrazil());
}

const allCases = (): VillageCase[] => Object.entries(bank()).filter(([p]) => p.startsWith('cases/')).map(([p, d]) => ({ ...(d as unknown as VillageCase), id: p.slice(6) }));

/** Passa uma semana: tudo o que está guardado fica 7 dias mais velho. O envelope abre, e a ronda e o salário recomeçam. */
function saturday(uid: string): string {
  const b = bank();
  const job = b[`careers/${uid}`]?.inspetor as { envelopes?: Envelopes } | undefined;
  const ready = Object.keys(job?.envelopes ?? {}).some((d) => d > getTodayBrazil());
  saveBank(JSON.parse(JSON.stringify(b).replace(/\d{4}-\d{2}-\d{2}/g, (d) => addDays(d, -7))) as ReturnType<typeof bank>);
  return ready ? 'Chegou sábado. O envelope está no cofre do Laboratório.' : 'Passou uma semana, sem nenhum caso aprovado.';
}

const SAMPLE: Array<Pick<VillageCase, 'kind' | 'clues'>> = [
  { kind: 'confuso', clues: { viu: 'Não entendi para que serve a tocha da Mina', devia: 'Achei que era um prêmio', conserto: 'Mostrar a tocha acesa quando eu ganho' } },
  { kind: 'repetitivo', clues: { viu: 'O Ferreiro fala sempre a mesma frase', passos: 'Três dias seguidos, de manhã' } },
  { kind: 'quebrou', clues: { viu: 'O vagão sumiu quando voltei da Mina', devia: 'Devia ficar no trilho' } },
];
function samples(uid: string): string {
  const b = bank();
  const stamp = Date.now();
  SAMPLE.forEach(({ kind, clues }, i) => {
    b[`cases/exemplo-${stamp}-${i}`] = { v: 1, userId: uid, kind, clues, status: 'enviado', by: 'child', createdOn: getTodayBrazil(), createdAt: new Date(stamp + i).toISOString() };
  });
  saveBank(b);
  return '3 casos no mural, esperando o pai.';
}

/** O que o pai faria com calma no painel, num toque: aprova os casos e os treinos que esperam. */
async function approveAll(uid: string): Promise<string> {
  const cases = allCases().filter((c) => c.status === 'enviado');
  const work = Object.entries(bank()).filter(([p, d]) => p.startsWith('assignments/') && d.status === 'submitted').map(([p]) => p.slice(12));
  for (const c of cases) await approveCase(uid, c, allCases(), 2, Math.max(1, strength(c)) as Grade, 'Boa!');
  for (const id of work) await approveAssignment(uid, id, { sawItWorking: true });
  const n = cases.length + work.length;
  return n ? `${n} ${n === 1 ? 'aprovado' : 'aprovados'}.` : 'Nada esperando.';
}

/** Entrega e aprova de uma vez: primeiro até o dado (a Máquina liga), depois as lições dela, depois o resto. */
async function doTrainings(uid: string): Promise<string> {
  const eng = (n: number): string => trainingAssignmentId(uid, n);
  const turns: Array<[string[], string]> = [
    [[1, 2, 3, 5].map(eng), 'Dado pronto. A Máquina ligou.'],
    [[1, 2, 3, 4].map((n) => createAiAssignmentId(uid, n)), 'As 4 lições da Máquina estão prontas.'],
    [[4, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(eng), 'Todos os treinos prontos. Veja o Armário.'],
  ];
  for (const [ids, said] of turns) {
    const b = bank();
    const left = ids.filter((id) => b[`assignments/${id}`] && b[`assignments/${id}`]!.status !== 'approved');
    if (!left.length) continue;
    left.forEach((id) => { b[`assignments/${id}`]!.status = 'submitted'; });
    saveBank(b);
    for (const id of left) await approveAssignment(uid, id, { sawItWorking: true });
    return said;
  }
  return 'Todos os treinos já estão prontos.';
}

const Father: React.FC<{ uid: string; onBack: () => void }> = ({ uid, onBack }) => {
  const [tab, setTab] = useState<'inspetor' | 'treinos'>('inspetor');
  const [rows, setRows] = useState<Assignment[]>([]);
  useEffect(() => subscribeAssignments(uid, setRows), [uid]);
  return (
    <div className="fixed inset-0 overflow-y-auto bg-gray-50 text-gray-900" style={{ zIndex: 2147483000 }} data-testid="lab-teste-pai">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
          {([['inspetor', 'Inspetor'], ['treinos', 'Treinos']] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-[44px] border-b-2 text-sm font-semibold ${tab === id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600'}`}>{label}</button>
          ))}
          <button type="button" data-testid="lab-teste-voltar" className="ml-auto min-h-[44px] rounded-xl bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800" onClick={onBack}>Voltar ao jogo</button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {tab === 'inspetor' ? <InspectorPanel /> : <><EncomendasConferir uid={uid} rows={rows} onExecution={() => undefined} /><CareerPanel /></>}
      </main>
    </div>
  );
};

/** `closed`: com o painel fechado, o salário e a carreira continuam andando. */
const LabTest: React.FC<{ uid: string; email: string | null | undefined; closed?: boolean }> = ({ uid, email, closed }) => {
  const [on, setOn] = useState(labOn);
  const [father, setFather] = useState(false);
  const [busy, setBusy] = useState(false);

  // o salário do cofre vira gold de verdade na conta de teste, para o número do topo subir
  useEffect(() => {
    if (!on) return undefined;
    const f = (): void => {
      const b = bank();
      const p = b[`progress/${uid}`];
      const gold = Number(p?.availableGold) || 0;
      if (!p || gold <= 0) return;
      p.availableGold = 0;
      saveBank(b);
      void grantTestGold(email, uid, gold).catch((e) => console.warn('teste: gold', e));
    };
    f();
    return onBank(f);
  }, [on, uid, email]);

  const run = (job: () => string | Promise<string>) => (): void => {
    if (busy) return;
    setBusy(true);
    Promise.resolve().then(job).then((t) => { toast(t); }).catch((e: unknown) => { toast.error(e instanceof Error ? e.message : 'Não deu.'); }).finally(() => setBusy(false));
  };
  const start = async (): Promise<string> => {
    setLab(true);
    setOn(true);
    await begin(uid);
    return 'O contrato está em cima do Laboratório.';
  };
  const btn = (label: string, id: string, onClick: () => void, look = 'mc-btn-stone'): React.ReactNode => (
    <button type="button" data-testid={`test-lab-${id}`} className={`mc-btn ${look} min-h-[36px] w-full px-2 text-sm`} disabled={busy} onClick={onClick}>{label}</button>
  );

  if (closed) return on ? <CareerSync /> : null;
  return (
    <div className="space-y-1">
      <p className="mc-lbl">Laboratório</p>
      {!on ? btn('Testar o Inspetor', 'ligar', run(start), 'mc-btn-green') : (
        <>
          {btn('Painel do pai', 'pai', () => setFather(true), 'mc-btn-green')}
          {btn('+3 casos', 'casos', run(() => samples(uid)))}
          {btn('Pai aprova tudo', 'aprova', run(() => approveAll(uid)))}
          {btn('Treinos prontos', 'treinos', run(() => doTrainings(uid)))}
          {btn('Chegou sábado', 'sabado', run(() => saturday(uid)))}
          {btn('Recomeçar', 'zera', run(start))}
          {btn('Desligar', 'desliga', run(() => { setLab(false); setOn(false); return 'O Laboratório voltou ao banco da conta de teste.'; }))}
          <CareerSync />
        </>
      )}
      {createPortal(<><style>{'#_rht_toaster{z-index:2147483600!important}#lab-teste{position:relative;z-index:2147483000}'}</style>{father && <Father uid={uid} onBack={() => setFather(false)} />}</>, HOST)}
    </div>
  );
};

export default LabTest;
