// O armário: uma prateleira para cada trabalho, com a placa do nome, e ao lado o cofre do salário.
// Em cima, o Inspetor (medalhas e ideias que entraram no jogo). Embaixo, o Engenheiro (as casas e o que ele fez funcionar).
// Quem não tem o contrato de Inspetor fica com as duas prateleiras do Engenheiro.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { ENGENHEIRO } from '../../../config/careers';
import { createAiIcon } from '../../../config/createAi';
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

/** No celular cabem menos projetos por fila, para o dedo acertar cada um. */
const PHONE = '(max-aspect-ratio: 1/1), (max-height: 520px)';
const watchPhone = (cb: () => void): (() => void) => { const m = window.matchMedia(PHONE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
const isPhone = (): boolean => window.matchMedia(PHONE).matches;

/** O desenho de cada coisa que o título do Engenheiro pede. */
const SKILL: Record<string, string> = { 'mb-basico': 't1', entradas: 't4', saidas: 't3', circuito: 't7', sensor: 't6', atuador: 't8', debug: 't12', bancada: 'conserto', projeto: 'melhore', projects: 'caderno', projectsFixed: 'conserto', ownProblemProjects: 'ideia' };
/** Um título na prateleira: ganho, o próximo (maior, com brilho) ou ainda longe. */
const place = (i: number, at: number): string => (i <= at ? 'is-tem' : i === at + 1 ? 'is-prox' : 'is-sombra');

const Cabinet: React.FC<Props> = ({ career, rows, state, cases, ready, today, paying, onOpenSafe, onBack }) => {
  const { isSoundEnabled: snd } = useSound();
  const phone = useSyncExternalStore(watchPhone, isPhone);
  const at = state ? INSPECTOR_RANKS.findIndex((r) => r.id === state.rank) : -1;
  const nextRank = INSPECTOR_RANKS[Math.min(at + 1, INSPECTOR_RANKS.length - 1)];
  const [tapped, setPick] = useState<string | null>(null);
  /** Sem toque, a placa mostra a próxima conquista do Inspetor. */
  const pick = tapped ?? (state ? nextRank!.id : null);
  const [page, setPage] = useState(0);
  const [idea, setIdea] = useState(0);
  const [skill, setSkill] = useState('');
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
    .map((r) => { const ia = r.templateId!.startsWith('cai'), k = Number(r.templateId!.slice(4)); return { id: r.id, at: k + (ia ? 100 : 0), icon: ia ? createAiIcon(k) : `${LAB_ART}t${k}.png`, title: r.title.replace(/^.*?:\s*/, '') }; })
    .sort((a, b) => b.at - a.at);
  const shipped = cases.filter((c) => c.status === 'entrou');
  const ins = INSPECTOR_RANKS.find((r) => r.id === pick);
  const engAt = career ? rankIndex(career.rank) : 0;
  // sem contrato de Inspetor, a placa já abre no próximo título do Engenheiro
  const engPick = pick ?? (state || !career ? null : `e-${ENGENHEIRO.ranks[Math.min(engAt + 1, ENGENHEIRO.ranks.length - 1)]!.id}`);
  const eng = ENGENHEIRO.ranks.find((r) => `e-${r.id}` === engPick);
  const saving = state?.envelopes[paydayFor(today)];
  /** Casos aprovados da semana que contam para o salário. */
  const week = Math.min(SALARY_CASES, approvedIn(cases, paydayFor(today)));
  const tap = (id: string): void => { labSfx(snd, 'ligar'); setSkill(''); setPick(id); };
  /** Com as casas na mesma prateleira cabe uma fila; sozinhos, duas. O resto vira página. */
  const row = phone ? 4 : state ? 8 : 6;
  const size = state ? row : row * 2;
  const pages = Math.max(1, Math.ceil(made.length / size));
  const shown = made.slice((page % pages) * size, (page % pages) * size + size);
  const houses = career && ENGENHEIRO.ranks.slice(1).map((r, i) => (
    <button key={r.id} type="button" className={`lb-casa ${place(i + 1, engAt)}${engPick === `e-${r.id}` ? ' is-on' : ''}`} aria-label={`${r.name} da Vila${i + 1 <= engAt ? ', conquistado' : ''}`} onClick={() => tap(`e-${r.id}`)} data-testid={`lab-casa-${r.id}`}><img src={`/assets/village/buildings/laboratorio-${i + 2}.png`} alt="" draggable={false} /></button>
  ));
  /** Cada fila fica em cima de uma tábua; a última usa o chão da prateleira. */
  const works = made.length ? (
    <div className="lb-feitos">
      {[shown.slice(row), shown.slice(0, row)].filter((f) => f.length).map((f, i) => (
        <div key={f[0]!.id} className="lb-fila">
          {f.map((m) => <button key={m.id} type="button" className={pick === `m-${m.id}` ? 'is-on' : ''} aria-label={m.title} onClick={() => tap(`m-${m.id}`)}><img src={m.icon} alt="" draggable={false} /></button>)}
          {pages > 1 && i === 0 && <button type="button" className="lb-mais" aria-label="Ver os outros projetos" onClick={() => { labSfx(snd, 'papel'); setPage(page + 1); }}>+{made.length - shown.length}</button>}
        </div>
      ))}
    </div>
  ) : <p>O que você fizer funcionar fica aqui.</p>;

  return (
    <div className="lb-armario" data-testid="lab-cabinet">
      <div className="lb-arm-cena">
        <div className="lb-prat is-cima">
          {state ? INSPECTOR_RANKS.map((r, i) => (
            <button key={r.id} type="button" className={`lb-titulo ${place(i, at)}${pick === r.id ? ' is-on' : ''}`} aria-label={`${r.name}${i <= at ? ', conquistado' : ''}`} onClick={() => tap(r.id)} data-testid={`lab-titulo-${r.id}`}><img src={r.badge} alt="" draggable={false} /></button>
          )) : houses}
          {state && shipped.length > 0 && (
            <button type="button" className={`lb-titulo lb-entrou${pick === 'entrou' ? ' is-on' : ''}`} aria-label={`${shipped.length} ideias suas no jogo`} onClick={() => { if (pick === 'entrou') setIdea(idea + 1); tap('entrou'); }} data-testid="lab-entrou"><img src={`${LAB_ART}entrou.png`} alt="" draggable={false} /><em>{shipped.length}</em></button>
          )}
        </div>
        <b className="lb-latao is-cima">{state ? 'Inspetor da Vila' : 'Engenheiro da Vila'}</b>
        <div className={`lb-prat is-baixo${state ? ' is-dupla' : ''}`}>
          {works}
          {state && <div className="lb-casas">{houses}</div>}
        </div>
        <b className="lb-latao is-baixo">{state ? 'Engenheiro da Vila' : 'Seus projetos'}</b>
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
              <b>{eng.name}</b>
              <span className="lb-pede">
                {eng.requirements.map((r) => {
                  const line = requirementLine(ENGENHEIRO, r).replace(/: (já domina|praticando)$/, '').replace('da casa dele', 'da sua casa').replace('ele corrigiu', 'você corrigiu');
                  const on = meets(r, career.competencies, counters);
                  return <button key={line} type="button" className={`lb-luz${on ? ' is-on' : ''}${skill === line ? ' is-lido' : ''}`} aria-label={`${line}${on ? ', pronto' : ''}`} onClick={() => { labSfx(snd, 'ligar'); setSkill(skill === line ? '' : line); }}><img src={`${LAB_ART}${SKILL[r.type === 'competency' ? r.id : r.type] ?? 'ideia'}.png`} alt="" draggable={false} /></button>;
                })}
              </span>
              {skill && <small className="lb-latao">{skill}</small>}
            </>
          )}
          {pick?.startsWith('m-') && <b className="lb-lido">{made.find((m) => `m-${m.id}` === pick)?.title}</b>}
          {pick === 'entrou' && shipped.length > 0 && <b className="lb-lido">{shipped[idea % shipped.length]!.clues.viu}</b>}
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
