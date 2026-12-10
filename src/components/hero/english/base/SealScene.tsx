// Ganhou um selo do Ferreiro. A cena é dele com a criança: ela toca, ele bate; são três golpes, e o metal quente vira a medalha.
// O movimento do Ferreiro é o da folha dele (linha do trabalho); nada é esticado.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { unitById } from '../../../../config/englishUnits';
import { SELO, SELO_H, SELO_W, selo } from '../../../../config/selos';
import { useSound } from '../../../../contexts/SoundContext';
import { playText, prefetchAudio, stopAudio } from '../../../../services/englishTts';
import type { Medal } from '../../../../services/english/review';
import ForgeStage, { Sparks, HIT, IMPACT, ROW_IDLE, ROW_WAVE, ROW_WORK, SMITH, stillMotion, useForgeStage, useIdle } from './ForgeStage';
import MedalRack from './Medals';
import { sealSfx } from './sealSfx';

const HITS = 3;
/** Giro da medalha enquanto sobe. */
const SPIN = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0];

type Phase = 'forja' | 'sobe' | 'pronta' | 'voa' | 'fim';

const SealScene: React.FC<{ unit: string; before: Medal[]; after: Medal[]; onDone: () => void }> = ({ unit, before, after, onDone }) => {
  const { isSoundEnabled: snd } = useSound();
  const st = useForgeStage();
  const idle = useIdle();
  const info = unitById(unit);
  const ex = info.examples[0];
  const [phase, setPhase] = useState<Phase>('forja');
  const [hits, setHits] = useState(0);
  const [swing, setSwing] = useState(-1);
  const [spin, setSpin] = useState(0);
  const [flash, setFlash] = useState(0);
  const [fly, setFly] = useState<{ x: number; y: number } | null>(null);
  const rack = useRef<HTMLDivElement>(null);
  const prize = useRef<HTMLDivElement>(null);
  const late = useRef<number[]>([]);
  const busy = useRef(false);
  const at = useCallback((ms: number, f: () => void): void => { late.current.push(window.setTimeout(f, ms)); }, []);

  useEffect(() => {
    for (const src of [SELO.forja, SELO.bigorna, SELO.giro, SMITH, selo(unit)]) { const im = new Image(); im.src = src; }
    if (ex) prefetchAudio([ex.en]);
    const t = late.current;
    return () => { t.forEach((x) => window.clearTimeout(x)); stopAudio(); };
  }, [unit, ex]);
  const show = (): void => {
    setPhase('pronta');
    setFlash((n) => n + 1);
    sealSfx(snd, 'clarao');
    if (snd && ex) at(900, () => void playText(ex.en));
  };
  const rise = (): void => {
    setPhase('sobe');
    sealSfx(snd, 'sobe');
    if (stillMotion()) { show(); return; }
    SPIN.forEach((f, i) => at(i * 62, () => setSpin(f)));
    at(SPIN.length * 62 + 40, show);
  };
  const strike = (): void => {
    if (phase !== 'forja' || busy.current) return;
    busy.current = true;
    let t = 0;
    sealSfx(snd, 'erguer');
    HIT.forEach(([f, ms], i) => {
      at(t, () => {
        setSwing(f);
        if (i === IMPACT) { setHits((n) => n + 1); sealSfx(snd, 'martelo', hits); }
      });
      t += ms;
    });
    at(t, () => {
      setSwing(-1);
      busy.current = false;
      if (hits + 1 >= HITS) rise();
    });
  };
  const hang = (): void => {
    if (phase !== 'pronta') return;
    stopAudio();
    const slot = rack.current?.querySelector<HTMLElement>(`[data-unit="${unit}"]`)?.getBoundingClientRect();
    const from = prize.current?.getBoundingClientRect();
    if (slot && from) setFly({ x: slot.left + slot.width / 2 - from.left - from.width / 2, y: slot.top + slot.height / 2 - from.top - from.height / 2 });
    setPhase('voa');
    at(stillMotion() ? 0 : 420, () => { setPhase('fim'); sealSfx(snd, 'encaixe'); });
    at(stillMotion() ? 900 : 1700, onDone);
  };

  const { s, hot } = st;
  const happy = phase !== 'forja';
  const pose: [number, number] = swing >= 0 ? [ROW_WORK, swing] : happy ? [ROW_WAVE, Math.min(8, idle % 14)] : [ROW_IDLE, idle % 8];
  const metal = phase === 'forja' ? [1, 2, 3, 3][hits]! : 0;
  const medals = phase === 'fim' ? after : before;

  return createPortal(
    <div className={`sl-cena is-${phase}${st.apart ? ' is-deitada' : ''}`} data-testid="seal-scene" onClick={strike}>
      <ForgeStage stage={st} pose={pose} metal={metal} shake={hits}>
        {hits > 0 && <Sparks key={hits} x={hot.x} y={hot.y} n={10 + hits * 6} s={s} />}
      </ForgeStage>

      <MedalRack ref={rack} medals={medals} still focus={unit} fresh={phase === 'fim' ? [unit] : []} className="sl-topo" />

      {phase === 'forja' && swing < 0 && hits < HITS && (
        <button type="button" className="sl-bata" style={{ left: hot.x, top: hot.y, '--s': `${s}px` } as React.CSSProperties} aria-label="Bater na bigorna" data-testid="seal-hit" onClick={(e) => { e.stopPropagation(); strike(); }}>
          <i /><b>{hits ? 'De novo!' : 'Bata!'}</b>
        </button>
      )}
      {phase !== 'forja' && phase !== 'fim' && (
        <div className="sl-premio" data-testid="seal-prize">
          <div className="sl-trofeu">
          {phase === 'pronta' && <i className="sl-raios" aria-hidden />}
          <div
            ref={prize} className="sl-grande" data-phase={phase}
            style={{ width: SELO_W * st.big, height: SELO_H * st.big, '--dx': `${hot.x - innerWidth / 2}px`, '--de': `${hot.y - innerHeight * 0.4}px`, '--fx': `${fly?.x ?? 0}px`, '--fy': `${fly?.y ?? 0}px`, '--fs': 1 / st.big,
              ...(phase === 'sobe' ? { backgroundImage: `url('${SELO.giro}')`, backgroundSize: '600% 100%', backgroundPosition: `${spin * 20}% 0` } : { backgroundImage: `url('${selo(unit)}')`, backgroundSize: '100% 100%' }) } as unknown as React.CSSProperties}
          />
          </div>
          {phase === 'pronta' && ex && (
            <div className="sl-nome">
              <b>{info.name}</b>
              <button type="button" onClick={(e) => { e.stopPropagation(); void playText(ex.en); }} aria-label={`Ouvir: ${ex.en}`}><span>{ex.en}</span><img src="/assets/ui/hud/btn-som.png" alt="" draggable={false} /></button>
              <button type="button" className="mc-btn mc-btn-green sl-pendurar" data-testid="seal-hang" onClick={(e) => { e.stopPropagation(); hang(); }}>Pendurar</button>
            </div>
          )}
        </div>
      )}
      {flash > 0 && <i key={flash} className="sl-clarao" aria-hidden />}
    </div>,
    document.body,
  );
};

export default SealScene;
