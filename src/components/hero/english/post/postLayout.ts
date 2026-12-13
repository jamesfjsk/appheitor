// Onde cada coisa do posto do Olheiro fica, em pixel de tela, para cada formato de janela.
import { useEffect, useState } from 'react';
import { crisp } from '../../lab/Sheet';

export interface Spot { x: number; y: number }
export interface PostLayout {
  W: number; H: number;
  kind: 'alta' | 'baixa' | 'larga';
  /** Escala dos bonecos e do falcão. */
  s: number; bird: number;
  bg: { k: number; x: number; y: number };
  paper: { left: number; top: number; width: number; height: number };
  /** Luneta: centro e diâmetro, escrevendo e olhando a pintura. */
  ring: { write: Spot & { d: number }; paint: Spot & { d: number } };
  /** Quadro da pintura: meio e topo. */
  frame: Spot & { w: number };
  /** A fala: meio, topo e largura. */
  say: { write: Spot & { w: number }; paint: Spot & { w: number } };
  feet: number;
  olheiro: { write: number; paint: number };
  hero: { write: number; paint: number };
  /** Onde o falcão pisa. */
  perch: Spot;
}

const FRAME_K = 86 / 70;

/** `tall`: montar, escrever com palavras e responder a uma pergunta pedem um papel mais alto. `ask`: a pergunta ocupa o alto do papel. */
export function postFor(W: number, H: number, tall = false, ask = false): PostLayout {
  const more = tall;
  const kind = W < H ? 'alta' : H < 520 ? 'baixa' : 'larga';
  const k = Math.max(W / 1536, H / 864);
  const bg = { k, x: (W - 1536 * k) / 2, y: H - 864 * k };
  if (kind === 'alta') {
    // em pé, a pergunta toma duas linhas: o papel cresce e a luneta sobe (o botão de sair fica no canto, fora dela)
    const height = Math.round(Math.min(more ? 350 : 310, H * (more ? 0.42 : 0.37))) + (ask ? 72 : 0);
    const paper = { left: 6, top: H - height - 6, width: W - 12, height };
    const top = ask ? 14 : 66, ptop = 66; // a pergunta só existe enquanto ele escreve
    const d = Math.round(Math.min(W * 0.62, H * 0.3, ask ? paper.top - top - 118 : Infinity)), dp = Math.round(W * 0.45);
    const s = crisp(Math.max(1.5, Math.min(3, (paper.top - d - 100) / 62)));
    // luneta na esquerda e quadro à direita, que termina antes do botão de sair (no canto, 60 px)
    const w = Math.round(Math.min(W * 0.46, (H * 0.31) / FRAME_K, W - 62 - (8 + dp) - 8));
    return {
      W, H, kind, s, bird: s, bg, paper, feet: paper.top + 6,
      ring: { write: { x: W / 2, y: top, d }, paint: { x: 8 + dp / 2, y: ptop + (w * FRAME_K - dp) * 0.75, d: dp } },
      frame: { x: W - 62 - w / 2, y: ptop - 6, w },
      say: { write: { x: W / 2, y: top + d + 2, w: W - 20 }, paint: { x: W / 2, y: ptop + Math.max(w * FRAME_K, dp) + 2, w: W - 20 } },
      olheiro: { write: W * 0.16, paint: W * 0.16 }, hero: { write: W * 0.5, paint: W * 0.5 }, perch: { x: Math.min(W * 0.84, W - 28 * s), y: paper.top + 8 },
    };
  }
  if (kind === 'baixa') {
    const height = Math.round(Math.max(146, H * (more ? 0.48 : 0.42)));
    const paper = { left: 8, top: H - height - 4, width: W - 16, height };
    const d = Math.round(Math.min(paper.top - 6, W * 0.3)), w = Math.round((paper.top - 2) / FRAME_K);
    const s = crisp(Math.max(1.5, Math.min(3, (paper.top - 60) / 64)));
    const x = Math.round(d / 2 + 8);
    return {
      W, H, kind, s, bird: s, bg, paper, feet: paper.top + 8,
      ring: { write: { x, y: 4, d }, paint: { x, y: 4, d } },
      frame: { x: d + w / 2 + 18, y: -4, w },
      say: { write: { x: (d + 16 + W - 64) / 2, y: 8, w: W - d - 96 }, paint: { x: (d + w + 24 + W - 60) / 2, y: 8, w: W - d - w - 96 } },
      olheiro: { write: W * 0.42, paint: Math.max(W * 0.42, d + w + 60) }, hero: { write: W * 0.6, paint: W * 0.7 }, perch: { x: W * 0.86, y: paper.top + 8 },
    };
  }
  const height = Math.round(Math.max(more ? 226 : 206, Math.min(272, H * 0.33)));
  const width = Math.round(Math.min(W - 40, 1020));
  const paper = { left: Math.round((W - width) / 2), top: H - height - 10, width, height };
  const room = paper.top - 64; // luneta e quadro, com a fala embaixo
  const s = crisp(Math.max(2, Math.min(5, paper.top / 128)));
  const d = Math.round(Math.min(W * 0.37, room)), dp = Math.round(Math.min(W * 0.3, room));
  const w = Math.round(Math.min(W * 0.3, (room + 6) / FRAME_K));
  const perch = { x: bg.x + 1378 * k, y: bg.y + 404 * k };
  return {
    W, H, kind, s, bird: s, bg, paper, feet: paper.top + 10,
    ring: { write: { x: W * 0.47, y: 8, d }, paint: { x: W * 0.33, y: 8 + (d - dp) / 2, d: dp } },
    frame: { x: W * 0.635, y: -2, w },
    say: { write: { x: W * 0.47, y: 8 + d + 4, w: W * 0.52 }, paint: { x: W * 0.49, y: Math.max(8 + (d + dp) / 2, w * FRAME_K) + 4, w: W * 0.52 } },
    olheiro: { write: W * 0.125, paint: W * 0.125 }, hero: { write: W * 0.765, paint: W * 0.825 }, perch: { x: Math.min(perch.x, W - 30 * s), y: perch.y },
  };
}

export function usePost(tall: boolean, ask = false): PostLayout {
  const [l, set] = useState(() => postFor(innerWidth, innerHeight, tall, ask));
  useEffect(() => {
    // a fase mudou o papel (a pergunta saiu): refaz com o último tamanho aceito, nunca com a janela encolhida pelo teclado
    set((p) => postFor(p.W, p.H, tall, ask));
    let w = innerWidth;
    const f = (): void => {
      // o teclado do celular encolhe a janela; a cena fica onde está
      if (innerWidth === w && document.activeElement instanceof HTMLTextAreaElement) return;
      w = innerWidth;
      set(postFor(innerWidth, innerHeight, tall, ask));
    };
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [tall, ask]);
  return l;
}

/** Quanto o teclado do celular cobre embaixo: o papel sobe isso. */
export function useKeyboard(): number {
  const [kb, set] = useState(0);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return undefined;
    const f = (): void => { const n = Math.round(window.innerHeight - v.height - v.offsetTop); set(n > 120 ? n : 0); };
    v.addEventListener('resize', f);
    v.addEventListener('scroll', f);
    return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); };
  }, []);
  return kb;
}
