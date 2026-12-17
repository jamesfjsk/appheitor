// ========================================
// Achado do Dia (docs/ACHADO_DO_DIA.md): mistério, escavação (ou foco da lente), lição no erro, museu e a
// placa que ele escreve. Aqui fica o fluxo; a cena é findScene.ts e o conteúdo, data/achados.
// Esta tela não grava nada sozinha: avisa cada passo em `onSave` e entrega o fim em `onFinish`; quem chamou
// decide onde guardar. Com `resume`, volta de uma recarregada com a peça aberta até onde ele estava.
// ========================================

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SAGE_MODEL } from '../../../config/achado';
import { ACHADO_ART, objSrc } from '../../../config/achadoArt';
import { resolveLook } from '../../../config/doll';
import { useAuth } from '../../../contexts/AuthContext';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import type { Find, FindAsk } from '../../../data/achados/types';
import { applyFixes, gapsOf, parseFixes, type SpellGap, type SpellTry } from '../../../services/achado/spelling';
import { answerItem, buildDay, datesShown, isRight, payOf, type FindPay, type Reply, type Step } from '../../../services/achado/session';
import { replyOf, replyText, type AchadoDay, type Resume } from '../../../services/achado/record';
import { judgeReflection } from '../../../services/aiDailyQuiz';
import type { AnswerItem, Levels } from '../../../services/answers/answers';
import { prefetchAudio } from '../../../services/englishTts';
import { PT_SABIO } from '../../../services/quiz/provaSpeak';
import { SAGE_LOCAL_OK } from '../../../services/quiz/sageSay';
import { readMs } from '../../../services/village/tunnel';
import '../../../styles/tunnel.css';
import '../../../styles/achado.css';
import { Rich } from '../english/tunnel/Rich';
import { useDictation } from '../lab/useDictation';
import { drawDoll, loadDoll } from '../village/paperDoll';
import type { AchadoSound } from './achadoSfx';
import Corners from './Corners';
import FindLesson from './FindLesson';
import FindPrize from './FindPrize';
import { FindScene } from './findScene';
import { useAchadoSfx } from './useAchadoSfx';
import { findNames, joinPlaque, plaqueFit } from './plaqueFit';
import { useSceneKeys } from './useSceneKeys';
import { aloud, useSageVoice } from './useSageVoice';
import PlaqueSpell from './PlaqueSpell';

type Phase = 'loading' | 'cena' | 'misterio' | 'pergunta' | 'licao' | 'fato' | 'nome' | 'placa' | 'fim' | 'premio';

export interface FindResult {
  answers: AnswerItem[];
  /** Acertos de primeira. */
  right: number;
  total: number;
  guess: number;
  text: string;
  seconds: number;
  gold: number;
  xp: number;
  pays: FindPay[];
  /** As palavras da placa que ele consertou (`text` já vem consertado) e o texto como ele escreveu. */
  spell?: { tries: SpellTry[]; orig: string };
}

interface Props {
  find: Find;
  levels?: Levels;
  weak?: string[];
  seen?: string[];
  /** Peças que ele já tem no museu. */
  shelf?: string[];
  seed: number;
  /** O dia já montado (e gravado) por quem chamou. Sem isto, a tela monta pelo nível. */
  steps?: Step[];
  /** Ele já tinha começado hoje. */
  resume?: Resume | null;
  /** Palpite, resposta vencida e erro na pergunta em que está: cada um assim que acontece. */
  onSave?: (patch: Partial<AchadoDay>) => void;
  /** Guarda e paga. Se falhar, a placa volta para ele pregar de novo. */
  onFinish?: (r: FindResult) => Promise<void> | void;
  onClose: () => void;
}

/** O texto da placa com as palavras pedidas pintadas (a que pede retoque, ou a já consertada). */
function marked(text: string, words: readonly string[], cls: string): React.ReactNode {
  const want = new Set(words.map((w) => w.toLowerCase()));
  return text.split(/([^a-zà-ÿ]+)/i).map((t, i) => (want.has(t.toLowerCase()) ? <span key={i} className={cls}>{t}</span> : t));
}

const MIN_WORDS = 5;
const MAX_TEXT = 320;
/** Placas e objetos das lições chegam antes da hora: nada aparece pela metade. */
function preload(find: Find, steps: Step[]): void {
  const ids = [...find.mystery.options.map((o) => o.art), 'placa', 'contador', 'caixa'];
  for (const { ask } of steps) {
    if (ask.k === 'escolha') ids.push(ask.art ?? '', ask.right.art ?? '', ...ask.teach.art, ...ask.wrong.flatMap((w) => [w.art ?? '', ...(w.show ?? [])]));
    else if (ask.k === 'ordem') ids.push(...ask.items.map((x) => x.art));
    else if (ask.k === 'rodas' && ask.show.k === 'desenho') ids.push(...ask.show.steps.flatMap(({ viz }) => (viz.k === 'grid' ? [viz.thing, viz.extraThing ?? ''] : []).flatMap((x) => (x.startsWith('obj:') ? [x.slice(4)] : []))));
  }
  const boards = ['madeira', 'madeira-ouro', 'latao', 'latao-ouro', 'certa', 'errada'].map((b) => `${ACHADO_ART}placa-${b}.png`);
  // id de desenho tem letra; sinais e o herói não são arquivo
  for (const src of [...boards, ...new Set(ids.filter((x) => /^[a-z]/.test(x) && x !== 'heroi').map(objSrc))]) new Image().src = src;
}
const words = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;

/** O boneco dele, de frente, para entrar na linha do tempo. */
const HeroFace: React.FC<{ look: ReturnType<typeof resolveLook> }> = ({ look }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    void loadDoll(look).then((m) => {
      const c = ref.current;
      const x = c?.getContext('2d');
      if (!c || !x) return;
      x.clearRect(0, 0, c.width, c.height);
      drawDoll(x, m, 'south', 0, 48, 98, 1, 96);
    });
  }, [look]);
  return <canvas ref={ref} width={96} height={100} className="ac-heroi" aria-hidden />;
};

const BACK = 'Você voltou! A peça ficou do jeito que você deixou.';

const FindGame: React.FC<Props> = ({ find, levels, weak, seen, shelf = [], seed, steps: given, resume, onSave, onFinish, onClose }) => {
  const { user } = useAuth();
  const { village, economy } = useVillage();
  const { isSoundEnabled } = useSound();
  const look = useMemo(() => resolveLook(village.character, village.gear), [village.character, village.gear]);
  // o dia nasce uma vez: o nível que chegar depois não troca a pergunta na mão dele
  const [steps] = useState(() => given ?? buildDay(find, seed, { levels, weak, seen }));
  const face = useMemo(() => <HeroFace look={look} />, [look]);

  const [phase, setPhase] = useState<Phase>('loading');
  const [at, setAt] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  /** A primeira pergunta já contou o que era: a etiqueta da parede passa a ser a certa. */
  const [told, setTold] = useState(false);
  const [tried, setTried] = useState<Reply[]>([]);
  const [won, setWon] = useState(false);
  const [say, setSay] = useState('');
  const [curtain, setCurtain] = useState(false);
  const [text, setText] = useState('');
  /** Como a frase dele começa, quando a pergunta tem dois lados. */
  const [side, setSide] = useState('');
  const [sage, setSage] = useState('');
  const [reading, setReading] = useState(false);
  /** Palavras da placa que pedem retoque: primeiro brilham na placa, depois a cena abre (`open`). */
  const [fixing, setFixing] = useState<{ gaps: SpellGap[]; open: boolean } | null>(null);
  /** As que ele já consertou: ficam verdes na placa. */
  const [fixed, setFixed] = useState<string[]>([]);
  const spelled = useRef<{ tries: SpellTry[]; orig: string } | null>(null);
  const [pays, setPays] = useState<FindPay[]>([]);
  const [paid, setPaid] = useState(false);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<FindScene | null>(null);
  const alive = useRef(true);
  const busy = useRef(false);
  const { sfx, unlock } = useAchadoSfx(isSoundEnabled);
  const answers = useRef<AnswerItem[]>(resume?.items ?? []);
  /** O texto já passou pelo Sábio: se gravar falhar, pregar de novo não pergunta outra vez. */
  const approved = useRef('');
  /** O palpite dele. A etiqueta sai da tela no fim (`guess` vira null), mas o palpite fica gravado. */
  const betOf = useRef(resume?.guess ?? -1);
  const first = useRef<{ reply: Reply; ms: number } | null>(null);
  const askedAt = useRef(0);
  const startedAt = useRef(Date.now());
  /** Tempo do dia: o das idas anteriores mais o desta. */
  const played = (): number => (resume?.seconds ?? 0) + Math.round((Date.now() - startedAt.current) / 1000);
  const skip = useRef<(() => void) | null>(null);

  // ---------- voz: uma fala por vez ----------
  const { speak, hush } = useSageVoice(isSoundEnabled, (on) => scene.current?.talk(on));
  const speakPt = useCallback((line: string): Promise<boolean> => speak(line), [speak]);

  /** Mostra uma fala e espera ela terminar (ou o tempo de ler). Um toque adianta. */
  const tell = useCallback(async (line: string, min = 900): Promise<void> => {
    setSay(line);
    const t0 = Date.now();
    await new Promise<void>((done) => {
      let t = 0;
      let over = false;
      const hurry = (): void => { if (Date.now() - t0 > 700) { hush(); end(); } };
      const end = (): void => {
        window.clearTimeout(t);
        if (over) return;
        over = true;
        if (skip.current === hurry) skip.current = null;
        done();
      };
      skip.current = hurry;
      void speak(line).then((ok) => {
        if (over) return;
        t = window.setTimeout(end, Math.max(ok ? 450 : 0, (ok ? min : readMs(line) + 500) - (Date.now() - t0)));
      });
    });
  }, [speak, hush]);

  // ---------- a cena ----------
  const measure = useCallback((): void => {
    if (scene.current) setBox(scene.current.pieceBox());
  }, []);
  useEffect(() => {
    alive.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = new FindScene(canvas, find, reduced, (c) => sfx(c));
    s.shelf = shelf;
    scene.current = s;
    preload(find, steps);
    const ro = new ResizeObserver(() => { s.resize(); measure(); });
    ro.observe(canvas);
    prefetchAudio([find.mystery.ask, ...find.beats.map((b) => b.fact)].filter(Boolean).map(aloud), PT_SABIO);
    void s.load(look).then(async () => {
      // no modo de desenvolvimento a tela monta duas vezes: a cena da primeira já foi desmontada
      if (!alive.current || scene.current !== s) return;
      if (resume) {
        s.restore(resume.at);
        measure();
        setGuess(resume.guess);
        setTold(true);
        setPhase('cena');
        await s.enter();
        await tell(BACK);
        if (!alive.current) return;
        if (resume.at >= steps.length) { void ending(); return; }
        ask(resume.at);
        // já tinha errado aqui antes de sair: a primeira resposta continua sendo aquela
        if (resume.miss) first.current = { reply: replyOf(steps[resume.at]!.ask, resume.miss.reply), ms: resume.miss.ms };
        return;
      }
      measure();
      setPhase('cena');
      await s.enter();
      await s.hint();
      if (!alive.current) return;
      setPhase('misterio');
      s.beckon(true);
      setSay('');
      void speak(find.mystery.ask);
    }).catch((e) => {
      console.error('Achado do Dia: não carregou a arte', e);
      if (alive.current) onClose();
    });
    return () => {
      alive.current = false;
      ro.disconnect();
      s.destroy();
      scene.current = null;
    };
    // a cena nasce uma vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = useCallback((i: number): void => {
    busy.current = false;
    first.current = null;
    setAt(i);
    setTold(true);
    setTried([]);
    setWon(false);
    setSay('');
    askedAt.current = performance.now();
    setPhase('pergunta');
  }, []);

  const bet = async (i: number): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    unlock();
    sfx('palpite');
    scene.current?.beckon(false);
    setGuess(i);
    betOf.current = i;
    onSave?.({ guess: i, seconds: played() });
    setPhase('cena');
    await tell(find.mystery.bet);
    if (alive.current) ask(0);
  };

  const ending = useCallback(async (): Promise<void> => {
    const s = scene.current;
    if (!s) return;
    setPhase('nome');
    sfx('nome');
    void s.cheer();
    await tell(find.reveal, 2600);
    if (!alive.current) return;
    sfx('porta');
    setCurtain(true);
    await s.wait(620);
    s.goMuseum();
    measure();
    setPhase('cena');
    setSay('');
    setGuess(null);
    setCurtain(false);
    await s.wait(420);
    await s.place();
    if (!alive.current) return;
    busy.current = false;
    setPhase('placa');
    void speak(find.plaque.ask);
  }, [find, measure, sfx, speak, tell]);

  const step: Step = steps[at]!;
  if (import.meta.env.DEV) (window as unknown as { __achado?: Step[] }).__achado = steps;

  const answer = async (reply: Reply): Promise<void> => {
    const s = scene.current;
    if (busy.current || !s || phase !== 'pergunta') return;
    busy.current = true;
    unlock();
    hush();
    const firstTry = !first.current;
    first.current ??= { reply, ms: performance.now() - askedAt.current };
    const ok = isRight(step.ask, reply);
    setTried((t) => [...t, reply]);
    if (!ok) {
      if (firstTry) onSave?.({ miss: { at, reply: replyText(reply), ms: Math.round(first.current.ms) }, seconds: played() });
      sfx('errado');
      await s.wait(520);
      if (!alive.current) return;
      s.dark(true);
      setPhase('licao');
      return;
    }
    sfx('certo');
    setWon(true);
    answers.current.push(answerItem(step, first.current.reply, first.current.ms, !isRight(step.ask, first.current.reply)));
    onSave?.({ items: [...answers.current], seconds: played() });
    const { ask: q } = step;
    if (q.k === 'lacuna') await Promise.all([speak(q.text.replace('___', q.right), 'en'), s.wait(900)]);
    else await s.wait(620);
    if (!alive.current) return;
    setPhase('cena');
    await s.reveal(at + 1);
    if (!alive.current) return;
    if (at + 1 >= steps.length) { void ending(); return; }
    setPhase('fato');
    await tell(step.fact);
    if (alive.current) ask(at + 1);
  };

  const taught = useCallback((): void => {
    hush();
    scene.current?.dark(false);
    busy.current = false;
    setPhase('pergunta');
  }, [hush]);

  // ---------- a placa ----------
  const { sides } = find.plaque;
  const room = MAX_TEXT - side.length;
  // nomes que o achado escreve com maiúscula: esses ficam como ele digitou
  const names = useMemo(() => findNames(JSON.stringify(find)), [find]);
  const whole = joinPlaque(side, text, names);
  /** Quantas vezes o Sábio já pediu outra coisa: a placa é opinião dele e nunca prende o dia. */
  const sentBack = useRef(0);
  const pad = useRef<HTMLTextAreaElement>(null);
  // a placa cresce com o que ele escreve
  useLayoutEffect(() => {
    const el = pad.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    el.scrollTop = el.scrollHeight;
  }, [text, phase]);
  const dict = useDictation((t) => setText((old) => `${old}${old && !/\s$/.test(old) ? ' ' : ''}${t}`.slice(0, room)));
  const nail = async (): Promise<void> => {
    if (busy.current || reading) return;
    dict.stop();
    unlock();
    if (words(text) < MIN_WORDS) {
      sfx('errado');
      const line = 'Conta um pouco mais. Escreve o seu motivo.';
      setSage(line);
      void speak(line);
      return;
    }
    let line = approved.current;
    if (!line) {
      setReading(true);
      setSage('');
      let j = await judgeReflection({ text: whole, offtopicAsked: sentBack.current > 0, prompt: find.plaque.ask, title: find.plaque.title, lesson: find.plaque.lesson, model: SAGE_MODEL, spelling: true });
      if (!alive.current) return;
      setReading(false);
      if (!j.ok && sentBack.current++ >= 2) j = { ok: true, say: SAGE_LOCAL_OK, source: 'local' };
      // sem a IA não há comentário sobre o texto dele: o Sábio diz só o que aconteceu
      line = j.ok && j.say === SAGE_LOCAL_OK ? 'Pronto! Suas palavras ficam aqui, junto com a peça.' : j.say;
      setSage(line);
      if (!j.ok) {
        sfx('errado');
        void speak(line);
        return;
      }
      approved.current = line;
      // até 2 palavras pedem retoque antes de pregar: brilham na placa enquanto o Sábio fala, e a cena abre
      const gaps = j.ok ? gapsOf(parseFixes(j.fix, text, names.split(/[^\p{L}]+/u)), text, seed) : [];
      if (gaps.length) {
        sfx('marca');
        setFixing({ gaps, open: false });
        const t0 = Date.now();
        await speak(line);
        await new Promise((ok) => window.setTimeout(ok, Math.max(400, 2400 - (Date.now() - t0))));
        if (alive.current) setFixing({ gaps, open: true });
        return;
      }
    }
    busy.current = true;
    sfx('prego');
    scene.current?.shower();
    setSage(line);
    setPhase('fim');
    const won8 = payOf(answers.current, economy.quizGoldPerHit, economy.quizXpPerHit);
    setPays(won8);
    try {
      await Promise.all([
        tell(line, 1600),
        onFinish?.({
          answers: answers.current, right: answers.current.filter((a) => a.ok).length, total: steps.length,
          guess: betOf.current, text: whole, seconds: played(),
          gold: won8.reduce((a, p) => a + p.gold, 0), xp: won8.reduce((a, p) => a + p.xp, 0), pays: won8,
          ...(spelled.current ? { spell: spelled.current } : {}),
        }),
      ]);
    } catch (e) {
      // a placa não ficou presa: o texto continua com ele e o prêmio só sai quando gravar
      console.error('Achado do Dia: não gravou o fim', e);
      if (!alive.current) return;
      hush();
      sfx('errado');
      const again = 'A placa não ficou presa. Toque em Pregar de novo.';
      setSage(again);
      void speak(again);
      setPhase('placa');
      busy.current = false;
      return;
    }
    if (!alive.current) return;
    setPhase('premio');
  };

  const spellDone = (tries: SpellTry[]): void => {
    const gaps = fixing?.gaps ?? [];
    spelled.current = { tries, orig: whole };
    setText((t) => applyFixes(t, gaps));
    setFixed(gaps.map((g) => g.para));
    setFixing(null);
    const l = 'Agora sim: a placa está pronta para o museu.';
    setSage(l);
    void speak(l);
  };

  const counted = useCallback((): void => {
    setPaid(true);
    scene.current?.shower();
    void scene.current?.cheer();
  }, []);

  const leaving = useRef(0);
  useEffect(() => () => window.clearTimeout(leaving.current), []);
  const leave = (): void => {
    if (leaving.current) return;
    hush();
    setCurtain(true);
    sfx('porta');
    leaving.current = window.setTimeout(onClose, 560);
  };
  const root = useRef<HTMLDivElement>(null);
  useSceneKeys(root, leave);

  const night = find.place === 'observatorio';
  const q = step.ask;
  const betRight = guess === find.mystery.right;
  const top = phase === 'misterio' ? find.mystery.ask : phase === 'placa' ? find.plaque.ask : phase === 'fim' ? sage : phase === 'nome' || phase === 'premio' ? '' : say;
  const tap = (): void => skip.current?.();

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="Achado do Dia" tabIndex={-1} className={`ac ac-${find.place}`} onClick={tap} data-testid="achado" data-phase={phase} data-at={at}>
      <canvas ref={canvasRef} className="ac-canvas" />
      <Corners onExit={leave} />
      <p className="ac-lido" aria-live="polite">{phase === 'pergunta' ? (q.k === 'lacuna' ? `${q.pt} ${q.text.replace('___', '…')}` : q.ask.replace('___', '…')) : phase === 'nome' ? `${find.name}! ${find.reveal}` : phase === 'licao' ? '' : top}</p>

      {top && <p key={top} className={`ac-topo${phase === 'fato' ? ' is-fato' : ''}`}><Rich text={top} /></p>}
      {phase === 'nome' && <div className="ac-nome" style={{ '--letras': find.name.length + 1 } as React.CSSProperties}><b>{find.name}!</b><p>{find.reveal}</p></div>}

      {phase === 'misterio' && (
        <div className="ac-lado is-tags">
          {find.mystery.options.map((o, i) => (
            <button key={o.text} type="button" className="ac-tag" style={{ '--i': i } as React.CSSProperties} onClick={() => void bet(i)} data-testid={`achado-tag-${i}`}>
              <img src={objSrc(o.art)} alt="" draggable={false} /><b>{o.text}</b>
            </button>
          ))}
        </div>
      )}
      {guess !== null && phase !== 'placa' && phase !== 'fim' && phase !== 'premio' && phase !== 'licao' && phase !== 'nome' && (
        <span className={`ac-aposta${told ? (betRight ? ' is-certa' : ' is-troca') : ''}`} style={{ left: Math.max(2, box.x + box.w * (night ? -0.03 : -0.1)) /* no sítio ela pende do poste, fora da peça */, top: box.y + (night ? box.h * 0.02 : 0) }} aria-hidden>
          <img src={objSrc(find.mystery.options[guess]!.art)} alt="" draggable={false} />
          {!betRight && <img className="ac-nova" src={objSrc(find.mystery.options[find.mystery.right]!.art)} alt="" draggable={false} />}
        </span>
      )}

      {phase === 'pergunta' && <Question key={at} step={step} tried={tried} won={won} night={night} face={face} sfx={sfx} onAnswer={(r) => void answer(r)} />}
      {phase === 'licao' && <FindLesson key={tried.length} ask={q} reply={tried[tried.length - 1]!} again={tried.length > 1} hero={face} speak={speakPt} hush={hush} sfx={sfx} onDone={taught} />}

      {phase === 'premio' && <FindPrize pays={pays} from={[box.x + box.w / 2, box.y + box.h / 2]} sfx={sfx} onDone={counted} />}
      {(phase === 'placa' || phase === 'fim' || phase === 'premio') && (
        <div className={`ac-placar is-${phase === 'placa' ? 'placa' : 'fim'}`} onClick={(e) => e.stopPropagation()}>
          {phase === 'placa' && sage && <p key={sage} className="ac-sabio">{sage}</p>}
          {phase === 'placa' && sides && !side ? (
            <div className="ac-lados">
              {sides.map((x, i) => (
                <button key={x} type="button" className="ac-placa" style={{ '--i': i } as React.CSSProperties} onClick={() => { unlock(); hush(); sfx('toca'); setSide(x); }} data-testid={`achado-lado-${i}`}>{x.replace(', porque ', '')}</button>
              ))}
            </div>
          ) : (
            <div className={`ac-bronze${reading ? ' is-lendo' : ''}`}>
              <i /><i /><i /><i />
              <strong>{find.name}</strong>
              {phase === 'placa' && sides && side && !fixing && !fixed.length && (
                <button type="button" className="ac-comeco" aria-label={`${side.trim()} Tocar troca de lado`} onClick={() => { sfx('toca'); setSide(sides[side === sides[0] ? 1 : 0]); pad.current?.focus(); }} data-testid="achado-troca-lado">{side.trim()}</button>
              )}
              {phase === 'placa' && (fixing || fixed.length) ? (
                <p className="ac-marcado" style={plaqueFit(text)}>{marked(text, fixing ? fixing.gaps.map((g) => g.de) : fixed, fixing ? 'ac-marca' : 'ac-feita')}</p>
              ) : phase === 'placa' ? (
                <textarea
                  ref={pad}
                  value={text} maxLength={room} autoFocus spellCheck={false} aria-label={find.plaque.ask} placeholder="Escreva com as suas palavras"
                  onFocus={(e) => e.currentTarget.setSelectionRange(text.length, text.length)}
                  onChange={(e) => { sfx('grava'); setText(e.target.value); }} data-testid="achado-texto"
                />
              ) : <p style={plaqueFit(whole)}>{whole}</p>}
              <small>achado por {user?.displayName?.split(' ')[0] || 'você'}</small>
            </div>
          )}
          {phase === 'placa' && (side || text) && !fixing && (
            <div className="ac-acoes">
              {dict.can && !fixed.length && (
                <button type="button" className={`ac-mic${dict.on ? ' is-on' : ''}`} aria-label={dict.on ? 'Parar de ouvir' : 'Falar em vez de escrever'} aria-pressed={dict.on} onClick={() => { hush(); dict.toggle(); }}>
                  <img src="/assets/ui/hud/btn-conversa.png" alt="" draggable={false} />
                </button>
              )}
              <button type="button" className="ac-placa is-ouro" disabled={reading} onClick={() => void nail()} data-testid="achado-pregar">{reading ? 'O Sábio está lendo…' : 'Pregar a placa'}</button>
            </div>
          )}
          {phase !== 'placa' && <button type="button" className="ac-placa is-ouro" style={paid ? undefined : { visibility: 'hidden' }} onClick={leave} data-testid="achado-fim">Voltar à Vila</button>}
        </div>
      )}
      {phase === 'placa' && fixing?.open && <PlaqueSpell gaps={fixing.gaps} speak={speakPt} sfx={sfx} onDone={spellDone} />}
      <div className={`ac-pano${curtain || phase === 'loading' ? ' is-fechado' : ''}`} aria-hidden />
    </div>
  );
};

// ---------- a pergunta ----------

interface QProps {
  step: Step;
  tried: Reply[];
  won: boolean;
  night: boolean;
  face: React.ReactNode;
  sfx: (s: AchadoSound, i?: number) => void;
  onAnswer: (r: Reply) => void;
}

/** Largura do parágrafo pelo tamanho do texto: o desenho fica colado nele, não perdido no canto. */
const lineWidth = (t: string): string | undefined => {
  const lines = Math.max(1, Math.round(t.length / 36));
  return lines > 1 ? `${Math.ceil(t.length / lines) + 4}ch` : undefined;
};

const artOf = (ask: FindAsk, t: string): string | undefined =>
  ask.k === 'escolha' ? (t === ask.right.text ? ask.right.art : ask.wrong.find((w) => w.text === t)?.art)
    : ask.k === 'ordem' ? ask.items.find((x) => x.text === t)?.art : undefined;

const Question: React.FC<QProps> = ({ step, tried, won, night, face, sfx, onAnswer }) => {
  const { ask, options } = step;
  const [dial, setDial] = useState<[number, number]>([0, 0]);
  const [order, setOrder] = useState<string[]>([]);
  const last = tried[tried.length - 1];
  const skin = night ? ' is-latao' : '';

  const roll = (i: 0 | 1, by: number): void => {
    sfx('roda');
    setDial((d) => (i === 0 ? [(d[0] + by + 10) % 10, d[1]] : [d[0], (d[1] + by + 10) % 10]));
  };
  // errou a ordem: as marcas saem para ele pensar de novo
  useEffect(() => { if (ask.k === 'ordem' && last && !won) setOrder([]); }, [ask.k, last, won]);

  const head = ask.k === 'lacuna' ? (
    <div className="ac-topo is-lacuna">
      <small>{ask.pt}</small>
      <p className="ac-frase">{ask.text.split('___')[0]}<span className={`ac-vaga${won ? ' is-certa' : ''}`}>{won ? ask.right : ' '}</span>{ask.text.split('___')[1]}</p>
    </div>
  ) : (
    <div className={`ac-topo is-pergunta${ask.ask.length <= 18 ? ' is-curta' : ''}`}>
      {ask.art && <img src={objSrc(ask.art)} alt="" draggable={false} />}
      <p style={{ maxWidth: lineWidth(ask.ask) }}>{ask.ask.includes('___') ? ask.ask.split('___').map((t, i) => <React.Fragment key={i}>{i > 0 && <span className={`ac-vaga${won ? ' is-certa' : ''}`}>{won && ask.k === 'escolha' ? ask.right.text : ' '}</span>}{t}</React.Fragment>) : <Rich text={ask.ask} />}</p>
    </div>
  );

  let body: React.ReactNode;
  if (ask.k === 'rodas') {
    const n = dial[0] * 10 + dial[1];
    body = (
      <div className="ac-lado is-rodas">
        <div className={`ac-contador${won ? ' is-certo' : ''}`}>
          {([0, 1] as const).map((i) => (
            <div key={i} className={`ac-roda is-${i}`}>
              <button type="button" aria-label={`${i ? 'Unidades' : 'Dezenas'}: mais um`} disabled={won} onClick={() => roll(i, 1)} data-testid={`roda-${i}-mais`} />
              <span><em key={dial[i]}>{dial[i]}</em></span>
              <button type="button" aria-label={`${i ? 'Unidades' : 'Dezenas'}: menos um`} disabled={won} onClick={() => roll(i, -1)} data-testid={`roda-${i}-menos`} />
            </div>
          ))}
        </div>
        <button type="button" className={`ac-placa is-pronto is-ouro${skin}`} style={won ? { visibility: 'hidden' } : undefined} disabled={won} onClick={() => onAnswer(n)} data-testid="achado-pronto">Pronto</button>
      </div>
    );
  } else if (ask.k === 'ordem') {
    const pick = (t: string): void => {
      sfx('toca');
      setOrder((o) => (o.includes(t) ? o.filter((x) => x !== t) : [...o, t]));
    };
    const dated = datesShown(ask);
    body = (
      <div className="ac-lado is-ordem">
        {options.map((t, i) => {
          const n = order.indexOf(t);
          const art = artOf(ask, t)!;
          return (
            <button key={t} type="button" className={`ac-placa has-art${won ? ' is-certa' : n >= 0 ? ' is-ouro' : ''}${skin}`} style={{ '--i': i } as React.CSSProperties} disabled={won} onClick={() => pick(t)} data-testid={`achado-op-${i}`}>
              {dated ? (
                <span className="ac-com-data">
                  {art === 'heroi' ? face : <img src={objSrc(art)} alt="" draggable={false} />}
                  <small className="ac-quando">{ask.items.find((x) => x.text === t)?.when}</small>
                </span>
              ) : art === 'heroi' ? face : <img src={objSrc(art)} alt="" draggable={false} />}
              <span>{t}</span>
              <i className={`ac-vez${n >= 0 ? ' is-on' : ''}`}>{n >= 0 ? `${n + 1}º` : ''}</i>
            </button>
          );
        })}
        {!won && order.length === options.length && <button type="button" className={`ac-placa is-pronto is-ouro${skin}`} onClick={() => onAnswer(order)} data-testid="achado-pronto">Pronto</button>}
      </div>
    );
  } else {
    const right = ask.k === 'escolha' ? ask.right.text : ask.right;
    body = (
      <div className={`ac-lado${won ? ' is-fim' : ''}`}>
        {options.map((t, i) => {
          const bad = tried.includes(t) && t !== right;
          const art = artOf(ask, t);
          return (
            <button
              key={t} type="button" disabled={won || bad} style={{ '--i': i } as React.CSSProperties} onClick={() => onAnswer(t)} data-testid={`achado-op-${i}`}
              className={`ac-placa${art ? ' has-art' : ''}${t.length > 22 ? ' is-longa' : ''}${won && t === right ? ' is-certa' : bad ? ` is-errada${last === t ? ' is-agora' : ''}` : skin}`}
            >
              {art && <img src={objSrc(art)} alt="" draggable={false} />}
              <span><Rich text={t} /></span>
            </button>
          );
        })}
      </div>
    );
  }
  return <>{head}{body}</>;
};

export default FindGame;
