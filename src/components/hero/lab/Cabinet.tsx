// O armário: em cima os títulos, embaixo tudo o que ele já fez funcionar, e ao lado o cofre do salário.
import React, { useEffect, useState } from 'react';
import { ENGENHEIRO } from '../../../config/careers';
import { INSPECTOR_RANKS, LAB_ART, SALARY_CASES } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { activitiesOf, type CareerState } from '../../../services/careerService';
import type { InspectorState } from '../../../services/casesService';
import { countersOf, meets, rankIndex, requirementLine } from '../../../services/village/career';
import { approvedIn, countCases, envelopeGold, paydayFor, type VillageCase } from '../../../services/village/cases';
import type { Assignment } from '../../../types/assignment';
import { labSfx } from './labSfx';
import Sheet, { type SheetDef } from './Sheet';
import { FEITO, GOLD } from '../../../config/arte';

/** A porta do cofre: fechada, duas posições da roda e sete da porta virando na dobradiça. */
const FOLHA = { src: `${LAB_ART}fx/cofre-abre.webp`, w: 468, h: 736, cols: 5, rows: 2 };
/** Envelope pronto: a roda dá uma mexida de vez em quando, chamando a mão. */
const CHAMA: SheetDef = { ...FOLHA, seq: [0, 1, 2, 1, 0, 1], ms: [1500, 90, 170, 90, 110, 90], loop: true };
/** Três voltas na roda, a tranca solta, a porta abre devagar no começo e para no batente. */
const ABRE: SheetDef = { ...FOLHA, seq: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 3, 4, 5, 6, 7, 8, 9], ms: [60, 80, 70, 60, 60, 55, 55, 60, 70, 260, 130, 90, 75, 70, 70, 80, 400] };
/** Batida em que a tranca solta. */
const TRANCA = 9;

interface Props {
  career: CareerState | null;
  rows: Assignment[];
  state: InspectorState | null;
  cases: VillageCase[];
  /** Sábados com envelope pronto para abrir. */
  ready: string[];
  today: string;
  /** O envelope está aberto na frente de tudo: a porta espera aberta. */
  paying: boolean;
  onOpenSafe: () => void;
  onBack: () => void;
}

const Need: React.FC<{ icon: string; have: number; need: number; label: string }> = ({ icon, have, need, label }) =>
  (need ? <span className={`lb-luz${have >= need ? ' is-on' : ''}`} role="img" aria-label={`${have} de ${need} ${label}`}><img src={icon} alt="" draggable={false} />{Math.min(have, need)}/{need}</span> : null);

const Cabinet: React.FC<Props> = ({ career, rows, state, cases, ready, today, paying, onOpenSafe, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const at = state ? INSPECTOR_RANKS.findIndex((r) => r.id === state.rank) : -1;
  const nextRank = INSPECTOR_RANKS[Math.min(at + 1, INSPECTOR_RANKS.length - 1)];
  const [pick, setPick] = useState<string | null>(state ? nextRank!.id : null);
  const [door, setDoor] = useState<'fechado' | 'abrindo' | 'aberto'>('fechado');
  useEffect(() => {
    if (door !== 'aberto') return undefined;
    labSfx(snd, 'papel');
    const t = window.setTimeout(onOpenSafe, 750);
    return () => window.clearTimeout(t);
    // só quando a porta termina de abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [door]);
  const [was, setWas] = useState(paying);
  if (was !== paying) { setWas(paying); if (!paying) setDoor('fechado'); }
  const turn = (beat: number): void => {
    if (beat < TRANCA) labSfx(snd, 'roda', beat);
    if (beat === TRANCA) labSfx(snd, 'tranca');
    if (beat === TRANCA + 1) labSfx(snd, 'dobradica');
  };
  const n = countCases(cases);
  const counters = countersOf(activitiesOf(rows));
  const made = rows
    .filter((r) => r.status === 'approved' && r.kind === 'training' && /^(eng|cai)-\d+$/.test(r.templateId ?? ''))
    .map((r) => ({ id: r.id, icon: `${LAB_ART}${r.templateId!.startsWith('eng') ? 't' : 'ia'}${r.templateId!.slice(4)}.png`, title: r.title.replace(/^.*?:\s*/, '') }));
  const shipped = cases.filter((c) => c.status === 'entrou');
  const ins = INSPECTOR_RANKS.find((r) => r.id === pick);
  const eng = ENGENHEIRO.ranks.find((r) => `e-${r.id}` === pick);
  const saving = state?.envelopes[paydayFor(today)];
  /** Casos aprovados da semana que contam para o salário. */
  const week = Math.min(SALARY_CASES, approvedIn(cases, paydayFor(today)));
  const tap = (id: string): void => { labSfx(snd, 'ligar'); setPick(pick === id ? null : id); };

  return (
    <div className="lb-armario" data-testid="lab-cabinet">
      <div className="lb-arm-cena">
        <div className="lb-prat is-cima">
          {state && INSPECTOR_RANKS.map((r, i) => (
            <button key={r.id} type="button" className={`${i <= at ? '' : 'is-sombra'}${pick === r.id ? ' is-on' : ''}`} aria-label={r.name} onClick={() => tap(r.id)}><img src={r.badge} alt="" draggable={false} /></button>
          ))}
          {career && ENGENHEIRO.ranks.slice(1).map((r) => (
            <button key={r.id} type="button" className={`${rankIndex(career.rank) >= rankIndex(r.id) ? '' : 'is-sombra'}${pick === `e-${r.id}` ? ' is-on' : ''}`} aria-label={`${r.name} da Vila`} onClick={() => tap(`e-${r.id}`)}><img src={`/assets/village/buildings/laboratorio-${rankIndex(r.id) + 1}.png`} alt="" draggable={false} /></button>
          ))}
        </div>
        <div className="lb-prat is-baixo">
          {shipped.map((c) => <button key={c.id} type="button" aria-label="Ideia que entrou no jogo" onClick={() => tap(`c-${c.id}`)}><img src={`${LAB_ART}entrou.png`} alt="" draggable={false} /></button>)}
          {made.map((m) => <button key={m.id} type="button" aria-label={m.title} onClick={() => tap(`m-${m.id}`)}><img src={m.icon} alt="" draggable={false} /></button>)}
          {!made.length && !shipped.length && <p>O que você fizer funcionar fica aqui.</p>}
        </div>
        <div className="lb-arm-placa" aria-live="polite">
          {ins && (
            <>
              <b>{ins.name}</b>
              <span className="lb-ganho"><img src={GOLD} alt="gold" draggable={false} />{ins.salary}<small>por semana</small></span>
              {INSPECTOR_RANKS.indexOf(ins) > at && (
                <>
                  <Need icon={FEITO} have={n.approved} need={ins.need.approved} label="casos aprovados" />
                  <Need icon={`${LAB_ART}porque.png`} have={n.explained} need={ins.need.explained} label="casos com a causa ou a solução explicada" />
                  <Need icon={`${LAB_ART}entrou.png`} have={n.shipped} need={ins.need.shipped} label="ideias que entraram no jogo" />
                </>
              )}
            </>
          )}
          {eng && career && (
            <>
              <b>{eng.name} da Vila</b>
              {eng.requirements.map((r) => <span key={requirementLine(ENGENHEIRO, r)} className={`lb-luz${meets(r, career.competencies, counters) ? ' is-on' : ''}`}><img src={`${LAB_ART}ideia.png`} alt="" draggable={false} />{requirementLine(ENGENHEIRO, r).replace(/: (já domina|praticando)$/, '')}</span>)}
            </>
          )}
          {pick?.startsWith('m-') && <b>{made.find((m) => `m-${m.id}` === pick)?.title}</b>}
          {pick?.startsWith('c-') && <b>{shipped.find((c) => `c-${c.id}` === pick)?.clues.viu}</b>}
        </div>
        {state && (
          <button type="button" className={`lb-cofre is-${door}${ready.length ? ' is-pronto' : ''}`} disabled={!ready.length || door !== 'fechado'} onClick={() => setDoor('abrindo')} data-testid="lab-safe">
            <Sheet def={door === 'fechado' ? CHAMA : ABRE} play={door !== 'fechado' || ready.length > 0} onFrame={door === 'abrindo' ? turn : undefined} onEnd={() => setDoor('aberto')} className="lb-porta" />
            {door === 'aberto' && !paying && <img className="lb-cofre-env" src={`${LAB_ART}envelope.png`} alt="" draggable={false} />}
            {door === 'fechado' && (ready.length ? <b>Abrir</b> : (
              <>
                {saving && <b><img src={GOLD} alt="gold" draggable={false} />{envelopeGold(saving)}</b>}
                <span className="lb-semana" role="img" aria-label={`${week} de ${SALARY_CASES} casos aprovados para o salário desta semana`}>
                  {Array.from({ length: SALARY_CASES }, (_, i) => <img key={i} className={i < week ? 'is-on' : ''} src={FEITO} alt="" draggable={false} />)}
                </span>
                <small>{week >= SALARY_CASES ? 'Abre no sábado' : `${SALARY_CASES} casos aprovados valem o salário`}</small>
              </>
            ))}
          </button>
        )}
      </div>
      <button type="button" className="lb-sair" aria-label="Voltar à sala" onClick={onBack}><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
    </div>
  );
};

export default Cabinet;
