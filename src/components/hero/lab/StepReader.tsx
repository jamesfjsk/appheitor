// A ficha aberta na bancada: uma coisa por vez, em letra grande, com as ferramentas do lado.
// Serve para os treinos do micro:bit e para as lições da máquina.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { videoEmbedUrl, type VideoLang } from '../../../config/careers';
import { LAB_ART } from '../../../config/inspetor';
import { useSound } from '../../../contexts/SoundContext';
import { setAppBusy } from '../../../services/appUpdate';
import { labSfx } from './labSfx';

export interface ReaderTool {
  id: string;
  icon: string;
  label: string;
  href?: string;
  /** Vídeo, dica ou texto que abre por cima da ficha. */
  video?: { id: string; title: string; lang: VideoLang; note: string }[];
  lines?: string[];
  /** Mostra uma linha de cada vez (pistas). */
  onHint?: (n: number) => void;
}

export interface ReaderPage { id: string; node: React.ReactNode; /** Sem isto, a seta continua travada. */ ready?: boolean }

const StepReader: React.FC<{ icon: string; title: string; pages: ReaderPage[]; tools: ReaderTool[]; start?: number; onBack: () => void; testId: string }> = ({ icon, title, pages, tools, start = 0, onBack, testId }) => {
  const { isSoundEnabled: snd } = useSound();
  const [i, setI] = useState(Math.min(start, pages.length - 1));
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(1);
  const [video, setVideo] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const page = pages[i]!;
  const tool = tools.find((t) => t.id === open);
  const clip = tool?.video?.find((v) => v.id === video) ?? tool?.video?.[0];

  useEffect(() => { setAppBusy('lab-video', Boolean(clip)); return () => setAppBusy('lab-video', false); }, [clip]);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [i]);
  const hints = useMemo(() => (tool?.lines ? tool.lines.slice(0, tool.onHint ? shown : undefined) : []), [tool, shown]);

  const go = (n: number): void => { labSfx(snd, 'papel'); setOpen(null); setI(n); };
  return (
    <div className="lb-ficha" data-testid={testId}>
      <aside>
        <div className="lb-ficha-titulo"><img src={icon} alt="" draggable={false} /><b>{title}</b></div>
        <div className="lb-ferramentas">
          {tools.map((t) => (t.href ? (
            <a key={t.id} href={t.href} {...(t.href.endsWith('.pdf') ? { download: 'Tutorial-Kit-Microbit.pdf' } : { target: '_blank', rel: 'noopener noreferrer' })} onClick={() => labSfx(snd, 'ligar')} data-testid={`lab-tool-${t.id}`}><img src={t.icon} alt="" draggable={false} /><span>{t.label}</span></a>
          ) : (
            <button
              key={t.id} type="button" aria-pressed={open === t.id} className={open === t.id ? 'is-on' : ''} data-testid={`lab-tool-${t.id}`}
              onClick={() => { labSfx(snd, 'ligar'); setVideo(null); if (open !== t.id && t.onHint) { setShown(1); t.onHint(1); } setOpen(open === t.id ? null : t.id); }}
            >
              <img src={t.icon} alt="" draggable={false} /><span>{t.label}</span>
            </button>
          )))}
        </div>
      </aside>
      <section>
        <div className="lb-ficha-corpo" key={page.id} ref={body}>{page.node}</div>
        {tool && !clip && (
          <div className="lb-papel lb-ajuda" key={tool.id}>
            <img className="lb-papel-ico" src={tool.icon} alt="" draggable={false} />
            <ol>{hints.map((l) => <li key={l}>{l}</li>)}</ol>
            {tool.onHint && shown < (tool.lines?.length ?? 0) && <button type="button" className="mc-btn mc-btn-wood lb-btn" onClick={() => { labSfx(snd, 'papel'); tool.onHint!(shown + 1); setShown(shown + 1); }}>Outra pista</button>}
            <button type="button" className="lb-papel-x" aria-label="Fechar" onClick={() => setOpen(null)}><img src="/assets/ui/hud/close.png" alt="" draggable={false} /></button>
          </div>
        )}
        {tool?.video && clip && (
          <div className="lb-cinema">
            <div><iframe key={clip.id} src={videoEmbedUrl(clip.id, clip.lang)} title={clip.title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
            <p>{clip.note}</p>
            <div className="lb-cinema-lista">
              {tool.video.length > 1 && tool.video.map((v, n) => <button key={v.id} type="button" className={`mc-btn ${v.id === clip.id ? 'mc-btn-gold' : 'mc-btn-wood'} lb-btn`} aria-label={v.title} onClick={() => setVideo(v.id)}>{n + 1}</button>)}
              <button type="button" className="mc-btn mc-btn-dark lb-btn" onClick={() => setOpen(null)}>Fechar</button>
            </div>
          </div>
        )}
        <nav className="lb-passos" aria-label="Passos">
          <button type="button" className="lb-seta is-volta" disabled={i === 0} aria-label="Passo anterior" onClick={() => go(i - 1)}><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>
          <span role="img" aria-label={`Passo ${i + 1} de ${pages.length}`}>{pages.map((p, n) => <i key={p.id} className={n < i ? 'is-ok' : n === i ? 'is-now' : ''} />)}</span>
          <button type="button" className="lb-seta" disabled={i === pages.length - 1 || page.ready === false} aria-label="Próximo passo" onClick={() => go(i + 1)} data-testid="lab-next"><img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} /></button>
        </nav>
      </section>
      <button type="button" className="lb-sair" aria-label="Fechar e voltar" onClick={onBack} data-testid="lab-ficha-sair"><img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} /></button>
    </div>
  );
};

/** "Confira: funcionou?": cada condição é uma luz que ele mesmo acende. */
export const Lights: React.FC<{ items: string[]; on: boolean[]; onToggle: (i: number) => void }> = ({ items, on, onToggle }) => (
  <div className="lb-luzes">
    {items.map((t, i) => (
      <button key={t} type="button" aria-pressed={Boolean(on[i])} className={on[i] ? 'is-on' : ''} onClick={() => onToggle(i)} data-testid={`lab-light-${i}`}>
        <img src={`${LAB_ART}ideia.png`} alt="" draggable={false} /><span>{t}</span>
      </button>
    ))}
  </div>
);

export default StepReader;
