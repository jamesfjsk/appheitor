// O caso nasce aqui, em cima do mural: a foto já está pregada, ele diz o que é e junta as pistas.
// Uma pergunta por vez, num bilhete. A cada pista que vale, o caso fica mais forte (docs/LABORATORIO.md).
import React, { useEffect, useRef, useState } from 'react';
import { CLUE_ICON, KINDS, REPEATS, ROUND_GOLD, type CaseKind, type ClueId, type RepeatId, type RoundDef } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { asksOf, clueCounts, cluesOf, draftReady, strength, type CaseDraft } from '../../../services/village/cases';
import { labSfx } from './labSfx';
import Polaroid from './Polaroid';
import { useDictation } from './useDictation';
import { ESTRELA, GOLD } from '../../../config/arte';

interface Props {
  shot?: string | null;
  spot?: { x: number; y: number };
  place?: string;
  /** O bilhete da ronda está com a lupa: o caso já abre nas perguntas da missão. */
  round?: RoundDef | null;
  onSend: (d: CaseDraft) => Promise<void>;
  onCancel: () => void;
}

export const Strength: React.FC<{ n: number }> = ({ n }) => (
  <span className="lb-forca" role="img" aria-label={`Força do caso: ${n} de 3`}>
    {[1, 2, 3].map((i) => <img key={i} className={i <= n ? 'is-on' : ''} src={ESTRELA} alt="" draggable={false} />)}
  </span>
);

const CaseBuilder: React.FC<Props> = ({ shot, spot, place, round: given, onSend, onCancel }) => {
  const { isSoundEnabled: snd } = useSound();
  // ao enviar, a ronda fecha e o pai deste quadro para de mandá-la: aqui ela vale até ele sair
  const [round] = useState(given ?? null);
  const [kind, setKind] = useState<CaseKind | null>(round?.kind ?? null);
  const [clues, setClues] = useState<Partial<Record<ClueId, string>>>({});
  const [repeats, setRepeats] = useState<RepeatId | undefined>();
  const [at, setAt] = useState<ClueId>('viu');
  const [onRound, setOnRound] = useState(Boolean(round));
  const [phase, setPhase] = useState<'monta' | 'prega' | 'foi'>('monta');
  const [fail, setFail] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const mic = useDictation((t) => setClues((c) => ({ ...c, [at]: `${c[at] ? `${c[at]!.trim()} ` : ''}${t}`.slice(0, 600) })));
  const draft: CaseDraft | null = kind ? { kind, clues, repeats, round: onRound ? round?.id : undefined } : null;
  const force = draft ? strength(draft) : 0;
  const before = useRef(0);
  const asks = draft ? asksOf(draft) : {};
  const ids = draft ? cluesOf(draft) : [];
  const i = ids.indexOf(at);

  useEffect(() => {
    if (force > before.current) labSfx(snd, 'pista', force);
    before.current = force;
  }, [force, snd]);
  useEffect(() => { if (kind) box.current?.focus({ preventScroll: true }); }, [kind, at]);

  const go = (c: ClueId): void => { mic.stop(); labSfx(snd, 'papel'); setAt(c); };
  const send = (): void => {
    if (!draft || !draftReady(draft) || phase !== 'monta') return;
    mic.stop();
    setPhase('prega'); setFail('');
    labSfx(snd, 'pregar');
    onSend(draft).then(() => setPhase('foi')).catch(() => { setPhase('monta'); setFail('Não deu para mandar agora. Tente de novo.'); });
  };

  return (
    <div className={`lb lb-perto is-mural lb-monta is-${phase}`} data-testid="case-builder" role="dialog" aria-label="Abrir um caso">
      <button type="button" className="lb-sair" aria-label="Guardar a lupa" onClick={onCancel}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
      <div className="lb-monta-foto">
        <Polaroid kind={onRound ? undefined : kind ?? undefined} src={shot} spot={spot} label={onRound ? round!.title : place} tilt={-3} className="is-grande" />
        {kind && <Strength n={force} />}
      </div>

      {!kind ? (
        <div className="lb-tipos">
          <h2>O que você achou?</h2>
          <div>
            {KINDS.map((k, n) => (
              <button key={k.id} type="button" style={{ '--i': n } as React.CSSProperties} onClick={() => { labSfx(snd, 'carimbo'); setKind(k.id); setAt('viu'); }} data-testid={`case-kind-${k.id}`}>
                <img src={k.icon} alt="" draggable={false} />
                <b>{k.label}</b>
                <small>{k.hint}</small>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="lb-pistas">
          <div className="lb-papel" key={at}>
            <img className="lb-papel-ico" src={CLUE_ICON[at]} alt="" draggable={false} />
            <label htmlFor="lb-pista">{asks[at]}</label>
            <textarea id="lb-pista" ref={box} value={clues[at] ?? ''} maxLength={600} rows={3} placeholder={i === 0 ? 'Conte como se eu não tivesse visto.' : 'Se souber. Deixa o caso mais forte.'} onChange={(e) => setClues((c) => ({ ...c, [at]: e.target.value }))} data-testid={`case-clue-${at}`} />
            {mic.can && (
              <button type="button" className={`lb-mic${mic.on ? ' is-on' : ''}`} aria-pressed={mic.on} aria-label={mic.on ? 'Parar de ouvir' : 'Falar em vez de escrever'} onClick={mic.toggle}>
                <img src="/assets/village/lab/mic.png" alt="" draggable={false} /><span>{mic.on ? 'Ouvindo...' : 'Falar'}</span>
              </button>
            )}
            {!onRound && (at === 'passos' || (i === 0 && kind === 'quebrou')) ? (
              <div className="lb-vezes" role="group" aria-label="Com que frequência acontece">
                {REPEATS.map((r) => <button key={r.id} type="button" aria-pressed={repeats === r.id} className={repeats === r.id ? 'is-on' : ''} onClick={() => { labSfx(snd, 'ligar'); setRepeats(repeats === r.id ? undefined : r.id); }}>{r.label}</button>)}
              </div>
            ) : null}
          </div>
          <div className="lb-trilho" role="tablist" aria-label="Pistas">
            {ids.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={c === at} aria-label={asks[c]} className={`${c === at ? 'is-now' : ''}${clueCounts(clues[c]) ? ' is-ok' : ''}`} onClick={() => go(c)}>
                <img src={CLUE_ICON[c]} alt="" draggable={false} />
              </button>
            ))}
          </div>
          <div className="lb-acoes">
            {onRound && <button type="button" className="lb-outro" onClick={() => { mic.stop(); labSfx(snd, 'papel'); setOnRound(false); setKind(null); setAt('viu'); }} data-testid="case-other">É outro problema</button>}
            {i < ids.length - 1 && <button type="button" className="mc-btn mc-btn-wood lb-btn" onClick={() => go(ids[i + 1]!)}>Próxima pista</button>}
            <button type="button" className="mc-btn mc-btn-green lb-btn" disabled={!draft || !draftReady(draft)} onClick={send} data-testid="case-send">Pregar no mural</button>
          </div>
          {fail && <p className="lb-aviso" role="alert">{fail}</p>}
        </div>
      )}

      {phase === 'foi' && (
        <button type="button" className="lb-foi" onClick={onCancel} data-testid="case-done">
          <b>{onRound ? 'Ronda feita!' : 'Caso no mural!'}</b>
          <Strength n={force} />
          <span>Seu pai vai analisar.</span>
          {onRound && <span className="lb-ganho"><img src={GOLD} alt="gold" draggable={false} />+{ROUND_GOLD}<small>quando ele aprovar</small></span>}
          <small>Toque para voltar</small>
        </button>
      )}
    </div>
  );
};

export default CaseBuilder;
