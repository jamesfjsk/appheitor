// A máquina que aprende (CreateAI): quatro lições na tela de vidro. A ferramenta oficial abre em outra aba.
import React, { useMemo, useRef, useState } from 'react';
import { CREATE_AI, CREATE_AI_GATE, CREATE_AI_URL, type CreateAiLesson } from '../../../config/createAi';
import { VIDEO_LANG_LINE } from '../../../config/careers';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { submitAssignment } from '../../../services/assignmentsService';
import type { Assignment } from '../../../types/assignment';
import { labSfx } from './labSfx';
import StepReader, { Lights, type ReaderPage, type ReaderTool } from './StepReader';
import { AMPULHETA, CADEADO, FEITO } from '../../../config/arte';

const Machine: React.FC<{ rows: Assignment[]; onBack: () => void }> = ({ rows, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const [n, setN] = useState<number | null>(null);
  const by = useMemo(() => new Map(rows.filter((r) => r.kind === 'training').map((r) => [r.templateId, r])), [rows]);
  const sent = (id: string): boolean => ['submitted', 'approved'].includes(by.get(id)?.status ?? '');
  const ready = sent(`eng-${CREATE_AI_GATE}`);
  const lesson = CREATE_AI.find((l) => l.n === n);
  if (lesson) return <Lesson key={lesson.n} l={lesson} row={by.get(`cai-${lesson.n}`)} onBack={() => { labSfx(snd, 'papel'); setN(null); }} />;
  return (
    <div className="lb-ia" data-testid="lab-createai">
      <button type="button" className="lb-sair" aria-label="Voltar à sala" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
      <div className="lb-ia-linha">
        {CREATE_AI.map((l) => {
          const st = by.get(`cai-${l.n}`)?.status;
          const can = ready && (l.n === 1 || sent(`cai-${l.n - 1}`) || Boolean(st === 'needs_changes'));
          return (
            <button key={l.n} type="button" disabled={!can} className={`lb-no${can ? ' is-open' : ''}${can && !sent(`cai-${l.n}`) ? ' is-now' : ''}`} onClick={() => { labSfx(snd, 'ligar'); setN(l.n); }} data-testid={`lab-createai-${l.n}`}>
              <span>
                <img src={`${LAB_ART}ia${l.n}.png`} alt="" draggable={false} />
                {st === 'approved' && <img className="lb-no-selo" src={FEITO} alt="Aprovada" draggable={false} />}
                {st === 'submitted' && <img className="lb-no-selo" src={AMPULHETA} alt="Esperando o pai" draggable={false} />}
                {!can && <img className="lb-no-selo" src={CADEADO} alt="Ainda fechada" draggable={false} />}
              </span>
              <b>{l.title}</b>
            </button>
          );
        })}
      </div>
      {!ready && <p className="lb-ia-falta"><img src={`${LAB_ART}t5.png`} alt="" draggable={false} />Ela liga quando o dado eletrônico funcionar.</p>}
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
    { id: 'ideia', node: <><img className="lb-peca" src={`${LAB_ART}ia${l.n}.png`} alt="" draggable={false} /><h2>{l.idea}</h2><p className="lb-usa"><img src="/assets/ui/hud/tab-ferramentas.png" alt="Vai usar" draggable={false} />{l.uses.charAt(0).toUpperCase() + l.uses.slice(1)}</p></> },
    ...l.beats.map((b, i) => ({ id: `b${i}`, node: <><span className="lb-tecla">{b.button}</span><h2>{b.say}</h2></> })),
    { id: 'luzes', ready: done || l.worksWhen.every((_, i) => lights[i]), node: <><h2>Ela acertou?</h2><Lights items={l.worksWhen.map((w) => w.charAt(0).toUpperCase() + w.slice(1))} on={done ? l.worksWhen.map(() => true) : lights} onToggle={(i) => { labSfx(snd, 'ligar'); setLights((x) => { const c = [...x]; c[i] = !c[i]; return c; }); }} /><p>{l.whenWrong}</p></> },
    {
      id: 'mostra',
      node: done ? <div className="lb-entregue"><span><img className="lb-peca" src={`${LAB_ART}ia${l.n}.png`} alt="" draggable={false} />{row!.status === 'approved' && <img className="lb-entregue-selo" src={FEITO} alt="" draggable={false} />}</span><h2>{row!.status === 'approved' ? 'Seu pai viu a máquina reconhecer.' : 'Agora mostre o gesto ao seu pai.'}</h2></div> : (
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
  return <StepReader testId="lab-createai-aberta" icon={`${LAB_ART}ia${l.n}.png`} title={l.title} pages={pages} tools={tools} start={done ? pages.length - 1 : 0} onBack={onBack} />;
};

export default Machine;
