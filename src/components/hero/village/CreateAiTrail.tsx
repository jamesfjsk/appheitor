// CreateAI no Laboratório: a máquina só sabe o gesto que ele gravou.
// A ferramenta oficial abre numa aba nova. A lição, a confusão e o "mostrar ao pai" ficam aqui.
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CREATE_AI, CREATE_AI_URL, type CreateAiLesson } from '../../../config/createAi';
import { VIDEO_LANG_LINE, videoEmbedUrl } from '../../../config/careers';
import { useSound } from '../../../contexts/SoundContext';
import { setAppBusy } from '../../../services/appUpdate';
import { submitAssignment } from '../../../services/assignmentsService';
import type { Assignment } from '../../../types/assignment';
import type { Proof } from '../../../types/proof';

const CreateAiTrail: React.FC<{
  rows: Assignment[];
  movementReady: boolean;
}> = ({ rows, movementReady }) => {
  const { playClick, playTaskComplete, playError } = useSound();
  const [openN, setOpenN] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const [learned, setLearned] = useState('');
  const [busy, setBusy] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [beatI, setBeatI] = useState(0);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setAppBusy('lab-video', Boolean(videoId));
    return () => setAppBusy('lab-video', false);
  }, [videoId]);

  const byN = useMemo(() => {
    const out: Record<number, Assignment> = {};
    for (const row of rows) {
      const m = /^cai-(\d+)$/.exec(row.templateId || '');
      if (row.careerId === 'engenheiro' && row.kind === 'training' && m) out[Number(m[1])] = row;
    }
    return out;
  }, [rows]);

  const lesson: CreateAiLesson | null = openN ? CREATE_AI.find((item) => item.n === openN) ?? null : null;
  const openRow = openN ? byN[openN] : undefined;

  const deliver = () => {
    if (!lesson || !openRow) return;
    if (lesson.deliveryQuestion && learned.trim().length < 3) {
      playError();
      toast('Escreve a resposta antes de mostrar ao pai.');
      return;
    }
    setBusy(true);
    const note = learned.trim();
    const proof: Proof = lesson.deliveryQuestion
      ? { kinds: ['inPerson', 'questions'], answers: [{ q: lesson.deliveryQuestion, a: note }] }
      : { kinds: ['inPerson'], ...(note ? { note } : {}) };
    void submitAssignment(openRow.id, proof, { hintsUsed: hints })
      .then(() => {
        playTaskComplete();
        toast.success('Agora mostre ao seu pai a máquina reconhecendo o gesto.');
      })
      .catch((e: unknown) => {
        playError();
        toast.error(e instanceof Error ? e.message : 'Não deu para entregar agora.');
      })
      .finally(() => setBusy(false));
  };

  if (!movementReady) {
    return (
      <div className="mc-inv p-3 space-y-2" data-testid="lab-createai-fechado">
        <div className="flex items-center gap-2">
          <img src="/assets/english/ui/crafting.webp" alt="" width={32} height={32} className="mc-pixel" draggable={false} />
          <p className="mc-lbl">CreateAI</p>
        </div>
        <p className="text-sm">A máquina ainda não tem o que aprender.</p>
        <p className="text-sm">O dado do treino 5 ensina a placa a sentir o chacoalho. Quando o pai vir esse treino, esta bancada abre.</p>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="space-y-2" data-testid="lab-createai">
        <div className="mc-inv p-3 space-y-1">
          <p className="mc-lbl">Uma palavra por vez</p>
          <p className="text-sm">O site é em inglês. A lição mostra o botão que você procura, e o vídeo mostra o clique.</p>
        </div>
        {CREATE_AI.map((item) => {
          const row = byN[item.n];
          const st = row?.status;
          const label = st === 'approved' ? 'Feito'
            : st === 'submitted' ? 'Esperando o pai'
              : st === 'needs_changes' ? 'Ajustar'
                : row ? 'Abrir'
                  : item.n === 1 ? 'Peça ao pai' : `Depois da lição ${item.n - 1}`;
          return (
            <button
              key={item.n}
              type="button"
              disabled={!row}
              onClick={() => { playClick(); setOpenN(item.n); setBeatI(0); setShowHint(false); setLearned(''); setVideoId(null); }}
              className={`mc-row rounded px-2 py-2 w-full flex items-center gap-2 text-left min-h-[44px] ${row ? '' : 'opacity-50'}`}
              data-testid={`lab-createai-${item.n}`}
            >
              <span className="mc-num shrink-0 w-7 text-center">{item.n}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-bold">{item.title}</span>
                <span className="block text-xs mc-muted">{item.job}</span>
              </span>
              <span className={`text-xs shrink-0 ${st === 'approved' ? 'mc-good' : st === 'needs_changes' ? 'mc-warn' : 'mc-muted'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const beat = lesson.beats[Math.min(beatI, lesson.beats.length - 1)];
  const last = beatI >= lesson.beats.length - 1;
  const clip = lesson.videos[lesson.n === 1 && beatI > 0 && lesson.videos[1] ? 1 : 0];

  return (
    <div className="space-y-3" data-testid="lab-createai-aberta">
      <button type="button" className="mc-btn mc-btn-dark min-h-[44px] px-3" onClick={() => { playClick(); setOpenN(null); setVideoId(null); }}>Voltar às lições</button>
      <div>
        <p className="text-sm font-bold">Lição {lesson.n}. {lesson.job}</p>
        <p className="mc-num mt-1">{beatI + 1} de {lesson.beats.length}</p>
      </div>
      <div className="mc-inv p-3 space-y-2 text-center" data-testid="lab-createai-passo">
        <p className="mc-lbl">Procura esta palavra no site</p>
        <p className="text-2xl font-bold leading-tight">{beat.button}</p>
        <p className="text-sm text-left">{beat.say}</p>
        {showHint && <p className="text-sm text-left">{beat.hint}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href={CREATE_AI_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mc-btn mc-btn-green inline-flex items-center min-h-[44px] px-4"
          data-testid="lab-createai-abrir"
          onClick={() => playClick()}
        >
          Abrir o CreateAI
        </a>
        {beatI > 0 && (
          <button type="button" className="mc-btn mc-btn-dark min-h-[44px] px-4" onClick={() => { playClick(); setShowHint(false); setVideoId(null); setBeatI((v) => v - 1); }}>
            Volta
          </button>
        )}
        {!last && (
          <button type="button" className="mc-btn mc-btn-stone min-h-[44px] px-4" onClick={() => { playClick(); setShowHint(false); setVideoId(null); setBeatI((v) => v + 1); }}>
            Próximo
          </button>
        )}
        <button type="button" className="mc-btn mc-btn-wood min-h-[44px] px-4" onClick={() => { playClick(); setShowHint((v) => { if (!v) setHints((n) => n + 1); return !v; }); }}>
          {showHint ? 'Esconder a pista' : 'Travou?'}
        </button>
      </div>
      <p className="text-xs mc-muted">Chrome ou Edge. A voz do vídeo é em inglês. A legenda pode ir para português na engrenagem.</p>
      {clip && (
        <div className="mc-inv p-2 text-sm" data-testid="lab-createai-videos">
          {videoId && (
            <div className="space-y-2 mb-2">
              <div className="relative w-full overflow-hidden rounded bg-black" style={{ paddingTop: '56.25%' }}>
                <iframe
                  key={videoId}
                  className="absolute inset-0 h-full w-full"
                  src={videoEmbedUrl(videoId, 'legenda')}
                  title={clip.title}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <button type="button" className="mc-btn mc-btn-dark min-h-[44px] px-3" onClick={() => { playClick(); setVideoId(null); }}>Fechar o vídeo</button>
            </div>
          )}
          <button
            type="button"
            onClick={() => { playClick(); setVideoId(clip.id); }}
            className="mc-row rounded px-2 py-2 w-full flex items-center gap-2 min-h-[44px] text-left"
          >
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{clip.title}</span>
              <span className="block text-xs mc-muted">{clip.minutes} · {VIDEO_LANG_LINE[clip.lang]} · fundação micro:bit</span>
            </span>
            <span className="text-xs shrink-0">{videoId === clip.id ? 'Tocando' : 'Assistir'}</span>
          </button>
        </div>
      )}
      {last && (
        <div className="mc-inv p-2 text-sm space-y-1">
          <p className="mc-lbl">Pronto quando</p>
          <p>{lesson.worksWhen[0]}</p>
          <p>{lesson.whenWrong}</p>
        </div>
      )}
      {openRow?.status === 'needs_changes' && (
        <p className="text-sm mc-warn">Seu pai pediu: {[...openRow.reviews].reverse().find((r) => r.verdict === 'needs_changes')?.note || 'um ajuste'}.</p>
      )}
      {(openRow?.status === 'available' || openRow?.status === 'needs_changes') && (
        <div className="mc-inv p-2 space-y-2">
          <p className="text-sm">{lesson.deliveryQuestion || 'O que você aprendeu? (se quiser)'}</p>
          <textarea className="mc-input w-full text-sm" rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} maxLength={300} />
          <button type="button" disabled={busy} className="mc-btn mc-btn-green min-h-[44px] px-6" onClick={deliver} data-testid="lab-createai-mostrar">
            Mostrar ao pai
          </button>
        </div>
      )}
      {openRow?.status === 'submitted' && <p className="text-sm">Entregue. Mostre o gesto funcionando: ele aprova no painel.</p>}
      {openRow?.status === 'approved' && <p className="text-sm mc-good">Feito. O pai viu a máquina reconhecer.</p>}
    </div>
  );
};

export default CreateAiTrail;
