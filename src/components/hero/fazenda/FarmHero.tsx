// O herói da criança na fazenda: anda pelas passarelas (quadros de andar do boneco), ajoelha com a mão na terra
// (gesto de carinho do pet) e estende o braço com o regador (gesto de oferecer). Todo movimento é quadro desenhado.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { DOLL_FOOT_Y, resolveLook, type DollDir } from '../../../config/doll';
import type { VillageCharacter, VillageGear } from '../../../types/village';
import { stillMotion } from '../english/base/ForgeStage';
import { ACT_BREATH, ACT_RAISED, ACT_READY, drawDollAct, loadDollAct, type DollActModel } from '../village/dollAct';
import { drawDollDuo, loadDollDuo, type DollDuoModel } from '../village/dollDuo';
import { drawDoll, idleDollCol, loadDoll, walkDollCol, type DollModel } from '../village/paperDoll';
import { ASSET, type Pt } from './farmLayout';

/** Tamanho do boneco no mundo: px do mundo por px da folha (a prévia aprovada usa 100 px para a folha de 108). */
const T = 0.93;
/** Tela interna: 2 px por px da folha, pés em (128, 232). */
const C = 256, FX = 128, FY = 232, K = 2;
/** Passo do herói, em px do mundo por segundo (a câmera em pé anda no mesmo passo). */
export const WALK_SPEED = 240;
const STEP_PX = 9; // px do mundo por quadro de andar

export type HeroAct = 'kneel' | 'water' | 'cheer';
/** [folha, coluna, ms]. */
type Frame = ['duo' | 'act', number, number];
const ACTS: Record<HeroAct, Frame[]> = {
  kneel: [['duo', 1, 120], ['duo', 2, 110], ['duo', 3, 110], ['duo', 4, 110], ['duo', 5, 110], ['duo', 6, 110], ['duo', 7, 240], ['duo', 1, 120]],
  water: [['duo', 13, 90], ['duo', 14, 90], ['duo', 15, 90], ['duo', 16, 90], ['duo', 17, 1100], ['duo', 16, 90], ['duo', 14, 90]],
  cheer: [['act', ACT_READY, 120], ['act', 1, 90], ['act', ACT_RAISED, 420], ['act', 1, 90], ['act', ACT_READY, 140], ['act', 1, 90], ['act', ACT_RAISED, 520], ['act', 1, 90], ['act', ACT_READY, 240], ['act', ACT_BREATH, 160]],
};
/** A mão (em px da folha, a partir dos pés) nos quadros do braço estendido: onde o regador fica. */
const HAND_WATER = { dx: 24, dy: -47 };
/** Quando a água começa a cair (ms desde o começo do gesto). */
export const WATER_POUR_AT = 360;
export const WATER_MS = ACTS.water.reduce((t, f) => t + f[2], 0);
export const KNEEL_MS = ACTS.kneel.reduce((t, f) => t + f[2], 0);

export interface HeroApi {
  walk(path: Pt[]): Promise<void>;
  act(kind: HeroAct): Promise<void>;
  /** Olha para a esquerda (oeste) ou para a direita. */
  face(west: boolean): void;
  /** Teclado: um passo até p (já conferido pelo mapa de andar), com o quadro de andar; stop volta a ficar parado. */
  stepTo(p: Pt): void;
  stop(): void;
  at(): Pt;
}

interface Props {
  character: VillageCharacter;
  gear?: VillageGear;
  start: Pt;
  startWest?: boolean;
}

const FarmHero = forwardRef<HeroApi, Props>(({ character, gear, start, startWest = true }, ref) => {
  const box = useRef<HTMLDivElement>(null);
  const can = useRef<HTMLCanvasElement>(null);
  const can2 = useRef<HTMLImageElement>(null);
  const models = useRef<{ doll?: DollModel; duo?: DollDuoModel; act?: DollActModel }>({});
  const st = useRef({ x: start.x, y: start.y, dir: 'east' as DollDir, west: startWest, step: 0, mode: 'idle' as 'idle' | 'walk' | 'act', sheet: 'duo' as 'duo' | 'act', col: 0, can: false });

  useEffect(() => {
    const look = resolveLook(character, gear);
    let gone = false;
    void loadDoll(look).then((m) => { if (!gone) models.current.doll = m; }).catch(() => undefined);
    void loadDollDuo(look).then((m) => { if (!gone) models.current.duo = m; }).catch(() => undefined);
    void loadDollAct(look).then((m) => { if (!gone) models.current.act = m; }).catch(() => undefined);
    return () => { gone = true; };
  }, [character, gear]);

  // um quadro por animação de tela: posição no estilo (sem render do React) e o boneco no canvas
  useEffect(() => {
    let raf = 0;
    const draw = (now: number): void => {
      raf = requestAnimationFrame(draw);
      const s = st.current, el = box.current, ctx = can.current?.getContext('2d');
      if (!el || !ctx) return;
      el.style.transform = `translate(${s.x}px, ${s.y}px)`;
      el.style.zIndex = String(Math.round(s.y));
      ctx.clearRect(0, 0, C, C);
      const { doll, duo, act } = models.current;
      if (s.mode === 'act') {
        if (s.sheet === 'duo' && duo) drawDollDuo(ctx, duo, s.col, false, FX, FY, K, s.west);
        else if (s.sheet === 'act' && act) {
          ctx.save();
          ctx.translate(FX, FY);
          if (s.west) ctx.scale(-K, K); else ctx.scale(K, K);
          drawDollAct(ctx, act, s.col, 0, 0);
          ctx.restore();
        }
      } else if (doll) {
        const col = s.mode === 'walk' ? walkDollCol(s.step) : idleDollCol(now, stillMotion());
        const side = s.dir === 'east';
        drawDoll(ctx, doll, s.dir, col, FX, FY, K, DOLL_FOOT_Y, side && s.west);
      }
      if (can2.current) can2.current.style.visibility = s.can ? 'visible' : 'hidden';
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  /** Cada caminhada nova encerra a anterior (sair no meio de uma ação, por exemplo). */
  const walkId = useRef(0);
  /** O gesto de agora: o fim de um gesto antigo não mexe no boneco que já está andando. */
  const actId = useRef(0);
  useImperativeHandle(ref, () => ({
    at: () => ({ x: st.current.x, y: st.current.y }),
    face: (west) => { st.current.west = west; st.current.dir = 'east'; },
    stepTo: (p) => {
      const s = st.current;
      // passo do teclado encerra a caminhada ou o gesto que estava no meio
      walkId.current += 1;
      actId.current += 1;
      s.can = false;
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
      if (d < 0.01) return;
      if (Math.abs(dx) >= Math.abs(dy)) { s.dir = 'east'; s.west = dx < 0; } else s.dir = dy < 0 ? 'north' : 'south';
      s.x = p.x; s.y = p.y; s.step += d / STEP_PX; s.mode = 'walk';
    },
    stop: () => {
      const s = st.current;
      if (s.mode === 'walk') s.mode = 'idle';
    },
    walk: (path) => new Promise<void>((done) => {
      const s = st.current;
      const id = ++walkId.current;
      // andar encerra o gesto que ainda estava no meio (comemorar não congela o boneco andando)
      actId.current += 1;
      s.can = false;
      if (!path.length) { done(); return; }
      if (stillMotion()) {
        const end = path[path.length - 1]!;
        s.x = end.x; s.y = end.y; s.dir = 'east'; s.west = true; done(); return;
      }
      let leg = 0, last = performance.now();
      s.mode = 'walk';
      const tick = (now: number): void => {
        if (id !== walkId.current) { done(); return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const to = path[leg]!;
        const dx = to.x - s.x, dy = to.y - s.y, d = Math.hypot(dx, dy);
        const move = WALK_SPEED * dt;
        if (Math.abs(dx) >= Math.abs(dy)) { s.dir = 'east'; s.west = dx < 0; } else s.dir = dy < 0 ? 'north' : 'south';
        if (d <= move) {
          s.x = to.x; s.y = to.y; s.step += d / STEP_PX; leg += 1;
          if (leg >= path.length) {
            s.mode = 'idle'; s.dir = 'east'; s.west = true; done(); return;
          }
        } else {
          s.x += (dx / d) * move; s.y += (dy / d) * move; s.step += move / STEP_PX;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }),
    act: (kind) => new Promise<void>((done) => {
      const s = st.current;
      if (stillMotion()) { done(); return; }
      s.mode = 'act';
      const id = ++actId.current;
      let t = 0;
      ACTS[kind].forEach(([sheet, col, ms], k) => {
        window.setTimeout(() => {
          if (id !== actId.current) return;
          s.sheet = sheet; s.col = col;
          s.can = kind === 'water' && k >= 2 && k <= 4;
        }, t);
        t += ms;
      });
      window.setTimeout(() => {
        if (id === actId.current) { s.mode = 'idle'; s.can = false; }
        done();
      }, t);
    }),
  }), []);

  const k = T / K;
  const hx = HAND_WATER.dx * T;
  return (
    <div ref={box} className="fz-heroi" style={{ transform: `translate(${start.x}px, ${start.y}px)` }}>
      <canvas ref={can} width={C} height={C} style={{ left: -FX * k, top: -FY * k, width: C * k, height: C * k }} />
      {/* o regador na mão do braço estendido (o herói olha para a planta, à esquerda) */}
      <img ref={can2} className="fz-regador-mao" src={`${ASSET}regador-rega.png`} alt="" draggable={false}
        style={{ left: -hx - 46, top: HAND_WATER.dy * T - 14, visibility: 'hidden' }} />
    </div>
  );
});
FarmHero.displayName = 'FarmHero';
export default FarmHero;
