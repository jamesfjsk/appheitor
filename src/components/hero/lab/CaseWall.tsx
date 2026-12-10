// O mural de casos: cada relato é uma foto pregada. O selo diz em que pé está; tocar abre as pistas.
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CLUE_ICON, KIND, LAB_ART, ROUND_GOLD, type ClueId, type RoundDef } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { improveCase, markSeen } from '../../../services/casesService';
import { asksOf, clueCounts, cluesOf, partsOf, roundDone, roundKey, roundOf, strength, type GoldPart, type VillageCase } from '../../../services/village/cases';
import { Strength } from './CaseBuilder';
import { lensHook } from './lensHook';
import { labSfx } from './labSfx';
import { CasePhoto } from './Polaroid';
import { useDictation } from './useDictation';
import { FEITO, GOLD } from '../../../config/arte';

const TILT = [-3, 2, -1.5, 3, -2.5, 1.5];
/** Primeiro o que espera por ele, depois o que anda, por fim o resolvido. */
const ORDER: Record<VillageCase['status'], number> = { pergunta: 0, enviado: 1, aprovado: 2, entrou: 3, guardado: 4 };

/** O bilhete sai do mural e voa até a lupa, na beira da tela. */
const Flying: React.FC<{ from: DOMRect; round: RoundDef; onEnd: () => void }> = ({ from, round, onEnd }) => {
  const el = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  useLayoutEffect(() => {
    const to = lensHook();
    const x = to.x - from.left - from.width / 2; const y = to.y - from.top - from.height / 2;
    const a = el.current!.animate([
      { transform: 'none' },
      { transform: 'translate(0, -26px) rotate(-4deg)', offset: 0.22, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
      { transform: `translate(${x}px, ${y}px) scale(0.16) rotate(-14deg)` },
    ], { duration: 820, fill: 'forwards' });
    a.onfinish = () => end.current();
    return () => { a.onfinish = null; a.cancel(); };
  }, [from]);
  return (
    <div ref={el} className="lb-papel lb-ronda lb-voa" style={{ left: from.left, top: from.top, width: from.width, height: from.height }} aria-hidden>
      <img className="lb-papel-ico" src={`${LAB_ART}caderno.png`} alt="" draggable={false} /><b>{round.title}</b><span>{round.ask}</span>
    </div>
  );
};

const CaseWall: React.FC<{ uid: string; cases: VillageCase[]; claimed: Record<string, string>; today: string; onBack: () => void }> = ({ uid, cases, claimed, today, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const [openId, setOpen] = useState<string | null>(null);
  const [fly, setFly] = useState<DOMRect | null>(null);
  const [fail, setFail] = useState(false);
  const round = roundOf(today);
  const done = roundDone(cases, today);
  const taken = !done && (Boolean(fly) || Boolean(claimed[roundKey(today)]));
  const take = (e: React.MouseEvent<HTMLButtonElement>): void => {
    if (done || taken) return;
    labSfx(snd, 'papel');
    setFail(false);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setFly(e.currentTarget.getBoundingClientRect());
    markSeen(uid, roundKey(today)).catch(() => { setFly(null); setFail(true); });
  };
  const list = useMemo(() => [...cases].sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.createdAt < b.createdAt ? 1 : -1)), [cases]);
  const c = cases.find((x) => x.id === openId);

  if (c) return <CaseOpen key={c.id} c={c} onBack={() => { labSfx(snd, 'papel'); setOpen(null); }} />;
  return (
    <>
      <div className="lb-mural" data-testid="case-wall">
        <button type="button" className={`lb-papel lb-ronda${done ? ' is-feita' : ''}${taken ? ' is-levada' : ''}`} disabled={done || taken} onClick={take} data-testid="case-round">
          <img className="lb-papel-ico" src={`${LAB_ART}${taken ? 'lupa' : 'caderno'}.png`} alt="" draggable={false} />
          {taken ? <span>O bilhete está com a lupa. Procure na Vila!</span> : (
            <>
              <small>{fail ? 'Não deu. Toque de novo' : 'Ronda da semana'}</small>
              <b>{round.title}</b>
              <span>{round.ask}</span>
              {!done && <em className="lb-ganho"><img src={GOLD} alt="gold" draggable={false} />+{ROUND_GOLD}</em>}
            </>
          )}
          {done && <img className="lb-ronda-selo" src={FEITO} alt="Feita" draggable={false} />}
        </button>
        {list.map((x, i) => (
          <button key={x.id} type="button" className={`lb-caso is-${x.status}`} aria-label={`${KIND[x.kind].label}: ${x.clues.viu ?? ''}`} onClick={() => { labSfx(snd, 'papel'); setOpen(x.id); }} data-testid="case-photo">
            <CasePhoto c={x} tilt={TILT[i % TILT.length]} />
          </button>
        ))}
        {!list.length && !taken && (
          <div className="lb-mural-vazio">
            <img src={`${LAB_ART}lupa.png`} alt="" draggable={false} />
            <p>Leve a lupa até o que está errado, chato ou confuso.</p>
          </div>
        )}
      </div>
      {fly && <Flying from={fly} round={round} onEnd={() => { labSfx(snd, 'pegar'); setFly(null); }} />}
      <button type="button" className="lb-sair" aria-label="Voltar à sala" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
    </>
  );
};

const PART: Record<GoldPart['id'], { name: string; icon: (c: VillageCase) => string }> = {
  problema: { name: 'Problema', icon: (c) => KIND[c.kind].icon },
  explicacao: { name: 'Explicação', icon: () => CLUE_ICON.porque },
  atalho: { name: 'Contou o atalho', icon: () => KIND.atalho.icon },
  ronda: { name: 'Ronda', icon: () => `${LAB_ART}caderno.png` },
  jogo: { name: 'Está no jogo', icon: () => `${LAB_ART}entrou.png` },
};

/** A conta do caso: cada linha diz quanto valeu, e embaixo a soma. */
const Bill: React.FC<{ c: VillageCase }> = ({ c }) => {
  const { parts, total, capped } = partsOf(c);
  return (
    <div className="lb-nota" data-testid="case-bill">
      {parts.map((p) => (
        <div key={p.id} className="lb-parte">
          <img src={PART[p.id].icon(c)} alt="" draggable={false} />
          <span>{PART[p.id].name}{p.grade && <span className="lb-pips" role="img" aria-label={`${p.grade} de 3`}>{[1, 2, 3].map((i) => <i key={i} className={i <= p.grade! ? 'is-on' : ''} />)}</span>}</span>
          <b>+{p.gold}</b>
        </div>
      ))}
      <div className="lb-parte is-soma"><img src={GOLD} alt="gold" draggable={false} /><span>{capped && 'Limite da semana'}</span><b>+{total}</b></div>
    </div>
  );
};

const CaseOpen: React.FC<{ c: VillageCase; onBack: () => void }> = ({ c, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const ids = cluesOf(c);
  const asks = asksOf(c);
  const last = c.talk?.[c.talk.length - 1];
  const waiting = c.status === 'pergunta' && Boolean(last && !last.a);
  const editable = c.status === 'enviado' || c.status === 'pergunta';
  const [at, setAt] = useState<ClueId | 'fala'>(waiting ? 'fala' : ids.find((k) => c.clues[k]) ?? 'viu');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const mic = useDictation((t) => setText((v) => `${v ? `${v.trim()} ` : ''}${t}`.slice(0, 600)));
  const writing = at === 'fala' ? waiting : editable && !c.clues[at];
  const open = (k: ClueId | 'fala'): void => { mic.stop(); labSfx(snd, 'papel'); setText(''); setFail(''); setAt(k); };
  const save = (): void => {
    if (busy || text.trim().length < 3) return;
    mic.stop();
    setBusy(true);
    setFail('');
    improveCase(c, at === 'fala' ? { answer: text } : { clues: { [at]: text } })
      .then(() => { labSfx(snd, 'pregar'); setText(''); })
      .catch(() => setFail('Não deu para guardar agora. Tente de novo.'))
      .finally(() => setBusy(false));
  };
  const r = c.review;
  const word = c.shipped?.note ?? r?.note ?? c.kept;
  return (
    <div className="lb-aberto" data-testid="case-open">
      <div className="lb-monta-foto">
        <CasePhoto c={c} tilt={-3} className="is-grande" />
        {r ? <Bill c={c} /> : <Strength n={strength(c)} />}
      </div>
      <div className="lb-pistas">
        <div className="lb-papel" key={at}>
          <img className="lb-papel-ico" src={at === 'fala' ? '/assets/ui/hud/btn-conversa.png' : CLUE_ICON[at]} alt="" draggable={false} />
          {at === 'fala' ? (
            <div className="lb-falas">{c.by === 'admin' && <p className="is-fato">{c.clues.viu}</p>}{c.talk?.map((t, i) => <React.Fragment key={i}><p className="is-pai">{t.q}</p>{t.a && <p>{t.a}</p>}</React.Fragment>)}</div>
          ) : (
            <>
              <strong>{asks[at]}</strong>
              {c.clues[at] ? <p className="lb-dito">{c.clues[at]}</p> : !editable && <p className="lb-dito">Esta pista ficou em branco.</p>}
            </>
          )}
          {writing && (
            <>
              <textarea rows={3} maxLength={600} value={text} aria-label={at === 'fala' ? 'Sua resposta' : asks[at]} placeholder={at === 'fala' ? 'Responda ao seu pai.' : 'Mais uma pista deixa o caso mais forte.'} onChange={(e) => setText(e.target.value)} />
              {mic.can && (
                <button type="button" className={`lb-mic${mic.on ? ' is-on' : ''}`} aria-pressed={mic.on} onClick={mic.toggle}>
                  <img src="/assets/village/lab/mic.png" alt="" draggable={false} /><span>{mic.on ? 'Ouvindo...' : 'Falar'}</span>
                </button>
              )}
            </>
          )}
        </div>
        <div className="lb-trilho">
          {ids.map((k) => (
            <button key={k} type="button" aria-label={asks[k]} className={`${k === at ? 'is-now' : ''}${clueCounts(c.clues[k]) ? ' is-ok' : ''}`} onClick={() => open(k)}>
              <img src={CLUE_ICON[k]} alt="" draggable={false} />
            </button>
          ))}
          {c.talk?.length ? (
            <button type="button" aria-label="Conversa com o pai" className={`${at === 'fala' ? 'is-now' : ''}${waiting ? ' is-chama' : ' is-ok'}`} onClick={() => open('fala')}>
              <img src="/assets/ui/hud/btn-conversa.png" alt="" draggable={false} />
            </button>
          ) : null}
        </div>
        {writing && (
          <div className="lb-acoes">
            <button type="button" className="mc-btn mc-btn-green lb-btn" disabled={busy || text.trim().length < 3} onClick={save} data-testid="case-improve">{at === 'fala' ? 'Responder' : 'Juntar a pista'}</button>
          </div>
        )}
        {fail && <p className="lb-aviso" role="alert">{fail}</p>}
        {word && <p className="lb-recado-pai">{word}</p>}
      </div>
      <button type="button" className="lb-sair" aria-label="Voltar ao mural" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
    </div>
  );
};

export default CaseWall;
