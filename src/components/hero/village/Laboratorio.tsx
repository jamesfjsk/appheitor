// Laboratório: uma sala de verdade. O herói dele anda até a estação e a câmera chega perto (docs/LABORATORIO.md).
// Mural de casos (Inspetor), bancada (micro:bit), máquina (CreateAI) e armário (títulos, projetos e cofre do salário).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DOLL_FOOT_Y, DOLL_H, DOLL_W, dollLookKey, resolveLook } from '../../../config/doll';
import { INSPECTOR_RANKS, LAB_ART } from '../../../config/inspetor';
import { ENGENHEIRO } from '../../../config/careers';
import { useAuth } from '../../../contexts/AuthContext';
import { useClock } from '../../../contexts/ClockContext';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import { subscribeAssignments } from '../../../services/assignmentsService';
import { subscribeCareer, type CareerState } from '../../../services/careerService';
import { contractKey, lensKey, markSeen, openedEnvelopes, rankSeenKey, shippedSeenKey } from '../../../services/casesService';
import { rankIndex } from '../../../services/village/career';
import { paydayFor, readyEnvelopes, roundDone, roundKey } from '../../../services/village/cases';
import { openTrainings } from '../../../services/village/labTrail';
import type { Assignment } from '../../../types/assignment';
import '../../../styles/lab.css';
import Bench from '../lab/Bench';
import Cabinet from '../lab/Cabinet';
import Payday from '../lab/Payday';
import CaseWall from '../lab/CaseWall';
import { labSfx } from '../lab/labSfx';
import Machine from '../lab/Machine';
import { CasePhoto } from '../lab/Polaroid';
import { Contract, LensGift, Promotion, Shipped } from '../lab/Scenes';
import { useInspector } from '../lab/useInspector';
import { drawDoll, idleDollCol, loadDoll, walkDollCol, type DollModel } from './paperDoll';

type Station = 'mural' | 'bancada' | 'maquina' | 'armario';

/** Tudo em fração do desenho da sala (1536 x 1024). `x`: onde ele para; `eye`: para onde a câmera vai. */
const ROOM: Record<Station, { label: string; x: number; eye: [number, number]; box: [number, number, number, number]; bg: string }> = {
  mural: { label: 'Mural', x: 0.165, eye: [0.165, 0.43], box: [0.02, 0.26, 0.28, 0.36], bg: 'mural' },
  bancada: { label: 'Bancada', x: 0.435, eye: [0.45, 0.4], box: [0.315, 0.26, 0.275, 0.56], bg: 'planta' },
  maquina: { label: 'Máquina', x: 0.685, eye: [0.686, 0.4], box: [0.595, 0.2, 0.185, 0.62], bg: 'maquina' },
  armario: { label: 'Armário', x: 0.87, eye: [0.885, 0.55], box: [0.79, 0.27, 0.2, 0.55], bg: 'estante' },
};
const ORDER: Station[] = ['mural', 'bancada', 'maquina', 'armario'];
const FEET = 0.885;

interface Stage { w: number; h: number; top: number; vw: number }
const stageNow = (): Stage => {
  const h = Math.max(innerHeight, innerWidth / 1.5);
  return { w: Math.round(h * 1.5), h: Math.round(h), top: Math.round(-(h - innerHeight) * 0.62), vw: innerWidth };
};

const Laboratorio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { childUid, user } = useAuth();
  const { village } = useVillage();
  const { today } = useClock();
  const { isSoundEnabled: snd, toggleSound } = useSound();
  const { state, cases, signed, claimed } = useInspector();
  const [career, setCareer] = useState<CareerState | null>(null);
  const [rows, setRows] = useState<Assignment[]>([]);
  const [at, setAt] = useState<Station | null>(null);
  const [zoom, setZoom] = useState<Station | null>(null);
  const [pay, setPay] = useState<string | null>(null);
  const [later, setLater] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [stage, setStage] = useState(stageNow);
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    const f = (): void => setStage(stageNow());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  useEffect(() => {
    if (!childUid) return undefined;
    const a = subscribeCareer(childUid, setCareer);
    const b = subscribeAssignments(childUid, setRows);
    return () => { a(); b(); };
  }, [childUid]);

  // ---------- o herói anda pela sala ----------
  const look = resolveLook(village.character, village.gear);
  const key = dollLookKey(look);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const me = useRef({ x: 0.31, to: 0.31, left: false, goal: null as Station | null, keys: 0, step: 0 });
  const size = useRef(stage);
  size.current = stage;
  const arrive = useRef<(s: Station) => void>(() => undefined);
  const texel = Math.max(2, Math.round(stage.h * 0.0043));
  const stopped = Boolean(at || zoom);

  useEffect(() => {
    let model: DollModel | null = null;
    let raf = 0;
    let last = performance.now();
    let live = true;
    void loadDoll(look).then((m) => { if (live) model = m; });
    const tick = (t: number): void => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(50, t - last);
      last = t;
      const m = me.current;
      const s = size.current;
      const c = canvas.current;
      const w = world.current;
      if (!c || !w) return;
      if (m.keys && !stopped) { m.goal = null; m.to = Math.min(0.96, Math.max(0.04, m.x + m.keys * 0.03)); }
      const gap = m.to - m.x;
      const walking = !stopped && Math.abs(gap) > 0.002;
      if (walking) {
        m.left = gap < 0;
        m.x += Math.sign(gap) * Math.min(Math.abs(gap), (dt / 1000) * 0.36);
        const before = Math.floor(m.step);
        m.step += dt / 85;
        if (Math.floor(m.step) !== before && Math.floor(m.step) % 4 === 1) labSfx(snd, 'passo');
      } else if (m.goal && !stopped) {
        const g = m.goal;
        m.goal = null;
        arrive.current(g);
      }
      // em tela estreita a câmera segue o herói
      w.style.left = `${s.w > s.vw ? -Math.round(Math.min(s.w - s.vw, Math.max(0, m.x * s.w - s.vw / 2))) : Math.round((s.vw - s.w) / 2)}px`;
      c.style.left = `${Math.round(m.x * s.w - c.width / 2)}px`;
      const x = c.getContext('2d');
      if (!x || !model) return;
      x.clearRect(0, 0, c.width, c.height);
      drawDoll(x, model, walking ? 'east' : stopped ? 'north' : 'south', walking ? walkDollCol(m.step) : idleDollCol(t, reduced), c.width / 2, DOLL_FOOT_Y * texel, texel, DOLL_FOOT_Y, walking && m.left);
    };
    raf = requestAnimationFrame(tick);
    return () => { live = false; cancelAnimationFrame(raf); };
    // a chave resume o visual inteiro
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, stopped, texel, snd, reduced]);

  const enter = useCallback((s: Station): void => {
    setZoom(s);
    window.setTimeout(() => { setAt(s); setZoom(null); }, reduced ? 0 : 420);
  }, [reduced]);
  arrive.current = enter;
  const walkTo = (s: Station): void => {
    if (stopped) return;
    const m = me.current;
    m.to = ROOM[s].x;
    m.goal = s;
    if (reduced) m.x = m.to;
  };
  const back = useCallback((): void => { labSfx(snd, 'papel'); setAt(null); }, [snd]);

  useEffect(() => {
    const k = (e: KeyboardEvent): void => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el && /INPUT|TEXTAREA/.test(el.tagName)) return;
      const down = e.type === 'keydown';
      const m = me.current;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        m.keys = down ? (e.key === 'ArrowLeft' ? -1 : 1) : 0;
        if (!down) m.to = m.x;
      } else if (down && e.key === 'Escape') {
        if (at) back(); else onClose();
      } else if (down && !stopped && (e.key === 'ArrowUp' || e.key === 'Enter') && el?.tagName !== 'BUTTON') {
        const near = ORDER.find((s) => (s !== 'mural' || state) && Math.abs(ROOM[s].x - m.x) < 0.09);
        if (near) enter(near);
      } else return;
      e.stopPropagation();
    };
    window.addEventListener('keydown', k);
    window.addEventListener('keyup', k);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('keyup', k); };
  }, [at, back, enter, onClose, stopped, state]);

  // ---------- o que cada estação mostra de longe ----------
  const ready = state ? readyEnvelopes(state.envelopes, openedEnvelopes(claimed), today) : [];
  const saving = state?.envelopes[paydayFor(today)];
  const trainings = rows.filter((r) => /^eng-\d+$/.test(r.templateId ?? ''));
  const sent = trainings.filter((r) => r.status === 'submitted' || r.status === 'approved').map((r) => Number(r.templateId!.slice(4)));
  const nextT = career ? openTrainings(ENGENHEIRO.trainings, sent).find((n) => !sent.includes(n)) : undefined;
  const call: Partial<Record<Station, string>> = {};
  if (cases.some((c) => c.status === 'pergunta')) call.mural = '/assets/ui/hud/btn-conversa.png';
  else if (state && signed && !roundDone(cases, today) && !claimed[roundKey(today)]) call.mural = `${LAB_ART}caderno.png`;
  if (rows.some((r) => r.kind === 'training' && r.status === 'needs_changes')) call.bancada = `${LAB_ART}conserto.png`;
  if (ready.length) call.armario = `${LAB_ART}envelope.png`;
  const recent = [...cases].reverse().slice(0, 6);

  // ---------- momentos ----------
  const mark = (k: string): void => { setSeen((s) => [...s, k]); if (childUid) void markSeen(childUid, k).catch(() => undefined); };
  const isSeen = (k: string): boolean => seen.includes(k) || Boolean(claimed[k]);
  const rose = state && state.rank !== 'observador' && !isSeen(rankSeenKey(state.rank)) ? INSPECTOR_RANKS.find((r) => r.id === state.rank) : undefined;
  const shipped = cases.find((c) => c.status === 'entrou' && !isSeen(shippedSeenKey(c.id)));
  const engSeen = childUid && career?.celebrate && career.celebrate !== 'aprendiz' ? `mm_lab_celebrated_${childUid}_${career.celebrate}` : '';
  const engRose = engSeen && !seen.includes(engSeen) && !localStorage.getItem(engSeen) ? ENGENHEIRO.ranks.find((r) => r.id === career?.celebrate) : undefined;

  let scene: React.ReactNode = null;
  if (state && !signed && !later && childUid) {
    scene = <Contract name={user?.displayName?.split(' ')[0] ?? 'Minerador'} onLater={() => setLater(true)} onSign={() => markSeen(childUid, contractKey)} />;
  } else if (state && signed && !isSeen(lensKey) && !cases.some((c) => c.by === 'child')) {
    scene = <LensGift onDone={() => mark(lensKey)} />;
  } else if (pay && state?.envelopes[pay] && childUid) {
    scene = <Payday uid={childUid} payday={pay} env={state.envelopes[pay]!} cases={cases} onDone={() => setPay(null)} />;
  } else if (!stopped && shipped) {
    scene = <Shipped key={shipped.id} c={shipped} onDone={() => mark(shippedSeenKey(shipped.id))} />;
  } else if (!stopped && rose) {
    scene = <Promotion badge={rose.badge} title={`Agora você é ${rose.name}!`} line={`Seu salário subiu para ${rose.salary} gold por semana.`} onDone={() => mark(rankSeenKey(rose.id))} />;
  } else if (!stopped && engRose) {
    scene = (
      <Promotion
        badge={`/assets/village/buildings/laboratorio-${rankIndex(engRose.id) + 1}.png`} title={`Agora você é ${engRose.name} da Vila!`} line="O Laboratório cresceu."
        onDone={() => { try { localStorage.setItem(engSeen, '1'); } catch { /* aba privada */ } setSeen((s) => [...s, engSeen]); }}
      />
    );
  }

  const eye = ROOM[zoom ?? at ?? 'bancada'].eye;
  const pct = (v: number): string => `${v * 100}%`;
  return (
    <div className="lb lb-room" data-testid="laboratorio">
      <div
        ref={world}
        className={`lb-sala${zoom ? ' is-zoom' : ''}`}
        style={{ width: stage.w, height: stage.h, top: stage.top, transformOrigin: `${pct(eye[0])} ${pct(eye[1])}`, visibility: at ? 'hidden' : undefined }}
        onPointerDown={(e) => {
          if (stopped || (e.target as Element).closest('button')) return;
          const r = e.currentTarget.getBoundingClientRect();
          me.current.goal = null;
          me.current.to = Math.min(0.96, Math.max(0.04, (e.clientX - r.left) / r.width));
        }}
      >
        <i className="lb-lampada" style={{ left: '17.2%', top: '30%' }} />
        <i className="lb-lampada is-b" style={{ left: '27.6%', top: '13.5%' }} />
        <i className="lb-lampada is-c" style={{ left: '76.2%', top: '21%' }} />
        <i className="lb-radar" />
        <i className="lb-led" style={{ left: '40.6%', top: '57.4%' }} /><i className="lb-led is-b" style={{ left: '43.9%', top: '57.6%' }} /><i className="lb-led is-c" style={{ left: '45.6%', top: '57.6%' }} />
        {state && <div className="lb-mini-mural">{recent.map((c, i) => <CasePhoto key={c.id} c={c} tilt={[-5, 3, -2, 4, -4, 2][i]} />)}</div>}
        {nextT && <img className="lb-mini-planta" src={`${LAB_ART}t${nextT}.png`} alt="" draggable={false} />}
        {state && <div className="lb-mini-estante">{INSPECTOR_RANKS.slice(0, INSPECTOR_RANKS.findIndex((r) => r.id === state.rank) + 1).map((r) => <img key={r.id} src={r.badge} alt="" draggable={false} />)}</div>}
        <div className="lb-mini-feitos">{trainings.filter((r) => r.status === 'approved').slice(0, 8).map((r) => <img key={r.id} src={`${LAB_ART}t${r.templateId!.slice(4)}.png`} alt="" draggable={false} />)}</div>
        {state && (ready.length > 0 || saving) && <img className={`lb-mini-envelope${ready.length ? ' is-pronto' : ''}`} src={`${LAB_ART}envelope.png`} alt="" draggable={false} />}
        {ORDER.filter((s) => s !== 'mural' || state).map((s) => {
          const [left, top, width, height] = ROOM[s].box;
          return (
            <button key={s} type="button" className="lb-estacao" style={{ left: pct(left), top: pct(top), width: pct(width), height: pct(height) }} onClick={() => walkTo(s)} data-testid={`lab-${s}`}>
              <b>{ROOM[s].label}</b>
              {call[s] && <img className="lb-chama" src={call[s]} alt="" draggable={false} />}
            </button>
          );
        })}
        <canvas ref={canvas} className="lb-heroi" width={DOLL_W * texel} height={DOLL_H * texel} style={{ top: Math.round(FEET * stage.h - DOLL_FOOT_Y * texel) }} aria-hidden />
      </div>

      {at && (
        <div className={`lb-perto is-${ROOM[at].bg}`}>
          {at === 'mural' && childUid && <CaseWall uid={childUid} cases={cases} claimed={claimed} today={today} onBack={back} />}
          {at === 'bancada' && <Bench uid={childUid} career={career} rows={rows} onBack={back} />}
          {at === 'maquina' && <Machine uid={childUid} rows={rows} onBench={() => enter('bancada')} onBack={back} />}
          {at === 'armario' && <Cabinet career={career} rows={rows} state={state} cases={cases} ready={ready} today={today} paying={!!pay} onOpenSafe={() => setPay(ready[0] ?? null)} onBack={back} />}
        </div>
      )}
      {scene}
      {!at && !scene && (
        <>
          <button type="button" className="lb-som" aria-label={snd ? 'Desligar o som' : 'Ligar o som'} aria-pressed={snd} onClick={toggleSound}><img src={`/assets/ui/hud/${snd ? 'btn-som' : 'btn-mudo'}.png`} alt="" draggable={false} /></button>
          <button type="button" className="lb-sair" aria-label="Sair do Laboratório" onClick={onClose} data-testid="lab-quit"><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
        </>
      )}
    </div>
  );
};

export default Laboratorio;
