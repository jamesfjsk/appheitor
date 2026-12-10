// ========================================
// O Túnel: o acampamento na boca da mina. Antes de descer, a placa mostra o recorde e os chefes;
// na volta, os pontos sobem, as estrelas batem na placa, os prêmios saltam do vagão e as perguntas
// que ele errou viram pedras no chão: tocar numa delas mostra a frase inteira de novo.
// ========================================

import React, { useEffect, useRef, useState } from 'react';
import { MATERIAL_ICONS } from '../../../../config/englishBase';
import { mobSrc } from '../../../../config/tunnelArt';
import type { TunnelResult } from '../../../../services/tunnelService';
import { BOSS_GOLD, BOSS_GOLD_DAY, ZONES, lastMisses, runStars, type TunnelRun } from '../../../../services/village/tunnel';
import type { Material } from '../../../../types/english';
import { thingSrc } from './LessonArt';
import { Rich } from './Rich';
import { useCount } from './TunnelHud';
import { KIT, RARE_ICON, SUBJECT_ICON, THUD, fillParts } from './tunnelUi';
import { AMPULHETA, ESTRELA, FEITO } from '../../../../config/arte';

export const Sign: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="tn-sign">
    <img src={`${THUD}placa.png`} alt="" draggable={false} />
    <div className="tn-board">{children}</div>
  </div>
);

interface IntroProps {
  score: number;
  depth: number;
  /** Chefes já vencidos. */
  beaten: number;
  used: number;
  left: number;
  noteDone: boolean;
  onStart: () => void;
  onQuit: () => void;
  onGoRecado: () => void;
}

export const TunnelIntro: React.FC<IntroProps> = ({ score, depth, beaten, used, left, noteDone, onStart, onQuit, onGoRecado }) => (
  <div className="tn-home is-intro" data-testid="tunnel-intro">
    <Sign>
      <h2>O Túnel</h2>
      <div className="tn-recs">
        <span data-dica="Seu recorde de pontos"><img src={`${THUD}coroa.png`} alt="Recorde" draggable={false} />{score.toLocaleString('pt-BR')}</span>
        <span data-dica="O mais fundo que você já desceu"><img src={`${KIT}dock-mina.png`} alt="Mais fundo" draggable={false} />{depth} m</span>
      </div>
    </Sign>
    <div className="tn-mid">
      <div className="tn-trophies" aria-label={`${Math.min(beaten, ZONES.length)} de ${ZONES.length} chefes vencidos`}>
        {ZONES.map((z, i) => (
          <i key={z.boss} className={i < beaten ? 'is-won' : ''} data-dica={i < beaten ? `${z.bossName}: você já venceu!` : i === beaten ? `O chefe do nível ${i + 1} espera por você.` : `Chefe do nível ${i + 1}. Quem será?`}>
            <b style={{ backgroundImage: `url(${mobSrc(z.boss)})` }} />
          </i>
        ))}
      </div>
      {left > 0 && (noteDone || used > 0) && (
        <div className="tn-prizes">
          <span data-dica={`Cada chefe vencido paga ${BOSS_GOLD} gold, até ${BOSS_GOLD_DAY} por dia.`}><img src={thingSrc('moeda')} alt="" draggable={false} />+{BOSS_GOLD} gold por chefe</span>
          {used === 0 && <span data-dica="A primeira descida do dia também dá materiais e XP."><img src="/assets/english/ui/chest.webp" alt="" draggable={false} />Prêmio do dia</span>}
        </div>
      )}
    </div>
    <div className="tn-foot">
      {!noteDone && used === 0 ? (
        <>
          <p>Primeiro, o Recado da Mina.</p>
          <div className="tn-btns"><button type="button" className="mc-btn mc-btn-green tn-go" onClick={onGoRecado} data-testid="tunnel-recado">Fazer o Recado</button></div>
        </>
      ) : left > 0 ? (
        <>
          <p>{left === 1 ? 'Última descida de hoje' : `Você pode descer ${left} vezes hoje`}</p>
          <div className="tn-btns"><button type="button" className="mc-btn mc-btn-gold tn-go" onClick={onStart} data-testid="tunnel-start">Descer</button></div>
        </>
      ) : (
        <>
          <p><img src="/assets/english/ui/moon.webp" alt="" className="tn-moon" /> Amanhã tem mais.</p>
          <div className="tn-btns"><button type="button" className="mc-btn" onClick={onQuit}>Voltar</button></div>
        </>
      )}
    </div>
  </div>
);

interface OverProps {
  run: TunnelRun;
  result: TunnelResult | null;
  saveError: string;
  toBeat: number;
  canAgain: boolean;
  /** Boca do vagão, em fração da tela: de lá saem os prêmios. */
  cart: { x: number; y: number };
  onStar: (i: number) => void;
  onRecord: () => void;
  onLoot: () => void;
  onSave: () => void;
  onAgain: () => void;
  onQuit: () => void;
  onSay: (text: string) => void;
}

const COUNT_MS = 900;
const STAR_MS = 340;

export const TunnelOver: React.FC<OverProps> = ({ run, result, saveError, toBeat, canAgain, cart, onStar, onRecord, onLoot, onSave, onAgain, onQuit, onSay }) => {
  const [go, setGo] = useState(false);
  const score = useCount(go ? run.score : 0, COUNT_MS, 0);
  const won = runStars(run.log);
  const [stars, setStars] = useState(0);
  const cb = useRef({ onStar, onRecord, onLoot });
  cb.current = { onStar, onRecord, onLoot };

  useEffect(() => {
    // a placa desce, os pontos sobem e só então as estrelas batem
    const ts = [window.setTimeout(() => setGo(true), 420)];
    for (let i = 0; i < won; i++) {
      ts.push(window.setTimeout(() => {
        setStars(i + 1);
        cb.current.onStar(i);
      }, 420 + COUNT_MS + 120 + i * STAR_MS));
    }
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [won]);

  const [lootOn, setLootOn] = useState(false);
  useEffect(() => {
    if (!result) return undefined;
    const t = window.setTimeout(() => {
      setLootOn(true);
      cb.current.onLoot();
    }, 420 + COUNT_MS + 240 + won * STAR_MS);
    return () => window.clearTimeout(t);
  }, [result, won]);

  const loot: Array<{ key: string; icon: string; text: string; cls?: string; dica: string }> = [];
  if (result) {
    if (result.gold > 0) loot.push({ key: 'gold', icon: thingSrc('moeda'), text: `+${result.gold}`, cls: 'is-gold', dica: `Gold dos chefes: ${BOSS_GOLD} por chefe vencido.` });
    for (const [m, n] of Object.entries(result.materials)) loot.push({ key: m, icon: MATERIAL_ICONS[m as Material], text: `+${n}`, dica: 'Material para a Ferraria e o Mercado.' });
    result.rares.forEach((r, i) => loot.push({ key: `${r}${i}`, icon: RARE_ICON[r], text: '+1', cls: 'is-rare', dica: r === 'diamante' ? 'Diamante: raro!' : 'Esmeralda: raro!' }));
    if (result.xp > 0) loot.push({ key: 'xp', icon: ESTRELA, text: `+${result.xp} XP`, cls: 'is-xp', dica: 'Experiência para subir de nível.' });
  }

  const misses = lastMisses(run.log, 3).map((m) => ({ ...m, got: run.log.lastIndexOf(m) < run.log.map((x) => x.rule === m.rule && x.ok).lastIndexOf(true) }));
  // recorde novo: toca e ele comemora depois que os pontos chegam ao fim
  const best = result?.bestScore === true;
  useEffect(() => {
    if (!best) return undefined;
    const t = window.setTimeout(() => cb.current.onRecord(), 420 + COUNT_MS + won * STAR_MS);
    return () => window.clearTimeout(t);
  }, [best, won]);

  const [open, setOpen] = useState(0);
  const [touched, setTouched] = useState(false);
  const shown = misses[open];

  return (
    <div className="tn-home is-over" data-testid="tunnel-over" style={{ '--bx': `${cart.x * 100}vw`, '--by': `${cart.y * 100}vh` } as React.CSSProperties}>
      <Sign>
        <h2>{result?.bestScore ? 'Novo recorde!' : 'Fim da descida'}</h2>
        <b className={`tn-final${result?.bestScore ? ' is-best' : ''}`}>{score.toLocaleString('pt-BR')}</b>
        <div className="tn-recs">
          {toBeat > 0 && !result?.bestScore && <span data-dica="Seu recorde de pontos"><img src={`${THUD}coroa.png`} alt="Recorde" draggable={false} />{toBeat.toLocaleString('pt-BR')}</span>}
          <span data-dica="Até onde você desceu"><img src={`${KIT}dock-mina.png`} alt="Profundidade" draggable={false} />{run.depth} m</span>
        </div>
        <div className="tn-stars" data-dica={`Estrelas pelos acertos: ${run.right} de ${run.log.length}.`} aria-label={`${won} de 3 estrelas`} data-testid="tunnel-stars">
          {[0, 1, 2].map((i) => (
            <span key={i}>
              <img src={`${THUD}estrela-vazia.png`} alt="" draggable={false} />
              {i < stars && <img src={ESTRELA} alt="" className="is-won" draggable={false} />}
            </span>
          ))}
        </div>
      </Sign>

      <div className="tn-mid">
        {lootOn && loot.length > 0 && (
          <div className="tn-loot" data-testid="tunnel-pay">
            {loot.map((l, i) => (
              <span key={l.key} className={l.cls} style={{ '--i': i } as React.CSSProperties} data-dica={l.dica} data-testid={l.key === 'gold' ? 'tunnel-gold' : undefined}>
                <img src={l.icon} alt={l.key} draggable={false} />
                {l.text}
              </span>
            ))}
          </div>
        )}
        {!result && !saveError && <p className="tn-wait">Guardando…</p>}
        {saveError && (
          <p className="tn-err">
            {saveError} <button type="button" className="mc-btn" onClick={onSave}>Guardar de novo</button>
          </p>
        )}
      </div>

      <div className="tn-foot">
        {shown && (
          <div className="tn-learn" data-testid="tunnel-train">
            <small key={`s${open}`}>{shown.got ? 'Esta você aprendeu!' : 'Esta volta na próxima descida'}</small>
            <p key={open} className={`tn-again${touched ? '' : ' is-first'}`}>
              <Rich text={fillParts(shown.prompt)[0]} /><b><Rich text={shown.answer} /></b><Rich text={fillParts(shown.prompt)[1]} />
            </p>
            <div className="tn-pebbles">
              {misses.map((m, i) => (
                <button
                  key={m.prompt}
                  type="button"
                  className={`tn-op tn-pebble${m.got ? ' is-right' : ''}${i === open ? ' is-open' : ''}`}
                  style={{ '--i': i } as React.CSSProperties}
                  aria-label={`${m.answer}. ${m.got ? 'Aprendeu' : 'Volta na próxima'}`}
                  onClick={() => {
                    setTouched(true);
                    setOpen(i);
                    if (m.subject === 'ingles') onSay(`${fillParts(m.prompt)[0]}${m.answer}${fillParts(m.prompt)[1]}`);
                  }}
                >
                  <img src={SUBJECT_ICON[m.subject]} alt="" draggable={false} />
                  <img src={m.got ? FEITO : AMPULHETA} alt="" className="is-mark" draggable={false} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="tn-btns">
          <button type="button" className="mc-btn" onClick={onQuit} data-testid="tunnel-back">Voltar</button>
          {canAgain && <button type="button" className="mc-btn mc-btn-gold" onClick={onAgain} data-testid="tunnel-again">Descer de novo</button>}
        </div>
      </div>
    </div>
  );
};
