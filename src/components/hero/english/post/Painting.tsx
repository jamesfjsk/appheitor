// O que a luneta mostra e o que quem recebeu pintou: a mesma cena, coisa por coisa.
import React from 'react';
import { POSTO, sceneArt, type NoteScene, type Zone } from '../../../../config/recados';
import type { PaintState } from '../../../../services/english/noteRepair';

const pct = (n: number): string => `${n / 8}%`;
/** Um pedaço da cena no lugar dele. */
const part = ([x, y, w, h]: Zone, src: string): React.CSSProperties => ({
  left: pct(x), top: pct(y), width: pct(w), height: pct(h),
  backgroundImage: `url('${src}')`, backgroundSize: `${80000 / w}% ${80000 / h}%`, backgroundPosition: `${(x / (800 - w)) * 100}% ${(y / (800 - h)) * 100}%`,
});

export const Spyglass: React.FC<{ scene: NoteScene; x: number; y: number; d: number; open: boolean; look: number | null }> = ({ scene, x, y, d, open, look }) => (
  <div className={`po-luneta${open ? ' is-aberta' : ''}`} style={{ left: x - d / 2, top: y, width: d, height: d }}>
    <i className="po-vidro"><i className="po-cena" style={{ backgroundImage: `url('${sceneArt(scene)}')` }}>{look !== null && <i key={look} className="po-mira" style={{ left: pct(scene.ideas[look]!.zone[0] - 10), top: pct(scene.ideas[look]!.zone[1] - 10), width: pct(scene.ideas[look]!.zone[2] + 20), height: pct(scene.ideas[look]!.zone[3] + 20) }} />}</i></i>
    <img src={POSTO.aro} alt="" draggable={false} />
  </div>
);

/** O quadro que volta. `shown`: quantas coisas o pincel já passou. */
export const Painting: React.FC<{ scene: NoteScene; x: number; y: number; w: number; states: PaintState[]; shown: number; glow: boolean }> = ({ scene, x, y, w, states, shown, glow }) => (
  <div className={`po-quadro${glow ? ' is-pronto' : ''}`} style={{ left: x - w / 2, top: y, width: w, height: (w * 86) / 70 }} data-testid="post-painting" data-states={states.join()}>
    <img src={POSTO.quadro} alt="" draggable={false} />
    <div className="po-tela">
      <div className={`po-pintura${shown > 0 ? ' is-on' : ''}`} style={{ backgroundImage: `url('${sceneArt(scene, '-vazia')}')` }}>
        {scene.ideas.map((idea, i) => {
          const st = states[i]!;
          if (i >= shown || st === 'nada') return null;
          const um = st === 'um' && Array.isArray(idea.um) ? idea.um : idea.zone;
          return (
            <React.Fragment key={`${i}${st}`}>
              <i className="po-parte" style={part(um, sceneArt(scene, st === 'um' && idea.um === 'arte' ? '-um' : ''))} />
              {st === 'mancha' && <i className="po-mancha" style={{ left: pct(idea.zone[0] + idea.zone[2] / 2 - 130), top: pct(idea.zone[1] + idea.zone[3] / 2 - 115), width: pct(260), height: pct(230), backgroundImage: `url('${POSTO.mancha[i]}')` }} />}
            </React.Fragment>
          );
        })}
        {scene.ideas.map((idea, i) => (i < shown && states[i] === 'nada' ? <b key={`f${i}`} className="po-falta" style={{ left: pct(idea.zone[0] + idea.zone[2] / 2), top: pct(idea.zone[1] + idea.zone[3] / 2) }}>?</b> : null))}
      </div>
    </div>
  </div>
);

/** Selo de cera com a coisa dentro. */
export const IdeaSeal: React.FC<{ scene: NoteScene; i: number }> = ({ scene, i }) => {
  const [x, y, w, h] = scene.ideas[i]!.zone;
  const q = Math.max(w, h) * 1.06;
  const z: Zone = [Math.max(0, Math.min(800 - q, x + w / 2 - q / 2)), Math.max(0, Math.min(800 - q, y + h / 2 - q / 2)), q, q];
  return <i style={{ ...part(z, sceneArt(scene)), left: 0, top: 0, width: '100%', height: '100%' }} />;
};
