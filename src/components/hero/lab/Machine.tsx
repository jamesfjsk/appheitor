// A máquina que aprende (CreateAI): o vidro onde ele testa os gestos e, embaixo, as quatro lições. A ferramenta oficial abre em outra aba.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CREATE_AI, CREATE_AI_GATE, CREATE_AI_URL, createAiIcon, type CreateAiLesson } from '../../../config/createAi';
import { ENGENHEIRO, VIDEO_LANG_LINE } from '../../../config/careers';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { submitAssignment } from '../../../services/assignmentsService';
import type { Assignment } from '../../../types/assignment';
import { labSfx } from './labSfx';
import StepReader, { Lights, type ReaderPage, type ReaderTool } from './StepReader';
import { AMPULHETA, CADEADO, FEITO, RAIO } from '../../../config/arte';
import { pathTo } from '../../../services/village/gestureMachine';
import MachineGlass from './MachineGlass';

const onKey = (uid: string | null): string => `mm_lab_maquina_${uid}`;

const Machine: React.FC<{ uid: string | null; rows: Assignment[]; onBench: () => void; onBack: () => void }> = ({ uid, rows, onBench, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const [n, setN] = useState<number | null>(null);
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const by = useMemo(() => new Map(rows.filter((r) => r.kind === 'training').map((r) => [r.templateId, r])), [rows]);
  const sent = (id: string): boolean => ['submitted', 'approved'].includes(by.get(id)?.status ?? '');
  const ready = sent(`eng-${CREATE_AI_GATE}`);
  // na primeira vez com o dado pronto, a máquina liga na frente dele
  const [waking, setWaking] = useState(() => { try { return !localStorage.getItem(onKey(uid)); } catch { return false; } });
  useEffect(() => {
    if (!ready || !waking) return undefined;
    labSfx(snd, 'maquina');
    const t = window.setTimeout(() => { setWaking(false); try { localStorage.setItem(onKey(uid), '1'); } catch { /* aba privada */ } }, reduced ? 60 : 2100);
    return () => window.clearTimeout(t);
    // a cena roda uma vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, waking]);
  const lesson = CREATE_AI.find((l) => l.n === n);
  if (lesson) return <Lesson key={lesson.n} l={lesson} row={by.get(`cai-${lesson.n}`)} onBack={() => { labSfx(snd, 'papel'); setN(null); }} />;
  const path = pathTo(ENGENHEIRO.trainings, CREATE_AI_GATE);
  const next = path.find((k) => !sent(`eng-${k}`));
  return (
    <div className={`lb-ia${ready ? '' : ' is-apagada'}${ready && waking ? ' is-ligando' : ''}`} data-testid="lab-createai">
      <button type="button" className="lb-sair" aria-label="Voltar à sala" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
      {!ready && (
        <div className="lb-fio" data-testid="lab-fio">
          <div>
            {path.map((k) => {
              const ok = sent(`eng-${k}`);
              return (
                <button key={k} type="button" disabled={k !== next} className={`${ok ? 'is-ok' : ''}${k === next ? ' is-now' : ''}`} aria-label={`Treino ${k}${ok ? ', pronto' : k === next ? ', ir para a bancada' : ', ainda fechado'}`} onClick={() => { labSfx(snd, 'ligar'); onBench(); }}>
                  <img src={`${LAB_ART}t${k}.png`} alt="" draggable={false} />
                  {ok && <img className="lb-no-selo" src={FEITO} alt="" draggable={false} />}
                </button>
              );
            })}
            <img className="lb-fio-raio" src={RAIO} alt="" draggable={false} />
          </div>
          <p>Faça o dado na bancada e a máquina liga.</p>
        </div>
      )}
      {ready && !waking && <MachineGlass lessons={CREATE_AI.filter((l) => sent(`cai-${l.n}`)).map((l) => l.n)} snd={snd} reduced={reduced} />}
      {ready && !waking && (
        <div className="lb-ia-linha">
          {CREATE_AI.map((l) => {
            const st = by.get(`cai-${l.n}`)?.status;
            const can = l.n === 1 || sent(`cai-${l.n - 1}`) || st === 'needs_changes';
            return (
              <button key={l.n} type="button" disabled={!can} className={`lb-no${can ? ' is-open' : ''}${can && !sent(`cai-${l.n}`) ? ' is-now' : ''}`} onClick={() => { labSfx(snd, 'ligar'); setN(l.n); }} data-testid={`lab-createai-${l.n}`}>
                <span>
                  <img src={createAiIcon(l.n)} alt="" draggable={false} />
                  {st === 'approved' && <img className="lb-no-selo" src={FEITO} alt="Aprovada" draggable={false} />}
                  {st === 'submitted' && <img className="lb-no-selo" src={AMPULHETA} alt="Esperando o pai" draggable={false} />}
                  {st === 'needs_changes' && <img className="lb-no-selo" src={`${LAB_ART}conserto.png`} alt="O pai pediu um ajuste" draggable={false} />}
                  {!can && <img className="lb-no-selo" src={CADEADO} alt="Ainda fechada" draggable={false} />}
                </span>
                <b>{l.title}</b>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const Lesson: React.FC<{ l: CreateAiLesson; row?: Assignment; onBack: () => void }> = ({ l, row, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const [lights, setLights] = useState<boolean[]>([]);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const hints = useRef(0);
  const done = row?.status === 'approved' || row?.status === 'submitted';
  const deliver = (): void => {
    if (!row || busy) return;
    if (l.deliveryQuestion && answer.trim().length < 3) return setFail('Escreva a resposta primeiro.');
    setBusy(true); setFail('');
    void submitAssignment(row.id, l.deliveryQuestion ? { kinds: ['inPerson', 'questions'], answers: [{ q: l.deliveryQuestion, a: answer.trim() }] } : { kinds: ['inPerson'], ...(answer.trim() ? { note: answer.trim() } : {}) }, { hintsUsed: hints.current })
      .then(() => labSfx(snd, 'carimbo'))
      .catch((e: unknown) => setFail(e instanceof Error ? e.message : 'Não deu para entregar agora.'))
      .finally(() => setBusy(false));
  };
  const pages: ReaderPage[] = [
    { id: 'ideia', node: <><img className="lb-peca" src={createAiIcon(l.n)} alt="" draggable={false} /><h2>{l.idea}</h2><p className="lb-usa"><img src="/assets/ui/hud/tab-ferramentas.png" alt="Vai usar" draggable={false} />{l.uses.charAt(0).toUpperCase() + l.uses.slice(1)}</p></> },
    ...l.beats.map((b, i) => ({ id: `b${i}`, node: <><span className="lb-tecla">{b.button}</span><h2>{b.say}</h2></> })),
    { id: 'luzes', ready: done || l.worksWhen.every((_, i) => lights[i]), node: <><h2>Ela acertou?</h2><Lights items={l.worksWhen.map((w) => w.charAt(0).toUpperCase() + w.slice(1))} on={done ? l.worksWhen.map(() => true) : lights} onToggle={(i) => { labSfx(snd, 'ligar'); setLights((x) => { const c = [...x]; c[i] = !c[i]; return c; }); }} /><p>{l.whenWrong}</p></> },
    {
      id: 'mostra',
      node: done ? <div className="lb-entregue"><span><img className="lb-peca" src={createAiIcon(l.n)} alt="" draggable={false} />{row!.status === 'approved' && <img className="lb-entregue-selo" src={FEITO} alt="" draggable={false} />}</span><h2>{row!.status === 'approved' ? 'Seu pai viu a máquina reconhecer.' : 'Agora mostre o gesto ao seu pai.'}</h2></div> : (
        <div className="lb-entrega">
          <label>{l.deliveryQuestion || 'O que você descobriu? (se quiser)'}<textarea rows={2} maxLength={300} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <button type="button" className="mc-btn mc-btn-green lb-btn" disabled={busy || !row} onClick={deliver} data-testid="lab-createai-mostrar">Mostrar ao pai</button>
          {!row && <p>Falta seu pai abrir o painel uma vez.</p>}
          {fail && <p className="lb-aviso" role="alert">{fail}</p>}
        </div>
      ),
    },
  ];
  const tools: ReaderTool[] = [
    { id: 'createai', icon: `${LAB_ART}blocos.png`, label: 'Abrir CreateAI', href: CREATE_AI_URL },
    { id: 'video', icon: `${LAB_ART}filme.png`, label: 'Vídeo', video: l.videos.map((v) => ({ id: v.id, title: v.title, lang: v.lang, note: `${v.title} · ${v.minutes} · ${VIDEO_LANG_LINE[v.lang]}` })) },
    { id: 'pista', icon: `${LAB_ART}pista.png`, label: 'Travou?', lines: [...l.beats.map((b) => b.hint), ...l.hints], onHint: (n) => { hints.current = Math.max(hints.current, n); } },
  ];
  return <StepReader testId="lab-createai-aberta" icon={createAiIcon(l.n)} title={l.title} pages={pages} tools={tools} start={done ? pages.length - 1 : 0} onBack={onBack} />;
};

export default Machine;
