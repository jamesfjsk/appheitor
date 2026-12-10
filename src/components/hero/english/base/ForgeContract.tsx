// ========================================
// A Base: contrato da Ferraria, jogado dentro da forja (docs/MINA_CONTRATOS.md §9.9).
// A frase é uma barra na bigorna; as palavras são peças na brasa. A criança escolhe, a peça voa para a barra e o Ferreiro bate.
// Certa: a barra fica pronta. Errada: a peça racha e a palavra que decide acende na frase.
// Só a primeira batida paga; a segunda é treino; depois a peça certa brilha e ele mesmo põe no lugar.
// No fim, até 2 barras de assuntos antigos: não pagam nem tiram material, mexem no brilho da medalha.
// As barras rachadas voltam uma vez no fim (só treino).
// A escada: a mesma frase sabe ser de escolher, de montar ou de escrever. Dois acertos seguidos pedem mais; um erro pede menos.
// ========================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { forgeMaterial } from '../../../../config/englishRewards';
import { unitById } from '../../../../config/englishUnits';
import { FORJA, FORJA_ALL, lingote, type BarState } from '../../../../config/forja';
import { useSound } from '../../../../contexts/SoundContext';
import { barTokens, clueOf, isPair } from '../../../../services/english/clue';
import { kindFor, piecesOrder, playedItems, stepAfter } from '../../../../services/english/forgeLadder';
import { medalsOf, type MedalState } from '../../../../services/english/review';
import { seedFromString } from '../../../../services/english/shuffle';
import { playText, prefetchAudio, stopAudio } from '../../../../services/englishTts';
import { readingMs } from '../../../../services/quiz/provaRules';
import type { ForgeItem, ForgeKind, ForgeLesson as Lesson } from '../../../../types/english';
import type { ContractScreenProps } from './ContractShell';
import { BarBox, Broken, Plate, Word, useFlight, useGapX, useSmith, useSwing } from './ForgeBar';
import ForgeLesson from './ForgeLesson';
import ForgeStage, { Sparks, useBench } from './ForgeStage';
import { MedalPic } from './Medals';
import { sealSfx } from './sealSfx';
import '../../../../styles/forja.css';

type Earned = 0 | 1;
type Phase = 'main' | 'redo';

const OLD_SAYS = (was: MedalState, now: MedalState, answered: boolean): string => {
  if (was === 'now') return 'Uma que escapou outro dia.';
  if (!answered) return was === 'dull' ? 'Acerte para ela brilhar de novo.' : 'Você ainda lembra desta?';
  return now === 'won' ? 'Brilhando!' : 'Perdeu o brilho. Amanhã você tenta de novo.';
};

const MAIN_TRIES = 2;
const REDO_TRIES = 1;

const norm = (s: string): string => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const answerOf = (item: ForgeItem): string => {
  if (item.kind === 'scramble') return item.answer;
  return item.kind === 'gap' ? item.options[item.answer] ?? '' : item.accepted[0] ?? '';
};
const fullSentence = (item: ForgeItem): string => (item.kind === 'scramble' || isPair(item) ? answerOf(item) : item.sentence.replace('___', answerOf(item)));

const lessonOf = (id: string): Lesson => {
  const u = unitById(id);
  return { name: u.name, text: u.lesson, examples: u.examples, wrong: u.wrong, right: u.right };
};

const askOf = (item: ForgeItem): string => {
  if (item.kind === 'scramble') return item.decoy ? 'Monte a frase. Uma peça não serve!' : 'Monte a frase na ordem certa.';
  if (item.kind === 'gap') return isPair(item) ? 'Qual frase está certa?' : 'Qual peça completa a barra?';
  const hint = /\((.+?)\)/.exec(item.prompt)?.[1];
  if (!hint) return 'Grave a palavra que falta.';
  const listed = hint.split(/, | ou /).some((w) => item.accepted.includes(w));
  return listed ? `Grave a certa: ${hint}?` : `Grave "${hint}" do jeito certo.`;
};

/** As peças da mesa. Na de montar, a última é a errada. */
const wordsOf = (item: ForgeItem): string[] => (item.kind === 'scramble' ? [...item.words, ...(item.decoy ? [item.decoy] : [])] : []);

const readText = (item: ForgeItem): string => {
  if (item.kind === 'scramble') return item.words.join(' ');
  return item.kind === 'gap' && isPair(item) ? item.options.join(' ') : item.sentence;
};

const ForgeContract: React.FC<ContractScreenProps<'forge'>> = ({ contract, base, onFinish, onQuit }) => {
  const { isSoundEnabled: snd } = useSound();
  const bench = useBench();
  const { swing, strike } = useSwing();
  const flight = useFlight();
  const gap = useRef<HTMLSpanElement>(null);

  const { ladder, start = 2 } = contract.content;
  /** Que forma cada frase tomou. A próxima só se decide quando a de agora termina. */
  const [kinds, setKinds] = useState<ForgeKind[]>(() => (ladder?.[0] ? [kindFor(ladder[0], start)] : []));
  const items = useMemo(() => playedItems(contract.content, kinds), [contract.content, kinds]);
  /** As do assunto de hoje. As antigas vêm depois e não entram na conta do material nem do selo. */
  const mainCount = items.filter((it) => !it.old).length;
  const tiles = useMemo(() => items.map((it, i) => (it.kind === 'scramble' ? piecesOrder(wordsOf(it), seedFromString(`${contract.id}|${contract.version}|${i}|${it.answer}`)) : [])), [items, contract.id, contract.version]);
  const [medals] = useState(() => medalsOf(base));
  const [phase, setPhase] = useState<Phase>('main');
  const [order, setOrder] = useState<number[]>(() => items.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [bars, setBars] = useState<BarState[]>(() => items.map(() => 'vazio' as const));
  const [earned, setEarned] = useState<Earned[]>(() => items.map(() => 0 as const));
  const [redoCorrect, setRedoCorrect] = useState(0);
  // a barra na bigorna
  const [tries, setTries] = useState(0);
  /** Gastou as tentativas: a peça certa brilha e ele mesmo põe no lugar. */
  const [guided, setGuided] = useState(false);
  const [resolved, setResolved] = useState<'correct' | 'fixed' | null>(null);
  const [placed, setPlaced] = useState<number | null>(null);
  const [broken, setBroken] = useState<number[]>([]);
  const [crack, setCrack] = useState<{ n: number; text: string } | null>(null);
  const [built, setBuilt] = useState<number[]>([]);
  /** Quantas peças da frase montada já estão presas na barra. */
  const [fused, setFused] = useState(0);
  const [typed, setTyped] = useState('');
  const [nope, setNope] = useState(0);
  const [hot, setHot] = useState(false);
  const [hits, setHits] = useState<{ n: number; good: boolean }>({ n: 0, good: false });
  const [leaving, setLeaving] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(() => Boolean(contract.content.lesson) && (contract.content.lessonFirst ?? (contract.content.dayInUnit ?? 1) === 1));
  const [lessonViews, setLessonViews] = useState(0);
  const missRow = useRef(0);
  const busy = useRef(false);
  const itemStart = useRef(0);
  const msPerItem = useRef<number[]>(items.map(() => 0));

  useEffect(() => {
    for (const src of FORJA_ALL) { const im = new Image(); im.src = src; }
    prefetchAudio(contract.content.items.map(fullSentence));
    return () => stopAudio();
  }, [contract.content]);

  const cur = order[pos]!;
  const item = items[cur]!;
  const words = wordsOf(item);
  // na Ferraria misturada, toda barra é de um assunto que já tem medalha
  const old = item.old ?? (item.from ? { unit: item.from } : null);
  const unit = old?.unit ?? contract.content.unitId ?? 'u1';
  const lesson = old ? lessonOf(old.unit) : contract.content.lesson;
  const wasState = old ? medals.find((m) => m.unit === old.unit)?.state ?? 'now' : 'now';
  // a medalha responde na hora: brilha no acerto de primeira, apaga no erro
  const medalState = wasState === 'now' ? 'now' : phase === 'redo' ? 'dull' : tries === 0 ? wasState : resolved === 'correct' ? 'won' : 'dull';
  /** Tempo de ler a frase: é o que a peça leva para esquentar. */
  const heat = readingMs(readText(item), 1500, 3000);
  const solved = resolved !== null;
  const pair = isPair(item);

  useEffect(() => {
    if (lessonOpen) return undefined;
    if (!itemStart.current) itemStart.current = Date.now();
    const timer = window.setTimeout(() => setHot(true), heat);
    return () => window.clearTimeout(timer);
  }, [cur, phase, heat, lessonOpen]);

  const x = useGapX(gap, bench, `${phase}${pos}${lessonOpen}`);
  const smith = useSmith(bench, x, swing, solved);

  const boom = (good: boolean): void => {
    setHits((h) => ({ n: h.n + 1, good }));
    sealSfx(snd, good ? 'martelo' : 'racha');
  };

  /** O golpe decide. `wrong` arruma a barra quando a peça não serve. */
  const hit = (ok: boolean, wrong: () => void): void => {
    busy.current = true;
    if (phase === 'main' && msPerItem.current[cur] === 0) msPerItem.current[cur] = Date.now() - itemStart.current;
    strike(() => {
      boom(ok);
      const t = guided ? tries : tries + 1;
      setTries(t);
      if (ok) {
        const first = !guided && t === 1;
        if (!guided) {
          missRow.current = 0;
          // recompensa só de primeira (decisão do pai em 18/09); a segunda tentativa é treino e volta no fim
          if (phase === 'redo') setRedoCorrect((n) => n + 1);
          else if (first) setEarned((prev) => prev.map((e, i) => (i === cur ? 1 : e)));
        }
        const now: BarState = phase === 'redo' ? (guided ? 'trincado' : 'remendado') : first ? 'pronto' : 'trincado';
        setBars((row) => row.map((v, i) => (i === cur ? now : v)));
        setResolved(first ? 'correct' : 'fixed');
        if (first) window.setTimeout(() => sealSfx(snd, 'brilho'), 240);
        if (snd) window.setTimeout(() => void playText(fullSentence(item)), 420);
        return;
      }
      wrong();
      missRow.current += 1;
      if (old && t === 1 && phase === 'main' && wasState === 'won') sealSfx(snd, 'apaga');
      if (t >= (phase === 'redo' ? REDO_TRIES : MAIN_TRIES)) setGuided(true);
    }, () => { busy.current = false; });
  };
  const ready = (): boolean => hot && !busy.current && !solved;

  // ---------- completar: uma peça no buraco ----------
  const pickGap = (idx: number, el: Element): void => {
    if (item.kind !== 'gap' || !ready() || broken.includes(idx)) return;
    if (guided && idx !== item.answer) return;
    flight.from(el);
    sealSfx(snd, 'pega');
    setCrack(null);
    setPlaced(idx);
    hit(idx === item.answer, () => {
      setPlaced(null);
      setBroken((b) => [...b, idx]);
      setCrack((c) => ({ n: (c?.n ?? 0) + 1, text: item.options[idx]! }));
    });
  };

  // ---------- montar: as peças entram em fila ----------
  const strikeWords = (row: number[]): void => {
    if (item.kind !== 'scramble' || !ready()) return;
    hit(norm(row.map((i) => item.words[i]).join(' ')) === norm(item.answer), () => {
      // o que está na ordem certa fica preso; o resto volta para a brasa
      let k = 0;
      while (k < row.length && row[k] === k) k++;
      setFused(k);
      setBuilt(row.slice(0, k));
      // a peça errada racha e sai da mesa
      const bad = item.words.length;
      if (row.includes(bad)) { setBroken([bad]); setCrack((c) => ({ n: (c?.n ?? 0) + 1, text: words[bad]! })); }
    });
  };
  const pushWord = (idx: number, el: Element): void => {
    if (item.kind !== 'scramble' || !ready() || built.includes(idx) || broken.includes(idx) || built.length >= item.words.length) return;
    if (guided && idx !== built.length) return;
    flight.from(el);
    sealSfx(snd, 'pega');
    const row = [...built, idx];
    setCrack(null);
    setBuilt(row);
    if (snd) void playText(words[idx]!);
    if (guided && row.length === item.words.length) strikeWords(row);
  };
  const popWord = (k: number): void => {
    if (!ready() || k < fused || guided) return;
    setBuilt((b) => b.filter((_, i) => i !== k));
  };

  // ---------- gravar: a palavra escrita no buraco ----------
  const strikeTyped = (): void => {
    if (item.kind !== 'typed' || !ready() || !typed.trim()) return;
    const ok = item.accepted.some((a) => norm(a) === norm(typed));
    if (guided && !ok) { setNope((n) => n + 1); return; }
    setCrack(null);
    hit(ok, () => { setCrack((c) => ({ n: (c?.n ?? 0) + 1, text: typed.trim() })); setTyped(''); });
  };

  const finish = (): void => {
    const wrongIdx = items.map((_, i) => i).filter((i) => earned[i]! < 1);
    const score = earned.slice(0, mainCount).reduce<number>((a, b) => a + b, 0);
    onFinish({
      score,
      max: mainCount,
      materialEarned: forgeMaterial(score),
      // wrongItems: índices lidos por englishAi.yesterdayMistakes (2 deles voltam na Ferraria de amanhã)
      details: { perItem: earned, wrongItems: wrongIdx, redo: wrongIdx, redoCorrect, ...(ladder ? { kinds, start } : {}), target: contract.content.target, msPerItem: msPerItem.current, lessonViews },
    });
  };

  const missed = items.map((_, i) => i).filter((i) => earned[i]! < 1);
  const isLast = pos + 1 >= order.length && (phase === 'redo' || missed.length === 0);
  const next = (): void => {
    if (busy.current || !solved) return;
    stopAudio();
    if (isLast) { finish(); return; }
    setTries(0); setGuided(false); setResolved(null); setPlaced(null); setBroken([]); setCrack(null);
    setBuilt([]); setFused(0); setTyped(''); setHot(false);
    itemStart.current = 0;
    if (pos + 1 >= order.length) { setPhase('redo'); setOrder(missed); setPos(0); } else {
      const slot = phase === 'main' ? ladder?.[pos + 1] : undefined;
      if (slot) setKinds([...kinds, kindFor(slot, stepAfter(start, earned.slice(0, pos + 1).map((e) => e === 1)), kinds[pos])]);
      setPos(pos + 1);
    }
    // dois erros seguidos: o Ferreiro mostra a lição antes da próxima
    if (missRow.current >= 2) { missRow.current = 0; setLessonOpen(true); }
  };

  const wrongNow = tries > 0 && !solved;
  const lit = wrongNow ? clueOf(unit, item) : [];
  const ask = askOf(item);
  const says = resolved === 'correct' ? item.pt ?? 'Barra pronta!' : tries > 0 ? item.rule : phase === 'redo' ? `Esta rachou. ${ask}` : ask;
  // a linha pequena: a medalha, se a barra mexe numa; senão, a tradução quando a barra foi consertada
  const aside = item.from && tries === 0 && wasState !== 'dull' ? '' : old && phase === 'main' ? OLD_SAYS(wasState, medalState, tries > 0) : resolved === 'correct' && item.pt ? 'Barra pronta!' : resolved === 'fixed' ? item.pt ?? '' : '';

  const bar = (): React.ReactNode => {
    if (item.kind === 'scramble') {
      return (
        <>
          {built.map((wi, k) => (
            <button key={wi} type="button" className={`fg-posta${k < fused ? ' is-presa' : ''}`} onClick={() => popWord(k)} aria-label={words[wi]}>
              <span className="fg-voa" ref={k === built.length - 1 ? flight.land : undefined}><Plate text={words[wi]!} look={solved || k < fused ? 'pronta' : 'quente'} /></span>
            </button>
          ))}
          {built.length < item.words.length && <span key="vaga" className={`fg-vaga${wrongNow ? ' is-pedindo' : ''}`} data-testid="scramble-line">{crack && <Broken key={crack.n} text={crack.text} />}</span>}
        </>
      );
    }
    const full = item.kind === 'gap' && placed !== null;
    const slot = (
      <span ref={gap} className={full || (item.kind === 'typed' && solved) ? `fg-posta${solved ? '' : ' is-furo'}` : `fg-vaga${pair ? ' is-larga' : ''}${wrongNow ? ' is-pedindo' : ''}`}>
        {item.kind === 'gap' && placed !== null && <span key={placed} className="fg-voa" ref={flight.land}><Plate text={item.options[placed]!} look={solved ? 'pronta' : 'quente'} /></span>}
        {item.kind === 'typed' && solved && <Plate text={typed.trim()} look="pronta" />}
        {item.kind === 'typed' && !solved && (
          <input
            value={typed} onChange={(e) => setTyped(e.target.value.slice(0, 14))} onKeyDown={(e) => { if (e.key === 'Enter') strikeTyped(); }}
            className={nope ? `is-nao-${nope % 2}` : ''} style={{ width: `${Math.max(6, typed.length + 1, guided ? answerOf(item).length + 1 : 0)}ch` }}
            placeholder={guided ? answerOf(item) : ''} aria-label="Palavra que falta" autoFocus={bench.kind === 'larga'}
            spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" data-testid="typed-input"
          />
        )}
        {crack && <Broken key={crack.n} text={crack.text} />}
      </span>
    );
    if (pair) return slot;
    const row = barTokens(item.sentence);
    const at = row.findIndex((w) => w.gap);
    // o ponto colado no buraco anda com ele quando a frase quebra de linha
    const glued = row[at + 1]?.glue ? row[at + 1]! : null;
    return row.map((w, i) => {
      if (w.gap) return <span key={i} className="fg-junto">{slot}{glued && <Word w={glued} lit={lit.includes(i + 1)} />}</span>;
      if (glued && i === at + 1) return null;
      return <Word key={i} w={w} lit={lit.includes(i)} />;
    });
  };

  const piece = (key: number, text: string, out: boolean, glow: boolean, id: string, go: (el: Element) => void): React.ReactNode =>
    out
      ? <span key={key} className="fg-peca is-fora" aria-hidden><Plate text={text} /></span>
      : <button key={key} type="button" className={`fg-peca${glow ? ' is-esta' : ''}`} aria-disabled={!hot} onClick={(e) => go(e.currentTarget)} data-testid={id}><Plate text={text} heat={heat} /></button>;

  const coals = (): React.ReactNode => {
    if (solved) {
      return (
        <>
          <button type="button" className="fg-ouvir" onClick={() => void playText(fullSentence(item))} aria-label={`Ouvir: ${fullSentence(item)}`}><img src="/assets/ui/hud/btn-som.png" alt="" draggable={false} /></button>
          <button type="button" className="mc-btn mc-btn-green fg-bate" onClick={next} data-testid="forge-next">{isLast ? 'Entregar' : 'Próxima'}</button>
        </>
      );
    }
    if (item.kind === 'gap') return item.options.map((opt, i) => piece(i, opt, broken.includes(i) || placed === i, guided && i === item.answer, `gap-${i}`, (el) => pickGap(i, el)));
    const full = item.kind === 'scramble' ? built.length === item.words.length : typed.trim().length > 0;
    return (
      <>
        {item.kind === 'scramble' && tiles[cur]!.map((wi) => piece(wi, words[wi]!, built.includes(wi) || broken.includes(wi), guided && wi === built.length, `block-${wi}`, (el) => pushWord(wi, el)))}
        {!(guided && item.kind === 'scramble') && (
          <span className="fg-acoes">
            {item.kind === 'scramble' && <button type="button" className="mc-btn mc-btn-dark fg-volta" disabled={built.length <= fused} onClick={() => popWord(built.length - 1)} aria-label="Desfazer"><img src={FORJA.volta} alt="" draggable={false} /></button>}
            <button type="button" className="mc-btn mc-btn-green fg-bate" disabled={!full} onClick={() => (item.kind === 'scramble' ? strikeWords(built) : strikeTyped())} data-testid="forge-check"><img src={FORJA.martelo} alt="" draggable={false} />Bater</button>
          </span>
        )}
      </>
    );
  };

  return createPortal(
    <div className={`sl-cena is-jogo is-${bench.kind}`} style={{ '--brasa': `${384 * Math.max(2, Math.ceil(innerWidth / 384))}px` } as React.CSSProperties} data-testid="forge-contract">
      <ForgeStage stage={bench} pose={smith.pose} metal={0} shake={hits.n} at={smith.at} flip={smith.flip}>
        {hits.n > 0 && <Sparks key={hits.n} x={smith.at} y={bench.hot.y} n={hits.good ? 22 : 7} s={bench.s} />}
      </ForgeStage>
      <i className="fg-brasa" style={{ top: bench.coals.top, height: bench.coals.height }} aria-hidden><i /></i>

      <div className="fg-hud">
        {lesson && !lessonOpen
          ? <button type="button" className="fg-livro" onClick={() => { if (!busy.current) setLessonOpen(true); }} aria-label="Ver a regra" title="Ver a regra" data-testid="forge-rule-open"><img src={FORJA.livro} alt="" draggable={false} /></button>
          : <span className="fg-livro" />}
        <div className="fg-fila" role="img" aria-label={`Barra ${pos + 1} de ${order.length}`}>
          {items.map((it, i) => <img key={i} className={it.old ? 'is-antiga' : ''} src={lingote(i === cur && !solved && !lessonOpen ? 'quente' : bars[i]!)} data-bar={bars[i]} alt="" draggable={false} />)}
        </div>
        <button type="button" className="sl-sair" aria-label="Sair da Ferraria" data-testid="forge-quit" onClick={() => setLeaving(true)} />
      </div>

      {lessonOpen && lesson ? (
        <ForgeLesson lesson={lesson} bench={bench} gap={gap} strike={strike} onHit={boom} onClose={() => { stopAudio(); setLessonOpen(false); setLessonViews((n) => n + 1); }} />
      ) : (
        <>
          <div className="fg-fala" aria-live="polite">
            {old && <span className="fg-medalha" data-testid="forge-old" data-state={medalState}><MedalPic key={medalState} unit={old.unit} state={medalState} className={medalState === 'won' && tries > 0 ? 'is-nova' : ''} /></span>}
            <span data-testid={tries > 0 ? 'forge-rule' : undefined}>{aside && <small>{aside}</small>}{says}</span>
          </div>
          <BarBox key={`${phase}${pos}`} bench={bench} done={solved} className="fg-chega" testid={`forge-item-${cur}`}>{bar()}</BarBox>
          <div className="fg-baixo" key={`b${phase}${pos}`} style={{ top: bench.coals.top, height: bench.coals.height }}>{coals()}</div>
        </>
      )}

      {leaving && (
        <div className="fg-sair" data-testid="forge-leave">
          <p>A Ferraria fica aberta no quadro. Você recomeça da primeira barra.</p>
          <div>
            <button type="button" className="mc-btn mc-btn-stone" onClick={() => { stopAudio(); onQuit(); }}>Sair</button>
            <button type="button" className="mc-btn mc-btn-green" onClick={() => setLeaving(false)}>Continuar</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

export default ForgeContract;
