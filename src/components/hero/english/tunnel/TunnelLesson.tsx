// ========================================
// O Túnel: a lição depois do erro, desenhada na própria terra. A pedra que ele escolheu racha e cai,
// os objetos montam a conta (ou a regra) e a resposta nasce como uma pedra de esmeralda, que ele
// quebra para voltar à luta. O Sábio narra cada momento: o desenho só segue quando a fala termina.
// Sem som (ou sem voz), vale o tempo de leitura. Um toque adianta, mas nunca antes de dar para ver.
// ========================================

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TunnelQuestion } from '../../../../data/tunnel/types';
import { readMs } from '../../../../services/village/tunnel';
import { vizFor } from '../../../../services/village/tunnelViz';
import type { LessonVoice } from '../../../../services/village/tunnelVoice';
import LessonArt, { stepMs } from './LessonArt';
import { Rich } from './Rich';

export type LessonBeat = 'drop' | 'step' | 'gem';

interface Props {
  q: TunnelQuestion;
  chosen: number;
  voice: LessonVoice;
  /** Fala um trecho; false = não saiu som (mudo, sem internet) ou foi cortado. */
  speak: (text: string, who: 'sabio' | 'en') => Promise<boolean>;
  hush: () => void;
  /** Muda quando ele pede para ouvir de novo. */
  replay: number;
  onBeat: (beat: LessonBeat, i: number) => void;
  onGem: () => void;
  onDone: () => void;
}

/** Menor tempo em cada momento: o toque apressado não pula a explicação. */
const MIN_LOOK = 800;
/** Respiro entre uma fala e o próximo momento. */
const BREATH = 280;
const FALL_MS = 420;

const TunnelLesson: React.FC<Props> = ({ q, chosen, voice, speak, hush, replay, onBeat, onGem, onDone }) => {
  const wrong = q.options[chosen];
  const right = q.options[q.answer];
  const trap = wrong?.trap || q.why;
  const viz = useMemo(() => vizFor(q, wrong?.text ?? ''), [q, wrong]);
  const steps = viz ? Math.max(1, viz.steps.length) : 1;
  /** -1 = a pedra errada; 0..steps-1 = os momentos do desenho; steps = a esmeralda. */
  const [at, setAt] = useState(-1);
  const [falling, setFalling] = useState(false);
  const since = useRef(0);
  const beat = useRef({ onBeat, onGem, speak, hush });
  beat.current = { onBeat, onGem, speak, hush };
  const gem = at >= steps;

  const next = useCallback((): void => {
    if (at < 0) setFalling(true);
    else setAt(at + 1);
  }, [at]);

  // a pedra errada cai antes de o desenho começar
  useEffect(() => {
    if (!falling || at >= 0) return undefined;
    beat.current.onBeat('drop', 0);
    const t = window.setTimeout(() => setAt(0), FALL_MS);
    return () => window.clearTimeout(t);
  }, [falling, at]);

  useEffect(() => {
    since.current = Date.now();
    if (at === steps) {
      beat.current.onBeat('gem', 0);
      beat.current.onGem();
      if (voice.end) void beat.current.speak(voice.end, 'sabio');
      else if (q.say) void beat.current.speak(q.say, 'en');
      return undefined;
    }
    if (at >= 0) beat.current.onBeat('step', at);
    const line = at < 0 ? voice.trap : voice.steps[at] ?? '';
    const look = at < 0 ? 1000 : viz ? stepMs(viz, at) : 1200;
    const read = at < 0 ? readMs(trap) + 100 : viz ? stepMs(viz, at) : readMs(q.why);
    let gone = false;
    let t = 0;
    void beat.current.speak(line, 'sabio').then((ok) => {
      if (gone) return;
      const left = (ok ? look : read) - (Date.now() - since.current);
      t = window.setTimeout(next, Math.max(ok ? BREATH : 0, left));
    });
    return () => {
      gone = true;
      window.clearTimeout(t);
    };
  }, [at, steps, trap, viz, q, voice, next]);

  // "ouvir de novo": volta ao começo do desenho
  const heard = useRef(replay);
  useEffect(() => {
    if (heard.current === replay) return;
    heard.current = replay;
    beat.current.hush();
    setAt(0);
  }, [replay]);

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const read = (): void => setSize([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hurry = (): void => {
    if (gem || (falling && at < 0) || Date.now() - since.current < MIN_LOOK) return;
    hush();
    next();
  };
  const say = viz?.steps[Math.max(0, Math.min(at, viz.steps.length - 1))];
  const long = (right?.text.length ?? 0) > 16;

  return (
    <div className="tn-lesson" onClick={hurry} data-testid="tunnel-teach">
      <div className="tn-art" ref={box}>
        {at < 0 && wrong && (
          <div className={`tn-op is-wrong tn-fallen${falling ? ' is-falling' : ''}`}><Rich text={wrong.text} /></div>
        )}
        {at >= 0 && viz && size[0] > 0 && <LessonArt key={replay} viz={viz} w={size[0]} h={size[1]} step={at} done={gem} />}
        {at >= 0 && !viz && <p className="tn-why"><Rich text={q.why} /></p>}
      </div>
      <div className="tn-sum">
        {gem ? (
          <button type="button" className={`tn-op is-right tn-gem${long ? ' is-long' : ''}`} onClick={(e) => { e.stopPropagation(); onDone(); }} data-testid="tunnel-gem">
            <Rich text={right?.text ?? ''} />
          </button>
        ) : (
          at >= 0 && say && <b key={at}>{say}</b>
        )}
      </div>
    </div>
  );
};

export default TunnelLesson;
