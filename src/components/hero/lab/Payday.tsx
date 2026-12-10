// Sábado, dia do salário. O lacre racha, o envelope desliza para o lado e as linhas saem dele, uma por vez, na mesma coluna:
// o salário, os casos (um por um), a ronda e o total. Parte que não houve na semana não vira linha. As moedas voam do envelope até cada linha e o número sobe quando elas chegam.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FEITO, GOLD, GOLD_GIRO } from '../../../config/arte';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { openEnvelope } from '../../../services/casesService';
import { envelopeGold, gainsOf, rankDef, type Envelope, type VillageCase } from '../../../services/village/cases';
import { useCount } from '../english/tunnel/TunnelHud';
import { labSfx } from './labSfx';
import Sheet, { crisp, type SheetDef } from './Sheet';

/** Envelope: o lacre racha e cai, a aba sobe em perspectiva, as moedas brotam (design/envelope-2026-12). */
const ENVELOPE: SheetDef = {
  src: `${LAB_ART}fx/envelope-abre.png`, w: 128, h: 240, cols: 9, rows: 3,
  ms: [0, 50, 90, 140, 70, 60, 50, 50, 50, 50, 50, 50, 130, 70, 60, 60, 60, 60, 150, 110, 60, 60, 80, 90, 80, 70, 0],
};
/** Dentro do quadro do envelope: a ponta da aba aberta, o meio do corpo fechado e o pé. */
const TIP = 16;
const MID = 103;
const FOOT = 138;
interface Stage { scale: number; shut: [number, number]; open: [number, number]; side: boolean; col: { x: number; y: number; w: number }; row: number }

/** Deitado, as linhas ficam à direita do envelope. Em pé, embaixo. `row` é a altura de uma linha: dela sai todo o resto da coluna. */
function stageFor(W: number, H: number, lines: number): Stage {
  const side = W > H; const row = H < (side ? 520 : 720) ? 56 : side && H >= 760 && W >= 1200 ? 100 : 84;
  const tall = row * (lines + 1.65) + (row < 60 ? 62 : 84);
  const scale = crisp(side ? Math.min(4, (H - 60) / (FOOT - TIP), (W * 0.4) / 112) : Math.min(3.5, (W - 24) / 112, (H - tall - 40) / (FOOT - TIP)));
  const env = 112 * scale; const high = (FOOT - TIP) * scale;
  const shut: [number, number] = [W / 2 - 64 * scale, Math.max(8 - TIP * scale, H / 2 - MID * scale - 22)];
  if (side) {
    const gap = row * 0.9; const w = Math.min(row * 5.2, W - env - gap - 40); const left = (W - env - gap - w) / 2;
    return { scale, side, row, shut, open: [left + env / 2 - 64 * scale, (H - high) / 2 - TIP * scale], col: { x: left + env + gap, y: (H - tall) / 2, w } };
  }
  const w = Math.min(W - 48, row * 5.2); const top = Math.max(8, (H - high - 20 - tall) / 2);
  return { scale, side, row, shut, open: [W / 2 - 64 * scale, top - TIP * scale], col: { x: (W - w) / 2, y: top + high + 20, w } };
}

function useStage(lines: number): Stage {
  const [s, set] = useState(() => stageFor(innerWidth, innerHeight, lines));
  useEffect(() => {
    const f = (): void => set(stageFor(innerWidth, innerHeight, lines));
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [lines]);
  return s;
}

type Part = { of: 'salario' | 'caso' | 'ronda'; gold: number };
function partsOf(env: Envelope, cases: VillageCase[]): Part[] {
  return [
    ...(env.salary ? [{ of: 'salario' as const, gold: env.salary }] : []),
    ...gainsOf(env, cases).map((gold) => ({ of: 'caso' as const, gold })),
    ...(env.round ? [{ of: 'ronda' as const, gold: env.round }] : []),
  ];
}

/** Número que sobe até o valor novo. */
const Up: React.FC<{ value: number; ms?: number }> = ({ value, ms = 420 }) => <>{useCount(value, ms, 0)}</>;

/** Moedas em arco, da boca do envelope até uma linha, girando. */
const Toss: React.FC<{ from: [number, number]; to: [number, number]; n: number; size: number }> = ({ from, to, n, size }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className="lb-arco" style={{ left: from[0], top: from[1], '--i': i, '--x': `${to[0] - from[0]}px`, '--y': `${to[1] - from[1]}px`, '--lift': `${-70 - (i % 3) * 26}px` } as React.CSSProperties}>
        <i><em style={{ width: size, height: size, margin: -size / 2, backgroundImage: `url('${GOLD_GIRO}')` }} /></i>
      </span>
    ))}
  </>
);

const Payday: React.FC<{ uid: string; payday: string; env: Envelope; cases: VillageCase[]; onDone: () => void }> = ({ uid, payday, env, cases, onDone }) => {
  const { isSoundEnabled: snd } = useSound();
  const [phase, setPhase] = useState<'lacrado' | 'abrindo' | 'aberto' | 'falhou'>('lacrado');
  // a lista não muda no meio da conta, mesmo que o banco avise alguma coisa
  const [parts] = useState(() => partsOf(env, cases));
  const lines = useMemo(() => [...new Set(parts.map((p) => p.of))], [parts]);
  const stage = useStage(lines.length);
  const total = envelopeGold(env);
  /** -1: envelope no centro. 0: deslizando para o lado. 1..n: moedas da parte n no ar. n+1: total. */
  const [step, setStep] = useState(-1);
  /** Quantas partes já chegaram na linha delas. */
  const [hit, setHit] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const late = useRef<number[]>([]);
  useEffect(() => () => late.current.forEach((t) => window.clearTimeout(t)), []);
  const done = step > parts.length;

  const open = (): void => {
    if (phase !== 'lacrado' && phase !== 'falhou') return;
    setPhase('abrindo');
    labSfx(snd, 'papel');
    openEnvelope(uid, payday).then((paid) => (paid ? setPhase('aberto') : onDone())).catch(() => setPhase('falhou'));
  };
  const count = (): void => {
    if (late.current.length) return;
    const at = (ms: number, f: () => void): void => { late.current.push(window.setTimeout(f, ms)); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setHit(parts.length); setStep(parts.length + 1); return; }
    setStep(0);
    let t = 620;
    parts.forEach(({ of, gold }, i) => {
      at(t, () => { setStep(i + 1); labSfx(snd, 'papel'); });
      at(t + 460, () => { setHit(i + 1); labSfx(snd, of === 'caso' ? 'pista' : 'carimbo', Math.min(3, i)); for (let k = 0; k < Math.min(gold, 8); k++) at(k * 55, () => labSfx(snd, 'moeda', k)); });
      // salário e ronda ganham o tempo deles; com muitos casos, o ritmo aperta
      t += of === 'caso' && parts[i + 1]?.of === 'caso' ? Math.max(420, 900 - parts.length * 60) : 1150;
    });
    at(t + 150, () => { setStep(parts.length + 1); labSfx(snd, 'titulo'); });
  };
  const beat = (n: number): void => {
    if (n === 1) labSfx(snd, 'lacre');
    if (n === 13) labSfx(snd, 'papel');
    if (n === 19) labSfx(snd, 'clarao');
    if (n >= 20) labSfx(snd, 'moeda', n);
  };
  const leave = (): void => {
    if (leaving) return;
    setLeaving(true);
    labSfx(snd, 'papel');
    for (let i = 0; i < 5; i++) window.setTimeout(() => labSfx(snd, 'moeda', i), i * 70);
    window.setTimeout(onDone, 480);
  };

  const { scale, col, row, shut } = stage;
  const pos = step < 0 ? shut : stage.open;
  const mouth: [number, number] = [stage.open[0] + 64 * scale, stage.open[1] + 78 * scale];
  const line = (n: number): [number, number] => [col.x + row * 0.43, col.y + row * (n + 0.5)];
  const tossed = useMemo(() => Array.from({ length: Math.max(0, Math.min(step, parts.length)) }, (_, i) => i), [step, parts.length]);

  return (
    <div className={`lb-cena is-pagamento is-${phase}${step >= 0 ? ' is-conta' : ''}${done ? ' is-pronta' : ''}${leaving ? ' is-saindo' : ''}`} data-testid="lab-payday">
      <div className="lb-env-caixa" style={{ width: ENVELOPE.w * scale, height: ENVELOPE.h * scale, translate: `${pos[0]}px ${pos[1]}px` }}>
        <i className="lb-brilho" style={{ top: MID * scale }} />
        <Sheet def={ENVELOPE} scale={scale} play={phase === 'aberto'} onFrame={beat} onEnd={() => window.setTimeout(count, 260)} className="lb-env" />
      </div>
      {step >= 1 && (
        <div className="lb-recibo" style={{ left: col.x, top: col.y, width: col.w, '--r': `${row}px` } as React.CSSProperties} role="img" aria-label={`Salário ${env.salary}. ${env.cases.length === 1 ? '1 caso' : `${env.cases.length} casos`}, ${env.bonus}. Ronda ${env.round ?? 0}. Total ${total} gold.`}>
          {lines.map((of) => {
            if (step <= parts.findIndex((p) => p.of === of)) return null;
            const here = parts.slice(0, hit).filter((p) => p.of === of);
            const name = of === 'salario' ? 'Salário' : of === 'ronda' ? 'Ronda' : here.length > 1 ? `${here.length} casos` : '1 caso';
            return (
              <p key={of} className={here.length ? 'is-on' : ''}>
                <img key={here.length} src={of === 'salario' ? rankDef(env.rank).badge : of === 'ronda' ? `${LAB_ART}caderno.png` : FEITO} alt="" draggable={false} />
                <span>{name}</span><b>+<Up value={here.reduce((a, p) => a + p.gold, 0)} /></b>
              </p>
            );
          })}
          {done && <p className="is-total"><img src={GOLD} alt="" draggable={false} /><b><Up value={total} ms={700} /></b></p>}
        </div>
      )}
      {done && <button type="button" className="mc-btn mc-btn-green lb-btn lb-guardar" style={{ left: col.x + col.w / 2, top: col.y + row * (lines.length + 1.65) + 12 }} onClick={leave} data-testid="lab-payday-done">Guardar no bolso</button>}
      {!done && tossed.map((i) => <Toss key={i} from={mouth} to={line(lines.indexOf(parts[i]!.of))} n={Math.max(1, Math.min(parts[i]!.gold, 8))} size={row < 60 ? 28 : 40} />)}
      {phase !== 'aberto' && (
        <button type="button" className="lb-envelope" onClick={open} aria-label="Quebrar o lacre e abrir o seu salário" data-testid="lab-envelope">
          <b style={{ top: shut[1] + FOOT * scale + 16 }}>{phase === 'falhou' ? 'Não abriu. Toque de novo.' : 'Seu salário'}</b>
        </button>
      )}
    </div>
  );
};

export default Payday;
