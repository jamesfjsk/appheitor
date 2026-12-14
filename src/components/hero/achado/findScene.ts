// ========================================
// Achado do Dia: a cena (canvas). Só desenho e tempo. Quem decide a pergunta e o acerto é FindGame.tsx.
// O herói é o boneco da criança, com os golpes e gestos desenhados que já existem (dollAct, dollDuo).
// A peça abre de verdade, cada lugar do seu jeito:
// - sítio e ruínas: a terra (ou o ladrilho) racha, cai em pedaços com o próprio desenho e o pincel tira o pó;
// - observatório: a lente sai do borrão e ganha foco aos poucos;
// - oficina: cada parte desce na corda, encaixa e ele prega com a picareta;
// - laboratório: ele gira o registro, a névoa sai pela chaminé e o tanque clareia onde ela saiu;
// - fogueira: ele joga um punhado no fogo, a chama sobe e a sombra no pano ganha cor.
// ========================================

import { ACHADO_ART, SCENES, pieceSrc, trophySrc, type Layout, type SceneId } from '../../../config/achadoArt';
import type { DollLook } from '../../../config/doll';
import type { Find, FindPlace } from '../../../data/achados/types';
import { Stage, STROKE, ease, type StageCue } from './stage';

const CELL = 6;
/** A lente, do borrão ao nítido. 0 = o desenho inteiro. */
const FOCUS = [9, 13, 18, 25, 34, 48, 72, 120, 0];
interface Chunk { art: HTMLCanvasElement; x: number; y: number; vy: number; vx: number; wait: number; land: number; down: boolean }

type Kind = 'terra' | 'lente' | 'corda' | 'nevoa' | 'pano';
const KIND: Record<FindPlace, Kind> = { sitio: 'terra', ruinas: 'terra', observatorio: 'lente', invencoes: 'corda', misturas: 'nevoa', fogueira: 'pano' };
const FIRE = `${ACHADO_ART}fogo.png`;
const FIRE_FRAMES = 6;
/** Uma parte da invenção: o desenho dela e o retângulo que ocupa na peça. */
interface Part { art: HTMLCanvasElement; x: number; y: number; w: number; h: number }
/** Gesto de braço estendido (guiar a corda) e de arremesso, colunas da folha de gestos. */
const REACH = [13, 14, 15, 16, 17, 16, 15, 14];
const THROW = [8, 9, 10, 11, 12];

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
  // oficina: as partes, as que já encaixaram e a que está descendo (y em px da peça, negativo = acima)
  private parts: Part[] = [];
  private placed = new Set<number>();
  private drop: { i: number; y: number } | null = null;
  // laboratório e fogueira: quando cada quadradinho abriu (em ms do relógio da cena; Infinity = fechado)
  private opened: Float64Array = new Float64Array(0);
  private mist: HTMLCanvasElement | null = null;
  private mistData: ImageData | null = null;
  /** Laboratório: onde começa a grade da névoa, em px da peça (cobre o tanque deitado e o em pé). */
  private mistAt = { x: 0, y: 0 };
  // fogueira: a sombra da peça, a cor que já apareceu, o fogo e a chama alta
  private silhouette: HTMLCanvasElement | null = null;
  private paint: HTMLCanvasElement | null = null;
  private shade = 0;
  private flare = 0;
  private emberAt = 0;
  /** Quadradinhos que vão ganhar cor (x, y, quando) e os que acabaram de ganhar, para o clarão. */
  private pend: Array<[number, number, number]> = [];
  private fresh: Array<[number, number, number]> = [];
  /** Quais quadradinhos da peça têm desenho. */
  private ink: Uint8Array = new Uint8Array(0);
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
    const kind = this.kind;
    const own2 = [place.land.cover, place.land.wheel?.src, kind === 'terra' ? `${ACHADO_ART}pincel.png` : undefined, kind === 'pano' ? FIRE : undefined];
    await this.loadStage(look, [
      ...own2.filter((s): s is string => !!s), pieceSrc(this.find.id), own,
      place.land.src, place.tall.src, SCENES.museu.land.src, SCENES.museu.tall.src,
    ], trophies);
    if (!this.alive) return;
    const piece = this.imgs.get(pieceSrc(this.find.id))!;
    if (kind === 'terra') {
      const img = this.imgs.get(place.land.cover!)!;
      const [c, x] = canvasOf(img.width, img.height);
      x.drawImage(img, 0, 0);
      this.cover = c;
      this.dust = canvasOf(img.width, img.height)[0];
      this.edge = canvasOf(img.width, img.height)[0];
      this.grid(img.width, img.height);
    } else if (kind === 'corda') this.cut(piece);
    else if (kind === 'nevoa') {
      // a grade da névoa é presa à peça (em px dela) e cobre os dois tanques: girar a tela não tira a névoa do lugar
      const box = [place.land, place.tall].map((o) => {
        const q = this.fitIn(o);
        return [(o.hole.x - q.x) / q.s, (o.hole.y - q.y) / q.s, (o.hole.x + o.hole.w - q.x) / q.s, (o.hole.y + o.hole.h - q.y) / q.s];
      });
      const x0 = Math.floor(Math.min(box[0]![0]!, box[1]![0]!)) - CELL;
      const y0 = Math.floor(Math.min(box[0]![1]!, box[1]![1]!)) - CELL;
      this.mistAt = { x: x0, y: y0 };
      this.grid(Math.max(box[0]![2]!, box[1]![2]!) + CELL - x0, Math.max(box[0]![3]!, box[1]![3]!) + CELL - y0);
      this.opened = new Float64Array(this.gw * this.gh).fill(Infinity);
      const [m, mx] = canvasOf(this.gw, this.gh);
      this.mist = m;
      this.mistData = mx.createImageData(this.gw, this.gh);
    } else if (kind === 'pano') {
      this.grid(piece.width, piece.height);
      this.opened = new Float64Array(this.gw * this.gh).fill(Infinity);
      const [sh, sx] = canvasOf(piece.width, piece.height);
      sx.drawImage(piece, 0, 0);
      sx.globalCompositeOperation = 'source-in';
      sx.fillStyle = '#4a2a14';
      sx.fillRect(0, 0, piece.width, piece.height);
      this.silhouette = sh;
      this.paint = canvasOf(piece.width, piece.height)[0];
      const [, ix] = canvasOf(piece.width, piece.height);
      ix.drawImage(piece, 0, 0);
      const d = ix.getImageData(0, 0, piece.width, piece.height).data;
      this.ink = new Uint8Array(this.gw * this.gh);
      for (let y = 0; y < piece.height; y += 2) for (let x = 0; x < piece.width; x += 2) if (d[(y * piece.width + x) * 4 + 3]! > 0) this.ink[Math.floor(y / CELL) * this.gw + Math.floor(x / CELL)] = 1;
    }
    this.start();
  }

  private get kind(): Kind { return KIND[this.find.place]; }

  private grid(w: number, h: number): void {
    this.gw = Math.ceil(w / CELL);
    this.gh = Math.ceil(h / CELL);
    this.open = new Uint8Array(this.gw * this.gh);
  }

  /** Oficina: corta a peça em partes, uma por passo. Cada quadradinho vai para a abertura mais perto dele. */
  private cut(piece: HTMLImageElement): void {
    const [all, ax] = canvasOf(piece.width, piece.height);
    ax.drawImage(piece, 0, 0);
    const px = ax.getImageData(0, 0, piece.width, piece.height).data;
    const boxes = this.find.boxes ?? [];
    // um quadradinho fora de todas as caixas vai para a mais perto: lasca solta nunca desce sozinha
    const owner = (x: number, y: number): number => {
      let best = 0;
      let area = Infinity;
      let near = Infinity;
      boxes.forEach(([bx, by, bw, bh], i) => {
        if (x >= bx && x < bx + bw && y >= by && y < by + bh) {
          if (bw * bh < area) { area = bw * bh; best = i; }
          return;
        }
        if (area < Infinity) return;
        const d = Math.hypot(Math.max(bx - x, 0, x - bx - bw), Math.max(by - y, 0, y - by - bh));
        if (d < near) { near = d; best = i; }
      });
      return best;
    };
    const cells = Array.from({ length: Math.max(1, boxes.length) }, () => [] as Array<[number, number]>);
    for (let y = 0; y < piece.height; y += CELL) for (let x = 0; x < piece.width; x += CELL) {
      let ink = false;
      for (let yy = y; yy < Math.min(piece.height, y + CELL) && !ink; yy++) for (let xx = x; xx < Math.min(piece.width, x + CELL); xx++) if (px[(yy * piece.width + xx) * 4 + 3]! > 0) { ink = true; break; }
      if (ink) cells[owner(x + CELL / 2, y + CELL / 2)]!.push([x, y]);
    }
    this.parts = cells.map((list) => {
      if (!list.length) return { art: canvasOf(1, 1)[0], x: 0, y: 0, w: 0, h: 0 };
      const x0 = Math.min(...list.map((c) => c[0]));
      const y0 = Math.min(...list.map((c) => c[1]));
      const x1 = Math.max(...list.map((c) => c[0])) + CELL;
      const y1 = Math.max(...list.map((c) => c[1])) + CELL;
      const [art, a] = canvasOf(x1 - x0, y1 - y0);
      for (const [x, y] of list) a.drawImage(all, x, y, CELL, CELL, x - x0, y - y0, CELL, CELL);
      return { art, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    });
  }

  /** Onde a peça fica desenhada no buraco: inteira, apoiada embaixo (oficina, laboratório) ou no meio (pano). */
  private fit(): { x: number; y: number; s: number } { return this.fitIn(this.L); }

  private fitIn(L: Layout): { x: number; y: number; s: number } {
    const piece = this.imgs.get(pieceSrc(this.find.id));
    const { hole } = L;
    if (!piece) return { x: hole.x, y: hole.y, s: 1 };
    const pad = this.kind === 'nevoa' ? 0.9 : 0.96;
    const s = Math.min((hole.w * pad) / piece.width, (hole.h * pad) / piece.height);
    const x = hole.x + (hole.w - piece.width * s) / 2;
    const y = this.kind === 'pano' ? hole.y + (hole.h - piece.height * s) / 2 : hole.y + hole.h - piece.height * s - (this.kind === 'nevoa' ? 6 : 0);
    return { x, y, s };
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
        this.cue(this.L.tiles ? 'pedra' : 'cai');
      }
    }
    this.chunks = this.chunks.filter((c) => !c.down);
    this.dim += (this.dimTo - this.dim) * Math.min(1, s * 7);
    if (this.lure && !this.reduced && this.now > this.lureAt) {
      this.lureAt = this.now + 420;
      this.twinkle();
    }
    this.flare = Math.max(0, this.flare - s * 0.9);
    if (this.pend.length && this.paint) {
      const piece = this.imgs.get(pieceSrc(this.find.id))!;
      const x = this.paint.getContext('2d')!;
      this.pend = this.pend.filter(([gx, gy, t]) => {
        if (t > this.now) return true;
        x.drawImage(piece, gx * CELL, gy * CELL, CELL, CELL, gx * CELL, gy * CELL, CELL, CELL);
        if (this.ink[gy * this.gw + gx]) this.fresh.push([gx, gy, t]);
        return false;
      });
    }
    if (this.fresh.length) this.fresh = this.fresh.filter((q) => this.now - q[2] < 400);
    // brasas sobem do fogo; com a chama alta, muitas
    const { fire } = this.L;
    if (fire && this.id === this.find.place && !this.reduced && this.now > this.emberAt) {
      this.emberAt = this.now + (this.flare > 0.2 ? 40 : 260);
      this.bits.push({ x: fire.x + (Math.random() - 0.5) * 60, y: fire.y - 60 - Math.random() * 50, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90 - this.flare * 160, life: 0.7 + Math.random() * 0.6, size: Math.random() < 0.3 ? 5 : 3, color: ['#ffd83d', '#ff9a3a', '#fff3c4'][Math.floor(Math.random() * 3)]!, grav: -20 });
    }
  }

  // ---------- o que a partida pede ----------

  beckon(on: boolean): void { this.lure = on; }

  /** Um brilho em cruz em cima do pedacinho que apareceu (ou dentro da lente). */
  private twinkle(): void {
    const { hole } = this.L;
    const a = Math.random() * Math.PI * 2;
    // oficina, laboratório e fogueira: em cima do pedaço da dica, em px da peça
    if (this.kind === 'corda' || this.kind === 'nevoa' || this.kind === 'pano') {
      const box = this.find.boxes?.[0];
      const [px, py, pr] = box ? [box[0] + box[2] / 2, box[1] + box[3] / 2, Math.min(box[2], box[3]) / 2] : this.spot(0);
      const f = this.fit();
      this.spark(f.x + (px + Math.cos(a) * pr * 0.75) * f.s, f.y + (py + Math.sin(a) * pr * 0.75) * f.s);
      return;
    }
    const [sx, sy, r] = this.cover ? this.spot(0) : [0, 0, 0];
    const x = this.cover ? hole.x + ((sx + Math.cos(a) * r * 0.75) / this.cover.width) * hole.w : hole.x + hole.w * (0.5 + Math.cos(a) * 0.3);
    const y = this.cover ? hole.y + ((sy + Math.sin(a) * r * 0.75) / this.cover.height) * hole.h : hole.y + hole.h * (0.5 + Math.sin(a) * 0.3);
    this.spark(x, y);
  }

  dark(on: boolean): void { this.dimTo = on ? 0.72 : 0; }

  /** Ele entra andando e olha para a peça. */
  async enter(): Promise<void> { await this.walk(this.L.hero, 0.15); }

  /** A dica do mistério: só um pedacinho aparece. */
  async hint(): Promise<void> {
    const kind = this.kind;
    if (kind === 'terra') {
      await this.breakAt(0, true);
      this.sweep(1);
      return;
    }
    if (kind === 'corda') return this.lower(0);
    if (kind === 'nevoa') {
      this.puffVent();
      return this.clear(0);
    }
    if (kind === 'pano') {
      // a chama sobe sozinha e a sombra aparece no pano
      this.flare = 1;
      this.cue('chama');
      await this.tween(this.reduced ? 1 : 700, (k) => { this.shade = ease(k); });
      this.shade = 1;
      this.cue('tinta');
      return this.clear(0);
    }
    this.cue('foco');
    await this.focusTo(0);
  }

  /** Acertou: ele trabalha e a peça abre mais um pedaço. `stage` começa em 1; o último abre tudo. */
  async reveal(stage: number): Promise<void> {
    const end = stage >= this.find.beats.length;
    const kind = this.kind;
    if (kind === 'terra') {
      const [x] = this.spot(stage);
      const { hole } = this.L;
      // a ponta da picareta cai debaixo do lugar que vai abrir
      const goal = hole.x + (Math.min(x, this.cover!.width - 100) / this.cover!.width) * hole.w - 46 * (this.texel / this.k);
      await this.walk(Math.max(0.1, Math.min(0.62, this.frac(goal))), 1, 'east');
      await this.strike(stage);
      await this.brush();
    } else if (kind === 'corda') {
      // ele fica embaixo de onde a parte vai encaixar, guia a corda e prega
      const part = this.parts[Math.min(stage, this.parts.length - 1)];
      const f = this.fit();
      const mid = part && part.w ? f.x + (part.x + part.w / 2) * f.s : this.L.hole.x + this.L.hole.w / 2;
      // ele fica à esquerda da parte e olha para ela; perto da beirada (onde está o Sábio) fica à direita e vira
      const want = this.frac(mid - 70 * (this.texel / this.k));
      const back = want < 0.24;
      await this.walk(back ? Math.min(0.7, this.frac(mid + 70 * (this.texel / this.k))) : Math.min(0.7, want), 1, 'east');
      this.hero.left = back;
      await this.lower(stage);
      if (part && part.w) await this.swing(() => {
        const sx = f.x + (part.x + part.w * 0.3) * f.s;
        const sy = f.y + (part.y + part.h) * f.s;
        this.spark(sx, sy - 6);
        if (!this.reduced) for (let n = 0; n < 10; n++) this.bits.push({ x: sx, y: sy - 6, vx: (Math.random() - 0.5) * 300, vy: -60 - Math.random() * 200, life: 0.4, size: 4, color: ['#fff6c8', '#ffd83d', '#ff9a3a'][n % 3]!, grav: 900 });
      });
      this.hero.mode = 'stand';
      this.hero.left = false;
    } else if (kind === 'nevoa') {
      await this.walk(() => this.frac(this.L.wheel!.x - this.L.wheel!.r - 14 * (this.texel / this.k)), 0.75, 'east');
      await this.valve(stage);
    } else if (kind === 'pano') {
      await this.walk(() => this.frac(this.L.fire!.x + 95 * (this.texel / this.k)), 0.9, 'east');
      await this.toss(stage);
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
    let [sx, sy, r] = this.spot(stage);
    const fresh = (keep: (x: number, y: number) => boolean): Array<[number, number]> => {
      const out: Array<[number, number]> = [];
      for (let gy = 0; gy < this.gh; gy++) for (let gx = 0; gx < this.gw; gx++) if (!this.open[gy * this.gw + gx] && keep((gx + 0.5) * CELL, (gy + 0.5) * CELL)) out.push([gx, gy]);
      return out;
    };
    if (r > 400) return fresh(() => true);
    // ruínas: cai o ladrilho inteiro em que a abertura está (e os que tiverem o meio dentro do raio)
    const { tiles } = this.L;
    if (tiles) {
      const pick = tiles.filter(([x, y, w, h]) => (sx >= x && sx < x + w && sy >= y && sy < y + h) || Math.hypot(x + w / 2 - sx, y + h / 2 - sy) < r);
      return fresh((x, y) => pick.some(([tx, ty, tw, th]) => x >= tx && x < tx + tw && y >= ty && y < ty + th));
    }
    // laboratório: a abertura vem em px da peça, e a grade começa um pouco antes dela
    if (this.kind === 'nevoa') {
      sx -= this.mistAt.x;
      sy -= this.mistAt.y;
    }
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
    const kind = this.kind;
    if (kind === 'corda') {
      for (let s = 0; s <= stage; s++) this.placed.add(s);
      return;
    }
    if (kind === 'nevoa' || kind === 'pano') {
      this.shade = 1;
      for (let s = 0; s <= Math.min(stage, this.find.spots.length - 1); s++) for (const [gx, gy] of this.cellsAt(s)) {
        this.open[gy * this.gw + gx] = 1;
        this.opened[gy * this.gw + gx] = -1e9;
      }
      if (kind === 'pano') this.repaint();
      return;
    }
    if (kind !== 'terra') {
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
      const lim = this.L.tiles && !all ? 72 : Math.min(r, 150);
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

  // ---------- oficina ----------

  /** Uma parte desce na corda, passa um pouco do ponto, volta e encaixa. Ele guia com o braço. */
  private async lower(i: number): Promise<void> {
    const part = this.parts[i];
    if (!part || !part.w || this.placed.has(i)) {
      this.placed.add(i);
      return;
    }
    const f = this.fit();
    // começa acima da tela que aparece
    const start = -(f.y + (part.y + part.h) * f.s - this.cy + 40) / f.s;
    const h = this.hero;
    let on = true;
    if (h.mode === 'stand') {
      h.mode = 'duo';
      void (async () => {
        for (let n = 0; on && this.alive; n++) {
          h.col = REACH[n % REACH.length]!;
          await this.tween(this.reduced ? 20 : 120);
        }
      })();
    }
    this.cue('desce');
    this.drop = { i, y: start };
    await this.tween(this.reduced ? 60 : 1400, (k) => {
      const y = k < 0.82 ? start * (1 - ease(k / 0.82)) : 7 * Math.sin((Math.PI * (k - 0.82)) / 0.18);
      this.drop = { i, y };
    });
    on = false;
    this.drop = null;
    this.placed.add(i);
    this.cue('pousa');
    this.shake = this.reduced ? 0 : 4;
    this.puff(f.x + (part.x + part.w / 2) * f.s, f.y + (part.y + part.h) * f.s, 8, 0.6);
    if (h.mode === 'duo') h.mode = 'stand';
  }

  // ---------- laboratório e fogueira ----------

  /** Abre os quadradinhos de um passo, do meio para fora. Quem desenha decide o que "aberto" mostra. */
  private async clear(stage: number): Promise<void> {
    const cells = this.cellsAt(stage);
    if (!cells.length) return;
    const mx = cells.reduce((a, c) => a + c[0], 0) / cells.length;
    const my = cells.reduce((a, c) => a + c[1], 0) / cells.length;
    const far = Math.max(1, ...cells.map(([x, y]) => Math.hypot(x - mx, y - my)));
    const ms = this.reduced ? 0 : this.kind === 'pano' ? 750 : 950;
    for (const [gx, gy] of cells) {
      const i = gy * this.gw + gx;
      const t = this.now + (Math.hypot(gx - mx, gy - my) / far) * ms + hash(gx, gy) * 120;
      this.open[i] = 1;
      this.opened[i] = t;
      if (this.kind === 'pano') this.pend.push([gx, gy, t]);
    }
    await this.tween(ms + 450);
  }

  /** A névoa escapa pela chaminé. */
  private puffVent(): void {
    const v = this.L.vent;
    if (!v || this.reduced) return;
    this.cue('sopro');
    // a chaminé pode ficar acima do que a tela mostra: o sopro nasce onde dá para ver
    const vy = Math.max(v.y + 10, this.cy + 40);
    for (let i = 0; i < 14; i++) this.bits.push({ x: v.x + (Math.random() - 0.5) * 18, y: vy, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 80, life: 0.9 + Math.random() * 0.7, size: 6 + Math.floor(Math.random() * 2) * 4, color: ['#9fe8c4', '#c6f5dc', '#7fd6b0'][i % 3]!, grav: -30 });
  }

  /** Gira o registro: a névoa sai em sopros e o tanque clareia. */
  private async valve(stage: number): Promise<void> {
    const h = this.hero;
    h.mode = 'duo';
    let on = true;
    this.puffVent();
    void this.clear(stage).then(() => { on = false; });
    for (let i = 0; on && this.alive; i++) {
      h.col = [13, 14, 16, 17, 16, 14][i % 6]!;
      this.wheel++;
      if (i % 2) this.cue('registro');
      if (i % 5 === 4) this.puffVent();
      await this.tween(this.reduced ? 30 : 95);
    }
    this.cue('trava');
    h.mode = 'stand';
  }

  /** Joga um punhado no fogo: a chama sobe e as faíscas voam até o pano, onde a cor aparece. */
  private async toss(stage: number): Promise<void> {
    const h = this.hero;
    const fire = this.L.fire!;
    const px = this.texel / this.k;
    h.mode = 'duo';
    h.left = true;
    for (const c of THROW.slice(0, 3)) {
      h.col = c;
      await this.tween(this.reduced ? 20 : 120);
    }
    const hx = h.x - 30 * px;
    const hy = this.footY(h.near) - 70 * px;
    this.cue('joga');
    if (!this.reduced) for (let n = 0; n < 9; n++) this.bits.push({ x: hx, y: hy, vx: (fire.x - hx) / 0.45 + (Math.random() - 0.5) * 50, vy: (fire.y - 50 - hy) / 0.45 - 0.5 * 900 * 0.45, life: 0.45, size: 4, color: ['#e8d9ff', '#fff3c4', '#b79bd8'][n % 3]!, grav: 900 });
    for (const c of THROW.slice(3)) {
      h.col = c;
      await this.tween(this.reduced ? 20 : 100);
    }
    await this.tween(this.reduced ? 1 : 260);
    this.flare = 1;
    this.cue('chama');
    this.shake = this.reduced ? 0 : 3;
    // as faíscas saem da chama e caem no pedaço do pano que vai ganhar cor
    const f = this.fit();
    const [sx, sy, r] = this.spot(stage);
    const tx = r > 400 ? this.L.hole.x + this.L.hole.w / 2 : f.x + sx * f.s;
    const ty = r > 400 ? this.L.hole.y + this.L.hole.h / 2 : f.y + sy * f.s;
    const T = 0.7;
    if (!this.reduced) for (let n = 0; n < 26; n++) {
      const x0 = fire.x + (Math.random() - 0.5) * 30;
      const y0 = fire.y - 90;
      const gx = tx + (Math.random() - 0.5) * 60;
      const gy = ty + (Math.random() - 0.5) * 60;
      this.bits.push({ x: x0, y: y0, vx: (gx - x0) / T, vy: (gy - y0) / T - 0.5 * 300 * T, life: T + 0.05, size: n % 4 ? 4 : 6, color: ['#ffd83d', '#fff6c8', '#ff9a3a'][n % 3]!, grav: 300 });
    }
    await this.tween(this.reduced ? 1 : T * 1000);
    h.mode = 'stand';
    h.left = false;
    this.cue('tinta');
    await this.clear(stage);
  }

  /** Volta de uma recarregada: a cor que já tinha aparecido. */
  private repaint(): void {
    const piece = this.imgs.get(pieceSrc(this.find.id));
    if (!piece || !this.paint) return;
    const x = this.paint.getContext('2d')!;
    this.opened.forEach((t, i) => { if (t <= this.now) x.drawImage(piece, (i % this.gw) * CELL, Math.floor(i / this.gw) * CELL, CELL, CELL, (i % this.gw) * CELL, Math.floor(i / this.gw) * CELL, CELL, CELL); });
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
    const DUST: Partial<Record<SceneId, string[]>> = {
      sitio: ['#e3a868', '#b87434', '#8a4f20'], observatorio: ['#e3a868', '#b87434', '#8a4f20'], fogueira: ['#e3a868', '#b87434', '#8a4f20'],
      ruinas: ['#d8cfb6', '#9c937c', '#6b6452'], invencoes: ['#f0d6a0', '#c79a5a', '#8a5a2a'], misturas: ['#c6f5dc', '#9fe8c4', '#b79bd8'],
    };
    this.puffOf(x, y, n, up, DUST[this.id] ?? ['#e8d9ff', '#b79bd8', '#fff3c4']);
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
    const here = this.id === this.find.place && !this.room;
    const kind = this.kind;
    if (here && kind === 'lente') this.drawLens();
    const bg = this.imgs.get(L.src);
    if (bg) c.drawImage(bg, 0, 0, L.w, L.h);
    if (here && kind === 'terra') this.drawWall();
    if (here && kind === 'corda') this.drawParts();
    if (here && kind === 'nevoa') this.drawTank();
    if (here && kind === 'pano') this.drawCloth();
    if (this.id === 'museu' || this.id === 'sala') this.drawMuseum();
    const w = L.wheel ? this.imgs.get(L.wheel.src) : undefined;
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

  private drawParts(): void {
    const c = this.ctx;
    const f = this.fit();
    this.parts.forEach((p, i) => { if (p.w && this.placed.has(i)) c.drawImage(p.art, f.x + p.x * f.s, f.y + p.y * f.s, p.w * f.s, p.h * f.s); });
    const p = this.drop ? this.parts[this.drop.i] : undefined;
    if (!p || !p.w || !this.drop) return;
    const x = f.x + p.x * f.s;
    const y = f.y + (p.y + this.drop.y) * f.s;
    // a corda desce de um gancho na viga e prende no meio da parte
    const rx = Math.round(x + (p.w * f.s) / 2);
    const end = y + Math.min(24, p.h * f.s * 0.3);
    // enquanto a parte ainda está acima da viga, a corda vem do alto da tela
    const beam = this.L.beam && end > this.L.beam + 30 ? Math.max(this.L.beam, this.cy - 10) : undefined;
    const top = beam ?? this.cy - 10;
    const len = Math.max(0, end - top);
    c.fillStyle = '#2a1608';
    c.fillRect(rx - 5, top, 10, len);
    c.fillStyle = '#b98a4e';
    c.fillRect(rx - 2, top, 5, len);
    if (beam !== undefined && top === this.L.beam) {
      c.fillStyle = '#2a1608';
      c.fillRect(rx - 13, top - 6, 26, 16);
      c.fillStyle = '#d9a43c';
      c.fillRect(rx - 10, top - 3, 20, 10);
      c.fillStyle = '#7a4d14';
      c.fillRect(rx - 3, top, 6, 4);
    }
    c.drawImage(p.art, x, y, p.w * f.s, p.h * f.s);
  }

  /** O tanque: a peça no fundo e a névoa por cima, em quadradinhos que se mexem devagar. */
  private drawTank(): void {
    const c = this.ctx;
    const { hole } = this.L;
    const piece = this.imgs.get(pieceSrc(this.find.id));
    const f = this.fit();
    if (piece) c.drawImage(piece, f.x, f.y, piece.width * f.s, piece.height * f.s);
    const m = this.mist;
    const d = this.mistData;
    if (!m || !d) return;
    const t = this.reduced ? 0 : this.now / 1000;
    const a = d.data;
    const TONES = [[112, 204, 168], [150, 228, 192], [196, 244, 218]] as const;
    for (let gy = 0; gy < this.gh; gy++) for (let gx = 0; gx < this.gw; gx++) {
      const i = gy * this.gw + gx;
      const o = this.opened[i]!;
      const al = o > this.now ? 1 : Math.max(0, 1 - (this.now - o) / 520);
      const p = i * 4;
      if (al <= 0) {
        a[p + 3] = 0;
        continue;
      }
      const n = noise(gx / 7 + t * 0.35, gy / 7 - t * 0.22) * 0.65 + noise(gx / 3 - t * 0.5, gy / 3 + 40) * 0.35;
      const tone = TONES[n < 0.42 ? 0 : n < 0.6 ? 1 : 2];
      a[p] = tone[0];
      a[p + 1] = tone[1];
      a[p + 2] = tone[2];
      a[p + 3] = Math.round(238 * al);
    }
    m.getContext('2d')!.putImageData(d, 0, 0);
    c.save();
    c.beginPath();
    c.rect(hole.x, hole.y, hole.w, hole.h);
    c.clip();
    c.imageSmoothingEnabled = false;
    c.drawImage(m, f.x + this.mistAt.x * f.s, f.y + this.mistAt.y * f.s, this.gw * CELL * f.s, this.gh * CELL * f.s);
    c.restore();
  }

  /** O pano: o fogo, a luz dele, a sombra da peça e a cor que já apareceu. */
  private drawCloth(): void {
    const c = this.ctx;
    const { hole, fire } = this.L;
    const piece = this.imgs.get(pieceSrc(this.find.id));
    if (piece) {
      const f = this.fit();
      const w = piece.width * f.s;
      const h = piece.height * f.s;
      if (this.shade > 0 && this.silhouette) {
        c.globalAlpha = 0.78 * this.shade;
        const sh = Math.min(this.silhouette.height, this.find.shadowTo ?? this.silhouette.height);
        c.drawImage(this.silhouette, 0, 0, this.silhouette.width, sh, f.x, f.y, w, sh * f.s);
        c.globalAlpha = 1;
      }
      if (this.paint) c.drawImage(this.paint, f.x, f.y, w, h);
      const cs = CELL * f.s;
      for (const [gx, gy, t0] of this.fresh) {
        const age = (this.now - t0) / 400;
        if (age < 0 || age > 1) continue;
        c.fillStyle = `rgba(255,236,170,${0.75 * (1 - age)})`;
        c.fillRect(f.x + gx * cs, f.y + gy * cs, cs + 0.6, cs + 0.6);
      }
    }
    if (this.flare > 0) {
      c.fillStyle = `rgba(255,200,120,${0.16 * this.flare})`;
      c.fillRect(hole.x, hole.y, hole.w, hole.h);
    }
    const im = this.imgs.get(FIRE);
    if (!fire || !im) return;
    const fw = im.width / FIRE_FRAMES;
    const frame = this.reduced ? 0 : Math.floor(this.now / (this.flare > 0.2 ? 70 : 115)) % FIRE_FRAMES;
    const g = c.createRadialGradient(fire.x, fire.y - 50, 10, fire.x, fire.y - 50, 170 + 90 * this.flare);
    g.addColorStop(0, `rgba(255,190,90,${0.32 + 0.4 * this.flare})`);
    g.addColorStop(1, 'rgba(255,150,60,0)');
    c.fillStyle = g;
    c.fillRect(fire.x - 300, fire.y - 360, 600, 460);
    c.imageSmoothingEnabled = false;
    c.drawImage(im, frame * fw, 0, fw, im.height, Math.round(fire.x - fw / 2), Math.round(fire.y - im.height), fw, im.height);
    c.imageSmoothingEnabled = true;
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
