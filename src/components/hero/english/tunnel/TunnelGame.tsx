// ========================================
// O Túnel: a partida em tela cheia. Resposta certa é golpe, errada custa um coração e o Sábio
// ensina dentro da cena (TunnelLesson.tsx). Regras em services/village/tunnel.ts, cena em tunnelScene.ts.
// ========================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import { pickaxeInfo } from '../../../../config/village';
import { resolveLook } from '../../../../config/doll';
import type { TunnelQuestion } from '../../../../data/tunnel/types';
import { useSound } from '../../../../contexts/SoundContext';
import { useBenchFree } from '../../../../hooks/useTestBench';
import { audioUrlFor, playText, prefetchAudio, stopAudio } from '../../../../services/englishTts';
import { PT_SABIO } from '../../../../services/quiz/provaSpeak';
import { completeTunnel, type TunnelResult } from '../../../../services/tunnelService';
import {
  RUNS_PER_DAY, SPECIAL_AT, ZONES, advance, answer, bossGold, canHeal, dimmedOption, goldToday, newRun, perkChoices, readMs, runsToday, takePerk, updateWeak, zoneOf,
  type PerkId, type TunnelRun,
} from '../../../../services/village/tunnel';
import { lessonVoice, type LessonVoice } from '../../../../services/village/tunnelVoice';
import { vizFor } from '../../../../services/village/tunnelViz';
import { learned, missed, newDeck, nextQuestion, type TunnelDeck } from '../../../../services/village/tunnelQuestions';
import type { VillageDoc } from '../../../../types/village';
import { checkLevelUp, emitMinerLevelUp } from '../../../../utils/levelSystem';
import { TunnelScene } from './tunnelScene';
import { createTunnelSfx } from './tunnelSfx';
import { useDica } from './useDica';
import TunnelLesson from './TunnelLesson';
import { Rich } from './Rich';
import { BossBar, HeroPlate, LevelPath, Life, Score } from './TunnelHud';
import { Sign, TunnelIntro, TunnelOver } from './TunnelHome';
import { KIT, PERK, SUBJECT_ICON, SUBJECT_NAME } from './tunnelUi';
import '../../../../styles/tunnel.css';

import { readFloorMs, type AnswerItem, type Levels } from '../../../../services/answers/answers';
import { answerSessionId, getLevels, keepAnswers, sendAnswers } from '../../../../services/answers/answerLog';
import { skillOfRule } from '../../../../services/answers/skills';
import { CORACAO } from '../../../../config/arte';

type Phase = 'loading' | 'intro' | 'busy' | 'ask' | 'teach' | 'perk' | 'over';

interface Memory {
  seen: string[];
  weak: string[];
}
const memoryKey = (uid: string): string => `mm_tunnel_${uid}`;
function readMemory(uid: string): Memory {
  try {
    const m = JSON.parse(localStorage.getItem(memoryKey(uid)) || '{}') as Partial<Memory>;
    return { seen: Array.isArray(m.seen) ? m.seen : [], weak: Array.isArray(m.weak) ? m.weak : [] };
  } catch {
    return { seen: [], weak: [] };
  }
}
function writeMemory(uid: string, deck: TunnelDeck, run: TunnelRun): void {
  try {
    const old = readMemory(uid);
    const seen = [...new Set([...old.seen, ...deck.seen])].slice(-140);
    localStorage.setItem(memoryKey(uid), JSON.stringify({ seen, weak: updateWeak(old.weak, run.log) } satisfies Memory));
  } catch {
    /* sem memória, só pode repetir pergunta */
  }
}

/** A frase com a lacuna desenhada; depois da resposta, a palavra certa entra no lugar. */
const Prompt: React.FC<{ q: TunnelQuestion; filled: boolean; fallen?: string }> = ({ q, filled, fallen }) => {
  if (!q.prompt.includes('___')) return <Rich text={q.prompt} />;
  const [a, b] = q.prompt.split('___');
  return (
    <>
      {a}
      {filled ? <span key="ok" className="tn-gap is-full">{q.options[q.answer]?.text}</span> : <span key="gap" className={`tn-gap${fallen ? ' is-bad' : ''}`}>{fallen || ' '}</span>}
      {b}
    </>
  );
};

interface Props {
  uid: string;
  date: string;
  village: VillageDoc;
  noteDone: boolean;
  onQuit: () => void;
  onGoRecado: () => void;
}

const TunnelGame: React.FC<Props> = ({ uid, date, village, noteDone, onQuit, onGoRecado }) => {
  const { playClick, isSoundEnabled, toggleSound } = useSound();
  const free = useBenchFree();
  const look = useMemo(() => resolveLook(village.character, village.gear), [village.character, village.gear]);
  const pick = pickaxeInfo(village.gear.pickaxe);

  const [phase, setPhase] = useState<Phase>('loading');
  const [run, setRun] = useState<TunnelRun | null>(null);
  const [q, setQ] = useState<TunnelQuestion | null>(null);
  const [dim, setDim] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [why, setWhy] = useState('');
  /** Na lição: a esmeralda já nasceu (a certa entra na frase). */
  const [solved, setSolved] = useState(false);
  /** De onde saem os prêmios do chefe, em fração da cena. */
  /** Cor da terra: só muda quando ele já caiu no poço. */
  const [ground, setGround] = useState(ZONES[0]!.id);
  const [mouth, setMouth] = useState<{ x: number; y: number } | null>(null);
  const [perks, setPerks] = useState<PerkId[]>([]);
  const [banner, setBanner] = useState<{ title: string; sub: string; boss: boolean } | null>(null);
  const [head, setHead] = useState<{ x: number; y: number } | null>(null);
  const [result, setResult] = useState<TunnelResult | null>(null);
  const [saveError, setSaveError] = useState('');
  const [confirmQuit, setConfirmQuit] = useState(false);
  /** Voltou ao acampamento: a placa já pode descer. */
  const [home, setHome] = useState<{ x: number; y: number } | null>(null);
  /** O que o Sábio diz nesta lição, em que momento ela está e quantas vezes ele pediu de novo. */
  const [voice, setVoice] = useState<LessonVoice | null>(null);
  const [beat, setBeat] = useState(-1);
  const [replay, setReplay] = useState(0);
  /** Recorde que valia quando a descida começou (o doc muda assim que guarda). */
  const [toBeat, setToBeat] = useState(0);

  const { bind: dicaBind, dica } = useDica();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<TunnelScene | null>(null);
  const deckRef = useRef<TunnelDeck | null>(null);
  const runRef = useRef<TunnelRun | null>(null);
  const alive = useRef(true);
  const locked = useRef(false);
  const ended = useRef(false);
  /** Encerra já a pausa de leitura (toque ou Enter). */
  const skipRead = useRef<(() => void) | null>(null);
  const startedAt = useRef(0);
  /** Registro único: o nível dele, as respostas desta descida e a hora em que a pergunta apareceu. */
  const levelsRef = useRef<Levels | undefined>(undefined);
  const sessionRef = useRef('');
  const answersRef = useRef<AnswerItem[]>([]);
  const askedAt = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const soundOn = useRef(isSoundEnabled);
  const [sfx] = useState(() => createTunnelSfx(() => audioRef.current, () => soundOn.current));

  /** Cada fala nova cancela a anterior, mesmo a que ainda está chegando da internet. */
  const turn = useRef(0);
  const hush = useCallback((): void => {
    turn.current++;
    stopAudio();
    sceneRef.current?.sageTalk(null);
  }, []);
  const speak = useCallback(async (text: string, who: 'sabio' | 'en'): Promise<boolean> => {
    const mine = ++turn.current;
    stopAudio();
    if (!text || !soundOn.current) return false;
    const opts = who === 'sabio' ? PT_SABIO : undefined;
    // a lição não espera a internet: sem voz em 3 segundos, segue no tempo da leitura
    const url = await Promise.race([audioUrlFor(text, opts), new Promise<null>((ok) => window.setTimeout(() => ok(null), 3000))]);
    if (!url || mine !== turn.current || !soundOn.current || !alive.current) return false;
    sceneRef.current?.sageTalk(who === 'sabio');
    const ok = await playText(text, opts);
    if (mine === turn.current) sceneRef.current?.sageTalk(false);
    return ok;
  }, []);

  useEffect(() => {
    soundOn.current = isSoundEnabled;
    if (!isSoundEnabled) hush();
  }, [isSoundEnabled, hush]);

  useEffect(() => {
    // o que ficou de uma descida fechada no meio vai agora; depois vem o nível de hoje
    void sendAnswers(uid, sessionRef.current || undefined)
      .then(() => getLevels(uid))
      .then((l) => { levelsRef.current = l; })
      .catch((e) => console.warn('Túnel: nível', e));
  }, [uid]);

  const unlockAudio = (): void => {
    try {
      if (!audioRef.current) audioRef.current = new AudioContext();
      if (audioRef.current.state === 'suspended') void audioRef.current.resume();
    } catch {
      audioRef.current = null;
    }
  };

  const put = useCallback((r: TunnelRun): void => {
    runRef.current = r;
    setRun(r);
  }, []);

  useEffect(() => {
    alive.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new TunnelScene(canvas, reduced, (cue) => {
      if (cue === 'hit') sfx.hit(runRef.current?.combo ?? 1);
      else sfx[cue]();
    });
    sceneRef.current = scene;
    const ro = new ResizeObserver(() => {
      scene.resize();
      setHead((h) => (h ? scene.foeHead() : h));
    });
    ro.observe(canvas);
    void scene
      .load(look)
      .then(() => {
        if (!alive.current) return;
        setPhase('intro');
        void scene.camp(false);
      })
      .catch((e) => {
        console.error('Túnel: não carregou a arte', e);
        if (!alive.current) return;
        toast.error('O Túnel não abriu. Tente de novo.');
        onQuit();
      });
    return () => {
      alive.current = false;
      ro.disconnect();
      scene.destroy();
      sceneRef.current = null;
      stopAudio();
    };
    // a cena nasce uma vez; o visual dele não muda no meio da descida
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- a partida ----------

  const ask = useCallback((): void => {
    const r = runRef.current;
    const deck = deckRef.current;
    if (!r || !deck || !alive.current || ended.current) return;
    const next = nextQuestion(deck, r.level, r.enemy.boss);
    setQ(next);
    setDim(dimmedOption(r, next, deck.rng));
    setChosen(null);
    setWhy('');
    setHead(sceneRef.current?.foeHead() ?? null);
    if (next.say && soundOn.current) prefetchAudio([next.say]);
    locked.current = false;
    askedAt.current = performance.now();
    setPhase('ask');
  }, []);

  /** Espera o fim da leitura; um toque no painel adianta. */
  const reading = useCallback((until: number): Promise<void> => new Promise((ok) => {
    const done = (): void => {
      window.clearTimeout(t);
      skipRead.current = null;
      ok();
    };
    const t = window.setTimeout(done, Math.max(0, until - Date.now()));
    skipRead.current = done;
  }), []);

  const meet = useCallback(async (readUntil = 0): Promise<void> => {
    const r = runRef.current;
    const scene = sceneRef.current;
    if (!r || !scene || ended.current) return;
    setHead(null);
    setPhase('busy');
    if (r.enemy.boss) {
      setBanner({ title: zoneOf(r.level).bossName, sub: 'Chefe', boss: true });
      sfx.boss();
    } else if (r.stage === 0 && r.level === 1) setBanner({ title: zoneOf(r.level).name, sub: `Nível ${r.level}${r.depth > 0 ? ` · ${r.depth} m` : ''}`, boss: false });
    await scene.enter(r.enemy);
    if (!alive.current) return;
    setBanner(null);
    if (readUntil > Date.now()) await reading(readUntil);
    if (!alive.current) return;
    ask();
  }, [ask, reading, sfx]);

  const start = async (): Promise<void> => {
    if (phase !== 'intro' && phase !== 'over') return;
    playClick();
    unlockAudio();
    stopAudio();
    runRef.current = null;
    setRun(null);
    setHome(null);
    setPhase('busy');
    await sceneRef.current?.goIn();
    if (!alive.current) return;
    const mem = readMemory(uid);
    const deck = newDeck((Date.now() ^ (Math.random() * 1e9)) >>> 0, mem.seen, mem.weak, levelsRef.current);
    deckRef.current = deck;
    sessionRef.current = answerSessionId(uid, 'tunel', date);
    answersRef.current = [];
    const r = newRun(deck.rng);
    startedAt.current = Date.now();
    ended.current = false;
    setMouth(null);
    setGround(zoneOf(1).id);
    sceneRef.current?.begin(zoneOf(1));
    setToBeat(village.records.tunnelScore || 0);
    setResult(null);
    setSaveError('');
    setWhy('');
    setQ(null);
    put(r);
    void meet();
  };

  const save = useCallback(async (): Promise<void> => {
    const r = runRef.current;
    if (!r) return;
    setSaveError('');
    try {
      const res = await completeTunnel(uid, date, r, (Date.now() - startedAt.current) / 1000, free ? { unlimited: true } : undefined);
      if (res.xp > 0) emitMinerLevelUp(checkLevelUp(res.previousXP, res.totalXP));
      if (!alive.current) return;
      setResult(res);
    } catch (e) {
      console.error('Túnel: não guardou a descida', e);
      if (alive.current) setSaveError(e instanceof Error ? e.message : 'Não deu para guardar.');
    }
  }, [uid, date, free]);

  const finish = useCallback(async (): Promise<void> => {
    const r = runRef.current;
    if (!r || ended.current) return;
    ended.current = true;
    locked.current = true;
    setConfirmQuit(false);
    setBanner(null);
    setWhy('');
    setPhase('busy');
    setHead(null);
    stopAudio();
    if (deckRef.current) writeMemory(uid, deckRef.current, r);
    void sendAnswers(uid).then(() => getLevels(uid)).then((l) => { levelsRef.current = l; }).catch(() => undefined);
    setMouth(null);
    setQ(null);
    sfx.over();
    const scene = sceneRef.current;
    await scene?.rescue(r.over);
    if (!alive.current || !scene) return;
    void save();
    setPhase('over');
    await scene.camp(true);
    if (!alive.current) return;
    setHome(scene.cartTop());
  }, [save, uid, sfx]);

  const choose = async (i: number): Promise<void> => {
    const r = runRef.current;
    const scene = sceneRef.current;
    const deck = deckRef.current;
    if (!r || !q || !scene || !deck || confirmQuit || !q.options[i]) return;

    if (phase !== 'ask' || locked.current || i === dim) return;
    locked.current = true;
    unlockAudio();
    setChosen(i);
    const ms = Math.round(performance.now() - askedAt.current);
    const [next, hit] = answer(r, q, i);
    put(next);
    const left = q.options.length - (dim === null ? 0 : 1);
    if (ms >= readFloorMs(q.prompt)) learned(deck, q, hit.ok, left, date);
    const skill = skillOfRule(q.rule);
    if (skill) {
      const trap = q.options[i]?.trap;
      answersRef.current.push({ skill, d: q.d, q: q.prompt, opts: q.options.map((o) => o.text), key: q.answer, pick: i, ok: hit.ok, ms, ...(dim === null ? {} : { left }), ...(hit.ok || !trap ? {} : { trap }) });
      keepAnswers(uid, sessionRef.current, 'tunel', date, answersRef.current);
    }
    setPhase('busy');

    if (!hit.ok) {
      setWhy('');
      missed(deck, q);
      const says = lessonVoice(q, i, vizFor(q, q.options[i]!.text));
      setVoice(says);
      setBeat(-1);
      // a voz vai sendo buscada enquanto o bicho ataca e o Sábio chega
      if (soundOn.current) prefetchAudio([says.trap, ...says.steps, says.end].filter(Boolean), PT_SABIO);
      setHead(null);
      await scene.hurt(hit.shieldBroke);
      if (!alive.current || ended.current) return;
      locked.current = false;
      setSolved(false);
      await scene.sageIn();
      if (!alive.current || ended.current) return;
      setPhase('teach');
      return;
    }

    setWhy(q.why);
    if (hit.healed) sfx.perk();
    if (q.say && soundOn.current) void playText(q.say);
    if (hit.down) setHead(null);
    // no acerto a frase fica solta na cena e quase não segura o jogo
    const readUntil = Date.now() + readMs(q.why) * 0.7;
    await scene.strike({ special: hit.special, down: hit.down, points: hit.points, boss: r.enemy.boss });
    if (!alive.current || ended.current) return;
    if (!hit.down) {
      await reading(readUntil);
      if (!alive.current || ended.current) return;
      ask();
      return;
    }
    if (hit.bossDown) {
      setWhy('');
      setBanner({ title: zoneOf(r.level).bossName, sub: 'Chefe vencido!', boss: false });
      sfx.bossDown();
      const paid = goldToday(village.stats, date);
      await scene.victory(bossGold(next.bosses, paid) - bossGold(next.bosses - 1, paid));
      if (!alive.current || ended.current) return;
      setBanner(null);
      setMouth(scene.chestMouth());
      setPerks(perkChoices(next, deck.rng));
      setPhase('perk');
      return;
    }
    put(advance(next, deck.rng));
    void meet(readUntil);
  };

  /** Quebrou a esmeralda: a luz volta e a luta segue. */
  const broke = async (): Promise<void> => {
    const r = runRef.current;
    if (!r || phase !== 'teach' || locked.current) return;
    locked.current = true;
    hush();
    setPhase('busy');
    setQ(null);
    await sceneRef.current?.learned();
    if (!alive.current || ended.current) return;
    if (r.over) void finish();
    else ask();
  };

  const take = async (p: PerkId): Promise<void> => {
    const r = runRef.current;
    const deck = deckRef.current;
    if (!r || !deck || phase !== 'perk') return;
    sfx.perk();
    const moved = takePerk(advance(r, deck.rng), p);
    put(moved);
    setPhase('busy');
    setWhy('');
    setQ(null);
    setMouth(null);
    const z = zoneOf(moved.level);
    await sceneRef.current?.descend(z, () => {
      setGround(z.id);
      setBanner({ title: z.name, sub: `Nível ${moved.level} · ${moved.depth} m`, boss: false });
    });
    if (alive.current) void meet();
  };

  const keyRef = useRef<(key: string) => void>(() => undefined);
  useEffect(() => {
    // na fase de captura: a Vila usa letras, 1 a 5 e Esc como atalhos e tiraria ele do jogo
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.key.length > 1 && e.key !== 'Escape')) return;
      if (e.key !== ' ') e.stopImmediatePropagation();
      if (!e.repeat) keyRef.current(e.key);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const playing = run !== null && phase !== 'intro' && phase !== 'over' && phase !== 'loading';
  const leave = (): void => {
    playClick();
    if (playing && run.log.length > 0) setConfirmQuit(true);
    else onQuit();
  };
  keyRef.current = (key) => {
    if (key === 'Escape') {
      if (confirmQuit) setConfirmQuit(false);
      else if (phase !== 'loading') leave();
      return;
    }
    // sem atalho de número: numa conta, a tecla 3 tem de querer dizer 3, e não a terceira opção
    if (key === ' ') skipRead.current?.();
  };

  // ---------- telas ----------

  const used = runsToday(village.stats, date);
  const left = free ? RUNS_PER_DAY : Math.max(0, RUNS_PER_DAY - used);
  const rec = { score: village.records.tunnelScore || 0, depth: village.records.tunnelDepth || 0 };
  const wrongPick = q && chosen !== null && chosen !== q.answer;
  const trap = wrongPick ? q.options[chosen]?.trap || q.why : '';
  const teaching = phase === 'teach' && q !== null && chosen !== null;
  const boss = run?.enemy.boss === true;
  const lessonViz = teaching ? vizFor(q, q.options[chosen]?.text ?? '') : null;
  const sage = teaching ? sceneRef.current?.sageHead() ?? null : null;
  const longOptions = Boolean(q?.options.some((o) => o.text.length > 16));
  const charged = run !== null && run.charge >= SPECIAL_AT - 1;
  const beaten = Math.max(0, (village.records.tunnelLevel || 1) - 1);

  return (
    <div className="tn" data-testid="tunnel" onPointerDownCapture={unlockAudio} {...dicaBind}>
      {dica}
      <div className="tn-stage">
        <canvas ref={canvasRef} className="tn-canvas" />

        {playing && (
          <header className="tn-hud">
            <HeroPlate run={run} village={village} pick={pick.sprite} charged={charged} />
            <div className="tn-top">{boss ? phase !== 'perk' && !banner && run.enemy.hp > 0 && <BossBar run={run} /> : <LevelPath run={run} />}</div>
            <Score run={run} toBeat={toBeat} />
          </header>
        )}
        {playing && !boss && head && !teaching && (
          <div className="tn-hp" data-dica={run.enemy.hp === 1 ? 'Falta 1 golpe para vencer.' : `Faltam ${run.enemy.hp} golpes para vencer.`} style={{ left: `${head.x * 100}%`, top: `${head.y * 100}%` }}>
            <Life key={`${run.level}-${run.stage}`} now={run.enemy.hp} max={run.enemy.max} kind="bicho" />
          </div>
        )}
        {teaching && beat < 0 && <p className="tn-say" data-testid="tunnel-trap"><Rich text={trap} /></p>}
        {teaching && beat >= 0 && lessonViz && lessonViz.steps.length === 0 && <p className="tn-say is-ok"><Rich text={q.why} /></p>}
        {teaching && solved && isSoundEnabled && sage && (
          <button type="button" className="tn-ouvir" style={{ left: `${sage.x * 100}%`, top: `${sage.y * 100}%` }} aria-label="Ouvir de novo" data-dica="Ouvir de novo" onClick={() => { setSolved(false); setReplay((n) => n + 1); }} data-testid="tunnel-replay">
            <img src={`${KIT}btn-play.png`} alt="" draggable={false} />
          </button>
        )}
        {why && !teaching && !banner && <p className="tn-say is-ok" key={why} data-testid="tunnel-why"><Rich text={why} /></p>}
        {banner && (
          <div key={banner.title + banner.sub} className={`tn-banner${banner.boss ? ' is-boss' : ''}`}>
            <small>{banner.sub}</small>
            <b>{banner.title}</b>
          </div>
        )}

        {phase === 'perk' && mouth && (
          <div className="tn-perks" data-testid="tunnel-perks" style={{ '--bx': `${mouth.x * 100}%`, '--by': `${mouth.y * 100}%` } as React.CSSProperties}>
            {perks.map((p, i) => (
              <button key={p} type="button" className="tn-perk" style={{ '--i': i, '--lado': i - 1 } as React.CSSProperties} onClick={() => void take(p)} data-testid={`tunnel-perk-${p}`}>
                <img src={PERK[p].icon ?? pick.sprite} alt="" draggable={false} />
                <b>{PERK[p].name}</b>
                <small>{PERK[p].what}</small>
              </button>
            ))}
          </div>
        )}

        <button type="button" className="mc-btn tn-x" aria-label="Fechar" onClick={leave} data-testid="tunnel-quit"><X /></button>
        <button type="button" className="tn-snd" aria-label={isSoundEnabled ? 'Desligar o som' : 'Ligar o som'} aria-pressed={isSoundEnabled} onClick={toggleSound}>
          <img src={`${KIT}${isSoundEnabled ? 'btn-som' : 'btn-mudo'}.png`} alt="" draggable={false} />
        </button>
      </div>

      {playing && (
        <div className={`tn-dock is-${ground}`} onClick={() => skipRead.current?.()}>
          {q && phase !== 'perk' && (
            <>
              <div className={`tn-ask${teaching ? ' is-small' : ''}`} key={q.id}>
                <img src={SUBJECT_ICON[q.subject]} alt="" data-dica={SUBJECT_NAME[q.subject]} draggable={false} />
                <div>
                  {q.hint && <small>{q.hint}</small>}
                  <p data-testid="tunnel-question"><Prompt q={q} filled={chosen === q.answer || (teaching && solved)} fallen={wrongPick ? q.options[chosen]?.text : undefined} /></p>
                </div>
                {phase === 'ask' && canHeal(run, q) && (
                  <span className="tn-back" data-dica="Você errou uma parecida. Acerte esta e ganhe um coração!" data-testid="tunnel-back-heart">+<img src={CORACAO} alt="um coração" draggable={false} /></span>
                )}
              </div>
              {teaching && voice ? (
                <TunnelLesson
                  q={q}
                  chosen={chosen}
                  voice={voice}
                  speak={speak}
                  hush={hush}
                  replay={replay}
                  onBeat={(b, i) => {
                    sfx[b](i);
                    if (b === 'step') setBeat(i);
                  }}
                  onGem={() => setSolved(true)}
                  onDone={() => void broke()}
                />
              ) : (
                <div className={`tn-ops${longOptions ? ' is-long' : ''}${chosen !== null ? ' is-done' : ''}`}>
                  {q.options.map((o, i) => (
                    <button
                      key={o.text}
                      type="button"
                      className={`tn-op${chosen === i ? (i === q.answer ? ' is-right' : ' is-wrong') : ''}${i === dim ? ' is-dim' : ''}`}
                      style={{ '--i': i } as React.CSSProperties}
                      disabled={i === dim}
                      onClick={() => void choose(i)}
                      data-testid={`tunnel-op-${i}`}
                    >
                      <Rich text={o.text} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {phase === 'loading' && <div className="tn-veil"><p className="tn-loading">Acendendo as lanternas…</p></div>}

      {phase === 'intro' && (
        <TunnelIntro {...rec} beaten={beaten} used={used} left={left} noteDone={noteDone} onStart={() => void start()} onQuit={onQuit} onGoRecado={onGoRecado} />
      )}

      {phase === 'over' && run && home && (
        <TunnelOver
          run={run}
          result={result}
          saveError={saveError}
          toBeat={toBeat}
          canAgain={Boolean(result && (free || result.runsLeft > 0))}
          cart={home}
          onStar={sfx.star}
          onRecord={() => {
            sfx.record();
            void sceneRef.current?.cheer();
          }}
          onLoot={sfx.coins}
          onSave={() => void save()}
          onAgain={() => void start()}
          onQuit={onQuit}
          onSay={(text) => void speak(text, 'en')}
        />
      )}

      {confirmQuit && (
        <div className="tn-veil">
          <div className="tn-home is-pause">
            <Sign>
              <h2>Subir agora?</h2>
              <p>Seus pontos ficam guardados.</p>
            </Sign>
            <div className="tn-btns">
              <button type="button" className="mc-btn mc-btn-green" onClick={() => setConfirmQuit(false)}>Continuar</button>
              <button type="button" className="mc-btn mc-btn-red" onClick={() => void finish()} data-testid="tunnel-giveup">Subir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TunnelGame;
