// ========================================
// Achado do Dia: o erro ensina com objetos, na própria cena escurecida. Primeiro por que a escolha dele
// não serve, depois o caminho. O Sábio narra; o desenho só segue quando a fala termina. No fim ele
// volta à pergunta e responde: a lição nunca responde por ele.
// ========================================

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { objSrc } from '../../../config/achadoArt';
import type { Dial, FindAsk, Order } from '../../../data/achados/types';
import type { TunnelViz } from '../../../data/tunnel/types';
import { BOXED, dialTrap, trapOf, withoutAnswer, type Reply } from '../../../services/achado/session';
import { readMs } from '../../../services/village/tunnel';
import LessonArt, { stepMs } from '../english/tunnel/LessonArt';
import { Rich } from '../english/tunnel/Rich';
import type { AchadoSound } from './achadoSfx';

interface Props {
  ask: FindAsk;
  reply: Reply;
  /** Já errou esta antes: agora o desenho mostra até o fim. */
  again: boolean;
  hero: React.ReactNode;
  speak: (text: string) => Promise<boolean>;
  hush: () => void;
  sfx: (s: AchadoSound, i?: number) => void;
  onDone: () => void;
}

interface Moment {
  text: string;
  /** O que o Sábio fala, quando a frase está no meio da cena e não no alto. */
  say?: string;
  /** Tempo do desenho deste momento. */
  ms: number;
  node: (size: [number, number]) => React.ReactNode;
}

const MIN_LOOK = 800;
const BREATH = 350;
/** Sinais desenhados em quadradinhos, grossos como o resto do mundo. */
const SIGNS: Record<string, string[]> = {
  '→': ['......#....', '......##...', '#########..', '##########.', '###########', '##########.', '#########..', '......##...', '......#....'],
  '=': ['##########', '##########', '##########', '..........', '..........', '##########', '##########', '##########'],
  '≠': ['.......##.', '......###.', '##########', '##########', '....###...', '...###....', '##########', '##########', '.###......', '.##.......'],
  '+': ['...###...', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '...###...'],
};
const Sign: React.FC<{ s: string; delay: number }> = ({ s, delay }) => {
  const rows = SIGNS[s]!;
  const w = rows[0]!.length + 2;
  const h = rows.length + 3;
  const on = rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x + 1, y + 1] as const] : [])));
  const bottom = (x: number, y: number): boolean => rows[y]?.[x - 1] !== '#';
  return (
    <svg className="ac-sinal" viewBox={`0 0 ${w} ${h}`} style={{ animationDelay: `${delay}ms`, aspectRatio: `${w} / ${h}` }} shapeRendering="crispEdges" aria-hidden>
      {on.map(([x, y]) => <rect key={`o${x}_${y}`} x={x - 1} y={y - 1} width={3} height={4} fill="#1a0e05" />)}
      {on.map(([x, y]) => <rect key={`c${x}_${y}`} x={x} y={y} width={1.02} height={1.02} fill={s === '≠' ? (bottom(x, y) ? '#c4432c' : '#ff8a78') : bottom(x, y) ? '#c98410' : '#ffd83d'} />)}
    </svg>
  );
};

/** Objetos do mundo lado a lado, com o sinal entre eles. */
export const Pics: React.FC<{ art: string[]; hero: React.ReactNode; veil?: string }> = ({ art, hero, veil }) => (
  <div className="ac-pics" data-n={art.length}>
    {art.map((a, i) => (SIGNS[a]
      ? <Sign key={i} s={a} delay={i * 260} />
      : a === 'heroi' ? <span key={i} className="ac-pic" style={{ animationDelay: `${i * 260}ms` }}>{hero}</span>
        : a === veil ? <span key={i} className="ac-pic is-veu" style={{ animationDelay: `${i * 260}ms` }}><img src={objSrc(a)} alt="" draggable={false} /><b>?</b></span>
          : <img key={i} className="ac-pic" src={objSrc(a)} alt="" draggable={false} style={{ animationDelay: `${i * 260}ms` }} />))}
  </div>
);

/** As caixas que ELE pediu, enchendo de dentes. Faltou: sobra dente no chão. Sobrou: caixa vazia. */
const Crates: React.FC<{ show: Extract<Dial['show'], { k: 'caixas' }>; boxes: number; stage: 'enche' | 'sobra' | 'mais'; size: [number, number]; sfx: Props['sfx'] }> = ({ show, boxes, stage, size, sfx }) => {
  const { total, per } = show;
  const shown = Math.min(boxes, Math.ceil(total / per) + 2);
  const inBox = Math.min(total, shown * per);
  const left = total - inBox;
  const cells = shown + (stage === 'mais' ? 1 : 0);
  const [w, h] = size;
  // quantas cabem por fileira sem ficar miúdo
  const cols = Math.max(1, Math.min(cells || 1, Math.max(2, Math.floor(w / 150))));
  const rows = Math.max(1, Math.ceil((cells || 1) / cols));
  const floor = Math.min(64, h * 0.2);
  const bw = Math.min(236, w / cols - 10, ((h - floor) / rows - 14) / 0.62);
  const tooth = bw * 0.135;
  // duas fileiras desencontradas: dá para contar um por um
  const back = Math.ceil(per / 2);
  const gap = 0.74 / back;
  const wait = 70;
  useEffect(() => {
    if (stage !== 'enche') return undefined;
    const ts = Array.from({ length: inBox }, (_, i) => window.setTimeout(() => sfx('solta', i), 300 + i * wait));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [stage, inBox, sfx]);
  const Tooth = ({ i, delay }: { i: number; delay: number }): React.ReactElement => (
    <img
      className="ac-dente" src={objSrc(show.thing ?? 'dente')} alt="" draggable={false}
      style={{ width: tooth, left: bw * (0.09 + (i % back) * gap + (i < back ? 0 : gap / 2)), bottom: bw * (i < back ? 0.27 : 0.11), animationDelay: `${delay}ms` }}
    />
  );
  const box = (b: number, n: number, extra: boolean): React.ReactElement => (
    <span key={b} className={`ac-caixa${extra ? ' is-mais' : ''}${n === 0 && stage !== 'enche' ? ' is-vazia' : ''}`} style={{ width: bw, height: bw * 0.62 }}>
      <img src={objSrc('caixa')} alt="" draggable={false} style={{ width: bw }} />
      {Array.from({ length: n }, (_, i) => <Tooth key={i} i={i} delay={extra ? 350 + i * 110 : stage === 'enche' ? 300 + (b * per + i) * wait : 0} />)}
    </span>
  );
  return (
    <div className={`ac-caixas is-${stage}`}>
      <div className="ac-fila" style={{ maxWidth: cols * (bw + 10) }}>
        {Array.from({ length: shown }, (_, b) => box(b, Math.max(0, Math.min(per, total - b * per)), false))}
        {stage === 'mais' && left > 0 && box(shown, Math.min(per, left), true)}
      </div>
      {left > 0 && stage !== 'mais' && (
        <div className="ac-chao" style={{ height: floor }}>
          {Array.from({ length: Math.min(left, 16) }, (_, i) => <img key={i} src={objSrc(show.thing ?? 'dente')} alt="" draggable={false} style={{ width: Math.max(16, tooth * 1.25), animationDelay: `${stage === 'enche' ? 300 + (inBox + i) * wait : 0}ms` }} />)}
        </div>
      )}
    </div>
  );
};

/** "uns 50 milhões de anos" vira 50.000.000. Sem número ("centenas de anos") não dá para medir. */
const spanOf = (s: string): number => {
  const n = /\d+(?:\.\d{3})*(?:,\d+)?/.exec(s);
  if (!n) return Infinity;
  const x = Number(n[0].replace(/\./g, '').replace(',', '.'));
  return Math.max(1, x) * (/bilh/.test(s) ? 1e9 : /milh(ão|ões)/.test(s) ? 1e6 : /\bmil\b/.test(s) ? 1e3 : 1);
};

/** Quanto espaço cada distância ocupa: 84 milhões é mais comprido que 66. Sem número é "muito mais". */
const spread = (spans: string[]): number[] => {
  const n = spans.map(spanOf);
  const low = Math.min(...n);
  return Number.isFinite(low) ? n.map((x) => Math.min(3, x / low)) : n.map((_, i) => 1 + i);
};

/** A linha do tempo: cada um no seu lugar, com a distância entre eles. */
const Timeline: React.FC<{ ask: Order; hero: React.ReactNode }> = ({ ask, hero }) => (
  <div className="ac-tempo">
    {ask.items.map((it, i) => (
      <React.Fragment key={it.text}>
        {i > 0 && <span className="ac-vao" style={{ flexGrow: spread(ask.spans)[i - 1], animationDelay: `${i * 900 - 450}ms` }}><em>{ask.spans[i - 1]}</em></span>}
        <span className="ac-marco" style={{ animationDelay: `${i * 900}ms` }}>
          {it.art === 'heroi' ? hero : <img src={objSrc(it.art)} alt="" draggable={false} />}
          <b>{it.text}</b>
          <small>{it.when}</small>
        </span>
      </React.Fragment>
    ))}
  </div>
);

/** A ordem que ELE pôs, com a data de cada um. Onde o tempo volta para trás, o caminho fica vermelho. */
const HisOrder: React.FC<{ ask: Order; reply: string[]; hero: React.ReactNode; still?: boolean }> = ({ ask, reply, hero, still }) => {
  const place = (t: string): number => ask.items.findIndex((x) => x.text === t);
  return (
    <div className={`ac-tempo${still ? ' is-parado' : ''}`}>
      {reply.map((t, i) => {
        const it = ask.items[place(t)]!;
        const back = i > 0 && place(reply[i - 1]!) > place(t);
        return (
          <React.Fragment key={t}>
            {i > 0 && <span className={`ac-vao${back ? ' is-volta' : ''}`} style={{ animationDelay: `${i * 900 - 450}ms` }} />}
            <span className="ac-marco" style={{ animationDelay: `${i * 900}ms` }}>
              {it.art === 'heroi' ? hero : <img src={objSrc(it.art)} alt="" draggable={false} />}
              <b>{it.text}</b>
              <small>{it.when}</small>
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** O desenho do Túnel, ampliado: aqui ele tem a parede inteira para ocupar. */
const Drawn: React.FC<React.ComponentProps<typeof LessonArt>> = ({ w, h, ...p }) => {
  const table = p.viz.k === 'pairs';
  const z = Math.max(1, Math.min(table ? 1.3 : 1.8, w / 520, h / 220));
  return <div className={`ac-desenho${p.viz.k === 'pairs' && p.viz.hit < 0 ? ' is-livre' : ''}`} style={{ width: w / z, height: h / z, transform: `scale(${z})` }}><LessonArt {...p} w={w / z} h={h / z} /></div>;
};

/** No primeiro erro, o desenho que escreve a resposta a deixa coberta. Onde as opções estão todas à mostra, cobrir uma entregaria qual é. */
/** O que cobrir: a palavra inteira nas letras; nos desenhos de conta, só o número ("R$ 12" cobre o 12). */
const veilOf = (viz: TunnelViz, right: string): string | undefined => {
  if (viz.k === 'letters' || viz.k === 'place') return right;
  const num = /\d+(?:[.,]\d+)?/.exec(right)?.[0];
  return num && (viz.k === 'grid' || viz.k === 'bar' || viz.k === 'rect' || viz.k === 'stack' || viz.k === 'crates') ? num : undefined;
};

function momentsOf(ask: FindAsk, reply: Reply, again: boolean, hero: React.ReactNode, sfx: Props['sfx']): Moment[] {
  const trap = trapOf(ask, reply);
  if (ask.k === 'escolha') {
    const w = ask.wrong.find((x) => x.text === reply);
    const first: Moment = {
      text: trap, ms: 900,
      node: () => (w?.show?.length ? <Pics art={w.show} hero={hero} /> : <span className="ac-placa is-errada is-cai"><Rich text={String(reply)} /></span>),
    };
    const viz = ask.viz;
    if (!viz) return [first, ask.teach.art.length
      ? { text: again ? ask.teach.text : ask.teach.hint ?? ask.teach.text, ms: 1500, node: () => <Pics art={ask.teach.art} hero={hero} veil={again ? undefined : ask.teach.hide ?? ask.right.art} /> }
      : { text: '', say: ask.teach.text, ms: 1500, node: () => <p className="ac-frase"><Rich text={ask.teach.text} /></p> }];
    // regra em tabela: na primeira vez ele mesmo acha a linha; na segunda ela acende
    if (viz.k === 'pairs' && viz.rows.length > 1 && !again) return [first, { text: 'Ache a linha certa.', ms: 2400, node: ([W, H]) => <Drawn viz={{ ...viz, hit: -1 }} w={W} h={H} step={0} done={false} /> }];
    const n = Math.max(1, viz.steps.length);
    return [first, ...Array.from({ length: n }, (_, i): Moment => ({
      text: withoutAnswer(ask.lines?.[i] ?? (viz.steps[i] || ask.teach.text), again ? '' : (/\d+(?:[.,]\d+)?/.exec(ask.right.text)?.[0] ?? ask.right.text)), ms: stepMs(viz, i),
      node: ([W, H]) => <Drawn viz={viz} w={W} h={H} step={i} done={again && i === n - 1} veil={again ? undefined : veilOf(viz, ask.right.text)} />,
    }))];
  }
  if (ask.k === 'lacuna') {
    const [a, b] = ask.text.split('___');
    return [
      { text: trap, ms: 1100, node: () => <p className="ac-frase">{a}<span className="ac-vaga is-errada">{String(reply)}</span>{b}</p> },
      { text: again ? ask.why : 'Ache a linha certa.', ms: 2400, node: ([W, H]) => <Drawn viz={{ k: 'pairs', steps: [], ...ask.rule, hit: again ? ask.rule.hit : -1 }} w={W} h={H} step={0} done={again} /> },
    ];
  }
  // na primeira vez ele vê a ordem DELE com as datas e acha onde o tempo volta para trás
  if (ask.k === 'ordem' && !again) return [
    { text: trap, ms: 900 * ask.items.length + 1400, node: () => <HisOrder ask={ask} reply={reply as string[]} hero={hero} /> },
    { text: 'O que foi antes vem primeiro. Tente de novo.', ms: 900, node: () => <HisOrder ask={ask} reply={reply as string[]} hero={hero} still /> },
  ];
  if (ask.k === 'ordem') return [{ text: ask.why, ms: 900 * ask.items.length + 900, node: () => <Timeline ask={ask} hero={hero} /> }];

  const n = Number(reply);
  const show = ask.show;
  if (show.k === 'desenho') return [
    { text: dialTrap(ask, n), ms: 700, node: () => <b className="ac-numero is-errado">{n}</b> },
    ...show.steps.map(({ viz, step = 0, line }, i): Moment => ({
      text: withoutAnswer(line, again ? '' : String(ask.value)), ms: stepMs(viz, step),
      node: ([W, H]) => <Drawn viz={viz} w={W} h={H} step={step} done={again && i === show.steps.length - 1} veil={again ? undefined : String(ask.value)} />,
    })),
  ];
  if (show.k === 'pulos') {
    const viz = { k: 'jumps' as const, steps: [], stops: show.stops, jumps: show.jumps };
    return [
      { text: dialTrap(ask, n), ms: 700, node: () => <b className="ac-numero is-errado">{n}</b> },
      ...show.lines.map((text): Moment => ({ text, ms: stepMs(viz, 0), node: ([W, H]) => <Drawn viz={viz} w={W} h={H} step={0} done={again} /> })),
    ];
  }
  const need = Math.ceil(show.total / show.per);
  const left = show.total - Math.min(show.total, n * show.per);
  const crates = (boxes: number, stage: 'enche' | 'sobra' | 'mais') => ([W, H]: [number, number]): React.ReactNode => <Crates show={show} boxes={boxes} stage={stage} size={[W, H]} sfx={sfx} />;
  const opening: Moment[] = show.before ? [{ text: show.before, ms: 900, node: () => <b className="ac-numero">{show.before}</b> }] : [];
  // número sem sentido para caixas (30 dentes e "38"): mostra uma caixa cheia e deixa ele continuar a conta
  if (n > need + 2 || n === 0) return [{ text: dialTrap(ask, n), ms: 900, node: () => <b className="ac-numero is-errado">{n}</b> }, ...opening, { text: `Em cada caixa cabem ${show.per}. Encha uma, depois outra…`, ms: 1800, node: crates(again ? need : 1, 'enche') }];
  const fill: Moment = { text: n === 1 ? 'Olhe 1 caixa:' : `Olhe ${n} caixas:`, ms: 600 + show.total * 70, node: crates(n, 'enche') };
  if (n > need) return [...opening, fill, { text: dialTrap(ask, n), ms: 1500, node: crates(n, 'sobra') }];
  return [
    ...opening, fill,
    { text: show.thing === 'pedra-fechada' ? (left === 1 ? 'E esta 1 que ficou no chão?' : `E estas ${left} que ficaram no chão?`) : left === 1 ? 'E este 1 que ficou no chão?' : `E estes ${left} que ficaram no chão?`, ms: 1500, node: crates(n, 'sobra') },
    ...(left <= show.per || again ? [{ text: (BOXED[show.thing ?? 'dente'] ?? BOXED.dente!).they, ms: 1600, node: crates(left <= show.per ? n : need - 1, 'mais') }] : []),
  ];
}

const FindLesson: React.FC<Props> = ({ ask, reply, again, hero, speak, hush, sfx, onDone }) => {
  // a lição é montada uma vez: o desenho não recomeça se a tela redesenhar
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => momentsOf(ask, reply, again, hero, sfx), [ask, reply, again]);
  const [at, setAt] = useState(0);
  const since = useRef(0);
  const cb = useRef({ speak, hush, sfx, onDone });
  cb.current = { speak, hush, sfx, onDone };
  const next = useCallback((): void => {
    if (at + 1 < list.length) setAt(at + 1);
    else cb.current.onDone();
  }, [at, list.length]);

  useEffect(() => {
    const m = list[at]!;
    since.current = Date.now();
    cb.current.sfx('momento', at);
    let gone = false;
    let t = 0;
    const line = m.say ?? m.text;
    void cb.current.speak(line).then((ok) => {
      if (gone) return;
      const need = ok ? m.ms : Math.max(m.ms, readMs(line));
      t = window.setTimeout(next, Math.max(BREATH, need - (Date.now() - since.current)) + (ok ? BREATH : 0));
    });
    return () => {
      gone = true;
      window.clearTimeout(t);
    };
  }, [at, list, next]);

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const read = (): void => setSize([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hurry = (): void => {
    if (Date.now() - since.current < MIN_LOOK) return;
    cb.current.hush();
    next();
  };
  const m = list[at]!;
  return (
    <div className="ac-licao" onClick={hurry} data-testid="achado-licao" data-at={at}>
      <p key={at} className="ac-fala"><Rich text={m.text} /></p>
      <p className="ac-lido" aria-live="polite">{m.say ?? m.text}</p>
      <div className="ac-palco" ref={box}>{size[0] > 0 && m.node(size)}</div>
    </div>
  );
};

export default FindLesson;
