// A lupa do Inspetor: um objeto pendurado na beira de qualquer tela. Ele pega, leva até o problema e solta.
// A tela vira foto e o caso abre ali mesmo; ao terminar, volta para onde estava.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { useClock } from '../../../contexts/ClockContext';
import { setAppBusy } from '../../../services/appUpdate';
import { sendCase } from '../../../services/casesService';
import { roundDone, roundKey, roundOf, type CaseWhere } from '../../../services/village/cases';
import '../../../styles/lab.css';
import CaseBuilder from './CaseBuilder';
import { labSfx } from './labSfx';
import { placeNow, takeShot, watchErrors, whereNow } from './snapshot';
import { useInspector } from './useInspector';

type Step = { s: 'gancho' } | { s: 'mao'; x: number; y: number } | { s: 'foto' } | { s: 'caso'; at: CaseWhere; blob: Blob | null; url: string | null };

const InspectorLens: React.FC = () => {
  const { uid, state, cases, signed, claimed } = useInspector();
  const { isSoundEnabled: snd } = useSound();
  const { today } = useClock();
  const [step, setStep] = useState<Step>({ s: 'gancho' });
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const on = Boolean(state && signed && uid);

  useEffect(() => { if (on) watchErrors(); }, [on]);
  useEffect(() => { setAppBusy('lupa', step.s !== 'gancho'); return () => setAppBusy('lupa', false); }, [step.s]);
  const url = step.s === 'caso' ? step.url : null;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const back = useCallback(() => { press.current = null; setStep({ s: 'gancho' }); }, []);
  useEffect(() => {
    if (step.s !== 'mao' && step.s !== 'caso') return undefined;
    // enquanto a lupa está na mão, as teclas do jogo de baixo não recebem nada
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape' && step.s === 'mao') back(); e.stopPropagation(); };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [step.s, back]);

  const drop = async (x: number, y: number): Promise<void> => {
    if (x < 56) return back();
    const place = placeNow();
    const at = whereNow(x, y, place);
    setStep({ s: 'foto' });
    labSfx(snd, 'foto');
    const [blob] = await Promise.all([takeShot(), new Promise((ok) => { setTimeout(ok, 420); })]);
    setStep({ s: 'caso', at, blob, url: blob ? URL.createObjectURL(blob) : null });
  };

  if (!on) return null;
  // a ronda só vai junto depois que ele pegou o bilhete no mural
  const round = claimed[roundKey(today)] && !roundDone(cases, today) ? roundOf(today) : null;
  const hand = step.s === 'mao' ? step : null;
  // até o primeiro caso, uma lupa de luz mostra o gesto na sala do Laboratório
  const guide = step.s === 'gancho' && !cases.some((c) => c.by === 'child' && c.where);

  return createPortal(
    <div className="lb-lupa-raiz">
      {guide && <div className="lb-guia" aria-hidden><img src={`${LAB_ART}lupa.png`} alt="" draggable={false} /><b>Leve até o problema e solte</b></div>}
      {step.s !== 'caso' && (
        <button
          type="button"
          className={`lb-lupa${hand ? ' is-mao' : ''}${step.s === 'foto' ? ' is-foto' : ''}`}
          style={hand ? { left: hand.x, top: hand.y } : undefined}
          aria-label="Lupa do Inspetor: leve até o que você quer contar"
          data-testid="lupa"
          onPointerDown={(e) => {
            if (hand) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            press.current = { x: e.clientX, y: e.clientY, moved: false };
          }}
          onPointerMove={(e) => {
            const p = press.current;
            if (!p) return;
            if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
            if (!p.moved) { p.moved = true; labSfx(snd, 'pegar'); }
            setStep({ s: 'mao', x: e.clientX, y: e.clientY });
          }}
          onPointerUp={(e) => {
            const p = press.current;
            press.current = null;
            if (p?.moved) void drop(e.clientX, e.clientY);
            else if (p) { labSfx(snd, 'pegar'); setStep({ s: 'mao', x: Math.max(150, e.clientX + 90), y: e.clientY }); }
          }}
          onPointerCancel={back}
        >
          <img src={`${LAB_ART}lupa.png`} alt="" draggable={false} />
          {round && !hand && <img className="lb-lupa-bilhete" src={`${LAB_ART}caderno.png`} alt="Ronda da semana" draggable={false} />}
        </button>
      )}
      {hand && (
        <div
          className="lb-mira"
          style={{ '--x': `${hand.x}px`, '--y': `${hand.y}px` } as React.CSSProperties}
          onPointerMove={(e) => setStep({ s: 'mao', x: e.clientX, y: e.clientY })}
          onPointerUp={(e) => void drop(e.clientX, e.clientY)}
        >
          <b>{round?.ask ?? 'Mostre onde'}</b>
        </div>
      )}
      {step.s === 'foto' && <div className="lb-flash" />}
      {step.s === 'caso' && (
        <CaseBuilder shot={step.url} spot={step.at} place={step.at.place} round={round} onCancel={back} onSend={(d) => sendCase(uid!, d, step.at, step.blob).then(() => undefined)} />
      )}
    </div>,
    document.body,
  );
};

export default InspectorLens;
