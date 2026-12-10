// Os momentos do Laboratório: assinar o contrato, subir de título e ver a ideia entrar no jogo.
import React, { useEffect, useState } from 'react';
import { INSPECTOR_RANKS, LAB_ART, SALARY_CASES } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import type { VillageCase } from '../../../services/village/cases';
import { labSfx } from './labSfx';
import { CasePhoto } from './Polaroid';

/** A carta do pai: o emprego começa quando ele assina. */
export const Contract: React.FC<{ name: string; onSign: () => Promise<void>; onLater: () => void }> = ({ name, onSign, onLater }) => {
  const { isSoundEnabled: snd } = useSound();
  const [signed, setSigned] = useState(false);
  const [fail, setFail] = useState(false);
  const first = INSPECTOR_RANKS[0]!;
  useEffect(() => { labSfx(snd, 'papel'); }, [snd]);
  const sign = (): void => {
    if (signed) return;
    setSigned(true);
    setFail(false);
    labSfx(snd, 'pena');
    window.setTimeout(() => labSfx(snd, 'carimbo'), 1100);
    window.setTimeout(() => { void onSign().catch(() => { setSigned(false); setFail(true); }); }, 2400);
  };
  return (
    <div className="lb-cena" data-testid="lab-contract">
      <div className={`lb-pergaminho${signed ? ' is-assinado' : ''}`}>
        <h2>Inspetor da Vila</h2>
        <p>Preciso de alguém que enxergue o que ninguém viu.</p>
        <ul>
          <li><img src={`${LAB_ART}quebrou.png`} alt="" draggable={false} />Ache o que quebrou, cansa ou confunde.</li>
          <li><img src={`${LAB_ART}atalho.png`} alt="" draggable={false} />Achou um truque? Contar vale mais que usar.</li>
          <li><img src={`${LAB_ART}porque.png`} alt="" draggable={false} />Quem explica o porquê ganha mais.</li>
          <li><img src={`${LAB_ART}envelope.png`} alt="" draggable={false} />{SALARY_CASES} casos aprovados na semana valem o salário: {first.salary} gold, no sábado. Cada caso soma um extra.</li>
        </ul>
        <button type="button" className="lb-assina" onClick={sign} disabled={signed} data-testid="lab-sign">
          <b>{signed ? name : ''}</b>
          <img className="lb-pena" src={`${LAB_ART}pena.png`} alt="" draggable={false} />
          {!signed && <span>{fail ? 'Não deu. Toque de novo' : 'Toque para assinar'}</span>}
        </button>
        {signed && <img className="lb-contrato-selo" src={first.badge} alt="Observador" draggable={false} />}
      </div>
      {!signed && <button type="button" className="lb-sair" aria-label="Ler depois" onClick={onLater}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>}
    </div>
  );
};

/** A ferramenta do ofício: a lupa chega na mão dele e, no toque, vai sozinha para o gancho na beira da tela. */
export const LensGift: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { isSoundEnabled: snd } = useSound();
  const [off, setOff] = useState(false);
  useEffect(() => { labSfx(snd, 'titulo'); }, [snd]);
  useEffect(() => {
    if (!off) return undefined;
    labSfx(snd, 'pegar');
    const t = window.setTimeout(onDone, 720);
    return () => window.clearTimeout(t);
    // onDone muda a cada desenho da sala; o voo é um só
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [off, snd]);
  return (
    <button type="button" className={`lb-cena is-titulo is-lupa${off ? ' is-vai' : ''}`} onClick={() => setOff(true)} data-testid="lab-lupa">
      <i className="lb-raios" />
      <i className="lb-vaga" />
      <img className="lb-lupa-nova" src={`${LAB_ART}lupa.png`} alt="" draggable={false} />
      <b>Esta lupa é sua!</b>
      <span>Ela fica com você na Vila inteira.</span>
    </button>
  );
};

/** Título novo: a medalha desce, os raios giram. Toque fecha. */
export const Promotion: React.FC<{ badge: string; title: string; line: string; onDone: () => void }> = ({ badge, title, line, onDone }) => {
  const { isSoundEnabled: snd } = useSound();
  useEffect(() => { labSfx(snd, 'titulo'); }, [snd]);
  return (
    <button type="button" className="lb-cena is-titulo" onClick={onDone} data-testid="lab-promocao">
      <i className="lb-raios" />
      <img className="lb-medalhao" src={badge} alt="" draggable={false} />
      <b>{title}</b>
      <span>{line}</span>
    </button>
  );
};

/** A melhoria dele está no jogo: a foto do caso recebe o selo roxo na frente dele. */
export const Shipped: React.FC<{ c: VillageCase; onDone: () => void }> = ({ c, onDone }) => {
  const { isSoundEnabled: snd } = useSound();
  const [hit, setHit] = useState(false);
  useEffect(() => {
    const a = window.setTimeout(() => { setHit(true); labSfx(snd, 'carimbo'); }, 900);
    const b = window.setTimeout(() => labSfx(snd, 'titulo'), 1250);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [snd]);
  return (
    <button type="button" className={`lb-cena is-titulo is-entrou${hit ? ' is-hit' : ''}`} onClick={onDone} data-testid="lab-shipped">
      <i className="lb-raios" />
      <CasePhoto c={{ ...c, status: hit ? 'entrou' : 'aprovado' }} tilt={-2} className="is-grande" />
      <b>Está no jogo!</b>
      <span>{c.shipped?.note ?? 'O Miner Missions ficou melhor por sua causa.'}</span>
    </button>
  );
};
