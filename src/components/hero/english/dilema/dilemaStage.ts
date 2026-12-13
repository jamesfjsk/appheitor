// ========================================
// Dilema do Sábio: a clareira da fogueira. O Sábio sentado no tronco conta a história; a fumaça do fogo sobe
// e vira a nuvem com o desenho. A pedra pula para o prato que ele escolhe, a balança pende quadro a quadro, e
// uma nuvenzinha ao lado do prato mostra aquele lado. A lousa guarda o que ele escreveu com giz.
// Quem decide o que cada toque faz é DilemaScene.tsx. Arte: design/dilema-2026-12/pecas.cjs.
// ========================================

import type { Layout } from '../../../../config/achadoArt';
import type { DollLook } from '../../../../config/doll';
import { fumacaSrc, type FumacaId } from '../../../../data/dilemas';
import type { DilemaLado } from '../../../../types/english';
import { NPC_CELL, NPC_FOOT_Y, npcPose } from '../../../../services/village/npcPose';
import { Stage, ease, type StageCue } from '../../achado/stage';
import type { DilemaSound } from './dilemaSfx';

const ART = '/assets/village/dilema/';
const SAGE = '/assets/char/npc/sabio.png';
const SRC = {
  land: `${ART}fundo-l.webp`, tall: `${ART}fundo-p.webp`, balanca: `${ART}balanca.png`, fogo: `${ART}fogo.png`,
  lousa: `${ART}lousa.png`, nuvem: `${ART}nuvem.png`, mini: `${ART}nuvem-p.png`, pedra: `${ART}pedra.png`,
};

/** Balança: 5 quadros de 304x340, o pé no meio. 0 = esquerda bem baixa, 2 = reta, 4 = direita bem baixa. */
const SCALE = { w: 304, h: 340, foot: 152 };
/** Borda de cada prato (x, y no quadro), medida em pecas.cjs. */
const PANS: Record<DilemaLado, ReadonlyArray<readonly [number, number]>> = {
  a: [[56, 220], [50, 192], [54, 172], [48, 156], [52, 140]],
  b: [[256, 140], [254, 156], [254, 172], [256, 196], [250, 220]],
};
const LOW: Record<DilemaLado, number> = { a: 0, b: 4 };
const FIRE = { w: 120, h: 132, foot: 56, frames: 6 };
const CLOUD = { w: 592, h: 520, tailX: 290, tailY: 510, cx: 296, cy: 190 };
const MINI = { w: 152, h: 140 };
const STONE = { w: 68, h: 64 };
/** Lousa 228x300; o quadro preto dentro dela. */
export const SLATE = { w: 228, h: 300, board: { x: 32, y: 68, w: 163, h: 139 } };

type P = { x: number; y: number };

export interface DilemaLayout extends Layout {
  /** O Sábio sentado: onde fica o pé do banquinho. */
  sit: P;
  /** Pé do fogo, pé da balança, canto de cima da nuvem e pé da lousa. */
  fire: P;
  scale: P;
  cloud: P;
  slate: P;
  /** Meio das nuvenzinhas de cada lado. */
  mini: Record<DilemaLado, P>;
  /** Onde ele espera e onde escreve (x do desenho). */
  stand: number;
  write: number;
}

const land = { w: 1536, h: 1024, doll: 3.6, hole: { x: 0, y: 0, w: 1, h: 1 }, hero: 0.72, work: 0.75, sage: 0.17 };
const tall = { w: 1024, h: 1536, doll: 2.75, hole: { x: 0, y: 0, w: 1, h: 1 }, hero: 0.74, work: 0.6, sage: 0.23 };

export const DILEMA_LAYOUT: { land: DilemaLayout; tall: DilemaLayout } = {
  land: {
    ...land, src: SRC.land, foot: 880, near: 905, aim: 0.66,
    sit: { x: 262, y: 868 }, fire: { x: 752, y: 918 }, scale: { x: 752, y: 852 }, cloud: { x: 512, y: 24 }, slate: { x: 1330, y: 912 },
    mini: { a: { x: 514, y: 600 }, b: { x: 1000, y: 590 } }, stand: 1080, write: 1150,
  },
  tall: {
    ...tall, src: SRC.tall, foot: 1180, near: 1440, aim: 0.5,
    sit: { x: 262, y: 1116 }, fire: { x: 506, y: 1296 }, scale: { x: 506, y: 1222 }, cloud: { x: 216, y: 330 }, slate: { x: 776, y: 1490 },
    mini: { a: { x: 250, y: 790 }, b: { x: 760, y: 800 } }, stand: 760, write: 618,
  },
};

interface Puff { x: number; y: number; vx: number; vy: number; size: number; life: number; max: number }

export class DilemaStage extends Stage {
  protected declare L: DilemaLayout;
  private frame = 2;
  /** A pedra: no chão ao lado dele, voando, ou dentro de um prato. */
  private stone: { at: 'chao' | DilemaLado; fly: P | null; glow: boolean } = { at: 'chao', fly: null, glow: false };
  private lure = false;
  private lureAt = 0;
  private cloudA = 0;
  private pic: { now: FumacaId | null; was: FumacaId | null; k: number } = { now: null, was: null, k: 1 };
  private mini: { side: DilemaLado | null; k: number } = { side: null, k: 0 };
  private smoke: Puff[] = [];
  private smokeAt = 0;
  private flare = 0;
  private talking = false;
  private talkAt = 0;
  private slateHidden = false;
  private chalk: Array<{ text: string; faded: boolean }> = [];
  private stoneGround = 0;

  constructor(canvas: HTMLCanvasElement, reduced: boolean, private play: (s: DilemaSound) => void, private dilemaId: string) {
    super(canvas, reduced, (c: StageCue) => play(c));
    this.resize();
    this.hero.x = this.at(1.14);
    this.hero.face = 'south';
  }

  protected layout(isTall: boolean): DilemaLayout { return DILEMA_LAYOUT[isTall ? 'tall' : 'land']; }

  async load(look: DollLook): Promise<void> {
    const pics = (['conta', 'a', 'b', 'ese-a', 'ese-b'] as FumacaId[]).map((f) => fumacaSrc(this.dilemaId, f));
    await this.loadStage(look, [SRC.land, SRC.tall, SRC.balanca, SRC.fogo, SRC.lousa, SRC.nuvem, SRC.mini, SRC.pedra], pics);
    this.start();
  }

  // ---------- onde tocar ----------

  /** Borda do prato no quadro de agora, no desenho. */
  private pan(l: DilemaLado, frame = this.frame): P {
    const { scale } = this.L;
    const [x, y] = PANS[l][Math.round(frame)]!;
    return { x: scale.x - SCALE.foot + x, y: scale.y - SCALE.h + y };
  }

  /** O prato e o nome embaixo dele: a área do toque. */
  panBox(l: DilemaLado): { x: number; y: number; w: number; h: number } {
    const p = this.pan(l);
    return this.toScreen({ x: p.x - 74, y: p.y - 70, w: 148, h: 140 });
  }

  /** Onde o nome do lado fica: logo abaixo do prato. */
  labelAt(l: DilemaLado): P {
    const p = this.pan(l);
    const r = this.toScreen({ x: p.x, y: p.y + 40, w: 0, h: 0 });
    return { x: r.x, y: r.y };
  }

  /** O alto da balança, na tela: em pé, a lousa de perto para antes dela. */
  scaleTop(): number {
    const { scale } = this.L;
    return this.toScreen({ x: scale.x, y: scale.y - SCALE.h, w: 0, h: 0 }).y;
  }

  slateBox(): { x: number; y: number; w: number; h: number } {
    const { slate } = this.L;
    return this.toScreen({ x: slate.x - SLATE.w / 2, y: slate.y - SLATE.h, w: SLATE.w, h: SLATE.h });
  }

  /** O alto da cabeça do Sábio, na tela: a fala sai dali. */
  sageTop(): P {
    const { sit } = this.L;
    const r = this.toScreen({ x: sit.x, y: sit.y, w: 0, h: 0 });
    return { x: r.x, y: r.y - 66 * (this.texel / (this.canvas.width / Math.max(1, this.canvas.clientWidth))) };
  }

  /** Onde a nuvem começa, na tela: a fala do Sábio fica ao lado dela. */
  cloudBox(): { x: number; y: number; w: number; h: number } {
    return this.toScreen({ x: this.cloudLeft(), y: this.cloudTop(), w: CLOUD.w, h: CLOUD.tailY });
  }

  /** Onde a nuvenzinha do lado esquerdo começa, na tela: a fala para antes dela. */
  miniLeft(): number {
    const m = this.L.mini.a;
    return this.toScreen({ x: m.x - MINI.w / 2, y: m.y, w: 0, h: 0 }).x;
  }

  /** O meio do prato onde a pedra está, na tela: de lá sai o prêmio. */
  stoneAt(): P {
    const l = this.stone.at === 'chao' ? 'a' : this.stone.at;
    const p = this.pan(l);
    const r = this.toScreen({ x: p.x, y: p.y - 20, w: 0, h: 0 });
    return { x: r.x, y: r.y };
  }

  // ---------- o que a cena pede ----------

  beckon(on: boolean): void { this.lure = on; }
  /** Sentado ele não acena: falando, os risquinhos piscam ao lado da cabeça. */
  talk(on: boolean | null): void {
    super.talk(on);
    if (on && !this.talking) this.talkAt = this.now;
    this.talking = Boolean(on);
  }
  hideSlate(on: boolean): void { this.slateHidden = on; }
  setChalk(lines: Array<{ text: string; faded: boolean }>): void { this.chalk = lines; }

  async enter(): Promise<void> {
    await this.walk(() => this.frac(this.L.stand), 0, 'south');
  }
  async toSlate(): Promise<void> { await this.walk(() => this.frac(this.L.write), 1, 'east'); }
  async back(): Promise<void> { await this.walk(() => this.frac(this.L.stand), 0, 'south'); }

  /** A fumaça sobe e a nuvem se forma com o desenho da história. */
  async tell(pic: FumacaId): Promise<void> {
    this.play('fumaca');
    this.burst(16);
    if (this.cloudA < 1) {
      this.pic = { now: pic, was: null, k: 1 };
      await this.tween(this.reduced ? 60 : 900, (k) => { this.cloudA = ease(k); });
      return;
    }
    await this.showPic(pic);
  }

  /** A nuvem troca de desenho: o velho some na fumaça e o novo aparece. */
  async showPic(pic: FumacaId): Promise<void> {
    if (this.pic.now === pic) return;
    this.play('nuvem');
    this.burst(10);
    this.pic = { now: pic, was: this.pic.now, k: 0 };
    await this.tween(this.reduced ? 60 : 700, (k) => { this.pic.k = k; });
    this.pic.was = null;
  }

  /** Pende a balança até o quadro `to`, um quadro de cada vez. */
  /** Quem mexe na trave agora: um movimento novo (a pedra caindo) cala o anterior (o balanço do "e se"). */
  private beam = 0;

  private async tilt(to: number, ms = 95, owner = this.beam): Promise<void> {
    while (this.frame !== to && owner === this.beam && this.alive) {
      this.frame += Math.sign(to - this.frame);
      this.play('range');
      await this.tween(this.reduced ? 20 : ms);
    }
  }

  /** A pedra pula para o prato `l` (do chão ou do outro prato); a balança pende e a nuvenzinha mostra o lado. */
  async drop(l: DilemaLado): Promise<void> {
    this.lure = false;
    const from = this.stone.at;
    const start = from === 'chao' ? this.groundStone() : this.stoneSpot(from);
    this.stone = { at: from, fly: start, glow: false };
    if (this.mini.side && this.mini.side !== l) {
      const k0 = this.mini.k;
      void this.tween(this.reduced ? 20 : 200, (k) => { this.mini.k = k0 * (1 - k); });
    }
    const me = ++this.beam;
    this.play('pula');
    // no ar ela está fora dos pratos: a balança volta para o meio enquanto ela voa
    const level = from !== 'chao' && from !== l ? this.tilt(2, 80, me) : Promise.resolve();
    const lift = this.reduced ? 80 : 560;
    await this.tween(lift, (k) => {
      const goal = this.stoneSpot(l);
      const e = ease(k);
      this.stone.fly = { x: start.x + (goal.x - start.x) * e, y: start.y + (goal.y - start.y) * e - Math.sin(Math.PI * k) * 170 };
      if (!this.reduced && Math.random() < 0.5) this.bits.push({ x: this.stone.fly.x + (Math.random() - 0.5) * 20, y: this.stone.fly.y - 30, vx: 0, vy: 20, life: 0.35, size: 4, color: '#ffe58a', grav: 0 });
    });
    await level;
    this.stone = { at: l, fly: null, glow: false };
    this.play('pedra');
    this.freeze = this.reduced ? 0 : 60;
    this.shake = this.reduced ? 0 : 4;
    const p = this.stoneSpot(l);
    this.puffOf(p.x, p.y, 10, 0.6, ['#e9ddd0', '#c9b9a6', '#fff2c8']);
    // passa do ponto e volta: o peso assenta
    const low = LOW[l];
    await this.tilt(low, 90, me);
    if (!this.reduced) {
      await this.tilt(low === 0 ? 1 : 3, 120, me);
      await this.tilt(low, 140, me);
    }
    if (me === this.beam) this.frame = low;
    this.mini = { side: l, k: this.mini.side === l ? this.mini.k : 0 };
    this.play('fumaca');
    const m = this.L.mini[l];
    this.puffOf(m.x, m.y + 40, 12, 0.5, ['#e9ddd0', '#f6eee4']);
    await this.tween(this.reduced ? 40 : 420, (k) => { this.mini.k = Math.max(this.mini.k, ease(k)); });
  }

  /** O "e se" mexe na balança: ela balança e assenta de novo no mesmo prato. */
  async wobble(): Promise<void> {
    if (this.reduced || this.stone.at === 'chao') return;
    const low = LOW[this.stone.at];
    const up = low === 0 ? 1 : 3;
    const me = ++this.beam;
    for (const ms of [140, 170]) {
      await this.tilt(2, ms, me);
      await this.tilt(up, ms, me);
    }
    await this.tilt(low, 160, me);
  }

  /** O Sábio pensa: o fogo cresce e a fumaça engrossa até `done`. */
  async ponder(done: Promise<unknown>): Promise<void> {
    this.play('pesa');
    this.flare = 1;
    let over = false;
    void done.finally(() => { over = true; });
    while (!over && this.alive) {
      this.burst(3);
      await this.tween(this.reduced ? 300 : 420);
    }
    void this.tween(this.reduced ? 40 : 600, (k) => { this.flare = 1 - k; });
  }

  /** A pedra brilha no prato e solta o prêmio. */
  shine(): void {
    this.stone.glow = true;
    const p = this.stone.at === 'chao' ? this.groundStone() : this.stoneSpot(this.stone.at);
    this.spark(p.x, p.y - 30);
    this.puffOf(p.x, p.y - 20, 18, 1.4, ['#ffd83d', '#fff6c8', '#ff9a3a']);
  }

  // ---------- lugares ----------

  /** A pedra no chão, ao lado do pé dele. */
  private groundStone(): P {
    const t = this.texel / this.k;
    return { x: this.at(this.frac(this.L.stand)) - 34 * t, y: this.footY(0) + 6 };
  }

  /** O pé da pedra dentro do prato. */
  private stoneSpot(l: DilemaLado): P {
    const p = this.pan(l);
    return { x: p.x, y: p.y + 8 };
  }

  private cloudLeft(): number { return this.L.cloud.x; }
  /** A nuvem desce o que a tela cortou em cima, mas a ponta nunca encosta no fogo. */
  private cloudTop(): number {
    const { cloud, fire } = this.L;
    return Math.min(Math.max(cloud.y, this.cy + 10), fire.y - FIRE.h - CLOUD.tailY - 10);
  }

  private burst(n: number): void {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) this.puffUp(true);
  }

  private puffUp(fast = false): void {
    const { fire } = this.L;
    const y0 = fire.y - FIRE.h * 0.7;
    const tip = { x: this.cloudLeft() + CLOUD.tailX, y: this.cloudTop() + CLOUD.tailY - 30 };
    const vy = -(fast ? 120 + Math.random() * 60 : 60 + Math.random() * 25);
    const life = (y0 - tip.y) / -vy;
    this.smoke.push({ x: fire.x + (Math.random() - 0.5) * 30, y: y0, vx: (tip.x - fire.x) / life + (Math.random() - 0.5) * 14, vy, size: 12 + Math.floor(Math.random() * 3) * 4, life, max: life });
  }

  // ---------- relógio e desenho ----------

  protected tick(s: number): void {
    if (!this.reduced && this.now > this.smokeAt) {
      this.smokeAt = this.now + (this.flare > 0.2 ? 70 : 150);
      this.puffUp();
    }
    for (const p of this.smoke) {
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.life -= s;
    }
    this.smoke = this.smoke.filter((p) => p.life > 0);
    if (this.lure && !this.reduced && this.now > this.lureAt) {
      this.lureAt = this.now + 420;
      const g = this.stone.at === 'chao' ? this.groundStone() : this.stoneSpot(this.stone.at);
      this.spark(g.x + (Math.random() - 0.5) * 50, g.y - 20 - Math.random() * 40);
    }
    if (this.stone.at === 'chao' && !this.stone.fly) this.stoneGround = this.lure && !this.reduced ? Math.max(0, Math.sin(this.now / 160)) * 6 : 0;
  }

  protected draw(): void {
    const c = this.ctx;
    const { L } = this;
    const { jx, jy, world } = this.begin();
    const bg = this.imgs.get(L.src);
    if (bg) c.drawImage(bg, 0, 0, L.w, L.h);
    c.imageSmoothingEnabled = false;

    // a luz do fogo no chão
    const { fire } = L;
    const glowR = 260 + this.flare * 120 + (this.reduced ? 0 : Math.sin(this.now / 130) * 10);
    const g = c.createRadialGradient(fire.x, fire.y - 40, 10, fire.x, fire.y - 40, glowR);
    g.addColorStop(0, `rgba(255,176,72,${0.28 + this.flare * 0.12})`);
    g.addColorStop(1, 'rgba(255,140,40,0)');
    c.fillStyle = g;
    c.fillRect(fire.x - glowR, fire.y - 40 - glowR, glowR * 2, glowR * 2);

    this.drawCloud();
    this.drawSmoke();
    this.drawScale();
    this.drawFire();
    this.drawMini();
    this.drawSitter(jx, jy);
    world();
    // quem está mais perto da tela passa na frente
    const slateFirst = this.footY(this.hero.near) > L.slate.y;
    if (slateFirst) this.drawSlate();
    this.drawStoneOnGround();
    this.drawHero(jx, jy);
    world();
    if (!slateFirst) this.drawSlate();
    if (this.stone.fly) this.drawStone(this.stone.fly, 0);
    this.drawBits();
  }

  private drawCloud(): void {
    if (this.cloudA <= 0) return;
    const c = this.ctx;
    const im = this.imgs.get(SRC.nuvem);
    const x = this.cloudLeft();
    const y = this.cloudTop() + (this.reduced ? 0 : Math.round(Math.sin(this.now / 900) * 3));
    c.globalAlpha = this.cloudA * 0.96;
    if (im) c.drawImage(im, x, y, CLOUD.w, CLOUD.h);
    const pic = (id: FumacaId | null, a: number): void => {
      const p = id && this.imgs.get(fumacaSrc(this.dilemaId, id));
      if (!p || a <= 0) return;
      c.globalAlpha = this.cloudA * a;
      c.drawImage(p, Math.round(x + CLOUD.cx - p.width / 2), Math.round(y + CLOUD.cy - p.height / 2));
    };
    pic(this.pic.was, 1 - this.pic.k);
    pic(this.pic.now, this.pic.k);
    c.globalAlpha = 1;
  }

  private drawSmoke(): void {
    const c = this.ctx;
    for (const p of this.smoke) {
      const k = 1 - p.life / p.max;
      c.globalAlpha = Math.min(1, k * 5) * Math.min(1, p.life * 2) * 0.55;
      c.fillStyle = k < 0.15 ? '#bfb3a8' : '#ebe1d6';
      const s = Math.round((p.size + k * 22) / 4) * 4;
      c.fillRect(Math.round(p.x / 4) * 4 - s / 2, Math.round(p.y / 4) * 4 - s / 2, s, s);
    }
    c.globalAlpha = 1;
  }

  private drawScale(): void {
    const c = this.ctx;
    const im = this.imgs.get(SRC.balanca);
    const { scale } = this.L;
    if (this.lure) {
      for (const l of ['a', 'b'] as const) {
        const p = this.pan(l);
        const r = 70 + (this.reduced ? 0 : Math.sin(this.now / 260) * 8);
        const g = c.createRadialGradient(p.x, p.y, 6, p.x, p.y, r);
        g.addColorStop(0, 'rgba(255,236,150,.55)');
        g.addColorStop(1, 'rgba(255,214,100,0)');
        c.fillStyle = g;
        c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
    }
    if (im) c.drawImage(im, this.frame * SCALE.w, 0, SCALE.w, SCALE.h, scale.x - SCALE.foot, scale.y - SCALE.h, SCALE.w, SCALE.h);
    if (this.stone.at !== 'chao' && !this.stone.fly) this.drawStone(this.stoneSpot(this.stone.at), 0);
  }

  private drawFire(): void {
    const c = this.ctx;
    const im = this.imgs.get(SRC.fogo);
    if (!im) return;
    const { fire } = this.L;
    const f = this.reduced ? 1 : Math.floor(this.now / (this.flare > 0.2 ? 70 : 120)) % FIRE.frames;
    c.drawImage(im, f * FIRE.w, 0, FIRE.w, FIRE.h, fire.x - FIRE.foot, fire.y - FIRE.h, FIRE.w, FIRE.h);
  }

  private drawMini(): void {
    const { side, k } = this.mini;
    if (!side || k <= 0) return;
    const c = this.ctx;
    const m = this.L.mini[side];
    const y = m.y + (this.reduced ? 0 : Math.round(Math.sin(this.now / 700) * 3));
    c.globalAlpha = k;
    const im = this.imgs.get(SRC.mini);
    if (im) c.drawImage(im, m.x - MINI.w / 2, y - MINI.h / 2, MINI.w, MINI.h);
    const p = this.imgs.get(fumacaSrc(this.dilemaId, side));
    if (p) c.drawImage(p, Math.round(m.x - p.width / 2), Math.round(y - p.height / 2));
    c.globalAlpha = 1;
  }

  /** `foot`: o pé da pedra, no desenho. */
  private drawStone(foot: P, lift: number): void {
    const c = this.ctx;
    const im = this.imgs.get(SRC.pedra);
    if (!im) return;
    if (this.stone.glow) {
      const g = c.createRadialGradient(foot.x, foot.y - 30, 4, foot.x, foot.y - 30, 70);
      g.addColorStop(0, 'rgba(255,240,170,.8)');
      g.addColorStop(1, 'rgba(255,214,100,0)');
      c.fillStyle = g;
      c.fillRect(foot.x - 70, foot.y - 100, 140, 140);
    }
    c.drawImage(im, Math.round(foot.x - STONE.w / 2), Math.round(foot.y - STONE.h - lift), STONE.w, STONE.h);
  }

  private drawStoneOnGround(): void {
    if (this.stone.at !== 'chao' || this.stone.fly) return;
    const p = this.groundStone();
    const c = this.ctx;
    c.fillStyle = 'rgba(30,12,4,.3)';
    c.fillRect(p.x - 26, p.y - 4, 52, 6);
    this.drawStone(p, this.stoneGround);
  }

  private drawSitter(jx: number, jy: number): void {
    const im = this.imgs.get(SAGE);
    if (!im) return;
    const c = this.ctx;
    const t = this.texel;
    const pose = npcPose({ npc: 'sabio', now: this.now, dx: 0, dy: 0, walking: false, sitting: true, sinceTouch: Infinity, reduced: this.reduced, seed: 3 });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    const x = Math.round((this.L.sit.x - this.cx + jx) * this.k);
    const y = Math.round((this.L.sit.y - this.cy + jy) * this.k);
    c.drawImage(im, pose.col * NPC_CELL, pose.row * NPC_CELL, NPC_CELL, NPC_CELL, x - (NPC_CELL / 2) * t, y - NPC_FOOT_Y * t, NPC_CELL * t, NPC_CELL * t);
    // falando: os risquinhos ao lado da cabeça, como na prévia
    if (this.talking && (this.reduced || Math.floor((this.now - this.talkAt) / 260) % 2 === 0)) {
      c.fillStyle = '#ffd83d';
      for (const [dx, dy, w, h] of [[16, -46, 2, 4], [20, -42, 4, 2], [19, -37, 4, 2]] as const) c.fillRect(x + dx * t, y + dy * t, w * t, h * t);
      c.fillStyle = '#1a0e05';
      for (const [dx, dy, w, h] of [[16, -47, 2, 1], [20, -43, 4, 1], [19, -38, 4, 1]] as const) c.fillRect(x + dx * t, y + dy * t, w * t, h * t);
    }
  }

  private drawSlate(): void {
    if (this.slateHidden) return;
    const c = this.ctx;
    const im = this.imgs.get(SRC.lousa);
    const { slate } = this.L;
    const x0 = slate.x - SLATE.w / 2;
    const y0 = slate.y - SLATE.h;
    if (im) c.drawImage(im, x0, y0, SLATE.w, SLATE.h);
    if (!this.chalk.length) return;
    const b = SLATE.board;
    c.save();
    c.beginPath();
    c.rect(x0 + b.x, y0 + b.y, b.w, b.h);
    c.clip();
    c.imageSmoothingEnabled = true;
    c.textBaseline = 'top';
    let y = y0 + b.y + 8;
    for (const line of this.chalk) {
      const size = line.faded ? 13 : 16;
      c.font = `600 ${size}px Fredoka, 'Segoe UI', sans-serif`;
      c.fillStyle = line.faded ? 'rgba(242,242,234,.45)' : 'rgba(246,246,238,.92)';
      for (const row of wrap(c, line.text, b.w - 14)) {
        c.fillText(row, x0 + b.x + 7, y);
        y += size + 3;
      }
      y += 6;
    }
    c.restore();
  }
}

function wrap(c: CanvasRenderingContext2D, text: string, w: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > w && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}
