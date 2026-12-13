// ========================================
// Dilema do Sábio (pai, 12/12/2026), no lugar da Carta. Na clareira da fogueira o Sábio conta uma situação
// sem resposta certa, a fumaça mostra a cena, ele põe a pedra num prato da balança e escreve o porquê na
// lousa. O Sábio pergunta "e se...?" puxando para o outro lado; ele pesa de novo e escreve outra vez.
// O Sábio lê (IA, com leitura em código de reserva), fala uma frase sobre o que ELE pensou, e a pedra solta o prêmio.
// O palco (canvas) fica em dilemaStage.ts.
// ========================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import { ESTRELA } from '../../../../config/arte';
import { resolveLook } from '../../../../config/doll';
import { useSound } from '../../../../contexts/SoundContext';
import { useVillage } from '../../../../contexts/VillageContext';
import { dilemaLocalSay, dilemaScore } from '../../../../services/english/dilema';
import { judgeDilema } from '../../../../services/english/dilemaJudge';
import { readMs } from '../../../../services/village/tunnel';
import type { Contract, ContractOutcome, DilemaAnswer, DilemaContent, DilemaJudgement, DilemaLado, MaterialCount } from '../../../../types/english';
import type { CompleteReward } from '../base/ContractResult';
import { useKeyboard } from '../post/postLayout';
import { usePostPay, type PayResult } from '../post/usePostPay';
import Corners from '../../achado/Corners';
import { useSageVoice } from '../../achado/useSageVoice';
import { useSceneKeys } from '../../achado/useSceneKeys';
import DilemaPrize, { type PrizeKind } from './DilemaPrize';
import { DilemaStage, SLATE } from './dilemaStage';
import { useDilemaSfx } from './dilemaSfx';
import '../../../../styles/achado.css';
import '../../../../styles/dilema.css';

type DilemaContract = Contract & { type: 'dilema'; content: DilemaContent };
type Phase = 'chega' | 'escolhe' | 'escreve' | 'ese' | 'le' | 'fala' | 'premio' | 'fim' | 'falhou';
type Box = { x: number; y: number; w: number; h: number };
type Zone = { left: number; width: number; top?: number; bottom?: number; maxHeight?: number };

interface Props {
  uid: string;
  date: string;
  contract: DilemaContract;
  onDone: () => void;
  onQuit: () => void;
}

const LADOS: DilemaLado[] = ['a', 'b'];
/** A lousa de perto mostra só a parte de cima: o quadro e a canaleta do giz, sem os pés. */
const CROP_H = 235;
const MAX_CHARS = 180;
const wait = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, ms));

/** Em pé: espaço embaixo da lousa para a fala do Sábio. */
const SAY_ROOM = 58;

/**
 * Onde a lousa fica quando ele escreve, sempre acima do teclado. Deitado, ao lado da balança. Em pé, no alto,
 * no lugar da nuvem, e parando antes da balança (`scaleTop`): a pedra e os pratos continuam à vista.
 */
function slateRect(W: number, H: number, kb: number, scaleTop: number): Box {
  const ratio = SLATE.w / CROP_H;
  const room = Math.max(120, H - kb - 16);
  if (H > W * 1.05) {
    const top = 66;
    const above = scaleTop - top - SAY_ROOM;
    const most = Math.min(H - kb - top - SAY_ROOM - 4, above >= 200 ? above : Infinity);
    const w = Math.max(150, Math.min(W - 24, 440, most * ratio));
    return { x: (W - w) / 2, y: top, w, h: w / ratio };
  }
  let h = Math.min(room, 520);
  let w = h * ratio;
  const widest = Math.min(460, W * 0.42);
  if (w > widest) { w = widest; h = w / ratio; }
  const y = kb ? 8 + (room - h) / 2 : Math.max(8, Math.min((H - h) / 2, H - h - 8));
  return { x: W - w - (y < 66 ? 74 : 18), y, w, h };
}

const DilemaScene: React.FC<Props> = ({ uid, date, contract, onDone, onQuit }) => {
  const c = contract.content;
  const { village } = useVillage();
  const { isSoundEnabled } = useSound();
  const look = useMemo(() => resolveLook(village.character, village.gear), [village.character, village.gear]);
  const { sfx, unlock } = useDilemaSfx(isSoundEnabled);
  const pay = usePostPay(uid, date, contract);
  const kb = useKeyboard();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<DilemaStage | null>(null);
  const { speak, hush } = useSageVoice(isSoundEnabled, (on) => scene.current?.talk(on));
  const soundOn = useRef(isSoundEnabled);
  soundOn.current = isSoundEnabled;

  const [phase, setPhase] = useState<Phase>('chega');
  const [round, setRound] = useState<1 | 2>(1);
  const [lado, setLado] = useState<DilemaLado | null>(null);
  const [first, setFirst] = useState<{ lado: DilemaLado; motivo: string } | null>(null);
  const [text, setText] = useState('');
  const [say, setSay] = useState('');
  const [zone, setZone] = useState<Zone | null>(null);
  const [pans, setPans] = useState<Record<DilemaLado, { box: Box; label: { x: number; y: number } }> | null>(null);
  const [curtain, setCurtain] = useState(true);
  const [busy, setBusy] = useState(false);
  const [slate, setSlate] = useState<{ open: boolean; from: string | null }>({ open: false, from: null });
  const [shake, setShake] = useState(0);
  const [reward, setReward] = useState<CompleteReward | null>(null);
  const [fail, setFail] = useState<'gone' | 'net' | null>(null);
  const [from, setFrom] = useState<[number, number]>([0, 0]);
  const [leaveArmed, setLeaveArmed] = useState(false);
  const [view, setView] = useState({ W: window.innerWidth, H: window.innerHeight, scaleTop: window.innerHeight });

  const alive = useRef(true);
  const fade = useRef(0);
  const disarm = useRef(0);
  const started = useRef(Date.now());
  const outcome = useRef<{ out: ContractOutcome; sec: number } | null>(null);
  const paying = useRef<Promise<PayResult> | null>(null);
  const board = useRef<HTMLTextAreaElement>(null);
  const chalkAt = useRef(0);
  const talkTurn = useRef(0);

  const measure = useCallback((): void => {
    const s = scene.current;
    if (!s) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    setView({ W, H, scaleTop: s.scaleTop() });
    setPans({ a: { box: s.panBox('a'), label: s.labelAt('a') }, b: { box: s.panBox('b'), label: s.labelAt('b') } });
    const top = s.sageTop();
    const cloud = s.cloudBox();
    setZone(H > W * 1.05
      ? { left: 12, width: W - 24, top: 66 }
      : { left: 12, width: Math.max(210, Math.min(cloud.x, s.miniLeft()) - 20), bottom: H - top.y + 4, maxHeight: Math.max(120, top.y - 70) });
  }, []);

  /** O Sábio fala. `stay`: a frase fica (é o que ele pede agora); senão some depois do tempo de ler. Volta quando acabou de falar. */
  const tell = useCallback(async (line: string, stay = false): Promise<void> => {
    window.clearTimeout(fade.current);
    setSay(line);
    const t0 = Date.now();
    // sem som ele também mexe: os risquinhos de quem fala piscam o tempo de ler
    const quiet = !soundOn.current;
    const mine = ++talkTurn.current;
    // speak() cala a boca dele ao começar: os risquinhos acendem depois
    const spoken = speak(line);
    if (quiet) scene.current?.talk(true);
    const ok = await spoken;
    const left = readMs(line) - (Date.now() - t0);
    if (!ok && left > 0) await wait(left);
    if (quiet && alive.current && mine === talkTurn.current) scene.current?.talk(null);
    if (!stay && alive.current) fade.current = window.setTimeout(() => setSay((s) => (s === line ? '' : s)), 1200);
  }, [speak]);

  // ---------- a cena nasce ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    alive.current = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = new DilemaStage(canvas, reduced, (q) => sfx(q), c.dilemaId);
    scene.current = s;
    const ro = new ResizeObserver(() => { s.resize(); measure(); });
    ro.observe(canvas);
    void s.load(look).then(async () => {
      if (!alive.current) return;
      setCurtain(false);
      await s.enter();
      if (!alive.current) return;
      measure();
      void s.tell('conta');
      await tell(c.conta);
      if (!alive.current) return;
      setPhase('escolhe');
      s.beckon(true);
      void tell(`E você: “${c.lados.a}” ou “${c.lados.b}”? Toque no prato.`, true);
    }).catch((e) => {
      console.error('Dilema: não carregou a arte', e);
      if (alive.current) onQuit();
    });
    return () => {
      alive.current = false;
      window.clearTimeout(fade.current);
      window.clearTimeout(disarm.current);
      ro.disconnect();
      s.destroy();
      scene.current = null;
    };
    // a cena nasce uma vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a tela girou ou o teclado subiu: tudo que mora em cima do desenho muda de lugar
  useEffect(() => {
    const f = (): void => measure();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [measure]);

  // ---------- a lousa de perto ----------
  const rect = slateRect(view.W, view.H, kb, view.scaleTop);
  const fromTransform = (): string | null => {
    const s = scene.current;
    if (!s) return null;
    const b = s.slateBox();
    return `translate(${b.x - rect.x}px, ${b.y - rect.y}px) scale(${b.w / rect.w})`;
  };
  const openSlate = (): void => {
    scene.current?.hideSlate(true);
    setSlate({ open: true, from: fromTransform() });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!alive.current) return;
      setSlate({ open: true, from: null });
      // no computador o cursor já fica no quadro; no celular o toque abre o teclado
      if (window.matchMedia('(hover: hover)').matches) board.current?.focus({ preventScroll: true });
    }));
  };
  const closeSlate = async (): Promise<void> => {
    board.current?.blur();
    setSlate({ open: true, from: fromTransform() });
    await wait(340);
    if (!alive.current) return;
    setSlate({ open: false, from: null });
    scene.current?.hideSlate(false);
  };

  // ---------- os toques ----------
  const promptFor = (l: DilemaLado, r: 1 | 2): string => {
    // o nome do lado vai entre aspas: "gostei", "Túnel" e "mais pra mim" não cabem soltos numa pergunta
    if (r === 1) return `A pedra foi para “${c.lados[l]}”. Por quê?`;
    return first && first.lado === l ? `Ainda “${c.lados[l]}”. Por quê?` : `Agora “${c.lados[l]}”. Por quê?`;
  };

  const choose = async (l: DilemaLado): Promise<void> => {
    const s = scene.current;
    if (!s || busy || (phase !== 'escolhe' && phase !== 'escreve')) return;
    if (phase === 'escreve' && l === lado) return;
    unlock();
    hush();
    setBusy(true);
    setSay('');
    await s.drop(l);
    if (!alive.current) return;
    setLado(l);
    measure();
    void tell(promptFor(l, round), true);
    if (phase === 'escolhe') {
      await s.toSlate();
      if (!alive.current) return;
      openSlate();
      setPhase('escreve');
    }
    setBusy(false);
  };

  const onType = (v: string): void => {
    const clean = v.replace(/[\r\n]+/g, ' ').slice(0, MAX_CHARS);
    setText(clean);
    // a tecla "enviar" do teclado do celular às vezes chega como quebra de linha: entrega
    if (/[\r\n]/.test(v)) { void send(clean); return; }
    const now = Date.now();
    if (now - chalkAt.current > 70) { chalkAt.current = now; sfx('giz'); }
  };

  const send = async (typed: string = text): Promise<void> => {
    const s = scene.current;
    if (!s || busy || phase !== 'escreve' || !lado) return;
    const t = typed.trim();
    const bad = dilemaLocalSay(t, c, round === 2 && first ? first.motivo : null);
    if (bad) {
      sfx('treme');
      setShake((n) => n + 1);
      void tell(bad, true);
      return;
    }
    unlock();
    hush();
    setBusy(true);
    sfx('trava');
    if (round === 1) {
      setFirst({ lado, motivo: t });
      s.setChalk([{ text: t, faded: false }]);
      setPhase('ese');
      setSay('');
      await closeSlate();
      setText('');
      await s.back();
      if (!alive.current) return;
      void s.showPic(lado === 'a' ? 'ese-a' : 'ese-b');
      const wobbling = s.wobble();
      await tell(c.ese[lado], true);
      await wobbling;
      if (!alive.current) return;
      await wait(700);
      setRound(2);
      setPhase('escolhe');
      s.beckon(true);
      measure();
      void tell(`E agora: “${c.lados.a}” ou “${c.lados.b}”? Pode ficar ou mudar.`, true);
      setBusy(false);
      return;
    }
    if (!first) return;
    const answer: DilemaAnswer = { lado1: first.lado, motivo1: first.motivo, lado2: lado, motivo2: t };
    s.setChalk([{ text: first.motivo, faded: true }, { text: t, faded: false }]);
    setPhase('le');
    setSay('');
    await closeSlate();
    await s.back();
    if (!alive.current) return;
    const judging = judgeDilema(c, answer);
    void tell('Deixa eu pesar o que você escreveu...', true);
    await Promise.all([s.ponder(judging), wait(2200)]);
    const j = await judging;
    if (!alive.current) return;
    record(answer, j);
    setPhase('fala');
    await tell(j.fala, true);
    if (!alive.current) return;
    await wait(500);
    await deliver();
  };

  /** A leitura é gravada assim que chega: sair agora não perde o que ele pensou. */
  const record = (answer: DilemaAnswer, j: DilemaJudgement): void => {
    const score = dilemaScore(j);
    const done = {
      sec: Math.max(1, Math.round((Date.now() - started.current) / 1000)),
      out: { score, max: 3, materialEarned: Math.min(3, score) as MaterialCount, dilema: { ...answer, leitura: j } },
    };
    outcome.current = done;
    paying.current = pay(done.out, done.sec);
  };

  const deliver = async (): Promise<void> => {
    const s = scene.current;
    if (!outcome.current || !s) return;
    paying.current ??= pay(outcome.current.out, outcome.current.sec);
    const res = await paying.current;
    if (!alive.current) return;
    if ('fail' in res) {
      paying.current = null;
      setFail(res.fail);
      setPhase('falhou');
      setBusy(false);
      void tell(res.fail === 'gone' ? 'Este dilema mudou ou já foi pesado. O quadro mostra o de agora.' : 'O vento espalhou a fumaça. Vamos tentar de novo?', true);
      return;
    }
    setReward(res.got);
    setSay('');
    s.shine();
    setFrom([s.stoneAt().x, s.stoneAt().y]);
    setPhase('premio');
    void s.cheer();
  };

  // ---------- sair ----------
  const leaving = useRef(0);
  useEffect(() => () => window.clearTimeout(leaving.current), []);
  const go = (then: () => void): void => {
    if (leaving.current) return;
    hush();
    sfx('porta');
    setCurtain(true);
    leaving.current = window.setTimeout(then, 560);
  };
  const exit = (): void => {
    if (phase === 'premio' || phase === 'fim' || phase === 'fala') { go(onDone); return; }
    if (phase === 'falhou') { go(fail === 'gone' ? onDone : onQuit); return; }
    const wrote = Boolean(first) || text.trim().length > 0;
    if (!wrote || leaveArmed) { go(onQuit); return; }
    setLeaveArmed(true);
    void tell('Sair agora? O que você escreveu se perde. Toque de novo para sair.');
    window.clearTimeout(disarm.current);
    disarm.current = window.setTimeout(() => setLeaveArmed(false), 5000);
  };
  const root = useRef<HTMLDivElement>(null);
  useSceneKeys(root, exit, () => void send());
  // a pergunta de sair vale só para a hora em que foi feita
  useEffect(() => { setLeaveArmed(false); }, [phase]);

  // ---------- desenho ----------
  const showPans = pans && !busy && (phase === 'escolhe' || phase === 'escreve');
  // em pé, com a lousa aberta no alto, a fala desce para baixo dela
  const talkZone = zone && zone.top !== undefined && slate.open ? { ...zone, top: rect.y + rect.h + 6 } : zone;
  const font = Math.max(14, Math.min(26, rect.w * 0.072));
  const prize: PrizeKind[] = reward ? [
    { id: 'material', icon: MATERIAL_ICONS[reward.material], label: MATERIAL_LABELS[reward.material].toLowerCase(), value: reward.materialEarned },
    { id: 'xp', icon: ESTRELA, label: 'de XP', value: reward.xp },
  ] : [];

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={`Dilema do Sábio: ${c.titulo}`} tabIndex={-1} className="ac dl" data-testid="dilema-scene" data-phase={phase}>
      <canvas ref={canvasRef} className="ac-canvas" />
      <Corners onExit={exit} exitLabel={leaveArmed ? 'Sair mesmo' : 'Voltar à Mina'} />
      <p className="ac-lido" aria-live="polite">{say}</p>
      {say && talkZone && (
        <p key={say} className={`dl-fala${talkZone.top !== undefined ? ' is-alto' : ''}`} style={{ left: talkZone.left, width: talkZone.width, top: talkZone.top, bottom: talkZone.bottom, maxHeight: talkZone.maxHeight }} data-testid="dilema-fala">
          <span>{say}</span>
        </p>
      )}

      {pans && (phase === 'escolhe' || phase === 'escreve' || phase === 'ese') && LADOS.map((l) => (
        <span key={l} className={`dl-rotulo${lado === l ? ' is-pedra' : ''}`} style={{ left: pans[l].label.x, top: pans[l].label.y, maxWidth: Math.max(80, Math.abs(pans.a.label.x - pans.b.label.x) - 10) }} aria-hidden>{c.lados[l]}</span>
      ))}
      {showPans && LADOS.map((l) => {
        const b = pans[l].box;
        return (
          <button key={l} type="button" className="ac-toque" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} onClick={() => void choose(l)}
            aria-label={lado === l ? `${c.lados[l]}: a pedra está aqui` : `Pôr a pedra em ${c.lados[l]}`} data-testid={`dilema-prato-${l}`} />
        );
      })}

      {slate.open && (
        <div className={`dl-lousa${slate.from ? '' : ' is-perto'}`} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, transform: slate.from ?? 'none', fontSize: font }} data-testid="dilema-lousa">
          <img src="/assets/village/dilema/lousa.png" alt="" draggable={false} />
          <div key={shake} className={`dl-quadro${shake ? ' is-treme' : ''}`}>
            {round === 2 && first && <p className="dl-antes">{first.motivo}</p>}
            <textarea
              ref={board} className="dl-giz" value={text} maxLength={MAX_CHARS} rows={3} placeholder="porque..." spellCheck={false} autoCapitalize="sentences" enterKeyHint="send"
              aria-label={lado ? promptFor(lado, round) : 'Por quê?'} data-testid="dilema-giz"
              onChange={(e) => onType(e.target.value)}
            />
          </div>
          <button type="button" className="dl-vai" disabled={!text.trim() || busy} onClick={() => void send()} aria-label="Pronto: o Sábio lê" data-testid="dilema-pronto">
            <img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} />
          </button>
        </div>
      )}

      {(phase === 'premio' || phase === 'fim') && reward && <DilemaPrize kinds={prize} from={from} sfx={sfx} onDone={() => setPhase('fim')} />}
      {(phase === 'fim' || phase === 'falhou') && (
        <div className="dl-saidas">
          {phase === 'falhou' && fail === 'net' && (
            <button type="button" className="ac-placa is-pronto" onClick={() => { setPhase('fala'); setSay(''); void deliver(); }} data-testid="dilema-de-novo">Tentar de novo</button>
          )}
          <button type="button" className="ac-placa is-pronto" onClick={() => go(phase === 'falhou' && fail === 'net' ? onQuit : onDone)} data-testid="result-next">Voltar à Mina</button>
        </div>
      )}
      <div className={`ac-pano${curtain ? ' is-fechado' : ''}`} aria-hidden />
    </div>
  );
};

export default DilemaScene;
