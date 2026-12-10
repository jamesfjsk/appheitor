// A lição do assunto, na própria bigorna: uma barra com a palavra errada. A criança manda bater, a palavra cai e a certa entra.
// Só depois o manual do Ferreiro abre, com a regra e os exemplos.
import React, { useRef, useState } from 'react';
import { FORJA } from '../../../../config/forja';
import { barTokens, diffOf } from '../../../../services/english/clue';
import { playText } from '../../../../services/englishTts';
import type { ForgeLesson as Lesson } from '../../../../types/english';
import { BarBox, Broken, Plate, Word, useFlight } from './ForgeBar';
import type { Bench } from './ForgeStage';

interface Props {
  lesson: Lesson;
  bench: Bench;
  gap: React.RefObject<HTMLSpanElement>;
  strike: (hit: () => void, end?: () => void) => void;
  onHit: (good: boolean) => void;
  onClose: () => void;
}

const ForgeLesson: React.FC<Props> = ({ lesson, bench, gap, strike, onHit, onClose }) => {
  const d = diffOf(lesson.wrong, lesson.right);
  const [step, setStep] = useState<'errada' | 'caiu' | 'certa'>('errada');
  const busy = useRef(false);
  const flight = useFlight();
  const btn = useRef<HTMLButtonElement>(null);
  const fix = (): void => {
    if (busy.current) return;
    busy.current = true;
    strike(() => { setStep('caiu'); onHit(false); }, () => {
      if (btn.current) flight.from(btn.current);
      setStep('certa');
      strike(() => onHit(true), () => void playText(lesson.right));
    });
  };
  const piece = step === 'errada' ? d.bad : step === 'certa' ? d.good : '';
  // frase com palavra faltando ou sobrando: o buraco só existe depois do golpe que abre, ou some no que fecha
  const closed = (step === 'errada' && !d.bad) || (step === 'certa' && !d.good);
  return (
    <>
      <div className="fg-fala" aria-live="polite"><span>{step === 'certa' ? lesson.name : 'Esta barra saiu errada. Conserte!'}</span></div>
      <BarBox bench={bench} done={step === 'certa'}>
        {d.head && barTokens(d.head).map((w, i) => <Word key={`h${i}`} w={w} />)}
        {closed ? <span ref={gap} className="fg-nada" /> : (
          <span ref={gap} className={piece ? 'fg-posta' : 'fg-vaga'}>
            {piece ? <span key={step} ref={step === 'certa' ? flight.land : undefined} className="fg-voa"><Plate text={piece} look={step === 'certa' ? 'pronta' : 'quente'} /></span> : null}
            {step === 'caiu' && d.bad && <Broken text={d.bad} />}
          </span>
        )}
        {d.tail && barTokens(d.tail).map((w, i) => <Word key={`t${i}`} w={w} />)}
      </BarBox>
      <div className={`fg-baixo${step === 'certa' ? ' is-manual' : ''}`} style={{ top: bench.coals.top, height: bench.coals.height }} data-testid="forge-lesson">
        {step !== 'certa' ? (
          <button ref={btn} type="button" className="mc-btn mc-btn-green fg-bate" data-testid="forge-fix" onClick={fix}><img src={FORJA.martelo} alt="" draggable={false} />Bater</button>
        ) : (
          <div className="fg-manual">
            <p>{lesson.text}</p>
            <div>
              {lesson.examples.slice(0, bench.coals.height > 200 && bench.kind === 'larga' ? 3 : 2).map((ex) => (
                <button key={ex.en} type="button" className="fg-exemplo" onClick={() => void playText(ex.en)} aria-label={`Ouvir: ${ex.en}`}>
                  <img src="/assets/ui/hud/btn-som.png" alt="" draggable={false} /><span><b>{ex.en}</b><small>{ex.pt}</small></span>
                </button>
              ))}
              <button type="button" className="mc-btn mc-btn-green" data-testid="forge-lesson-ok" onClick={onClose}>Vamos à bigorna</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ForgeLesson;
