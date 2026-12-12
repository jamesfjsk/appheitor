// ========================================
// Achado do Dia: a cena (canvas). Só desenho e tempo. Quem decide a pergunta e o acerto é FindGame.tsx.
// O herói é o boneco da criança, com os golpes e gestos desenhados que já existem (dollAct, dollDuo).
// A peça abre de verdade: a terra racha, cai em pedaços com o próprio desenho dela e o pincel tira o pó;
// a lente sai do borrão e ganha foco aos poucos.
// ========================================

import { ACHADO_ART, SCENES, pieceSrc, trophySrc, type Layout, type SceneId } from '../../../config/achadoArt';
import type { DollLook } from '../../../config/doll';
import type { Find } from '../../../data/achados/types';
import { Stage, STROKE, ease, type StageCue } from './stage';

const CELL = 6;
/** A lente, do borrão ao nítido. 0 = o desenho inteiro. */
const FOCUS = [9, 13, 18, 25, 34, 48, 72, 120, 0];
interface Chunk { art: HTMLCanvasElement; x: number; y: number; vy: number; vx: number; wait: number; land: number; down: boolean }

const canvasOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
};
/** Ruído suave e sempre igual, para a borda da terra não ser um círculo. */
const hash = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, y: number): number => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = ease(x - ix);
  const fy = ease(y - iy);
  const a = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const b = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
};

export class FindScene extends Stage {
  private id: SceneId;
  private dim = 0;
  private dimTo = 0;
  private glow = 0;
  private chunks: Chunk[] = [];
  private crack: { pts: Array<Array<[number, number]>>; k: number } | null = null;
  // terra: o que ainda cobre a peça, o pó que sobrou e a sombra da borda
  private cover: HTMLCanvasElement | null = null;
  private dust: HTMLCanvasElement | null = null;
  private edge: HTMLCanvasElement | null = null;
  private open: Uint8Array = new Uint8Array(0);
  private gw = 0;
  private gh = 0;
  // lente: quantos quadradinhos de largura a imagem tem agora (-1 apagada, 0 inteira)
  private level = 0;
  private lens: HTMLCanvasElement | null = null;
  private lensN = -1;
  private wheel = 0;
  // museu: altura da peça na corda, de -1 (fora da tela) a 0 (no pedestal)
  private trophy: number | null = null;
  shelf: string[] = [];
  /** Mistério: o pedacinho de fora pisca até ele dar o palpite. */
  private lure = false;
  private lureAt = 0;

  /** `room`: só a sala do museu, para rever as peças. */
  constructor(canvas: HTMLCanvasElement, private find: Find, reduced: boolean, cue: (c: StageCue) => void, private room = false) {
    super(canvas, reduced, cue);
    this.id = room ? 'sala' : find.place;
    this.resize();
    this.hero.x = this.at(-0.12);
  }

  protected layout(tall: boolean): Layout { return SCENES[this.id][tall ? 'tall' : 'land']; }

  async load(look: DollLook): Promise<void> {
    const place = SCENES[this.id];
    const own = trophySrc(this.find.id);
    const trophies = this.shelf.map(trophySrc);
    if (this.room) {
      await this.loadStage(look, [place.land.src, place.tall.src, own], trophies);
      this.start();
      return;
    }
    await this.loadStage(look, [
      `${ACHADO_ART}terra.webp`, `${ACHADO_ART}pincel.png`, `${ACHADO_ART}volante.png`, pieceSrc(this.find.id), own,
      place.land.src, place.tall.src, SCENES.museu.land.src, SCENES.museu.tall.src,
    ], trophies);
    if (!this.alive) return;
    if (this.find.place === 'sitio') {
      const img = this.imgs.get(`${ACHADO_ART}terra.webp`)!;
      const [c, x] = canvasOf(img.width, img.height);
      x.drawImage(img, 0, 0);
      this.cover = c;
      this.dust = canvasOf(img.width, img.height)[0];
      this.edge = canvasOf(img.width, img.height)[0];
      this.gw = Math.ceil(img.width / CELL);
      this.gh = Math.ceil(img.height / CELL);
      this.open = new Uint8Array(this.gw * this.gh);
    }
    this.start();
  }

  /** Retângulo da peça na tela, em px de CSS: as placas se arrumam em volta dele. */
  pieceBox(): { x: number; y: number; w: number; h: number } { return this.toScreen(this.L.hole); }

  /** Meio da base de cada nicho. Tela estreita corta a ponta da estante: a peça anda para dentro e aparece inteira. */
  private spots(): Array<readonly [number, number]> {
    const right = this.cx + this.canvas.width / this.k;
    return (this.L.niches ?? []).map(([x, y]) => [Math.min(Math.max(x, this.cx + 76), right - 76), y] as const);
  }

  /** Onde tocar em cada nicho da sala. */
  nicheBoxes(): Array<{ x: number; y: number; w: number; h: number }> {
    const { nicheH = 118 } = this.L;
    return this.spots().map(([x, y]) => this.toScreen({ x: x - 76, y: y - nicheH - 16, w: 152, h: nicheH + 24 }));
  }

  /** Em pé, a placa se apoia em cima da estante; deitado, fica no chão (o CSS resolve). */
  plaqueStyle(): { bottom?: number } {
    const { plaque } = this.L;
    return plaque ? { bottom: this.canvas.clientHeight - this.toScreen({ x: 0, y: plaque, w: 0, h: 0 }).y } : {};
  }

  protected tick(s: number): void {
    for (const c of this.chunks) {
      if (c.wait > 0) {
        c.wait -= s * 1000;
        continue;
      }
      c.vy += 2300 * s;
      c.x += c.vx * s;
      c.y += c.vy * s;
      if (c.y + c.art.height > c.land) {
        c.down = true;
        this.puff(c.x + c.art.width / 2, c.land, Math.min(16, 4 + c.art.width / 14), 0.6);
        this.shake = Math.max(this.shake, 3);
        this.cue('cai');
      }
    }
    this.chunks = this.chunks.filter((c) => !c.down);
    this.dim += (this.dimTo - this.dim) * Math.min(1, s * 7);
    if (this.lure && !this.reduced && this.now > this.lureAt) {
      this.lureAt = this.now + 420;
      this.twinkle();
    }
  }

  // ---------- o que a partida pede ----------

  beckon(on: boolean): void { this.lure = on; }

  /** Um brilho em cruz em cima do pedacinho que apareceu (ou dentro da lente). */
  private twinkle(): void {
    const { hole } = this.L;
    const [sx, sy, r] = this.cover ? this.spot(0) : [0, 0, 0];
    const a = Math.random() * Math.PI * 2;
    const x = this.cover ? hole.x + ((sx + Math.cos(a) * r * 0.75) / this.cover.width) * hole.w : hole.x + hole.w * (0.5 + Math.cos(a) * 0.3);
    const y = this.cover ? hole.y + ((sy + Math.sin(a) * r * 0.75) / this.cover.height) * hole.h : hole.y + hole.h * (0.5 + Math.sin(a) * 0.3);
    this.spark(x, y);
  }

  dark(on: boolean): void { this.dimTo = on ? 0.72 : 0; }

  /** Ele entra andando e olha para a peça. */
  async enter(): Promise<void> { await this.walk(this.L.hero, 0.15); }

  /** A dica do mistério: só um pedacinho aparece. */
  async hint(): Promise<void> {
    if (this.find.place === 'sitio') {
      await this.breakAt(0, true);
      this.sweep(1);
      return;
    }
    this.cue('foco');
    await this.focusTo(0);
  }

  /** Acertou: ele trabalha e a peça abre mais um pedaço. `stage` começa em 1; o último abre tudo. */
  async reveal(stage: number): Promise<void> {
    const end = stage >= this.find.beats.length;
    if (this.find.place === 'sitio') {
      const [x] = this.spot(stage);
      const { hole } = this.L;
      // a ponta da picareta cai debaixo do lugar que vai abrir
      const goal = hole.x + (Math.min(x, 600) / this.cover!.width) * hole.w - 46 * (this.texel / this.k);
      await this.walk(Math.max(0.1, Math.min(0.62, this.frac(goal))), 1, 'east');
      await this.strike(stage);
      await this.brush();
    } else {
      await this.walk(this.L.work, 0.75, 'east');
      await this.turn(stage);
    }
    if (end) {
      this.glow = 1;
      this.cue('brilho');
      this.shower();
      void this.tween(1600, (k) => { this.glow = 1 - k; });
    }
    await this.walk(this.L.hero, 0.15, end ? 'south' : 'north');
  }

  /** Ergue, bate (com congelada), a terra racha e cai, e ele volta à guarda. */
  private async strike(stage: number): Promise<void> {
    let fall: Promise<void> = Promise.resolve();
    await this.swing(() => {
      const px = this.texel / this.k;
      const x = this.hero.x + 44 * px;
      const y = this.footY(this.hero.near) - 26 * px;
      for (let n = 0; n < 12; n++) this.bits.push({ x, y, vx: (Math.random() - 0.3) * 320, vy: -80 - Math.random() * 260, life: 0.5, size: 5, color: ['#ffe9b0', '#c98a4a', '#7c4a20'][n % 3]!, grav: 900 });
      fall = this.breakAt(stage, true);
    });
    await fall;
  }

  private spot(stage: number): [number, number, number] {
    return this.find.spots[Math.min(stage, this.find.spots.length - 1)]!;
  }

  /** Os quadradinhos de terra que um passo abre, a partir do que já está aberto. */
  private cellsAt(stage: number): Array<[number, number]> {
    const [sx, sy, r] = this.spot(stage);
    let next: Uint8Array = Uint8Array.from(this.open);
    for (let gy = 0; gy < this.gh; gy++) for (let gx = 0; gx < this.gw; gx++) {
      const x = (gx + 0.5) * CELL;
      const y = (gy + 0.5) * CELL;
      const wob = 0.78 + noise(x / 34 + stage * 7, y / 34) * 0.4;
      if (Math.hypot(x - sx, (y - sy) * 1.12) < r * wob) next[gy * this.gw + gx] = 1;
    }
    for (let i = 0; i < 2; i++) next = this.smooth(next);
    const cells: Array<[number, number]> = [];
    next.forEach((v, i) => { if (v && !this.open[i]) cells.push([i % this.gw, Math.floor(i / this.gw)]); });
    return cells;
  }

  /** Voltou de uma recarregada: a peça já aparece aberta até o passo `stage`, sem terra caindo nem pó. */
  restore(stage: number): void {
    if (this.find.place !== 'sitio') {
      const max = FOCUS.length - 1;
      this.level = stage;
      this.lensN = stage >= max ? 0 : FOCUS[Math.min(max, stage)] || 320;
      this.lens = null;
      return;
    }
    const x = this.cover!.getContext('2d')!;
    for (let s = 0; s <= Math.min(stage, this.find.spots.length - 1); s++) {
      for (const [gx, gy] of this.cellsAt(s)) {
        this.open[gy * this.gw + gx] = 1;
        x.clearRect(gx * CELL, gy * CELL, CELL, CELL);
      }
    }
    this.rim();
  }

  /** A terra racha em volta do ponto, solta em blocos com o desenho dela mesma e cai. */
  private async breakAt(stage: number, crack: boolean): Promise<void> {
    const [sx, sy, r] = this.spot(stage);
    const all = r > 400;
    const cells = this.cellsAt(stage);
    if (crack) {
      const lim = Math.min(r, 150);
      const pts = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + hash(i, stage) * 0.8;
        const line: Array<[number, number]> = [[sx, sy]];
        for (let s = 1; s <= 5; s++) line.push([sx + (Math.cos(a) * lim * s) / 5 + (hash(i, s + stage) - 0.5) * 26, sy + (Math.sin(a) * lim * s) / 5 + (hash(s, i + stage) - 0.5) * 26]);
        return line;
      });
      this.crack = { pts, k: 0 };
      this.cue('racha');
      await this.tween(this.reduced ? 1 : 280, (k) => { if (this.crack) this.crack.k = k; });
      this.crack = null;
    }
    this.loosen(cells, stage, all);
    await this.tween(this.reduced ? 50 : all ? 900 : 640);
  }

  /** Sem quadradinho solto: nem terra boiando no buraco, nem furinho perdido na terra. */
  private smooth(grid: Uint8Array): Uint8Array {
    const { gw, gh } = this;
    return grid.map((v, i) => {
      if (this.open[i]) return 1;
      const x = i % gw;
      const y = Math.floor(i / gw);
      let on = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = Math.max(0, Math.min(gw - 1, x + dx));
        const ny = Math.max(0, Math.min(gh - 1, y + dy));
        on += grid[ny * gw + nx]!;
      }
      return on > 4 ? 1 : on < 4 ? 0 : v;
    });
  }

  private loosen(cells: Array<[number, number]>, stage: number, all: boolean): void {
    if (!cells.length) return;
    const cover = this.cover!;
    const x = cover.getContext('2d')!;
    const { hole } = this.L;
    const sx = hole.w / cover.width;
    const sy = hole.h / cover.height;
    const size = all ? 17 : 10;
    const groups = new Map<string, Array<[number, number]>>();
    for (const c of cells) {
      const key = `${Math.floor(c[0] / size + noise(c[1] / 5, stage) * 0.9)}_${Math.floor(c[1] / size + noise(c[0] / 5, stage + 9) * 0.9)}`;
      const g = groups.get(key);
      if (g) g.push(c);
      else groups.set(key, [c]);
    }
    for (const g of this.reduced ? [] : groups.values()) {
      const x0 = Math.min(...g.map((c) => c[0])) * CELL;
      const y0 = Math.min(...g.map((c) => c[1])) * CELL;
      const x1 = (Math.max(...g.map((c) => c[0])) + 1) * CELL;
      const y1 = (Math.max(...g.map((c) => c[1])) + 1) * CELL;
      const [art, a] = canvasOf((x1 - x0) * sx, (y1 - y0) * sy);
      a.imageSmoothingEnabled = false;
      for (const [gx, gy] of g) a.drawImage(cover, gx * CELL, gy * CELL, CELL, CELL, (gx * CELL - x0) * sx, (gy * CELL - y0) * sy, CELL * sx + 0.6, CELL * sy + 0.6);
      // os de baixo soltam primeiro
      const wait = (1 - y0 / cover.height) * 170 + Math.random() * 120;
      this.chunks.push({ art, x: hole.x + x0 * sx, y: hole.y + y0 * sy, vy: -60 - Math.random() * 90, vx: (Math.random() - 0.5) * 70, wait, land: this.footY(1) - 6 + Math.random() * 30, down: false });
    }
    const d = this.dust!.getContext('2d')!;
    for (const [gx, gy] of cells) {
      // sobra um pó por cima: é ele que o pincel tira
      if (hash(gx + stage, gy) < 0.46) d.drawImage(cover, gx * CELL, gy * CELL, CELL, CELL, gx * CELL, gy * CELL, CELL, CELL);
      this.open[gy * this.gw + gx] = 1;
    }
    for (const [gx, gy] of cells) x.clearRect(gx * CELL, gy * CELL, CELL, CELL);
    this.rim();
  }

  /** Sombra da terra em cima do que abriu: dá a fundura do buraco. */
  private rim(): void {
    const e = this.edge!;
    const x = e.getContext('2d')!;
    x.clearRect(0, 0, e.width, e.height);
    const shut = (gx: number, gy: number): boolean => gx >= 0 && gy >= 0 && gx < this.gw && gy < this.gh && !this.open[gy * this.gw + gx];
    const paint = (color: string, px: number, py: number, w: number, h: number): void => {
      x.fillStyle = color;
      x.fillRect(px, py, w, h);
    };
    for (let gy = 0; gy < this.gh; gy++) for (let gx = 0; gx < this.gw; gx++) {
      if (shut(gx, gy)) continue;
      const px = gx * CELL;
      const py = gy * CELL;
      if (shut(gx, gy - 1)) paint('rgba(28,12,4,.72)', px, py, CELL, CELL);
      else if (shut(gx, gy - 2)) paint('rgba(28,12,4,.4)', px, py, CELL, CELL);
      if (shut(gx - 1, gy)) paint('rgba(28,12,4,.5)', px, py, 3, CELL);
      if (shut(gx, gy + 1)) paint('rgba(255,205,130,.5)', px, py + CELL - 3, CELL, 3);
    }
  }

  /** O pó sai aos poucos, uma parte por passada do pincel. */
  private async brush(): Promise<void> {
    const h = this.hero;
    h.mode = 'duo';
    const passes = 3;
    for (let pass = 0; pass < passes; pass++) {
      this.cue('pincel');
      for (let i = 0; i < STROKE.length; i++) {
        h.col = STROKE[i]![0];
        h.brush = i;
        this.sweep((pass * STROKE.length + i + 1) / (passes * STROKE.length));
        await this.tween(this.reduced ? 20 : 85);
      }
    }
    h.brush = -1;
    h.mode = 'stand';
  }

  private sweep(k: number): void {
    const d = this.dust;
    if (!d) return;
    const x = d.getContext('2d')!;
    const { hole } = this.L;
    for (let gy = 0; gy < this.gh; gy++) for (let gx = 0; gx < this.gw; gx++) {
      if (!this.open[gy * this.gw + gx] || hash(gx * 3, gy * 5) > k) continue;
      x.clearRect(gx * CELL, gy * CELL, CELL, CELL);
      if (!this.reduced && k < 1 && Math.random() < 0.003) this.bits.push({ x: hole.x + (gx * CELL * hole.w) / d.width, y: hole.y + (gy * CELL * hole.h) / d.height, vx: 60 + Math.random() * 90, vy: -30 - Math.random() * 50, life: 0.5, size: 5, color: '#d9a866', grav: 260 });
    }
  }

  /** Gira o volante: passa do ponto, volta e trava no foco novo. */
  private async turn(stage: number): Promise<void> {
    const h = this.hero;
    h.mode = 'duo';
    let on = true;
    void this.focusTo(stage).then(() => { on = false; });
    for (let i = 0; on && this.alive; i++) {
      h.col = [13, 14, 16, 17, 16, 14][i % 6]!;
      this.wheel++;
      if (i % 2) this.cue('foco');
      await this.tween(this.reduced ? 30 : 95);
    }
    this.cue('trava');
    this.shake = this.reduced ? 0 : 3;
    h.mode = 'stand';
  }

  private async focusTo(stage: number): Promise<void> {
    const max = FOCUS.length - 1;
    const size = (i: number): number => FOCUS[Math.max(0, Math.min(max, i))] || 320;
    const from = stage ? size(this.level) : 3;
    const to = size(stage);
    this.level = stage;
    const set = (n: number): void => {
      if (n === this.lensN) return;
      this.lensN = n;
      this.lens = null;
    };
    if (!this.reduced) await this.tween(1150, (k) => {
      // nítido, passa do ponto e volta: é assim que se acha o foco
      const over = to * 1.18;
      const under = Math.max(from, to * 0.8);
      const path = k < 0.6 ? from + (over - from) * ease(k / 0.6) : k < 0.82 ? over + (under - over) * ease((k - 0.6) / 0.22) : under + (to - under) * ease((k - 0.82) / 0.18);
      set(Math.max(3, Math.round(path)));
    });
    set(stage >= max ? 0 : to);
  }

  // ---------- museu ----------

  /** Troca de lugar por baixo do pano (a tela fecha e abre por cima do canvas). */
  goMuseum(): void {
    this.id = 'museu';
    this.lure = false;
    this.chunks = [];
    this.bits = [];
    this.resize();
    this.hero.x = this.at(-0.12);
    this.hero.mode = 'stand';
    this.trophy = -1;
  }

  /** A peça desce na corda até o pedestal. */
  async place(): Promise<void> {
    const walk = this.walk(this.L.hero, 0, 'south');
    await this.tween(this.reduced ? 60 : 1500, (k) => { this.trophy = -(1 - ease(k)); });
    this.trophy = 0;
    this.cue('pousa');
    this.shake = this.reduced ? 0 : 5;
    const { hole } = this.L;
    this.puff(hole.x + hole.w * 0.25, hole.y + hole.h, 10, 1);
    this.puff(hole.x + hole.w * 0.75, hole.y + hole.h, 10, 1);
    this.glow = 1;
    void this.tween(1500, (k) => { this.glow = 1 - k; });
    await walk;
  }

  /** Na sala: a peça do pedestal sobe na corda e a outra desce no lugar dela. */
  async swap(find: Find): Promise<void> {
    if (this.trophy !== null && !this.reduced) await this.tween(620, (k) => { this.trophy = -ease(k); });
    this.find = find;
    this.trophy = -1;
    await this.tween(this.reduced ? 60 : 900, (k) => { this.trophy = -(1 - ease(k)); });
    this.trophy = 0;
    this.cue('pousa');
    this.shake = this.reduced ? 0 : 4;
    const { hole } = this.L;
    this.puff(hole.x + hole.w * 0.3, hole.y + hole.h, 8, 0.8);
    this.puff(hole.x + hole.w * 0.7, hole.y + hole.h, 8, 0.8);
  }

  // ---------- partículas ----------

  private puff(x: number, y: number, n: number, up: number): void {
    this.puffOf(x, y, n, up, this.id === 'sitio' || this.id === 'observatorio' ? ['#e3a868', '#b87434', '#8a4f20'] : ['#e8d9ff', '#b79bd8', '#fff3c4']);
  }

  shower(): void {
    if (this.reduced) return;
    const { hole } = this.L;
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      this.bits.push({ x: hole.x + hole.w / 2 + Math.cos(a) * hole.w * 0.4, y: hole.y + hole.h / 2 + Math.sin(a) * hole.h * 0.4, vx: Math.cos(a) * (120 + Math.random() * 220), vy: Math.sin(a) * 200 - 160, life: 0.8 + Math.random() * 0.6, size: 4 + Math.floor(Math.random() * 2) * 3, color: ['#ffd83d', '#fff6c8', '#ff9a3a'][i % 3]!, grav: 340 });
    }
  }

  // ---------- desenho ----------

  protected draw(): void {
    const c = this.ctx;
    const { L } = this;
    const { jx, jy, world } = this.begin();
    if (this.id === 'observatorio') this.drawLens();
    const bg = this.imgs.get(L.src);
    if (bg) c.drawImage(bg, 0, 0, L.w, L.h);
    if (this.id === 'sitio') this.drawWall();
    if (this.id === 'museu' || this.id === 'sala') this.drawMuseum();
    const w = L.wheel ? this.imgs.get(`${ACHADO_ART}volante.png`) : undefined;
    if (L.wheel && w) c.drawImage(w, (this.wheel % 4) * w.height, 0, w.height, w.height, L.wheel.x - L.wheel.r, L.wheel.y - L.wheel.r, L.wheel.r * 2, L.wheel.r * 2);
    if (this.glow > 0) {
      const gx = L.hole.x + L.hole.w / 2;
      const gy = L.hole.y + L.hole.h / 2;
      const g = c.createRadialGradient(gx, gy, 20, gx, gy, L.hole.w * 0.85);
      g.addColorStop(0, `rgba(255,240,170,${0.75 * this.glow})`);
      g.addColorStop(1, 'rgba(255,220,110,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, L.w, L.h);
    }
    for (const b of this.chunks) c.drawImage(b.art, Math.round(b.x), Math.round(b.y));
    if (this.dim > 0.01) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = `rgba(14,7,3,${this.dim})`;
      c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.drawSage(jx, jy);
    this.drawHero(jx, jy);
    world();
    this.drawBits();
  }

  private drawWall(): void {
    const c = this.ctx;
    const { hole } = this.L;
    const piece = this.imgs.get(pieceSrc(this.find.id));
    if (piece) c.drawImage(piece, hole.x, hole.y, hole.w, hole.h);
    for (const im of [this.dust, this.edge, this.cover]) if (im) c.drawImage(im, hole.x, hole.y, hole.w, hole.h);
    if (!this.crack || !this.cover) return;
    const sx = hole.w / this.cover.width;
    const sy = hole.h / this.cover.height;
    for (const line of this.crack.pts) {
      const n = (line.length - 1) * this.crack.k;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = line[i]!;
        const [bx, by] = line[i + 1]!;
        const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 5);
        const w = Math.max(3, 10 - i * 1.6);
        for (let s = 0; s <= steps * Math.min(1, n - i); s++) {
          const x = hole.x + (ax + ((bx - ax) * s) / steps) * sx;
          const y = hole.y + (ay + ((by - ay) * s) / steps) * sy;
          c.fillStyle = 'rgba(255,210,140,.55)';
          c.fillRect(Math.round(x - w / 2), Math.round(y + w / 2), w, 2);
          c.fillStyle = '#1d0d05';
          c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w);
        }
      }
    }
  }

  /** A imagem em `n` quadradinhos de lado, reduzida pela metade de cada vez: a média fica certa, sem salpico. */
  private blurred(piece: HTMLImageElement, n: number): HTMLCanvasElement {
    let [im, x] = canvasOf(piece.width, piece.height);
    x.drawImage(piece, 0, 0);
    while (im.width > n) {
      const t = Math.max(n, Math.ceil(im.width / 2));
      const [b, bx] = canvasOf(t, t);
      bx.imageSmoothingQuality = 'high';
      bx.drawImage(im, 0, 0, im.width, im.height, 0, 0, t, t);
      im = b;
      x = bx;
    }
    return im;
  }

  private drawLens(): void {
    const c = this.ctx;
    const { hole } = this.L;
    const piece = this.imgs.get(pieceSrc(this.find.id));
    c.fillStyle = '#020a2c';
    c.fillRect(hole.x - 20, hole.y - 20, hole.w + 40, hole.h + 40);
    if (!piece || this.lensN < 0) return;
    if (this.lensN === 0) c.drawImage(piece, hole.x, hole.y, hole.w, hole.h);
    else {
      this.lens ??= this.blurred(piece, this.lensN);
      c.imageSmoothingEnabled = false;
      c.drawImage(this.lens, hole.x, hole.y, hole.w, hole.h);
      c.imageSmoothingEnabled = true;
    }
    const gx = hole.x + hole.w / 2;
    const gy = hole.y + hole.h / 2;
    const g = c.createRadialGradient(gx, gy, hole.w * 0.34, gx, gy, hole.w * 0.52);
    g.addColorStop(0, 'rgba(2,6,30,0)');
    g.addColorStop(1, 'rgba(2,6,30,.85)');
    c.fillStyle = g;
    c.fillRect(hole.x - 20, hole.y - 20, hole.w + 40, hole.h + 40);
  }

  private drawMuseum(): void {
    const c = this.ctx;
    const { hole } = this.L;
    const niches = this.spots();
    this.shelf.slice(0, niches.length).forEach((id, i) => {
      // a que está no pedestal saiu do nicho
      if (this.room && id === this.find.id && this.trophy !== null) return;
      const im = this.imgs.get(trophySrc(id));
      if (!im) return;
      const [x, y] = niches[i]!;
      const s = Math.min(108 / im.width, (this.L.nicheH ?? 118) / im.height);
      c.drawImage(im, x - (im.width * s) / 2, y - im.height * s, im.width * s, im.height * s);
    });
    const im = this.imgs.get(trophySrc(this.find.id));
    if (!im || this.trophy === null) return;
    const s = Math.min(hole.w / im.width, hole.h / im.height);
    const x = hole.x + (hole.w - im.width * s) / 2;
    const top = hole.y + hole.h - im.height * s;
    const y = top + this.trophy * (top + im.height * s - this.cy);
    if (this.trophy < 0) for (const rx of [0.22, 0.78]) {
      const px = Math.round(x + im.width * s * rx);
      c.fillStyle = '#2a1608';
      c.fillRect(px - 5, 0, 10, y + im.height * s * 0.9);
      c.fillStyle = '#b98a4e';
      c.fillRect(px - 2, 0, 5, y + im.height * s * 0.9);
    }
    c.drawImage(im, x, y, im.width * s, im.height * s);
  }
}
