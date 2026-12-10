// A bancada: a planta azul é o mapa da trilha. Cada treino é uma peça ligada por fio à seguinte; entregar uma acende a próxima,
// sem esperar o pai. Ao abrir, a peça vira uma ficha: prever, montar, testar, melhorar e mostrar.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MAKECODE_URL, METODO_PASSOS, ENGENHEIRO, TRAINING_KIT_PAGES, TRAINING_TUTORIALS, TRAINING_VIDEOS, VIDEO_LANG_LINE, tutorialUrl } from '../../../config/careers';
import { LAYERS } from '../../../config/engenheiroCamadas';
import type { TrainingDef } from '../../../config/engenheiroTreinos';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { answerSessionId, keepAnswers, sendAnswers } from '../../../services/answers/answerLog';
import { submitAssignment } from '../../../services/assignmentsService';
import type { CareerState } from '../../../services/careerService';
import { openTrainings, seeded } from '../../../services/village/labTrail';
import type { Assignment } from '../../../types/assignment';
import { getTodayBrazil } from '../../../utils/clock';
import { labSfx } from './labSfx';
import StepReader, { Lights, type ReaderPage, type ReaderTool } from './StepReader';
import { AMPULHETA, CADEADO, FEITO } from '../../../config/arte';

/** Posição de cada peça na planta deitada (em %). Em pé, x e y trocam de lugar. */
const AT: Record<number, [number, number]> = {
  1: [6, 24], 2: [21, 24], 3: [36, 24], 4: [51, 10], 6: [67, 10], 5: [59, 40], 7: [87, 24],
  8: [90, 66], 9: [73, 66], 10: [62, 90], 11: [48, 74], 12: [34, 74], 13: [20, 74], 14: [6, 74],
};

/** Nome curto para caber embaixo da peça. */
const NAME: Record<number, string> = {
  1: 'Primeira placa', 2: 'Seu nome', 3: 'Coração', 4: 'Contador', 5: 'Dado', 6: 'Sente o escuro', 7: 'Circuito',
  8: 'Som', 9: 'Campainha', 10: 'Sensor de luz', 11: 'Poste esperto', 12: 'Ache o erro', 13: 'Modifique', 14: 'Alarme',
};

const LINK = /^https:\/\/(makecode\.microbit\.org|makecode\.com)\/\S+$/;

const Bench: React.FC<{ uid: string | null; career: CareerState | null; rows: Assignment[]; onBack: () => void }> = ({ uid, career, rows, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const [n, setN] = useState<number | null>(null);
  const tall = useTall();
  const byN = useMemo(() => new Map(rows.filter((r) => r.kind === 'training' && /^eng-\d+$/.test(r.templateId ?? '')).map((r) => [Number(r.templateId!.slice(4)), r])), [rows]);
  const sent = useMemo(() => [...byN].filter(([, r]) => r.status === 'submitted' || r.status === 'approved').map(([k]) => k), [byN]);
  const open = useMemo(() => new Set(openTrainings(ENGENHEIRO.trainings, sent)), [sent]);
  const now = ENGENHEIRO.trainings.find((t) => open.has(t.n) && !sent.includes(t.n))?.n;
  const t = n ? ENGENHEIRO.trainings.find((x) => x.n === n) : null;

  if (!career) return <div className="lb-vazio"><img src={CADEADO} alt="" draggable={false} /><p>Seu pai ainda vai abrir esta bancada.</p></div>;
  if (t) return <Training key={t.n} uid={uid} t={t} row={byN.get(t.n)} pdf={career.kitPdfUrl} onBack={() => { labSfx(snd, 'papel'); setN(null); }} />;

  const pos = (k: number): [number, number] => { const [x, y] = AT[k]!; return tall ? [y, x] : [x, y]; };
  return (
    <div className="lb-mapa" data-testid="lab-map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {ENGENHEIRO.trainings.flatMap((a) => a.unlocks.filter((b) => AT[b]).map((b) => {
          const [x1, y1] = pos(a.n); const [x2, y2] = pos(b);
          return <line key={`${a.n}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} className={sent.includes(a.n) ? 'is-on' : ''} vectorEffect="non-scaling-stroke" />;
        }))}
      </svg>
      {ENGENHEIRO.trainings.map((x) => {
        const st = byN.get(x.n)?.status;
        const can = open.has(x.n);
        const [left, top] = pos(x.n);
        return (
          <button
            key={x.n} type="button" disabled={!can} style={{ left: `${left}%`, top: `${top}%` }} data-testid={`lab-treino-${x.n}`}
            className={`lb-no${can ? ' is-open' : ''}${x.n === now ? ' is-now' : ''}${sent.includes(x.n) ? ' is-feito' : ''}`}
            onClick={() => { labSfx(snd, 'ligar'); setN(x.n); }}
          >
            <span>
              <img src={`${LAB_ART}t${x.n}.png`} alt="" draggable={false} />
              {st === 'approved' && <img className="lb-no-selo" src={FEITO} alt="Aprovado" draggable={false} />}
              {st === 'submitted' && <img className="lb-no-selo" src={AMPULHETA} alt="Esperando o pai" draggable={false} />}
              {st === 'needs_changes' && <img className="lb-no-selo" src={`${LAB_ART}conserto.png`} alt="O pai pediu um ajuste" draggable={false} />}
              {!can && <img className="lb-no-selo" src={CADEADO} alt="Ainda fechado" draggable={false} />}
            </span>
            <b>{NAME[x.n] ?? x.title}</b>
          </button>
        );
      })}
      <button type="button" className="lb-sair" aria-label="Voltar à sala" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
    </div>
  );
};

export function useTall(): boolean {
  const [tall, setTall] = useState(() => innerWidth < innerHeight);
  useEffect(() => {
    const f = (): void => setTall(innerWidth < innerHeight);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return tall;
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const quoteless = (s: string): string => s.replace(/^"|"$/g, '');

const Training: React.FC<{ uid: string | null; t: TrainingDef; row?: Assignment; pdf?: string; onBack: () => void }> = ({ uid, t, row, pdf, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const layer = LAYERS[t.n];
  const order = useMemo(() => seeded([0, 1, 2], t.n * 7 + 3), [t.n]);
  const [pick, setPick] = useState<number | null>(null);
  const [lights, setLights] = useState<boolean[]>([]);
  const [better, setBetter] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const hints = useRef(0);
  const since = useRef(Date.now());
  const done = row?.status === 'approved' || row?.status === 'submitted';
  const ask = t.deliveryQuestion ? quoteless(t.deliveryQuestion) : '';
  const asked = row?.status === 'needs_changes' ? [...row.reviews].reverse().find((r) => r.verdict === 'needs_changes')?.note : undefined;

  const guess = (i: number): void => {
    if (pick !== null || !layer) return;
    setPick(i);
    labSfx(snd, i === 0 ? 'pista' : 'papel', 2);
    if (!uid) return;
    const date = getTodayBrazil();
    const opts = order.map((k) => layer.guess.opts[k]!);
    keepAnswers(uid, answerSessionId(uid, 'laboratorio', date, `t${t.n}`), 'laboratorio', date, [{ skill: 'sis_preve', d: Math.min(5, 1 + Math.ceil(t.n / 3.5)), q: layer.guess.q, opts, key: order.indexOf(0), pick: order.indexOf(i), ok: i === 0, ms: Date.now() - since.current }]);
    void sendAnswers(uid).catch(() => undefined);
  };

  const deliver = (): void => {
    if (!row || busy) return;
    const url = link.trim();
    if (ask && answer.trim().length < 3) return setFail('Escreva a resposta primeiro.');
    if (url && !LINK.test(url)) return setFail('O link precisa ser do MakeCode.');
    setBusy(true); setFail('');
    const extra = [
      ...(ask ? [{ q: t.deliveryQuestion!, a: answer.trim() }] : []),
      ...(url ? [{ q: 'Projeto no MakeCode', a: url }] : []),
      ...(better !== null && layer ? [{ q: 'Melhorou', a: layer.better[better]! }] : []),
    ];
    void submitAssignment(row.id, { kinds: ask ? ['inPerson', 'questions'] : ['inPerson'], ...(extra.length ? { answers: extra } : {}), ...(!ask && answer.trim() ? { note: answer.trim() } : {}) }, { hintsUsed: hints.current })
      .then(() => { labSfx(snd, 'carimbo'); })
      .catch((e: unknown) => setFail(e instanceof Error ? e.message : 'Não deu para entregar agora.'))
      .finally(() => setBusy(false));
  };

  const pages: ReaderPage[] = [
    {
      id: 'meta',
      node: (
        <>
          {asked && <p className="lb-pedido"><img src={`${LAB_ART}conserto.png`} alt="" draggable={false} />Seu pai pediu: {asked}</p>}
          <img className="lb-peca" src={`${LAB_ART}t${t.n}.png`} alt="" draggable={false} />
          <h2>{cap(t.objective ?? t.problem ?? t.title)}</h2>
          {t.how && <p>{cap(t.how)}</p>}
          {t.idea && <p>{cap(t.idea)}</p>}
          {t.uses && <p className="lb-usa"><img src="/assets/ui/hud/tab-ferramentas.png" alt="Vai usar" draggable={false} />{cap(t.uses)}</p>}
          {t.choose && <ul>{t.choose.map((c) => <li key={c}>{cap(c.replace(/[;.]+$/, ''))}.</li>)}</ul>}
        </>
      ),
    },
    ...(layer ? [{
      id: 'preveja', ready: pick !== null || done,
      node: (
        <div className="lb-preveja">
          <img src={`${LAB_ART}preveja.png`} alt="Antes de montar, preveja" draggable={false} />
          <h2>{layer.guess.q}</h2>
          <div>{order.map((k) => <button key={k} type="button" disabled={pick !== null} className={`lb-op${pick === null ? '' : k === 0 ? ' is-right' : k === pick ? ' is-wrong' : ' is-out'}`} onClick={() => guess(k)} data-testid={`lab-guess-${k}`}>{layer.guess.opts[k]}</button>)}</div>
          {pick !== null && <p>{layer.guess.why} <b>Agora teste.</b></p>}
        </div>
      ),
    }] : []),
    ...t.steps.map((s, i) => ({ id: `s${i}`, node: <><em className="lb-n">{i + 1}</em><h2>{cap(s)}</h2></> })),
    {
      id: 'luzes', ready: done || t.worksWhen.every((_, i) => lights[i]),
      node: <><h2>Funcionou?</h2><Lights items={t.worksWhen.map((w) => cap(w.replace(/;$/, '')))} on={done ? t.worksWhen.map(() => true) : lights} onToggle={(i) => { labSfx(snd, 'ligar'); setLights((l) => { const c = [...l]; c[i] = !c[i]; return c; }); }} /></>,
    },
    ...(layer ? [{
      id: 'melhore',
      node: (
        <div className="lb-melhore">
          <img src={`${LAB_ART}melhore.png`} alt="" draggable={false} />
          <h2>Deixe melhor. Escolha um:</h2>
          <div>{layer.better.map((b, i) => <button key={b} type="button" aria-pressed={better === i} className={better === i ? 'is-on' : ''} onClick={() => { labSfx(snd, 'ligar'); setBetter(better === i ? null : i); }}>{b}</button>)}</div>
        </div>
      ),
    }] : []),
    {
      id: 'mostra',
      node: done ? (
        <div className="lb-entregue"><span><img className="lb-peca" src={`${LAB_ART}t${t.n}.png`} alt="" draggable={false} />{row!.status === 'approved' && <img className="lb-entregue-selo" src={FEITO} alt="" draggable={false} />}</span><h2>{row!.status === 'approved' ? 'Seu pai viu funcionar.' : 'Agora mostre ao seu pai.'}</h2>{row!.status === 'submitted' && <p>O próximo já abriu na planta.</p>}</div>
      ) : (
        <div className="lb-entrega">
          <label>{ask || 'O que você descobriu? (se quiser)'}<textarea rows={2} maxLength={300} value={answer} onChange={(e) => setAnswer(e.target.value)} data-testid="lab-answer" /></label>
          <label className="lb-link"><span><img src={`${LAB_ART}blocos.png`} alt="" draggable={false} />Link do MakeCode (botão Compartilhar, se quiser)</span><input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://makecode.microbit.org/_..." /></label>
          <button type="button" className="mc-btn mc-btn-green lb-btn" disabled={busy || !row} onClick={deliver} data-testid="lab-mostrar">Mostrar ao pai</button>
          {!row && <p>Falta seu pai abrir o painel uma vez. Seu trabalho já pode começar!</p>}
          {fail && <p className="lb-aviso" role="alert">{fail}</p>}
        </div>
      ),
    },
  ];

  const tut = TRAINING_TUTORIALS[t.n];
  const kit = TRAINING_KIT_PAGES[t.n];
  const tools: ReaderTool[] = [
    { id: 'makecode', icon: `${LAB_ART}blocos.png`, label: 'MakeCode', href: MAKECODE_URL },
    ...(tut ? [{ id: 'guia', icon: `${LAB_ART}caderno.png`, label: tut.pt ? 'Passo a passo' : 'Passo a passo (inglês)', href: tutorialUrl(tut.path) }] : []),
    ...(TRAINING_VIDEOS[t.n] ? [{ id: 'video', icon: `${LAB_ART}filme.png`, label: 'Vídeo', video: TRAINING_VIDEOS[t.n]!.map((v) => ({ id: v.id, title: v.title, lang: v.lang, note: `${v.title} · ${v.minutes} · ${VIDEO_LANG_LINE[v.lang]}` })) }] : []),
    ...(kit ? [{ id: 'kit', icon: `${LAB_ART}manual.png`, label: 'Livro do kit', lines: [...kit.map((k) => `${k.label}, página ${k.page}${k.note ? `. ${k.note}` : ''}`)] }] : []),
    ...(kit && pdf ? [{ id: 'pdf', icon: `${LAB_ART}manual.png`, label: 'Abrir o PDF', href: pdf }] : []),
    ...(t.hints.length ? [{ id: 'pista', icon: `${LAB_ART}pista.png`, label: 'Travou?', lines: t.hints, onHint: (n: number) => { hints.current = Math.max(hints.current, n); } }] : []),
    { id: 'metodo', icon: `${LAB_ART}t12.png`, label: 'Método', lines: METODO_PASSOS },
  ];
  return <StepReader testId="lab-treino-aberto" icon={`${LAB_ART}t${t.n}.png`} title={t.title} pages={pages} tools={tools} start={done ? pages.length - 1 : 0} onBack={onBack} />;
};

export default Bench;
