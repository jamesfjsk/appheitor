// ========================================
// Palco do Achado: o que toda cena tem. Relógio próprio, câmera que cobre a tela, o herói (o boneco da
// criança, com os gestos desenhados), o Sábio e as partículas. A escavação e o museu ficam em findScene.ts,
// o saguão em hallScene.ts.
// ========================================

import { ACHADO_ART, type Layout } from '../../../config/achadoArt';
import { DOLL_FOOT_Y, DOLL_W, type DollLook } from '../../../config/doll';
import { DUO_ORIGIN } from '../../../config/dollDuo';
import { NPC_CELL, NPC_FOOT_Y, npcPose } from '../../../services/village/npcPose';
import { ACT_BREATH, ACT_HIT_COL, ACT_RAISED, ACT_READY, ACT_STRIKE, loadDollAct, type DollActModel } from '../village/dollAct';
import { drawDollDuo, loadDollDuo, type DollDuoModel } from '../village/dollDuo';
import { drawDoll, idleDollCol, loadDoll, loadImage, walkDollCol, type DollModel } from '../village/paperDoll';

export type StageCue = 'passo' | 'bate' | 'racha' | 'cai' | 'pincel' | 'foco' | 'trava' | 'pousa' | 'brilho' | 'desce' | 'sopro' | 'chama' | 'tinta' | 'pedra' | 'registro' | 'joga' | 'corda' | 'tampa' | 'abre' | 'raio' | 'portao';

export interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; grav: number }

const SAGE = '/assets/char/npc/sabio.png';
/** Sobe e desce o pincel: coluna do gesto, ponta da mão nela (px do quadro de 128) e desenho do pincel. */
export const STROKE: Array<[col: number, hx: number, hy: number, brush: number]> = [[17, 86, 64, 2], [14, 87, 69, 1], [11, 94, 73, 0], [14, 87, 69, 1]];

export const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export abstract class Stage {
  protected ctx: CanvasRenderingContext2D;
  private raf = 0;
  protected alive = true;
  protected now = 0;
  private last = 0;
  protected freeze = 0;
  protected imgs = new Map<string, HTMLImageElement>();
  private doll: DollModel | null = null;
  private act: DollActModel | null = null;
  private duo: DollDuoModel | null = null;
  protected L!: Layout;
  /** Escala do desenho na tela (px do aparelho por px do desenho) e o canto que aparece. */
  protected k = 1;
  protected cx = 0;
  protected cy = 0;
  protected texel = 3;
  protected hero = { x: 0, near: 0, mode: 'stand' as 'stand' | 'walk' | 'act' | 'duo', col: 0, left: false, face: 'north' as 'north' | 'south' | 'east', step: 0, brush: -1 };
  private sageTalking: boolean | null = null;
  private sageAt = 0;
  protected shake = 0;
  /** Lugar dele preso a algo do cenário: gira a tela e ele continua ao lado. */
  private post: (() => number) | null = null;
  private sageWow = -Infinity;
  protected bits: Bit[] = [];
  private tweens = new Set<{ t0: number; ms: number; fn: (k: number) => void; done: () => void }>();

  constructor(protected canvas: HTMLCanvasElement, protected reduced: boolean, protected cue: (c: StageCue) => void) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** O cenário desta hora, deitado ou em pé. */
  protected abstract layout(tall: boolean): Layout;
  /** O que anda com o relógio, além do palco. `s` em segundos. */
  protected abstract tick(s: number): void;
  protected abstract draw(): void;

  /** `extra`: enfeite que pode faltar sem derrubar a cena. */
  protected async loadStage(look: DollLook, srcs: string[], extra: string[] = []): Promise<void> {
    await Promise.all([
      ...[SAGE, ...srcs].map(async (s) => void this.imgs.set(s, await loadImage(s))),
      ...extra.map(async (s) => { try { this.imgs.set(s, await loadImage(s)); } catch { /* fica sem ele */ } }),
      loadDoll(look).then((m) => { this.doll = m; }),
      loadDollAct(look).then((m) => { this.act = m; }),
      loadDollDuo(look).then((m) => { this.duo = m; }),
    ]);
  }

  protected start(): void {
    if (!this.alive) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.tweens.clear();
  }

  resize(): void {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const was = this.L ? this.frac(this.hero.x) : -0.12;
    const cw = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== cw) this.canvas.width = cw;
    if (this.canvas.height !== ch) this.canvas.height = ch;
    this.L = this.layout(ch > cw * 1.05);
    this.k = Math.max(cw / this.L.w, ch / this.L.h);
    this.cx = (this.L.w - cw / this.k) * (this.L.pan ?? 0.5);
    this.cy = (this.L.h - ch / this.k) * this.L.aim;
    // o boneco é sempre ampliado por um número inteiro de pixels do aparelho
    this.texel = Math.max(1, Math.round(this.L.doll * this.k));
    this.hero.x = this.at(this.post && this.hero.mode !== 'walk' ? this.post() : was);
  }

  /** Fração da largura visível → x do desenho. */
  protected at(f: number): number { return this.cx + (this.canvas.width / this.k) * f; }
  protected frac(x: number): number { return (x - this.cx) / (this.canvas.width / this.k); }
  private get bottom(): number { return this.cy + this.canvas.height / this.k; }
  protected footY(near: number): number { return Math.min(this.L.foot + (this.L.near - this.L.foot) * near, this.bottom - 12 / this.k); }

  /** Um retângulo do desenho, na tela, em px de CSS. */
  toScreen(r: { x: number; y: number; w: number; h: number }): { x: number; y: number; w: number; h: number } {
    const d = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    return { x: ((r.x - this.cx) * this.k) / d, y: ((r.y - this.cy) * this.k) / d, w: (r.w * this.k) / d, h: (r.h * this.k) / d };
  }

  // ---------- tempo ----------

  protected tween(ms: number, fn: (k: number) => void = () => undefined): Promise<void> {
    return new Promise((done) => {
      if (this.alive) this.tweens.add({ t0: this.now, ms: Math.max(1, ms), fn, done });
    });
  }

  wait(ms: number): Promise<void> { return this.tween(ms); }

  private loop = (t: number): void => {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(50, Math.max(0, t - this.last));
    this.last = t;
    if (this.freeze > 0) {
      this.freeze -= dt;
      this.draw();
      return;
    }
    this.now += dt;
    for (const w of [...this.tweens]) {
      const k = Math.min(1, (this.now - w.t0) / w.ms);
      w.fn(k);
      if (k >= 1) {
        this.tweens.delete(w);
        w.done();
      }
    }
    const s = dt / 1000;
    for (const b of this.bits) {
      b.vy += b.grav * s;
      b.x += b.vx * s;
      b.y += b.vy * s;
      b.life -= s;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    this.shake = Math.max(0, this.shake - s * 26);
    this.tick(s);
    this.draw();
  };

  // ---------- gente ----------

  /** null = calado. */
  talk(on: boolean | null): void {
    if (on && !this.sageTalking) this.sageAt = this.now;
    this.sageTalking = on;
  }

  /** `f`: fração da tela, ou uma função quando o alvo é um objeto do cenário. */
  async walk(f: number | (() => number), near = 0, face: 'north' | 'south' | 'east' = 'north'): Promise<void> {
    const h = this.hero;
    const goal = typeof f === 'function' ? f : (): number => f;
    this.post = typeof f === 'function' ? f : null;
    const start = this.frac(h.x);
    const from = h.x;
    const to = this.at(goal());
    const near0 = h.near;
    const dist = Math.abs(to - from);
    if (this.reduced || dist < 8) {
      Object.assign(h, { x: to, near, face, mode: 'stand' });
      return;
    }
    h.mode = 'walk';
    h.left = to < from;
    const ms = (dist / (this.L.doll * 95)) * 1000;
    let seen = 0;
    await this.tween(ms, (k) => {
      // em fração: a tela pode girar no meio do caminho
      h.x = this.at(start + (goal() - start) * k);
      h.near = near0 + (near - near0) * k;
      h.step = (k * ms) / 85;
      const n = Math.floor(h.step / 4);
      if (n !== seen) {
        seen = n;
        this.cue('passo');
      }
    });
    h.mode = 'stand';
    h.left = false;
    h.face = face;
  }

  /** O Sábio se espanta: ergue o braço uma vez, sem falar. */
  protected wow(): void { this.sageWow = this.now; }

  /** Vitória: ergue a picareta. */
  async cheer(): Promise<void> {
    const h = this.hero;
    h.mode = 'act';
    h.col = ACT_STRIKE[0];
    await this.tween(140);
    h.col = ACT_RAISED;
    await this.tween(900);
    h.col = 5;
    await this.tween(90);
    h.mode = 'stand';
    h.face = 'south';
  }

  /** Ergue e bate. `hit` é o instante do golpe; ele fica na guarda até andar de novo. */
  protected async swing(hit: () => void): Promise<void> {
    const h = this.hero;
    h.mode = 'act';
    h.col = ACT_STRIKE[0];
    await this.tween(150);
    h.col = ACT_RAISED;
    await this.tween(170);
    h.col = ACT_HIT_COL;
    this.freeze = this.reduced ? 0 : 80;
    this.shake = this.reduced ? 0 : 9;
    this.cue('bate');
    hit();
    await this.tween(130);
    h.col = 4;
    await this.tween(110);
    h.col = 5;
    await this.tween(90);
    h.col = ACT_READY;
  }

  // ---------- partículas ----------

  /** Um brilho em cruz. */
  protected spark(x: number, y: number): void {
    for (const [dx, dy, size] of [[0, 0, 8], [8, 0, 5], [-5, 0, 5], [1, 8, 5], [1, -5, 5], [14, 1, 3], [-9, 1, 3], [2, 14, 3], [2, -9, 3]] as const) this.bits.push({ x: x + dx, y: y + dy, vx: 0, vy: 0, life: 0.45, size, color: size === 8 ? '#ffffff' : '#ffe58a', grav: 0 });
  }

  protected puffOf(x: number, y: number, n: number, up: number, colors: string[]): void {
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 50, y: y - Math.random() * 8, vx: (Math.random() - 0.5) * 220, vy: -(40 + Math.random() * 150) * up, life: 0.35 + Math.random() * 0.35, size: 4 + Math.floor(Math.random() * 3) * 2, color: colors[i % colors.length]!, grav: 420 });
  }

  // ---------- desenho ----------

  /** Tremida do quadro e a escala do cenário. */
  protected begin(): { jx: number; jy: number; world: () => void } {
    const c = this.ctx;
    const jx = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const jy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const world = (): void => c.setTransform(this.k, 0, 0, this.k, (-this.cx + jx) * this.k, (-this.cy + jy) * this.k);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    world();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    return { jx, jy, world };
  }

  protected drawBits(): void {
    const c = this.ctx;
    for (const b of this.bits) {
      c.globalAlpha = Math.min(1, b.life * 3);
      c.fillStyle = b.color;
      c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }
    c.globalAlpha = 1;
  }

  protected shadow(x: number, y: number, t: number): void {
    const c = this.ctx;
    c.fillStyle = 'rgba(30,12,4,.3)';
    c.fillRect(Math.round(x - 15 * t), Math.round(y - t), 30 * t, 3 * t);
    c.fillRect(Math.round(x - 19 * t), Math.round(y), 38 * t, t);
  }

  protected drawSage(jx: number, jy: number): void {
    const im = this.imgs.get(SAGE);
    if (!im) return;
    const c = this.ctx;
    const t = this.texel;
    const since = this.sageTalking && !this.reduced ? (this.now - this.sageAt) % 1900 : this.now - this.sageWow;
    const pose = npcPose({ npc: 'sabio', now: this.now, dx: 0, dy: 0, walking: false, sitting: false, sinceTouch: since, reduced: this.reduced, seed: 3 });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    const x = Math.round((this.at(this.L.sage) - this.cx + jx) * this.k);
    const y = Math.round((this.footY(0.2) - this.cy + jy) * this.k);
    this.shadow(x, y, t);
    c.drawImage(im, pose.col * NPC_CELL, pose.row * NPC_CELL, NPC_CELL, NPC_CELL, x - (NPC_CELL / 2) * t, y - NPC_FOOT_Y * t, NPC_CELL * t, NPC_CELL * t);
  }

  protected drawHero(jx: number, jy: number): void {
    const { doll, act, duo, hero: h, ctx: c, texel: t } = this;
    if (!doll || !act || !duo) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    const x = Math.round((h.x - this.cx + jx) * this.k);
    const y = Math.round((this.footY(h.near) - this.cy + jy) * this.k);
    this.shadow(x, y, t);
    // canto do quadro de 128 px, o mesmo nas duas folhas de gesto
    const ox = x - (DOLL_W / 2 + DUO_ORIGIN[0]) * t;
    const oy = y - (DOLL_FOOT_Y + DUO_ORIGIN[1]) * t;
    if (h.mode === 'act') {
      const N = act.sheet.height;
      const col = h.col === ACT_READY && !this.reduced && Math.floor(this.now / 500) % 2 ? ACT_BREATH : h.col;
      // virado para a esquerda: o mesmo quadro espelhado no meio do boneco
      if (h.left) {
        c.save();
        c.translate(x * 2, 0);
        c.scale(-1, 1);
      }
      c.drawImage(act.sheet, col * N, 0, N, N, ox, oy, N * t, N * t);
      if (h.left) c.restore();
    } else if (h.mode === 'duo') {
      drawDollDuo(c, duo, h.col, false, x, y, t, h.left);
      const im = this.imgs.get(`${ACHADO_ART}pincel.png`);
      const stroke = STROKE[h.brush];
      if (stroke && im) c.drawImage(im, stroke[3] * 64, 0, 64, 64, ox + (stroke[1] - 32) * t, oy + (stroke[2] - 32) * t, 64 * t, 64 * t);
    } else if (h.mode === 'walk') {
      drawDoll(c, doll, 'east', walkDollCol(h.step), x, y, t, DOLL_FOOT_Y, h.left);
    } else {
      drawDoll(c, doll, h.face, idleDollCol(this.now, this.reduced), x, y, t, DOLL_FOOT_Y, false);
    }
  }
}

