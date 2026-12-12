// ========================================
// Saguão do Museu: a caixa do achado de hoje e as seis portas. Ele corta a corda com a picareta, a tampa
// abre, a luz voa até a porta do lugar e ela se abre. Quem decide o que cada toque faz é MuseumHall.tsx.
// ========================================

import { CRATE, DOOR, HALL, type DoorId, type HallLayout } from '../../../config/achadoArt';
import type { DollLook } from '../../../config/doll';
import { Stage, ease, type StageCue } from './stage';

const DOORS: DoorId[] = ['sitio', 'ruinas', 'observatorio', 'invencoes', 'misturas', 'fogueira'];

export class HallScene extends Stage {
  protected declare L: HallLayout;
  /** Quadro da caixa: 0 amarrada, 7 aberta e vazia. */
  private crate: number;
  /** Quadro de cada porta: 0 fechada, 4 aberta. */
  private doors = new Map<DoorId, number>();
  private rattle: { door: DoorId; until: number } | null = null;
  private lit: { door: DoorId; k: number } | null = null;
  private comet: { x: number; y: number } | null = null;
  private lure = false;
  private lureAt = 0;

  constructor(canvas: HTMLCanvasElement, reduced: boolean, cue: (c: StageCue) => void, waiting: boolean, open: readonly DoorId[]) {
    super(canvas, reduced, cue);
    this.crate = waiting ? 0 : CRATE.last;
    for (const d of DOORS) this.doors.set(d, open.includes(d) ? DOOR.open : 0);
    this.resize();
    this.hero.x = this.at(-0.12);
  }

  protected layout(tall: boolean): HallLayout { return HALL[tall ? 'tall' : 'land']; }

  async load(look: DollLook): Promise<void> {
    await this.loadStage(look, [HALL.land.src, HALL.tall.src, HALL.land.gaps, HALL.tall.gaps, CRATE.src, DOOR.src]);
    this.start();
  }

  // ---------- o que a tela pede ----------

  beckon(on: boolean): void { this.lure = on; }

  /** Onde tocar: o vão da porta, ou a caixa sem a folga do quadro. */
  doorBox(d: DoorId): { x: number; y: number; w: number; h: number } {
    const a = this.L.arches[d];
    return this.toScreen({ x: a.x, y: a.y, w: a.w, h: a.sill - a.y });
  }
  /** Onde a cortina fecha: no meio da porta em que ele entra. */
  doorEye(d: DoorId): { x: number; y: number } {
    const b = this.doorBox(d);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }
  crateBox(): { x: number; y: number; w: number; h: number } {
    const { x, y, w } = this.L.crate;
    const tall = this.crate >= 4 ? 0.84 : 0.5;
    return this.toScreen({ x: x - w * 0.37, y: y - w * tall, w: w * 0.74, h: w * tall });
  }

  async enter(): Promise<void> { await this.walk(() => this.frac(this.spot), 0.1, 'south'); }

  /** Ele para à esquerda da caixa, com a ponta da picareta em cima da corda. */
  private get spot(): number {
    const { x, w } = this.L.crate;
    return x - w * 0.3 - 46 * (this.texel / this.k);
  }

  /** O chão embaixo de uma porta, na tela de agora. */
  private under(d: DoorId): () => number {
    return () => this.frac(this.L.arches[d].x + this.L.arches[d].w / 2);
  }

  /** Porta que ainda não abriu: treme e continua fechada. */
  knock(d: DoorId): void { if (!this.reduced) this.rattle = { door: d, until: this.now + 380 }; }

  /** Corta a corda, a caixa abre, a luz vai até a porta do lugar e ele corre para lá. */
  async unpack(to: DoorId): Promise<void> {
    this.lure = false;
    const { crate } = this.L;
    const step = (n: number, ms: number): Promise<void> => {
      this.crate = n;
      return this.tween(this.reduced ? 30 : ms);
    };
    await this.walk(() => this.frac(this.spot), 0.1, 'east');
    let open: Promise<void> = Promise.resolve();
    await this.swing(() => {
      this.cue('corda');
      for (let i = 0; i < 14; i++) this.bits.push({ x: crate.x - crate.w * 0.2 + Math.random() * 60, y: crate.y - crate.w * 0.34, vx: (Math.random() - 0.5) * 360, vy: -60 - Math.random() * 220, life: 0.5, size: 5, color: ['#e8c684', '#c6342c', '#fff2c8'][i % 3]!, grav: 900 });
      open = step(1, 170).then(() => step(2, 320));
    });
    await open;
    this.cue('tampa');
    await step(3, 130);
    await step(4, 110);
    await step(5, 110);
    this.cue('abre');
    this.wow();
    this.shake = this.reduced ? 0 : 5;
    this.puffOf(crate.x, crate.y - crate.w * 0.45, 22, 1.6, ['#ffd83d', '#fff6c8', '#ff9a3a']);
    this.hero.mode = 'stand';
    this.hero.face = 'north';
    await step(6, 620);
    // a luz sai da palha e sobe em arco até a porta
    const a = this.L.arches[to];
    const from = { x: crate.x, y: crate.y - crate.w * 0.45 };
    const goal = { x: a.x + a.w / 2, y: a.y + (a.sill - a.y) * 0.55 };
    this.cue('raio');
    this.crate = CRATE.last;
    await this.tween(this.reduced ? 60 : 820, (k) => {
      const e = ease(k);
      this.comet = { x: from.x + (goal.x - from.x) * e, y: from.y + (goal.y - from.y) * e - Math.sin(Math.PI * k) * 130 };
      if (!this.reduced) this.bits.push({ x: this.comet.x + (Math.random() - 0.5) * 26, y: this.comet.y + (Math.random() - 0.5) * 26, vx: 0, vy: 30, life: 0.5, size: 4 + Math.floor(Math.random() * 2) * 3, color: ['#ffd83d', '#fff6c8', '#ff9a3a'][Math.floor(Math.random() * 3)]!, grav: 60 });
    });
    this.comet = null;
    this.lit = { door: to, k: 1 };
    this.shake = this.reduced ? 0 : 5;
    if (this.doors.get(to) !== DOOR.open) {
      this.cue('portao');
      for (let f = 1; f <= DOOR.open; f++) {
        this.doors.set(to, f);
        await this.tween(this.reduced ? 20 : 95);
      }
    } else this.cue('trava');
    this.puffOf(goal.x, goal.y, 18, 1.2, ['#ffd83d', '#fff6c8', '#ff9a3a']);
    void this.walk(this.under(to), 0.9);
    await this.tween(this.reduced ? 60 : 620, (k) => { if (this.lit) this.lit.k = 1 - k; });
  }

  /** Vai até uma porta aberta, para rever as peças. */
  async visit(d: DoorId): Promise<void> {
    this.lit = { door: d, k: 1 };
    void this.walk(this.under(d), 0.9);
    await this.tween(this.reduced ? 60 : 520, (k) => { if (this.lit) this.lit.k = 1 - k; });
  }

  // ---------- relógio e desenho ----------

  protected tick(): void {
    if (this.rattle && this.now > this.rattle.until) this.rattle = null;
    if (!this.lure || this.reduced || this.now < this.lureAt) return;
    this.lureAt = this.now + 380;
    const { x, y, w } = this.L.crate;
    this.spark(x + (Math.random() - 0.5) * w * 0.8, y - w * (0.08 + Math.random() * 0.46));
  }

  protected draw(): void {
    const c = this.ctx;
    const { L } = this;
    const { jx, jy, world } = this.begin();
    const bg = this.imgs.get(L.src);
    if (bg) c.drawImage(bg, 0, 0, L.w, L.h);
    const door = this.imgs.get(DOOR.src);
    const gaps = this.imgs.get(L.gaps);
    for (const d of DOORS) {
      const a = L.arches[d];
      const f = this.doors.get(d)!;
      if (door && f < DOOR.open) {
        const dx = this.rattle?.door === d ? Math.round(Math.sin(this.now / 18) * 3) : 0;
        if (f === 0) {
          // a folga entre a folha e a pedra fica na sombra
          c.fillStyle = '#1c0b12';
          c.beginPath();
          c.ellipse(a.x + a.w / 2, a.y + a.h * 0.52, a.w / 2 - 1, a.h * 0.52 + 7, 0, Math.PI, Math.PI * 2);
          c.fill();
          if (a.sill >= a.y + a.h) c.fillRect(a.x, a.y + a.h - 6, a.w, 14);
          if (gaps && a.sill < a.y + a.h) c.drawImage(gaps, a.x - 14, a.sill, a.w + 28, 60, a.x - 14, a.sill, a.w + 28, 60);
        }
        c.save();
        c.beginPath();
        c.rect(a.x - 8, a.y - 8, a.w + 16, a.sill - a.y + 8);
        c.clip();
        c.drawImage(door, f * DOOR.cell, DOOR.cell * 0.09, DOOR.cell, DOOR.cell * 0.89, a.x - a.w * 0.015 + dx, a.y, a.w * 1.03, a.h);
        c.restore();
      }
      if (this.lit?.door === d) {
        const x = a.x + a.w / 2;
        const y = a.y + a.h * 0.5;
        const g = c.createRadialGradient(x, y, 10, x, y, a.w * 0.8);
        c.globalAlpha = 0.35 + 0.65 * this.lit.k;
        g.addColorStop(0, 'rgba(255,240,170,.7)');
        g.addColorStop(1, 'rgba(255,214,100,0)');
        c.fillStyle = g;
        c.fillRect(a.x - a.w, a.y - a.h, a.w * 3, a.h * 3);
        c.globalAlpha = 1;
      }
    }
    const { crate } = L;
    const im = this.imgs.get(CRATE.src);
    if (im) {
      c.fillStyle = 'rgba(30,12,4,.35)';
      c.fillRect(crate.x - crate.w * 0.38, crate.y - 8, crate.w * 0.76, 14);
      const n = this.crate;
      // o quadro termina 3% abaixo da base da caixa
      c.drawImage(im, (n % CRATE.cols) * CRATE.cell, Math.floor(n / CRATE.cols) * CRATE.cell, CRATE.cell, CRATE.cell, crate.x - crate.w / 2, crate.y - crate.w * 0.965, crate.w, crate.w);
    }
    this.drawSage(jx, jy);
    this.drawHero(jx, jy);
    world();
    if (this.comet) {
      const { x, y } = this.comet;
      const g = c.createRadialGradient(x, y, 4, x, y, 90);
      g.addColorStop(0, 'rgba(255,250,210,1)');
      g.addColorStop(0.3, 'rgba(255,216,61,.7)');
      g.addColorStop(1, 'rgba(255,160,40,0)');
      c.fillStyle = g;
      c.fillRect(x - 90, y - 90, 180, 180);
    }
    this.drawBits();
  }
}
