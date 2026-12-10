// ========================================
// O Túnel: a cena (canvas). Só desenho e tempo: quem decide acerto, vida e nível é
// services/village/tunnel.ts; quem mostra pergunta e placar é TunnelGame.tsx.
// 1 pixel do mundo = 1 pixel do desenho, ampliado por um número inteiro (nada fica torto).
// ========================================

import { resolveLook, type DollLook } from '../../../../config/doll';
import { CAMP, CAMP_DOOR, CAMP_FIRE, FX, MOB_ART, MOB_ROW, ZONE_ART, mobSrc, type FxStrip, type MobAct, type MobArt, type TunnelPlace } from '../../../../config/tunnelArt';
import { ZONES, type BossId, type MobId, type TunnelEnemy, type TunnelZone } from '../../../../services/village/tunnel';
import {
  ACT_BREATH, ACT_HIT_COL, ACT_HURT, ACT_KNEEL, ACT_RAISED, ACT_READY, ACT_STRIKE, drawDollAct, loadDollAct, type DollActModel,
} from '../../village/dollAct';
import { drawDoll, loadDoll, loadImage, walkDollCol, type DollModel } from '../../village/paperDoll';
import { DOLL_FOOT_Y } from '../../../../config/doll';
import { NPC_CELL, NPC_FOOT_Y, NPC_WAVE_MS, npcPose } from '../../../../services/village/npcPose';

const BG_W = 512;
const BG_H = 288;

interface Actor {
  id: MobId | BossId;
  boss: boolean;
  art: MobArt;
  /** Distância do lugar dele (o lugar muda se a tela mudar de tamanho no meio da luta). */
  off: number;
  act: MobAct;
  t0: number;
  fps: number;
  /** Quadro travado (parado no susto) ou null. */
  hold: boolean;
  flash: number;
  alpha: number;
}

interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; grav: number }
interface Floater { x: number; y: number; text: string; color: string; t: number; big: boolean }

/** Uma tira de efeito tocando (corte, impacto). */
interface Spark { strip: FxStrip; x: number; y: number; t0: number; ms: number; scale: number }
interface Ghost { col: number; x: number; y: number; life: number }

/** Momentos com som próprio. */
export type TunnelCue =
  | 'hit' | 'charge' | 'special' | 'hurt' | 'shield' | 'land' | 'stomp' | 'boom' | 'chest' | 'open' | 'coins' | 'crack' | 'fall' | 'rail' | 'cart' | 'brake' | 'sage' | 'learned';

const SAGE_SRC = '/assets/char/npc/sabio.png';
const COIN_SRC = '/assets/village/tunnel/fx/obj-moeda.png';
const GOLD = ['#ffd34a', '#fff6c8', '#ff9a3a'];
/** Altura dos pés dele em cima da carga do vagão. */
const RIDE = 66;

export interface StrikeShow { special: boolean; down: boolean; points: number; boss: boolean }

const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k));

export class TunnelScene {
  private ctx: CanvasRenderingContext2D;
  private world = document.createElement('canvas');
  private w: CanvasRenderingContext2D;
  private tint = document.createElement('canvas');
  private raf = 0;
  private alive = true;
  private now = 0;
  private last = 0;
  private freeze = 0;
  private W = 400;
  private H = 200;
  private S = 3;
  private imgs = new Map<string, HTMLImageElement>();
  private doll: DollModel | null = null;
  private act: DollActModel | null = null;
  private zone: TunnelPlace = ZONES[0]!;
  private scroll = 0;
  private walking = false;
  private walkT = 0;
  private hero = { x: 0, dx: 0, dy: 0, col: ACT_READY as number, mode: 'guard' as 'guard' | 'col' | 'walk', dir: 'east' as 'east' | 'north', alpha: 1 };
  private foe: Actor | null = null;
  private shake = 0;
  private bits: Bit[] = [];
  private floats: Floater[] = [];
  private sparks: Spark[] = [];
  private ghosts: Ghost[] = [];
  /** Moedas que saltam do baú e voam para o herói. */
  private coins: Array<{ t0: number; x: number; y: number; side: number }> = [];
  /** Escuro sobre o cenário: 0 a 1, e para onde ele vai. */
  private dim = 0;
  private dimTo = 0;
  private white = 0;
  /** Câmera lenta: 1 = normal. */
  private rate = 1;
  private aura = 0;
  private sage: { t0: number; k: number } | null = null;
  private chest: { y: number; col: number; alpha: number } | null = null;
  private hole = -1;
  /** O vagão de ouro que busca o herói: x do meio, e quanto ele pula no trilho. */
  private cart: { x: number; bump: number } | null = null;
  /** Trilhos no chão, da esquerda para a direita (0 a 1). */
  private rail = 0;
  /** O Sábio está falando agora? null = sem voz, gesticula sempre. */
  private talk: boolean | null = null;
  /** Cor do céu do acampamento, para completar a tela alta. */
  private sky = '#4a2c40';
  private shaft: { y: number } | null = null;
  private black = 0;
  private tweens = new Set<{ t0: number; ms: number; fn: (k: number) => void; done: () => void }>();

  constructor(private canvas: HTMLCanvasElement, private reduced: boolean, private onHit: (cue: TunnelCue) => void) {
    this.ctx = canvas.getContext('2d')!;
    this.w = this.world.getContext('2d')!;
    this.resize();
  }

  async load(look: DollLook = resolveLook(null)): Promise<void> {
    const srcs = [...Object.values(FX).map((x) => x.src), SAGE_SRC, COIN_SRC, ...Object.values(ZONE_ART).map((z) => z.src), ...(Object.keys(MOB_ART) as Array<MobId | BossId>).map(mobSrc)];
    const art = Promise.all(srcs.map(async (s) => void this.imgs.set(s, await loadImage(s))));
    const [doll, act] = await Promise.all([loadDoll(look), loadDollAct(look)]);
    await art;
    if (!this.alive) return;
    this.sky = this.topColor(ZONE_ART.camp.src);
    this.doll = doll;
    this.act = act;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.tweens.clear();
  }

  /** Escolhe o maior zoom inteiro em que cabem o herói e um chefe. */
  resize(): void {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    this.canvas.width = cw;
    this.canvas.height = ch;
    // no acampamento a tela em pé mostra mais céu e chão, para caber o herói ao lado do vagão
    this.S = this.zone.id === 'camp' ? Math.max(1, Math.min(Math.ceil(ch / BG_H), Math.floor(cw / 190))) : Math.max(1, Math.ceil(ch / BG_H), Math.min(Math.ceil(ch / 236), Math.floor(cw / 250)));
    this.W = Math.ceil(cw / this.S);
    this.H = Math.ceil(ch / this.S);
    this.world.width = this.W;
    this.world.height = this.H;
    if (this.zone.id === 'camp') this.scroll = BG_W - this.W;
  }

  private get heroX(): number {
    return Math.round(Math.max(46, this.W * 0.27));
  }
  private foeX(a: Actor): number {
    return a.off + Math.round(Math.min(this.W - a.art.w / 2 - 6, Math.max(this.heroX + 60 + a.art.w / 2, this.W * (a.boss && this.H < 180 && this.W > 300 ? 0.63 : 0.7))));
  }
  private footOf(z: TunnelPlace): number {
    return Math.min(this.H - 12, z.id === 'camp' ? Math.max(ZONE_ART.camp.foot, Math.round(this.H * 0.72)) : ZONE_ART[z.id].foot);
  }

  // ---------- tempo ----------

  private tween(ms: number, fn: (k: number) => void = () => undefined): Promise<void> {
    return new Promise((done) => {
      if (!this.alive) return;
      this.tweens.add({ t0: this.now, ms, fn, done });
    });
  }

  private wait(ms: number): Promise<void> {
    return this.tween(ms);
  }

  // ---------- o que a partida pede ----------

  /** O bicho entra pela direita enquanto o herói anda. */
  async enter(enemy: TunnelEnemy): Promise<void> {
    const art = MOB_ART[enemy.id];
    const foe: Actor = { id: enemy.id, boss: enemy.boss, art, off: 0, act: 'move', t0: this.now, fps: 9, hold: false, flash: 0, alpha: 1 };
    const from = this.W + art.w / 2 + 10 - this.foeX(foe);
    foe.off = from;
    this.foe = foe;
    const ms = this.reduced ? 250 : enemy.boss ? 1900 : 1150;
    this.walking = true;
    this.hero.mode = 'walk';
    let steps = 0;
    await this.tween(ms, (k) => {
      foe.off = from * (1 - (enemy.boss ? k : ease(k)));
      if (enemy.boss && !this.reduced && Math.floor(k * 4) > steps) {
        steps++;
        this.shake = 5;
        this.puff(this.foeX(foe), 8);
        this.onHit('stomp');
      }
    });
    foe.off = 0;
    this.walking = false;
    this.hero.mode = 'guard';
  }

  /** Resposta certa: salta, bate e volta. O golpe duplo tem movimento próprio. */
  async strike(s: StrikeShow): Promise<void> {
    const foe = this.foe;
    if (!foe) return;
    const at = this.foeX(foe);
    const reach = at - foe.art.w * 0.32 - 40 - this.heroX;
    const h = this.hero;
    const mid = this.footOf(this.zone) - (foe.art.fly ?? 0) - (foe.art.foot - foe.art.top) * 0.5;
    const label = Math.max(46, mid - (foe.art.foot - foe.art.top) * 0.5 - 8);
    const lift = -(foe.art.fly ?? 0) * 0.5;
    h.mode = 'col';
    if (s.special) await this.gather();
    if (s.special) {
      // salto alto com rastro, um instante parado no topo, e desce com tudo
      const peak = this.reduced ? 0 : Math.min(74, this.footOf(this.zone) - 84);
      h.col = ACT_RAISED;
      await this.tween(300, (k) => {
        h.dx = reach * 0.72 * ease(k);
        h.dy = -peak * Math.sin((k * Math.PI) / 2);
        this.ghost();
      });
      await this.wait(this.reduced ? 0 : 110);
      await this.tween(130, (k) => {
        h.dx = reach * (0.72 + 0.28 * k);
        h.dy = -peak * (1 - k * k) + lift * k;
        if (k > 0.45) h.col = ACT_HIT_COL;
        this.ghost();
      });
    } else {
      await this.tween(260, (k) => {
        h.dx = reach * ease(k);
        h.dy = -Math.sin(k * Math.PI) * (this.reduced ? 0 : 18) + lift * k;
        h.col = k < 0.4 ? ACT_STRIKE[0] : ACT_RAISED;
      });
    }
    h.col = ACT_HIT_COL;
    h.dy = 0;
    foe.flash = 1;
    foe.act = s.down && !s.special ? 'die' : 'hurt';
    foe.t0 = this.now;
    foe.fps = s.down && !s.special ? 8 : 10;
    foe.hold = true;
    if (s.special) {
      this.aura = 0;
      this.white = this.reduced ? 0 : 0.6;
      this.freeze = this.reduced ? 0 : 170;
      this.shake = 15;
      this.spark(FX.corte, at - foe.art.w * 0.2, mid, 360);
      this.spark(FX.impacto, at, mid, 480);
      this.burst(at, mid, 46, GOLD);
      this.floats.push({ x: at, y: label - 14, text: 'GOLPE DUPLO!', color: '#ffd34a', t: 0, big: true });
      this.onHit('special');
      await this.tween(190, (k) => (foe.off = Math.sin(k * Math.PI * 0.5) * (foe.boss ? 6 : 14)));
      // o segundo golpe, de baixo para cima
      await this.tween(150, (k) => (h.col = k < 0.5 ? ACT_STRIKE[0] : ACT_RAISED));
      h.col = ACT_HIT_COL;
      foe.flash = 1;
      foe.act = s.down ? 'die' : 'hurt';
      foe.t0 = this.now;
      foe.fps = s.down ? 8 : 10;
      this.freeze = this.reduced ? 0 : 90;
      this.shake = 10;
      this.spark(FX.impacto, at + 6, mid + 4, 380, 0.75);
      this.burst(at, mid, 26, GOLD);
      this.dimTo = 0;
      this.onHit('hit');
    } else {
      this.freeze = this.reduced ? 0 : 70;
      this.shake = 5;
      this.burst(at - foe.art.w * 0.25, mid, 18, ['#ffffff', '#ffe08a', '#c9a06a']);
      this.onHit('hit');
    }
    this.floats.push({ x: at, y: label, text: `+${s.points}`, color: s.special ? '#fff6c8' : '#ffffff', t: s.special ? -0.12 : 0, big: s.special });
    await this.tween(s.down ? 200 : 170, (k) => {
      h.col = k < 0.55 ? ACT_HIT_COL : 4;
      foe.off = Math.max(foe.off, Math.sin(k * Math.PI * 0.5) * (foe.boss ? 5 : 12));
    });
    const back = this.tween(240, (k) => {
      h.dx = reach * (1 - ease(k));
      h.dy = -Math.sin(k * Math.PI) * 8;
      h.col = k < 0.35 ? 5 : ACT_READY;
    });
    if (s.down) {
      if (s.boss) await this.bossFall(foe, at);
      else await this.wait(360);
      await this.tween(s.boss ? 180 : 260, (k) => (foe.alpha = 1 - k));
      this.foe = null;
    } else {
      const from = foe.off;
      await this.tween(260, (k) => (foe.off = (1 - ease(k)) * from));
      foe.act = 'move';
      foe.hold = false;
      foe.fps = 9;
    }
    await back;
    h.dx = 0;
    h.dy = 0;
    h.mode = 'guard';
  }

  /** Antes do golpe duplo: a cena escurece e a luz corre para a picareta. */
  private async gather(): Promise<void> {
    const h = this.hero;
    this.dimTo = 0.62;
    this.onHit('charge');
    h.col = ACT_STRIKE[0];
    const px = this.heroX + 8;
    const py = this.footOf(this.zone) - 62;
    await this.tween(this.reduced ? 160 : 480, (k) => {
      this.aura = k;
      h.col = k < 0.55 ? ACT_STRIKE[0] : ACT_RAISED;
      if (this.reduced || Math.random() < 0.25) return;
      const a = Math.random() * Math.PI * 2;
      const r = 46 + Math.random() * 26;
      this.bits.push({ x: px + Math.cos(a) * r, y: py + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.2, vy: -Math.sin(a) * r * 3.2, life: 0.3, size: 2, color: GOLD[Math.floor(Math.random() * 3)]!, grav: 0 });
    });
  }

  /** O chefe cai em câmera lenta, com estouros por todo o corpo. */
  private async bossFall(foe: Actor, at: number): Promise<void> {
    const foot = this.footOf(this.zone);
    const tall = foe.art.foot - foe.art.top;
    this.dimTo = 0.4;
    this.rate = this.reduced ? 1 : 0.5;
    for (let i = 0; i < 5 && this.alive; i++) {
      const x = at + (Math.random() - 0.5) * foe.art.w * 0.8;
      const y = foot - 12 - Math.random() * tall * 0.8;
      this.spark(FX.impacto, x, y, 420, 0.5 + Math.random() * 0.3);
      this.burst(x, y, 12, GOLD);
      foe.flash = 1;
      foe.off = (i % 2 ? -1 : 1) * 3;
      this.shake = 6;
      this.onHit('stomp');
      await this.wait(130);
    }
    this.rate = 1;
    this.white = this.reduced ? 0 : 0.8;
    this.shake = 18;
    this.freeze = this.reduced ? 0 : 160;
    this.spark(FX.impacto, at, foot - tall * 0.45, 620, 1.5);
    this.burst(at, foot - tall * 0.45, 60, ['#ffd34a', '#fff6c8', '#8fffd0']);
    this.onHit('boom');
    this.dimTo = 0;
    if (!this.reduced) {
      // chuva de ouro
      for (let i = 0; i < 46; i++) this.bits.push({ x: Math.random() * this.W, y: -10 - Math.random() * 120, vx: (Math.random() - 0.5) * 14, vy: 60 + Math.random() * 60, life: 2.6, size: Math.random() < 0.4 ? 3 : 2, color: GOLD[i % 3]!, grav: 40 });
    }
  }

  /** Resposta errada: o bicho avança e bate. */
  async hurt(shield: boolean): Promise<void> {
    const foe = this.foe;
    if (!foe) return;
    const h = this.hero;
    const reach = Math.max(10, this.foeX(foe) - this.heroX - foe.art.w * 0.5 - 14);
    foe.act = 'attack';
    foe.t0 = this.now;
    foe.fps = 13;
    foe.hold = true;
    await this.tween(300, (k) => (foe.off = -reach * ease(k)));
    this.shake = shield ? 4 : 8;
    const py = this.footOf(this.zone) - 34;
    this.burst(this.heroX + 16, py, 16, shield ? ['#a8e8ff', '#ffffff', '#5ab4e8'] : ['#ff6a5a', '#ffd34a', '#ffffff']);
    this.onHit(shield ? 'shield' : 'hurt');
    if (!shield) {
      h.mode = 'col';
      void this.tween(420, (k) => {
        h.col = ACT_HURT[Math.min(ACT_HURT.length - 1, Math.floor(k * ACT_HURT.length))]!;
        h.dx = -Math.sin(k * Math.PI) * 10;
        h.alpha = this.reduced || Math.floor(k * 8) % 2 ? 1 : 0.45;
      }).then(() => {
        h.alpha = 1;
        h.dx = 0;
        h.mode = 'guard';
      });
    }
    await this.tween(380, (k) => (foe.off = -reach * (1 - ease(k))));
    foe.off = 0;
    foe.act = 'move';
    foe.hold = false;
    foe.fps = 9;
    await this.wait(60);
  }

  /** O Sábio aparece no meio da luta: a cena escurece e o bicho espera. */
  async sageIn(): Promise<void> {
    this.dimTo = 0.66;
    this.puffAt(this.sageX, this.footOf(this.zone) - 20, 18, ['#cfc4ff', '#ffffff', '#8f7ae0']);
    this.talk = null;
    this.sage = { t0: this.now, k: 0 };
    this.onHit('sage');
    await this.tween(220, (k) => {
      if (this.sage) this.sage.k = k;
    });
  }

  /** A voz começou ou parou: ele só gesticula enquanto fala. */
  sageTalk(on: boolean | null): void {
    this.talk = on;
  }

  /** Aprendeu: o Sábio some, a luz volta e o herói ergue a picareta com a esmeralda. */
  async learned(): Promise<void> {
    const h = this.hero;
    if (this.sage) this.puffAt(this.sageX, this.footOf(this.zone) - 20, 18, ['#cfc4ff', '#ffffff', '#8f7ae0']);
    this.sage = null;
    this.dimTo = 0;
    h.mode = 'col';
    h.col = ACT_RAISED;
    this.burst(this.heroX + 6, this.footOf(this.zone) - 70, 20, ['#5fe08a', '#c8ffd8', '#2fae5a']);
    this.onHit('learned');
    await this.tween(420, (k) => (h.dy = this.reduced ? 0 : -Math.sin(k * Math.PI) * 10));
    h.dy = 0;
    h.mode = 'guard';
  }

  private get sageX(): number {
    return this.foe ? Math.max(this.heroX + 62, Math.round((this.heroX + this.foeX(this.foe) - this.foe.art.w * 0.35) / 2) + 8) : Math.round(this.W * 0.5);
  }

  /** Ao lado da cabeça do Sábio, em fração da tela. */
  sageHead(): { x: number; y: number } | null {
    return this.sage ? { x: (this.sageX + 30) / this.W, y: (this.footOf(this.zone) - 62) / this.H } : null;
  }

  /** Venceu o chefe: pula erguendo a picareta, e o baú cai do teto. */
  async victory(gold: number): Promise<void> {
    const h = this.hero;
    const foot = this.footOf(this.zone);
    h.mode = 'col';
    h.col = ACT_RAISED;
    for (let i = 0; i < 2; i++) {
      this.burst(this.heroX, foot - 72, 14, ['#ffd34a', '#fff6c8', '#8fffd0']);
      await this.tween(this.reduced ? 200 : 330, (k) => (h.dy = this.reduced ? 0 : -Math.sin(k * Math.PI) * 22));
    }
    h.dy = 0;
    const c = { y: -foot - 20, col: 0, alpha: 1 };
    this.chest = c;
    await this.tween(this.reduced ? 120 : 380, (k) => (c.y = (-foot - 20) * (1 - k * k)));
    this.shake = 9;
    this.puff(this.chestX, 16);
    this.onHit('chest');
    if (!this.reduced) await this.tween(200, (k) => (c.y = -Math.sin(k * Math.PI) * 9));
    c.y = 0;
    h.mode = 'guard';
    await this.wait(160);
    for (let i = 1; i < FX.bau.n; i++) {
      c.col = i;
      if (i === 3) {
        this.onHit('open');
        this.shake = 4;
        this.burst(this.chestX, foot - 46, 30, ['#ffd34a', '#fff6c8', '#7be8ff']);
        for (let g = 0; g < gold; g++) this.coins.push({ t0: this.now + g * 130, x: this.chestX, y: foot - 44, side: g % 2 ? 1 : -1 });
        if (gold > 0) {
          this.floats.push({ x: this.chestX, y: foot - 92, text: `+${gold} gold`, color: '#ffd34a', t: -0.35, big: true });
          this.onHit('coins');
        }
      }
      await this.wait(i === 1 ? 170 : 80);
    }
    // deixa as moedas chegarem antes de os prêmios saírem
    if (gold > 0) await this.wait(this.reduced ? 500 : 900);
    this.dimTo = 0.45;
  }

  private get chestX(): number {
    return Math.round(this.W * (this.W < 300 ? 0.66 : 0.6));
  }
  /** Boca do baú em fração da tela, para os prêmios saírem dela. */
  chestMouth(): { x: number; y: number } {
    return { x: this.chestX / this.W, y: (this.footOf(this.zone) - 44) / this.H };
  }

  /** Quebra o chão, cai pelo poço e pousa na zona de baixo. `onShaft` avisa quando o poço aparece. */
  async descend(next: TunnelZone, onShaft: () => void = () => undefined): Promise<void> {
    const h = this.hero;
    this.dimTo = 0;
    const foot = this.footOf(this.zone);
    if (this.chest) void this.tween(220, (k) => this.chest && (this.chest.alpha = 1 - k)).then(() => (this.chest = null));
    h.mode = 'col';
    if (!this.reduced) {
      for (let i = 0; i < 3; i++) {
        h.col = ACT_STRIKE[0];
        await this.wait(90);
        await this.tween(170, (k) => {
          h.col = ACT_RAISED;
          h.dy = -Math.sin(k * Math.PI) * 14;
        });
        h.dy = 0;
        h.col = ACT_HIT_COL;
        this.hole = i;
        this.shake = 7 + i * 4;
        this.burst(this.heroX + 14, foot, 14 + i * 12, ['#8a7a66', '#b8a890', '#5a4a3a', '#ffd34a']);
        this.onHit('crack');
        await this.wait(i === 2 ? 60 : 150);
      }
      h.col = ACT_RAISED;
      this.onHit('fall');
      await this.tween(330, (k) => (h.dy = 110 * k * k));
      await this.tween(140, (k) => (this.black = k));
    }
    // o poço
    this.hole = -1;
    this.chest = null;
    this.shaft = { y: 0 };
    this.zone = next;
    h.dy = 0;
    h.col = ACT_RAISED;
    onShaft();
    void this.tween(160, (k) => (this.black = 1 - k));
    await this.tween(this.reduced ? 900 : 1500, (k) => {
      this.shaft!.y = this.reduced ? 200 : k * 1150;
      h.dx = Math.round(this.W / 2) - this.heroX + (this.reduced ? 0 : Math.sin(k * 9) * 9);
      if (!this.reduced && Math.random() < 0.6) this.bits.push({ x: Math.random() * this.W, y: this.H + 4, vx: 0, vy: -420, life: 0.8, size: 1, color: '#e8dcc0', grav: 0 });
    });
    await this.tween(140, (k) => (this.black = k));
    this.shaft = null;
    this.bits = [];
    const land = this.footOf(next);
    h.dx = 0;
    h.dy = -land - 40;
    void this.tween(160, (k) => (this.black = 1 - k));
    await this.tween(this.reduced ? 80 : 260, (k) => (h.dy = (-land - 40) * (1 - k * k)));
    h.dy = 0;
    h.col = ACT_KNEEL;
    this.shake = 12;
    this.puff(this.heroX, 26);
    this.onHit('land');
    await this.wait(this.reduced ? 120 : 420);
    h.mode = 'guard';
    await this.wait(120);
  }

  /** Fim da descida: os trilhos chegam, o bicho foge, e ele salta para cima do vagão de ouro que passa. */
  async rescue(tired: boolean): Promise<void> {
    const h = this.hero;
    const foot = this.footOf(this.zone);
    this.sage = null;
    this.chest = null;
    this.dimTo = 0;
    h.mode = 'col';
    h.col = tired ? ACT_KNEEL : ACT_READY;
    if (tired) this.puff(this.heroX, 10);
    await this.wait(tired ? 620 : 120);
    this.onHit('rail');
    const foe = this.foe;
    if (foe) {
      const from = foe.off;
      const away = this.W + foe.art.w - this.foeX(foe) + from;
      foe.act = 'hurt';
      foe.t0 = this.now;
      foe.hold = true;
      void this.tween(700, (k) => (foe.off = from + (away - from) * k * k)).then(() => (this.foe = null));
    }
    await this.tween(this.reduced ? 120 : 460, (k) => (this.rail = k));
    h.col = ACT_READY;
    const c = { x: -70, bump: 0 };
    this.cart = c;
    this.onHit('cart');
    const from = c.x;
    await this.tween(this.reduced ? 300 : 620, (k) => {
      c.x = from + (this.heroX - from) * k;
      this.wheels(c.x, foot);
      const j = clamp01((k - 0.3) / 0.7);
      if (j <= 0) return;
      h.col = ACT_RAISED;
      h.dy = -RIDE * j - Math.sin(j * Math.PI) * 34;
    });
    this.onHit('stomp');
    this.onHit('coins');
    this.shake = 5;
    this.burst(this.heroX, foot - RIDE, 22, GOLD);
    h.col = ACT_READY;
    const out = this.W + 90 - this.heroX;
    await this.tween(this.reduced ? 400 : 1150, (k) => {
      const k2 = k * (0.45 + 0.55 * k);
      c.x = this.heroX + out * k2;
      c.bump = this.reduced ? 0 : Math.round(Math.abs(Math.sin(c.x / 9)) * 2);
      h.dx = c.x - this.heroX;
      h.dy = -RIDE - c.bump;
      this.wheels(c.x, foot);
      this.black = clamp01((k - 0.78) / 0.2);
    });
    this.black = 1;
  }

  /** O acampamento na boca do túnel. Voltando, ele chega em cima do vagão e salta para o chão. */
  async camp(arrive: boolean): Promise<void> {
    this.reset(CAMP);
    const h = this.hero;
    if (!arrive) {
      this.black = 1;
      await this.tween(300, (k) => (this.black = 1 - k));
      return;
    }
    this.black = 1;
    this.rail = 1;
    h.alpha = 0;
    // espera a tela ganhar o tamanho novo (a terra das perguntas some)
    await this.wait(120);
    h.alpha = 1;
    h.mode = 'col';
    h.col = ACT_READY;
    const stop = this.cartStop;
    const c = { x: -80, bump: 0 };
    this.cart = c;
    this.onHit('cart');
    await this.tween(this.reduced ? 300 : 1250, (k) => {
      const e = 1 - (1 - k) ** 2;
      const foot = this.footOf(this.zone);
      c.x = -80 + (stop + 80) * e;
      c.bump = this.reduced || k > 0.9 ? 0 : Math.round(Math.abs(Math.sin(c.x / 9)) * 2);
      h.dx = c.x - this.heroX;
      h.dy = -RIDE - c.bump;
      this.black = 1 - clamp01(k * 3.5);
      if (k < 0.94) this.wheels(c.x, foot);
    });
    const foot = this.footOf(this.zone);
    this.onHit('brake');
    this.shake = 5;
    this.burst(stop, foot - 70, 16, GOLD);
    await this.wait(160);
    const x0 = h.dx;
    const to = stop + 76 - this.heroX;
    h.col = ACT_RAISED;
    await this.tween(this.reduced ? 120 : 420, (k) => {
      h.dx = x0 + (to - x0) * k;
      h.dy = -RIDE * (1 - k * k) - Math.sin(k * Math.PI) * 20;
    });
    h.dy = 0;
    h.col = ACT_KNEEL;
    this.puff(this.heroX + to, 12);
    this.onHit('land');
    await this.wait(this.reduced ? 60 : 180);
    h.mode = 'guard';
  }

  /** Anda até a porta da mina, dá as costas e some no escuro. */
  async goIn(): Promise<void> {
    const h = this.hero;
    const door = CAMP_DOOR - this.scroll;
    const from = h.dx;
    const to = door - this.heroX;
    h.mode = 'walk';
    h.dir = 'east';
    const tick = { last: this.now };
    const steps = (): void => {
      this.walkT += this.now - tick.last;
      tick.last = this.now;
    };
    await this.tween(this.reduced ? 200 : Math.max(300, Math.abs(to - from) * 6.5), (k) => {
      steps();
      h.dx = from + (to - from) * k;
    });
    h.dir = 'north';
    await this.tween(this.reduced ? 120 : 620, (k) => {
      steps();
      h.dy = -9 * k;
      h.alpha = 1 - clamp01((k - 0.45) / 0.5);
      this.black = clamp01((k - 0.7) / 0.3);
    });
    this.black = 1;
  }

  /** Começa a luta: a zona aparece saindo do escuro. */
  begin(zone: TunnelZone): void {
    this.reset(zone);
    this.black = 1;
    void this.tween(320, (k) => (this.black = 1 - k));
  }

  /** Fica comemorando no acampamento (recorde novo). */
  async cheer(): Promise<void> {
    const h = this.hero;
    if (h.mode !== 'guard' || this.zone.id !== 'camp') return;
    h.mode = 'col';
    h.col = ACT_RAISED;
    for (let i = 0; i < 3 && this.alive; i++) {
      this.burst(this.heroX + h.dx, this.footOf(this.zone) - 72, 12, ['#ffd34a', '#fff6c8', '#8fffd0']);
      await this.tween(this.reduced ? 160 : 320, (k) => (h.dy = this.reduced ? 0 : -Math.sin(k * Math.PI) * 18));
    }
    h.dy = 0;
    h.mode = 'guard';
  }

  private get cartStop(): number {
    return Math.round(Math.max(62, this.W * 0.18));
  }
  /** Topo da carga em fração da tela, para os prêmios saírem dela. */
  cartTop(): { x: number; y: number } {
    return { x: this.cartStop / this.W, y: (this.footOf(this.zone) - 70) / this.H };
  }

  /** Faíscas e poeira nas rodas. */
  private wheels(x: number, foot: number): void {
    if (this.reduced || Math.random() > 0.6) return;
    const at = x + (Math.random() < 0.5 ? -27 : 25);
    this.bits.push({ x: at, y: foot - 1, vx: -50 - Math.random() * 60, vy: -20 - Math.random() * 40, life: 0.35, size: 1, color: Math.random() < 0.6 ? '#ffd34a' : '#c9b08a', grav: 180 });
  }

  /** Cor média da primeira linha do desenho. */
  private topColor(src: string): string {
    const im = this.imgs.get(src);
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const g = c.getContext('2d');
    if (!im || !g) return this.sky;
    g.drawImage(im, 0, 0, im.width, 2, 0, 0, 1, 1);
    const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
    return `rgb(${r},${gg},${b})`;
  }

  reset(zone: TunnelPlace): void {
    this.zone = zone;
    this.foe = null;
    this.sage = null;
    this.chest = null;
    this.cart = null;
    this.rail = 0;
    this.talk = null;
    this.shaft = null;
    this.hole = -1;
    this.dim = 0;
    this.dimTo = 0;
    this.black = 0;
    this.rate = 1;
    this.aura = 0;
    this.walking = false;
    this.hero = { x: 0, dx: 0, dy: 0, col: ACT_READY, mode: 'guard', dir: 'east', alpha: 1 };
    this.resize();
  }

  /** Onde fica a cabeça do bicho, em fração da tela (para a barra de vida). */
  foeHead(): { x: number; y: number } | null {
    if (!this.foe) return null;
    const a = this.foe.art;
    return { x: this.foeX(this.foe) / this.W, y: (this.footOf(this.zone) - (a.fly ?? 0) - (a.foot - a.top)) / this.H };
  }

  // ---------- partículas ----------

  private burst(x: number, y: number, n: number, colors: string[]): void {
    if (this.reduced) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 110;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.5 + Math.random() * 0.4, size: Math.random() < 0.3 ? 3 : 2, color: colors[Math.floor(Math.random() * colors.length)]!, grav: 260 });
    }
  }

  private puffAt(x: number, y: number, n: number, colors: string[]): void {
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 44, vx: (Math.random() - 0.5) * 60, vy: -10 - Math.random() * 40, life: 0.5 + Math.random() * 0.3, size: Math.random() < 0.5 ? 3 : 2, color: colors[i % colors.length]!, grav: 0 });
  }

  private spark(strip: FxStrip, x: number, y: number, ms: number, scale = 1): void {
    this.sparks.push({ strip, x, y, t0: this.now, ms, scale });
  }

  /** Rastro dourado do salto. */
  private ghost(): void {
    if (this.reduced) return;
    const last = this.ghosts[this.ghosts.length - 1];
    const x = this.heroX + this.hero.dx;
    const y = this.footOf(this.zone) + this.hero.dy;
    if (last && Math.hypot(last.x - x, last.y - y) < 11) return;
    this.ghosts.push({ col: this.hero.col, x, y, life: 1 });
  }

  private puff(x: number, n: number): void {
    const y = this.footOf(this.zone);
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * 45, life: 0.5, size: 2, color: '#b8a890', grav: 90 });
  }

  // ---------- desenho ----------

  private loop = (t: number): void => {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.loop);
    let dt = Math.min(100, t - this.last);
    this.last = t;
    // o clarão some no tempo real: a congelada não pode segurar a tela branca
    this.white = Math.max(0, this.white - dt * 0.006);
    if (this.freeze > 0) {
      this.freeze -= dt;
      dt = 0;
    }
    dt *= this.rate;
    this.now += dt;
    this.dim += (this.dimTo - this.dim) * Math.min(1, dt * 0.009);
    for (const tw of [...this.tweens]) {
      const k = clamp01((this.now - tw.t0) / tw.ms);
      tw.fn(k);
      if (k >= 1) {
        this.tweens.delete(tw);
        tw.done();
      }
    }
    if (this.walking) {
      this.scroll += dt * 0.075;
      this.walkT += dt;
    }
    this.draw(dt / 1000);
  };

  private backdrop(z: TunnelPlace, oy: number): void {
    const im = this.imgs.get(ZONE_ART[z.id].src);
    const g = this.w;
    const top = Math.round(this.footOf(z) - ZONE_ART[z.id].foot + oy);
    if (!im) return;
    const s = Math.round(this.scroll);
    if (z.id === 'camp') {
      g.fillStyle = this.sky;
      g.fillRect(0, 0, this.W, Math.max(0, top));
      // o muro de pedra continua para baixo na tela em pé
      for (let y = top + BG_H; y < this.H; y += 34) g.drawImage(im, 0, 252, BG_W, 34, -s, y, BG_W, 34);
    }
    // o desenho se repete espelhado: as bordas sempre encostam iguais
    for (let k = Math.floor(s / BG_W); k * BG_W < s + this.W; k++) {
      const x = k * BG_W - s;
      if (k % 2 === 0) g.drawImage(im, x, top);
      else {
        g.save();
        g.translate(x + BG_W, top);
        g.scale(-1, 1);
        g.drawImage(im, 0, 0);
        g.restore();
      }
    }
    const art = ZONE_ART[z.id];
    const flick = this.reduced ? 0.05 : 0.05 + 0.025 * Math.sin(this.now / 130) * Math.sin(this.now / 310);
    g.fillStyle = `rgba(${art.glow},${flick})`;
    g.fillRect(0, top, this.W, BG_H);
    // escurece o fundo: herói e bicho ficam na frente
    const v = g.createLinearGradient(0, top, 0, top + art.foot);
    v.addColorStop(0, z.id === 'camp' ? 'rgba(8,6,10,.4)' : 'rgba(8,6,10,.55)');
    v.addColorStop(0.5, 'rgba(8,6,10,.22)');
    v.addColorStop(1, 'rgba(8,6,10,.05)');
    g.fillStyle = v;
    g.fillRect(0, top, this.W, art.foot);
    if (z.id === 'camp') this.drawFire(CAMP_FIRE[0] - s, top + CAMP_FIRE[1]);
  }

  /** A fogueira clareia em volta e solta fagulhas. */
  private drawFire(x: number, y: number): void {
    const g = this.w;
    const r = 46 + (this.reduced ? 0 : Math.sin(this.now / 90) * 3 + Math.sin(this.now / 37) * 2);
    if (x < -r || x > this.W + r) return;
    const l = g.createRadialGradient(x, y, 3, x, y, r);
    l.addColorStop(0, 'rgba(255,170,70,.42)');
    l.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = l;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    if (!this.reduced && Math.random() < 0.1) this.bits.push({ x: x + (Math.random() - 0.5) * 10, y: y - 8, vx: (Math.random() - 0.5) * 12, vy: -24 - Math.random() * 20, life: 1.1, size: 1, color: Math.random() < 0.5 ? '#ffd34a' : '#ff9a3a', grav: -6 });
  }

  private shadow(x: number, y: number, r: number): void {
    const g = this.w;
    g.fillStyle = 'rgba(0,0,0,.38)';
    for (let i = -2; i <= 2; i++) {
      const half = Math.round(r * Math.sqrt(1 - (i / 2.6) ** 2));
      g.fillRect(Math.round(x) - half, Math.round(y) + i, half * 2, 1);
    }
  }

  private drawFoe(foe: Actor, foot: number): void {
    const im = this.imgs.get(mobSrc(foe.id));
    if (!im) return;
    const g = this.w;
    const { art } = foe;
    const n = art.frames[MOB_ROW[foe.act]]!;
    const f = Math.floor(((this.now - foe.t0) / 1000) * foe.fps);
    const col = foe.hold ? Math.min(n - 1, f) : this.reduced ? 0 : f % n;
    let y = foot;
    if (art.fly) y -= foe.act === 'die' ? Math.max(0, art.fly - (this.now - foe.t0) * 0.09) : art.fly + (this.reduced ? 0 : Math.round(Math.sin(this.now / 260) * 3));
    const x = this.foeX(foe);
    this.shadow(x, foot, art.w * 0.42);
    g.globalAlpha = foe.alpha;
    const dx = Math.round(x) - art.cx;
    const dy = Math.round(y) - art.foot;
    g.drawImage(im, col * art.cell, MOB_ROW[foe.act] * art.cell, art.cell, art.cell, dx, dy, art.cell, art.cell);
    if (foe.flash > 0) {
      // clarão branco só em cima do bicho
      this.tint.width = art.cell;
      this.tint.height = art.cell;
      const c = this.tint.getContext('2d')!;
      c.drawImage(im, col * art.cell, MOB_ROW[foe.act] * art.cell, art.cell, art.cell, 0, 0, art.cell, art.cell);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#fff';
      c.fillRect(0, 0, art.cell, art.cell);
      g.globalAlpha = foe.flash * 0.85 * foe.alpha;
      g.drawImage(this.tint, dx, dy);
    }
    g.globalAlpha = 1;
  }

  private drawHero(foot: number): void {
    const h = this.hero;
    const g = this.w;
    const x = this.heroX + h.dx;
    const y = foot + h.dy;
    if (!this.shaft && h.alpha > 0.5 && h.dy < 40 && !(this.cart && h.dy < -30)) this.shadow(x, foot, 17);
    if (this.act && this.ghosts.length) {
      g.globalCompositeOperation = 'lighter';
      for (const gh of this.ghosts) {
        g.globalAlpha = gh.life * 0.5;
        drawDollAct(g, this.act, gh.col, gh.x, gh.y);
        gh.life -= 0.06;
      }
      g.globalCompositeOperation = 'source-over';
      this.ghosts = this.ghosts.filter((gh) => gh.life > 0);
    }
    if (this.aura > 0) this.drawAura(x, y);
    g.save();
    if (this.hole >= 0 && h.dy > 0) {
      // some dentro do buraco
      g.beginPath();
      g.rect(0, 0, this.W, foot + 4);
      g.clip();
    }
    g.globalAlpha = h.alpha;
    if (h.mode === 'walk' && this.doll) drawDoll(g, this.doll, h.dir, walkDollCol(this.walkT / 85), Math.round(x), Math.round(y), 1, DOLL_FOOT_Y);
    else if (this.act) {
      const col = h.mode === 'guard' ? (!this.reduced && Math.floor(this.now / 520) % 2 ? ACT_BREATH : ACT_READY) : h.col;
      drawDollAct(g, this.act, col, x, y);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  /** Um quadro de uma tira, com a âncora em (x, y). */
  private drawStrip(strip: FxStrip, col: number, x: number, y: number, scale = 1): void {
    const im = this.imgs.get(strip.src);
    if (!im) return;
    const w = Math.round(strip.w * scale);
    const hh = Math.round(strip.h * scale);
    this.w.drawImage(im, Math.min(strip.n - 1, col) * strip.w, 0, strip.w, strip.h, Math.round(x - strip.ax * scale), Math.round(y - strip.ay * scale), w, hh);
  }

  private drawSparks(): void {
    for (const s of this.sparks) this.drawStrip(s.strip, Math.floor(((this.now - s.t0) / s.ms) * s.strip.n), s.x, s.y, s.scale);
    this.sparks = this.sparks.filter((s) => this.now - s.t0 < s.ms);
  }

  private drawCoins(foot: number): void {
    const im = this.imgs.get(COIN_SRC);
    if (!im || !this.coins.length) return;
    for (const c of this.coins) {
      const k = clamp01((this.now - c.t0) / 900);
      if (k <= 0) continue;
      const x = c.x + (this.heroX - c.x) * ease(k) + c.side * Math.sin(k * Math.PI) * 14;
      const y = c.y + (foot - 40 - c.y) * k - Math.sin(k * Math.PI) * 70;
      this.w.drawImage(im, Math.round(x) - 10, Math.round(y) - 10, 20, 20);
    }
    this.coins = this.coins.filter((c) => this.now - c.t0 < 900);
  }

  private drawChest(c: { y: number; col: number; alpha: number }, foot: number): void {
    if (c.y > -60) this.shadow(this.chestX, foot, 30);
    this.w.globalAlpha = c.alpha;
    this.drawStrip(FX.bau, c.col, this.chestX, foot + 2 + c.y);
    this.w.globalAlpha = 1;
  }

  private drawSage(s: { t0: number; k: number }, foot: number): void {
    const im = this.imgs.get(SAGE_SRC);
    if (!im) return;
    const t = this.now - s.t0;
    // fala com a mão erguida, descansa um pouco e volta a explicar
    const pose = npcPose({ npc: 'sabio', now: t, dx: 0, dy: 0, walking: false, sitting: false, sinceTouch: this.talk === false ? Infinity : t % (NPC_WAVE_MS + (this.talk ? 120 : 900)), reduced: this.reduced, seed: 0 });
    const g = this.w;
    const x = this.sageX;
    const r = 46 + (this.reduced ? 0 : Math.sin(this.now / 240) * 2);
    const light = g.createRadialGradient(x, foot - 40, 4, x, foot - 40, r);
    light.addColorStop(0, 'rgba(190,170,255,.42)');
    light.addColorStop(1, 'rgba(190,170,255,0)');
    g.fillStyle = light;
    g.fillRect(x - r, foot - 40 - r, r * 2, r * 2);
    this.shadow(x, foot, 15);
    g.globalAlpha = s.k;
    g.drawImage(im, pose.col * NPC_CELL, pose.row * NPC_CELL, NPC_CELL, NPC_CELL, x - NPC_CELL / 2, foot - NPC_FOOT_Y, NPC_CELL, NPC_CELL);
    g.globalAlpha = 1;
  }

  private drawAura(x: number, y: number): void {
    const g = this.w;
    const r = 30 + this.aura * 18 + (this.reduced ? 0 : Math.sin(this.now / 45) * 3);
    const a = g.createRadialGradient(x, y - 36, 4, x, y - 36, r);
    a.addColorStop(0, `rgba(255,225,110,${0.6 * this.aura})`);
    a.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = a;
    g.fillRect(x - r, y - 36 - r, r * 2, r * 2);
  }

  private drawShaft(y: number): void {
    const im = this.imgs.get(FX.poco.src);
    const g = this.w;
    g.fillStyle = '#0b0908';
    g.fillRect(0, 0, this.W, this.H);
    if (!im) return;
    const { w, h } = FX.poco;
    const x0 = Math.round((this.W - w) / 2);
    const s = Math.round(y);
    for (let k = Math.floor(s / h); k * h < s + this.H; k++) {
      for (let c = -Math.ceil(Math.max(0, x0) / w); c * w + x0 < this.W; c++) {
        g.save();
        g.translate(c * w + x0 + (c % 2 ? w : 0), k * h - s + (k % 2 ? h : 0));
        g.scale(c % 2 ? -1 : 1, k % 2 ? -1 : 1);
        g.drawImage(im, 0, 0);
        g.restore();
      }
    }
    const v = g.createRadialGradient(this.W / 2, this.H / 2, 40, this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.62);
    v.addColorStop(0, 'rgba(8,6,10,.1)');
    v.addColorStop(1, 'rgba(8,6,10,.82)');
    g.fillStyle = v;
    g.fillRect(0, 0, this.W, this.H);
  }

  private drawRail(foot: number): void {
    const im = this.imgs.get(FX.trilho.src);
    if (!im) return;
    const { w, h } = FX.trilho;
    const n = Math.ceil((this.W / w) * this.rail);
    for (let i = 0; i < n; i++) this.w.drawImage(im, i * w, foot - 2, w, h);
  }

  /** A carga fica na frente dos pés dele: ele está em pé no ouro. */
  private drawCart(c: { x: number; bump: number }, foot: number): void {
    this.shadow(c.x, foot + 1, 52);
    this.drawStrip(FX.vagao, 0, c.x, foot - 1 - c.bump);
  }

  private draw(dt: number): void {
    const g = this.w;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0b0908';
    g.fillRect(0, 0, this.W, this.H);
    this.backdrop(this.zone, 0);

    const foot = this.footOf(this.zone);
    if (this.hole >= 0) this.drawStrip(FX.racha, this.hole, this.heroX + 10, foot + 10);
    if (this.chest) this.drawChest(this.chest, foot);
    // a luz cai no cenário; quem importa continua aceso
    if (this.sage && this.foe) this.drawFoe(this.foe, foot);
    if (this.dim > 0.01) {
      g.fillStyle = `rgba(9,7,14,${this.dim})`;
      g.fillRect(0, 0, this.W, this.H);
    }
    if (this.chest && this.dim > 0.01) this.drawChest(this.chest, foot);
    if (this.foe && !this.sage) this.drawFoe(this.foe, foot);
    if (this.sage) this.drawSage(this.sage, foot);
    if (this.shaft) this.drawShaft(this.shaft.y);
    if (this.rail > 0) this.drawRail(foot);
    this.drawHero(this.shaft ? Math.round(this.H * 0.62) : foot);
    if (this.cart) this.drawCart(this.cart, foot);
    if (this.foe) this.foe.flash = Math.max(0, this.foe.flash - dt * 7);
    this.drawSparks();
    this.drawCoins(foot);

    if (!this.reduced && Math.random() < 0.12) {
      const art = ZONE_ART[this.zone.id];
      this.bits.push({ x: Math.random() * this.W, y: foot - 10 - Math.random() * 90, vx: (Math.random() - 0.5) * 8, vy: -6 - Math.random() * 8, life: 2.4, size: 1, color: art.dust, grav: 0 });
    }
    for (const b of this.bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += b.grav * dt;
      b.life -= dt;
      g.globalAlpha = clamp01(b.life * 2);
      g.fillStyle = b.color;
      g.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }
    g.globalAlpha = 1;
    this.bits = this.bits.filter((b) => b.life > 0);
    if (this.white > 0.02) {
      g.fillStyle = `rgba(255,250,225,${this.white})`;
      g.fillRect(0, 0, this.W, this.H);
    }
    if (this.black > 0) {
      g.fillStyle = `rgba(0,0,0,${this.black})`;
      g.fillRect(0, 0, this.W, this.H);
    }

    // da tela pequena para a de verdade
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    let ox = 0;
    let oy = 0;
    if (this.shake > 0.3 && !this.reduced) {
      ox = Math.round((Math.random() - 0.5) * this.shake) * this.S;
      oy = Math.round((Math.random() - 0.5) * this.shake) * this.S;
      this.shake *= 0.86;
    }
    c.fillStyle = '#0b0908';
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.drawImage(this.world, ox, oy, this.W * this.S, this.H * this.S);

    c.textAlign = 'center';
    for (const f of this.floats) {
      f.t += dt;
      const size = Math.round((f.big ? 17 : 13) * this.S);
      c.font = `700 ${size}px Fredoka, 'Segoe UI', sans-serif`;
      c.globalAlpha = clamp01(2.4 - f.t * 2.4);
      c.lineWidth = Math.max(3, size * 0.22);
      c.strokeStyle = '#2a1608';
      c.lineJoin = 'round';
      const X = f.x * this.S;
      const Y = (f.y - f.t * 26) * this.S;
      c.strokeText(f.text, X, Y);
      c.fillStyle = f.color;
      c.fillText(f.text, X, Y);
    }
    c.globalAlpha = 1;
    this.floats = this.floats.filter((f) => f.t < 1);
  }
}
