// A forja por dentro: parede, fogo, Ferreiro, bigorna e o herói da criança. Palco da entrada da Ferraria e da cena do selo.
import React, { useEffect, useMemo, useState } from 'react';
import { SELO, SELO_H, SELO_W } from '../../../../config/selos';
import { useVillage } from '../../../../contexts/VillageContext';
import { NPC_CELL, NPC_FOOT_Y } from '../../../../services/village/npcPose';
import CharacterPreview from '../../village/CharacterPreview';
import { crisp } from '../../lab/Sheet';
import '../../../../styles/selos.css';

export const SMITH = '/assets/char/npc/ferreiro.png';
export const ROW_IDLE = 1, ROW_WAVE = 2, ROW_WALK = 4, ROW_WORK = 6;
/** Golpe: ergue, segura no alto, desce, congela no impacto e volta. [quadro, ms] */
export const HIT: [number, number][] = [[1, 50], [2, 70], [3, 80], [4, 190], [5, 130], [6, 90], [7, 80], [8, 80]];
export const IMPACT = 4;
const ANVIL_W = 50, ANVIL_H = 47;
/** Onde o metal fica em cima da bigorna, em pixels da folha dela. */
const HOT_X = 32, HOT_Y = 9;
/** Na folha do Ferreiro, a coluna em que o martelo bate. */
const HAMMER_X = 47;

export interface Stage {
  /** Escala dos bonecos e a da medalha grande. */
  s: number; big: number;
  bg: { k: number; x: number; y: number };
  floor: number;
  anvil: { left: number; top: number };
  /** O metal em cima da bigorna, na tela. */
  hot: { x: number; y: number };
  apart: boolean;
  /** Canto do quadro do herói (100 x 100 da folha). */
  hero: { left: number; top: number };
}

/** A forja com a barra do dia atravessada na bigorna. Tudo em pixel de tela, de cima para baixo. */
export interface Bench extends Stage {
  kind: 'alta' | 'baixa' | 'larga';
  bar: { left: number; top: number; width: number; height: number };
  coals: { top: number; height: number };
  /** Até onde o Ferreiro anda atrás da barra. */
  walk: [number, number];
}

export function benchFor(W: number, H: number): Bench {
  const kind = W < H ? 'alta' : H < 520 ? 'baixa' : 'larga';
  const z = { alta: { top: 112, coals: H * 0.36, gap: 40, bar: 108 }, baixa: { top: 74, coals: 118, gap: 8, bar: 64 }, larga: { top: 118, coals: H * 0.28, gap: H * 0.04, bar: 90 } }[kind];
  const k = Math.max(W / 1536, H / 1024);
  const coals = { top: Math.round(H - z.coals), height: Math.round(z.coals) };
  const width = Math.min(W - 16, 980);
  const bar = { left: Math.round((W - width) / 2), top: Math.round(coals.top - z.gap - z.bar), width, height: z.bar };
  const s = crisp(Math.max(1.5, Math.min(5, (bar.top - z.top) / 62, W / 95)));
  const heroAt = bar.left + width - (kind === 'alta' ? 24 : 46) * s;
  return {
    kind, s, bar, coals, big: s, apart: false, floor: H,
    bg: { k, x: Math.min(0, Math.max(W - 1536 * k, W / 2 - (W < H ? 620 : 768) * k)), y: H - 1024 * k },
    anvil: { left: W / 2 - HOT_X * s, top: bar.top + z.bar - 11 * s },
    hot: { x: W / 2, y: bar.top + 2 },
    hero: { left: heroAt - 50 * s, top: bar.top + 5 * s - 96 * s },
    walk: [bar.left + 26 * s, heroAt - 42 * s],
  };
}

function stageFor(W: number, H: number): Stage {
  const k = Math.max(W / 1536, H / 1024);
  const s = crisp(Math.max(2, Math.min(5 * k, W / 125, (H * 0.5) / 61)));
  const tall = W < H;
  // em pé sobra altura e falta largura: os dois ficam mais perto e centrados juntos, acima do botão
  const floor = H - Math.max(H * 0.1, tall ? 92 : 18);
  const hotX = tall ? (W - 120 * s) / 2 + HOT_X * s : W / 2;
  const anvil = { left: hotX - HOT_X * s, top: floor - ANVIL_H * s };
  return {
    s, floor, anvil,
    big: crisp(Math.min((H * 0.3) / SELO_H, (W * 0.5) / SELO_W, 5)),
    // em pé mostra o fogo da fornalha e o meio; deitado, a sala inteira
    bg: { k, x: Math.min(0, Math.max(W - 1536 * k, W / 2 - (tall ? 620 : 768) * k)), y: H - 1024 * k },
    hot: { x: anvil.left + HOT_X * s, y: anvil.top + HOT_Y * s },
    apart: !tall && H < 520,
    hero: { left: hotX + (tall ? 12 : H < 520 ? 20 : 30) * s, top: floor - 98 * s },
  };
}

function useStage<T>(make: (W: number, H: number) => T): T {
  const [st, set] = useState(() => make(innerWidth, innerHeight));
  useEffect(() => {
    let w = innerWidth;
    const f = (): void => {
      // o teclado do celular encolhe a janela; a cena fica onde está
      if (innerWidth === w && document.activeElement instanceof HTMLInputElement) return;
      w = innerWidth;
      set(make(innerWidth, innerHeight));
    };
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [make]);
  return st;
}
export const useForgeStage = (): Stage => useStage(stageFor);
export const useBench = (): Bench => useStage(benchFor);

/** Faíscas do golpe: saem do metal e caem. */
export const Sparks: React.FC<{ x: number; y: number; n: number; s: number }> = ({ x, y, n, s }) => {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = -Math.PI * (0.08 + 0.84 * ((i + 0.5) / n)); const d = 16 + ((i * 37) % 23);
    return { '--x': `${Math.cos(a) * d * s}px`, '--y': `${Math.sin(a) * d * s}px`, '--d': `${340 + ((i * 53) % 200)}ms`, width: s * (i % 3 ? 1 : 2), height: s * (i % 3 ? 1 : 2), background: ['#fff6c8', '#ffd34a', '#ff8a2a'][i % 3] };
  }), [n, s]);
  return <div className="sl-faiscas" style={{ left: x, top: y }}>{bits.map((b, i) => <i key={i} style={b as React.CSSProperties} />)}</div>;
};

export const stillMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Conta as batidas do corpo parado; com "reduzir movimento", fica em 0. */
export function useIdle(ms = 180): number {
  const [n, set] = useState(0);
  useEffect(() => {
    if (stillMotion()) return undefined;
    const t = window.setInterval(() => set((x) => x + 1), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return n;
}

interface Props {
  stage: Stage;
  /** [linha, quadro] da folha do Ferreiro. */
  pose: [number, number];
  /** 0 vazia, 1 metal, 2 placa torta, 3 placa lisa. */
  metal: number;
  /** Muda a cada golpe: o palco treme. */
  shake?: number;
  /** Onde ele bate, se não for no meio, e para que lado olha andando. */
  at?: number;
  flip?: boolean;
  children?: React.ReactNode;
}

const ForgeStage: React.FC<Props> = ({ stage: { s, bg, anvil, hot, hero }, pose, metal, shake = 0, at, flip = false, children }) => {
  const { village } = useVillage();
  return (
    <div className={`sl-palco${shake ? ` is-treme-${shake % 2}` : ''}`}>
      <i className="sl-fundo" style={{ backgroundImage: `url('${SELO.forja}')`, width: 1536 * bg.k, height: 1024 * bg.k, left: bg.x, top: bg.y }} />
      {/* o martelo da folha cai na linha do pé, um pouco à direita do meio: é ali que o metal fica */}
      <i className="sl-npc" style={{ left: (at ?? hot.x) - (flip ? NPC_CELL - HAMMER_X : HAMMER_X) * s, transform: flip ? 'scaleX(-1)' : undefined, top: hot.y - (NPC_FOOT_Y - 3) * s, width: NPC_CELL * s, height: NPC_CELL * s, backgroundImage: `url('${SMITH}')`, backgroundSize: `${1196 * s}px auto`, backgroundPosition: `${-pose[1] * NPC_CELL * s}px ${-pose[0] * NPC_CELL * s}px` }} />
      <div className="sl-heroi" style={{ left: hero.left, top: hero.top }}>
        <CharacterPreview character={village.character} gear={village.gear} size={100 * s} />
      </div>
      <i className="sl-bigorna" style={{ left: anvil.left, top: anvil.top, width: ANVIL_W * s, height: ANVIL_H * s, backgroundImage: `url('${SELO.bigorna}')`, backgroundSize: `${ANVIL_W * 4 * s}px auto`, backgroundPosition: `${-metal * ANVIL_W * s}px 0` }} />
      {children}
    </div>
  );
};

export default ForgeStage;
