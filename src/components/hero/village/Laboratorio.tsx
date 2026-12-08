// Laboratório: a casa da carreira Engenheiro da Vila (CONTRATOS_E_CARREIRAS.md §5.2, §11.5 e §11.6).
// Treinos liberados aos poucos; pistas em degraus, grátis; "Mostrar ao pai" entrega o treino.
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import ChildSheet from './ChildSheet';
import CreateAiTrail from './CreateAiTrail';
import { useAuth } from '../../../contexts/AuthContext';
import { useSound } from '../../../contexts/SoundContext';
import { ENGENHEIRO, MAKECODE_URL, METODO_PASSOS, TRAINING_KIT_PAGES, TRAINING_TUTORIALS, TRAINING_VIDEOS, VIDEO_LANG_LINE, tutorialUrl, videoEmbedUrl, type CompetencyLevel, type VideoLang } from '../../../config/careers';
import { setAppBusy } from '../../../services/appUpdate';
import type { TrainingDef } from '../../../config/engenheiroTreinos';
import type { Assignment } from '../../../types/assignment';
import { subscribeAssignments, submitAssignment } from '../../../services/assignmentsService';
import { activitiesOf, subscribeCareer, type CareerState } from '../../../services/careerService';
import { countersOf, meets, nextRank, requirementLine } from '../../../services/village/career';
import type { Proof } from '../../../types/proof';
import IconTabs from '../../hud/IconTabs';

type Tab = 'treinos' | 'createai' | 'competencias' | 'ferramentas';

const TRAIN_GROUPS: Array<{ title: string; from: number; to: number }> = [
  { title: 'Primeiro dia', from: 1, to: 3 },
  { title: 'Na bancada', from: 4, to: 11 },
  { title: 'Um problema de verdade', from: 12, to: 14 },
];

const RANK_NAME: Record<string, string> = { aprendiz: 'Aprendiz', tecnico: 'Técnico', engenheiro: 'Engenheiro', inventor: 'Inventor' };
const LEVEL_NAME: Record<string, string> = { domina: 'Já domina', praticando: 'Praticando' };
const SEEN_KEY = (uid: string, rank: string) => `mm_lab_celebrated_${uid}_${rank}`;

const Dot: React.FC<{ level?: CompetencyLevel }> = ({ level }) => (
  <span
    aria-hidden
    className="inline-block shrink-0 rounded-full"
    style={{
      width: 14,
      height: 14,
      border: '2px solid #3f8f1f',
      background: level === 'domina' ? '#3f8f1f' : level === 'praticando' ? 'linear-gradient(90deg, #3f8f1f 50%, transparent 50%)' : 'transparent',
    }}
  />
);

const unlockedBy = (n: number): number | null => ENGENHEIRO.trainings.find((t) => t.unlocks.includes(n))?.n ?? null;

const Laboratorio: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { childUid } = useAuth();
  const { playClick, playTaskComplete, playError } = useSound();
  const [career, setCareer] = useState<CareerState | null>(null);
  const [rows, setRows] = useState<Assignment[]>([]);
  const [tab, setTab] = useState<Tab>('treinos');
  const [openN, setOpenN] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const [metodo, setMetodo] = useState(false);
  const [learned, setLearned] = useState('');
  const [busy, setBusy] = useState(false);
  const [party, setParty] = useState<string | null>(null);
  const [video, setVideo] = useState<{ id: string; title: string; lang: VideoLang } | null>(null);

  // Vídeo aberto conta como ocupado: a versão nova não recarrega a página no meio dele
  useEffect(() => {
    setAppBusy('lab-video', Boolean(video));
    return () => setAppBusy('lab-video', false);
  }, [video]);

  useEffect(() => {
    if (!childUid) return;
    const a = subscribeCareer(childUid, setCareer);
    const b = subscribeAssignments(childUid, setRows);
    return () => { a(); b(); };
  }, [childUid]);

  useEffect(() => {
    if (!childUid || !career?.celebrate) return;
    try {
      if (localStorage.getItem(SEEN_KEY(childUid, career.celebrate))) return;
    } catch { /* aba privada */ }
    setParty(career.celebrate);
  }, [childUid, career?.celebrate]);

  const byN = useMemo(() => {
    const out: Record<number, Assignment> = {};
    for (const r of rows) {
      const m = /^eng-(\d+)$/.exec(r.templateId || '');
      if (r.careerId === 'engenheiro' && r.kind === 'training' && m) out[Number(m[1])] = r;
    }
    return out;
  }, [rows]);

  if (!career) {
    return (
      <ChildSheet onClose={onClose} title="Laboratório" wide="md">
        <p className="p-4 text-sm">O Laboratório abre quando o seu pai começar a carreira de Engenheiro da Vila.</p>
      </ChildSheet>
    );
  }

  const rank = career.rank;
  const next = nextRank(ENGENHEIRO, rank);
  const counters = countersOf(activitiesOf(rows));
  const openT: TrainingDef | null = openN ? ENGENHEIRO.trainings.find((t) => t.n === openN) ?? null : null;
  const openRow = openN ? byN[openN] : undefined;
  const hasMetodo = career.tools.includes('metodo');

  const closeParty = () => {
    if (childUid && party) {
      try { localStorage.setItem(SEEN_KEY(childUid, party), '1'); } catch { /* aba privada */ }
    }
    setParty(null);
  };

  const openTraining = (n: number) => {
    playClick();
    setOpenN(n);
    setVideo(null);
    setHints(0);
    setMetodo(false);
    setLearned('');
  };

  const deliver = () => {
    if (!openT || !openRow) return;
    const asks = openT.deliveryQuestion;
    if (asks && learned.trim().length < 3) {
      playError();
      toast('Escreve a resposta antes de mostrar ao pai.');
      return;
    }
    setBusy(true);
    const note = learned.trim();
    const proof: Proof = asks
      ? { kinds: ['inPerson', 'questions'], answers: [{ q: asks, a: note }] }
      : { kinds: ['inPerson'], ...(note ? { note } : {}) };
    void submitAssignment(openRow.id, proof, { hintsUsed: hints })
      .then(() => {
        playTaskComplete();
        toast.success('Agora mostre ao seu pai funcionando. Ele aprova no painel.');
      })
      .catch((e: unknown) => {
        playError();
        toast.error(e instanceof Error ? e.message : 'Não deu para entregar agora.');
      })
      .finally(() => setBusy(false));
  };

  const tabs = (
    <IconTabs
      className="px-3 pt-1"
      value={tab}
      onChange={(id) => { setTab(id); setOpenN(null); setVideo(null); }}
      tabs={[
        { id: 'treinos', icon: '/assets/ui/hud/tab-treinos.png', label: 'Treinos' },
        { id: 'createai', icon: '/assets/ui/hud/tab-createai.png', label: 'CreateAI' },
        { id: 'competencias', icon: '/assets/ui/hud/tab-recordes.png', label: 'Competências' },
        { id: 'ferramentas', icon: '/assets/ui/hud/tab-ferramentas.png', label: 'Ferramentas' },
      ]}
    />
  );

  return (
    <ChildSheet
      onClose={onClose}
      wide="lg"
      title={(
        <span className="flex items-center gap-2 min-w-0">
          <img src={`/assets/village/buildings/laboratorio-${Math.min(4, ['aprendiz', 'tecnico', 'engenheiro', 'inventor'].indexOf(rank) + 1)}.png`} alt="" className="w-8 h-8 mc-pixel" draggable={false} />
          Engenheiro da Vila · {RANK_NAME[rank]}
        </span>
      )}
      tabs={tabs}
    >
      <div className="p-3 space-y-3" data-testid="laboratorio">
        {party && (
          <div className="mc-inv p-3 text-center space-y-2" data-testid="lab-promocao">
            <p className="mc-title text-sm">Você agora é {RANK_NAME[party]} da Vila.</p>
            <p className="text-sm">O Laboratório cresceu. O Ferreiro diz: o circuito novo já está de pé.</p>
            <button type="button" className="mc-btn mc-btn-green min-h-[44px] px-6" onClick={() => { playClick(); closeParty(); }}>Continuar</button>
          </div>
        )}

        {tab === 'treinos' && !openT && (
          <div className="space-y-1">
            <div className="mc-inv p-2 text-sm" data-testid="lab-como">
              <p className="mc-lbl">Como funciona</p>
              <ol className="list-decimal pl-5 space-y-0.5">
                <li>Abra o treino liberado e leia o objetivo.</li>
                <li>Abra o MakeCode e siga os passos. Alguns treinos têm um tutorial guiado, que mostra cada bloco.</li>
                <li>Travou? Veja uma pista de cada vez.</li>
                <li>Funcionou? Aperte "Mostrar ao pai" e mostre a ele. Quando ele aprovar, o próximo treino abre.</li>
              </ol>
              <p className="mt-1">A aba CreateAI ensina a placa a reconhecer o seu gesto. Ela abre depois do dado.</p>
            </div>
            {TRAIN_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1 pt-1">
                <p className="mc-lbl px-1">{group.title}</p>
                {ENGENHEIRO.trainings.filter((t) => t.n >= group.from && t.n <= group.to).map((t) => {
                  const row = byN[t.n];
                  const st = row?.status;
                  const by = unlockedBy(t.n);
                  const label = st === 'approved' ? 'Feito'
                    : st === 'submitted' ? 'Esperando o pai'
                      : st === 'needs_changes' ? 'Ajustar'
                        : row ? 'Abrir'
                          : by ? `O pai ainda não viu o treino ${by}` : 'Ainda fechado';
                  const can = Boolean(row);
                  return (
                    <button
                      key={t.n}
                      type="button"
                      disabled={!can}
                      onClick={() => openTraining(t.n)}
                      className={`mc-row rounded px-2 py-2 w-full flex items-center gap-2 text-left min-h-[44px] ${can ? '' : 'opacity-50'}`}
                      data-testid={`lab-treino-${t.n}`}
                    >
                      <span className="mc-num shrink-0 w-7 text-center">{t.n}</span>
                      <span className="text-sm font-bold flex-1 min-w-0">{t.title}</span>
                      <span className={`text-xs shrink-0 text-right max-w-[11rem] ${st === 'approved' ? 'mc-good' : st === 'needs_changes' ? 'mc-warn' : 'mc-muted'}`}>{label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {tab === 'treinos' && openT && (
          <div className="space-y-3" data-testid="lab-treino-aberto">
            <button type="button" className="mc-btn mc-btn-dark min-h-[40px] px-3" onClick={() => { playClick(); setOpenN(null); setVideo(null); }}>Voltar aos treinos</button>
            <div>
              <p className="mc-title text-sm">Treino {openT.n}: {openT.title}</p>
              <p className="text-sm mt-1 flex flex-wrap items-center gap-2">
                <span>{openT.time}</span>
                <span className="mc-num">{openT.xp} XP</span>
                <span className="inline-flex items-center gap-1">
                  <img src="/assets/english/ui/base/mat_redstone.webp" alt="" width={24} height={24} className="mc-pixel" draggable={false} />
                  <span className="mc-num">1</span>
                </span>
              </p>
            </div>
            {openT.objective && <p className="text-sm"><strong>Objetivo:</strong> {openT.objective}</p>}
            {openT.uses && <p className="text-sm"><strong>Vai usar:</strong> {openT.uses}</p>}
            {openT.problem && <p className="text-sm"><strong>O problema:</strong> {openT.problem}</p>}
            {openT.idea && <p className="text-sm"><strong>A ideia:</strong> {openT.idea}</p>}
            {openT.how && <p className="text-sm"><strong>Como é:</strong> {openT.how}</p>}
            {openT.before && <p className="text-sm"><strong>Antes:</strong> {openT.before}</p>}
            {openT.choose && (
              <div className="text-sm">
                <strong>Escolha um:</strong>
                <ul className="list-disc pl-5">{openT.choose.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            )}
            {openT.steps.length > 0 && (
              <div className="mc-inv p-2 text-sm">
                <p className="mc-lbl">Passos</p>
                <ol className="list-decimal pl-5 space-y-1">{openT.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {TRAINING_TUTORIALS[openT.n] && (
                    <a href={tutorialUrl(TRAINING_TUTORIALS[openT.n].path)} target="_blank" rel="noopener noreferrer" className="mc-btn mc-btn-green inline-flex items-center min-h-[40px] px-3" data-testid="lab-tutorial">
                      Tutorial guiado
                    </a>
                  )}
                  <a href={MAKECODE_URL} target="_blank" rel="noopener noreferrer" className="mc-btn mc-btn-stone inline-flex items-center min-h-[40px] px-3">Abrir o MakeCode</a>
                </div>
                {TRAINING_TUTORIALS[openT.n] && (
                  <p className="text-xs mc-muted mt-1">
                    {TRAINING_TUTORIALS[openT.n].pt
                      ? 'O tutorial guiado mostra cada bloco, em português.'
                      : 'O tutorial guiado está em inglês, mas a animação mostra cada bloco.'}
                  </p>
                )}
              </div>
            )}
            {TRAINING_VIDEOS[openT.n] && (
              <div className="mc-inv p-2 text-sm" data-testid="lab-videos">
                <p className="mc-lbl">Vídeos</p>
                {video && (
                  <div className="space-y-2 mb-2" data-testid="lab-player">
                    <p className="font-bold">{video.title}</p>
                    <div className="relative w-full overflow-hidden rounded bg-black" style={{ paddingTop: '56.25%' }}>
                      <iframe
                        key={video.id}
                        className="absolute inset-0 h-full w-full"
                        src={videoEmbedUrl(video.id, video.lang)}
                        title={video.title}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    </div>
                    <button type="button" className="mc-btn mc-btn-dark min-h-[40px] px-3" onClick={() => { playClick(); setVideo(null); }}>Fechar o vídeo</button>
                    <p className="text-xs mc-muted">Se o vídeo não aparecer, este computador está bloqueando. Avise o seu pai.</p>
                  </div>
                )}
                <div className="space-y-1">
                  {TRAINING_VIDEOS[openT.n].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => { playClick(); setVideo({ id: v.id, title: v.title, lang: v.lang }); }}
                      className={`mc-row rounded px-2 py-2 w-full flex items-center gap-2 min-h-[44px] text-left ${video?.id === v.id ? 'mc-slot-selected' : ''}`}
                      data-testid={`lab-video-${v.id}`}
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold truncate">{v.title}</span>
                        <span className="block text-xs mc-muted">{v.minutes} · {VIDEO_LANG_LINE[v.lang]}</span>
                      </span>
                      <span className="text-xs shrink-0">{video?.id === v.id ? 'Tocando' : 'Assistir'}</span>
                    </button>
                  ))}
                </div>
                {TRAINING_VIDEOS[openT.n].some((v) => v.lang === 'dublado') && (
                  <p className="text-xs mc-muted mt-1">Se o dublado vier em inglês: engrenagem do vídeo, "Faixa de áudio", Português.</p>
                )}
              </div>
            )}
            {TRAINING_KIT_PAGES[openT.n] && (
              <div className="mc-inv p-2 text-sm" data-testid="lab-pdf">
                <p className="mc-lbl">No PDF do kit</p>
                <ul className="space-y-0.5">
                  {TRAINING_KIT_PAGES[openT.n].map((k) => (
                    <li key={k.label}>{k.label}, página {k.page}</li>
                  ))}
                </ul>
                {TRAINING_KIT_PAGES[openT.n].filter((k) => k.note).map((k) => <p key={`n-${k.label}`} className="text-xs mc-muted mt-1">{k.note}</p>)}
                {career.kitPdfUrl && (
                  <a href={career.kitPdfUrl} target="_blank" rel="noopener noreferrer" className="mc-btn mc-btn-stone inline-flex items-center min-h-[40px] px-3 mt-2">Abrir o PDF do kit</a>
                )}
              </div>
            )}
            <div className="mc-inv p-2 text-sm">
              <p className="mc-lbl">Funciona quando</p>
              {openT.worksWhen.length === 1 ? <p>{openT.worksWhen[0]}</p> : <ul className="list-disc pl-5">{openT.worksWhen.map((w) => <li key={w}>{w}</li>)}</ul>}
            </div>

            <div className="mc-inv p-2 text-sm space-y-1">
              <p className="mc-lbl">Pistas</p>
              {openT.hints.length === 0 && <p>{openT.hintsNote || 'Sem pista neste treino.'}</p>}
              {openT.hints.slice(0, hints).map((h, i) => <p key={h}><strong>{i + 1}.</strong> {h}</p>)}
              {hints < openT.hints.length && (
                <button type="button" className="mc-btn mc-btn-stone min-h-[40px] px-3" onClick={() => { playClick(); setHints((v) => v + 1); }}>
                  {hints === 0 ? 'Ver a primeira pista' : 'Ver a próxima pista'}
                </button>
              )}
              {hasMetodo && (
                <div className="pt-1">
                  <button type="button" className="mc-btn mc-btn-dark min-h-[40px] px-3" onClick={() => { playClick(); setMetodo((v) => !v); }}>Não funcionou?</button>
                  {metodo && (
                    <ol className="list-decimal pl-5 mt-2 space-y-0.5" data-testid="lab-metodo">{METODO_PASSOS.map((s) => <li key={s}>{s}</li>)}</ol>
                  )}
                </div>
              )}
            </div>

            {openRow?.status === 'needs_changes' && (
              <p className="text-sm mc-warn">Seu pai pediu: {[...openRow.reviews].reverse().find((r) => r.verdict === 'needs_changes')?.note || 'um ajuste'}.</p>
            )}
            {(openRow?.status === 'available' || openRow?.status === 'needs_changes') && (
              <div className="mc-inv p-2 space-y-2">
                <p className="text-sm">{openT.deliveryQuestion || 'O que você aprendeu? (se quiser)'}</p>
                <textarea className="mc-input w-full text-sm" rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} maxLength={300} />
                <button type="button" disabled={busy} className="mc-btn mc-btn-green min-h-[44px] px-6" onClick={deliver} data-testid="lab-mostrar">
                  Mostrar ao pai
                </button>
              </div>
            )}
            {openRow?.status === 'submitted' && <p className="text-sm">Entregue. Agora mostre ao seu pai funcionando: ele aprova no painel.</p>}
            {openRow?.status === 'approved' && <p className="text-sm mc-good">Feito. O pai viu funcionar.</p>}
          </div>
        )}

        {tab === 'createai' && (
          <CreateAiTrail rows={rows} movementReady={career.trainingsDone.includes(5)} />
        )}

        {tab === 'competencias' && (
          <div className="space-y-3">
            <div className="mc-inv p-2 space-y-1">
              {ENGENHEIRO.competencies.map((c) => {
                const level = career.competencies[c.id];
                return (
                  <div key={c.id} className="mc-row rounded px-2 py-1 flex items-center gap-2">
                    <Dot level={level} />
                    <span className="text-sm flex-1">{c.name}</span>
                    <span className="text-xs mc-muted">{level ? LEVEL_NAME[level] : 'Ainda não explorou'}</span>
                  </div>
                );
              })}
            </div>
            {next && (
              <div className="mc-inv p-2 space-y-1" data-testid="lab-proximo">
                <p className="mc-lbl">Próximo título: {next.name}</p>
                {next.requirements.map((r) => {
                  const ok = meets(r, career.competencies, counters);
                  return (
                    <div key={requirementLine(ENGENHEIRO, r)} className="flex items-center gap-2 text-sm">
                      <Dot level={ok ? 'domina' : undefined} />
                      <span className={ok ? 'mc-good' : ''}>{requirementLine(ENGENHEIRO, r)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'ferramentas' && (
          <div className="mc-inv p-2 text-sm space-y-2">
            <p className="mc-lbl">Método do Engenheiro</p>
            {hasMetodo
              ? <ol className="list-decimal pl-5 space-y-0.5">{METODO_PASSOS.map((s) => <li key={s}>{s}</li>)}</ol>
              : <p>Abre quando o pai aprovar o treino 7, o primeiro circuito.</p>}
          </div>
        )}
      </div>
    </ChildSheet>
  );
};

export default Laboratorio;
