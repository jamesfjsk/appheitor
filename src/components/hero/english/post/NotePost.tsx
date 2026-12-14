// ========================================
// O Recado, no posto do Olheiro (docs/MINA_CONTRATOS.md). A luneta mostra, ele conta em inglês, o falcão leva,
// e quem recebe pinta só o que entendeu. O que veio errado na pintura ele conserta no papel, peça por peça.
// O pagamento é sempre o da primeira leitura.
// ========================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ESTRELA, GOLD } from '../../../../config/arte';
import { BUILDING_BY_ID, MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import { noteMaterial } from '../../../../config/englishRewards';
import { FALCAO, hearOf, noteScene, POSTO, sceneArt, type NoteScene } from '../../../../config/recados';
import { useSound } from '../../../../contexts/SoundContext';
import { useVillage } from '../../../../contexts/VillageContext';
import { pegLit } from '../../../../services/english/notePlay';
import { FALA_CANSOU, falaVolta, marcaVolta, recadoNaoVale, voltasHoje, VOLTAS_MAX } from '../../../../services/english/recadoVale';
import { fairScore, finalText, paintingOf, repairOf, type PaintState, type Repair } from '../../../../services/english/noteRepair';
import { seedFromString } from '../../../../services/english/shuffle';
import { judgeNote } from '../../../../services/englishJudge';
import { playText, prefetchAudio, stopAudio } from '../../../../services/englishTts';
import { PT_TALK } from '../../../../services/quiz/provaSpeak';
import type { BaseDoc, Contract, ContractOutcome, NoteJudgement } from '../../../../types/english';
import type { CompleteReward } from '../base/ContractResult';
import { Sparks, stillMotion } from '../base/ForgeStage';
import { RepairSheet, SheetTop, WriteSheet, type SheetHandle } from './NoteSheet';
import { Painting, Spyglass } from './Painting';
import { Bird, Hero, Olheiro, THROW_AT, type BirdState, type HeroMove, type OlheiroAct } from './PostActors';
import { useKeyboard, usePost } from './postLayout';
import { postSfx } from './postSfx';
import { usePostPay, type PayResult } from './usePostPay';
import '../../../../styles/selos.css';
import '../../../../styles/forja.css';
import '../../../../styles/posto.css';

type NoteContract = Extract<Contract, { type: 'note' }>;
interface Props {
  uid: string;
  date: string;
  contract: NoteContract;
  level: number;
  base: BaseDoc;
  onDone: () => void;
  onQuit: () => void;
}

/** chega: a luneta abre; envia: o rolo vai até o falcão; voa: o céu, enquanto o juiz lê; volta: o quadro chega; pinta: aparece coisa por coisa. */
/** devolve: a IA leu e não era o recado, o papel volta para ele; cansou: o papel voltou três vezes hoje, o recado fica para amanhã. */
type Phase = 'chega' | 'escreve' | 'envia' | 'voa' | 'volta' | 'devolve' | 'pinta' | 'conserta' | 'fim' | 'pago' | 'falhou' | 'cansou';
interface Read { j: NoteJudgement; repair: Repair; answer: string }

const FLY_MIN = 2300;
const PAINT_MS = 820;
const NOTHING: PaintState[] = ['nada', 'nada', 'nada'];

const Post: React.FC<Props & { scene: NoteScene }> = ({ uid, date, contract, level, base, scene, onDone, onQuit }) => {
  const { isSoundEnabled: snd, playTaskComplete } = useSound();
  const { village } = useVillage();
  const kb = useKeyboard();
  const pay = usePostPay(uid, date, contract);
  const rung = base.scaffoldStage;
  const infos = contract.content.mustInclude;

  // o papel já voltou três vezes hoje: o falcão está descansando
  const [phase, setPhase] = useState<Phase>(() => (voltasHoje(uid, date, contract.id) >= VOLTAS_MAX ? 'cansou' : 'chega'));
  // a pergunta fica no papel enquanto ele escreve; o papel que volta pintado é a resposta, do tamanho de sempre
  const asking = !!scene.ask && (phase === 'chega' || phase === 'escreve' || phase === 'envia');
  const l = usePost(rung < 2 || !!scene.ask, asking);
  const [open, setOpen] = useState(false);
  /** Conversa: a pergunta já chegou pelo falcão. Bilhete: não há pergunta. */
  const [asked, setAsked] = useState(!scene.ask);
  const [text, setText] = useState('');
  const [whole, setWhole] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const [read, setRead] = useState<Read | null>(null);
  const [shown, setShown] = useState(0);
  const [fixAt, setFixAt] = useState(0);
  const [hero, setHero] = useState<HeroMove | null>(null);
  const [scout, setScout] = useState<{ act: OlheiroAct; n: number }>({ act: 'olha', n: 0 });
  /** Null: pousado no poleiro. */
  // na conversa, o falcão ainda está lá fora, trazendo a pergunta
  // (descansando, ele não está no poleiro)
  const [air, setAir] = useState<BirdState | null>(() => (scene.ask || voltasHoje(uid, date, contract.id) >= VOLTAS_MAX ? { act: 'volta', x: l.W * 0.5, y: -40 * l.bird, flip: true, gone: true } : null));
  const [frame, setFrame] = useState(false);
  const [reward, setReward] = useState<CompleteReward | null>(null);
  const [leaving, setLeaving] = useState(false);

  const sheet = useRef<SheetHandle>(null);
  const roll = useRef<HTMLImageElement>(null);
  const alive = useRef(true);
  const started = useRef(Date.now());
  const taps = useRef(0);
  const tries = useRef<number[]>([]);
  const lit = useRef<boolean[]>([false, false, false]);
  const outcome = useRef<{ out: ContractOutcome; sec: number } | null>(null);
  const paying = useRef<Promise<PayResult> | null>(null);
  const [lost, setLost] = useState<'gone' | 'net'>('net');
  const [busy, setBusy] = useState(false);
  /** O que o Olheiro diz quando o papel volta. */
  const [backLine, setBackLine] = useState('');
  const place = useRef(l);
  place.current = l;
  const sound = useRef(snd);
  sound.current = snd;
  const sfx = useCallback((n: Parameters<typeof postSfx>[1], i?: number) => postSfx(sound.current, n, i), []);
  const speak = useCallback((t: string) => { if (sound.current) void playText(t); }, []);
  const wait = useCallback((ms: number) => new Promise<void>((r) => { window.setTimeout(r, stillMotion() ? Math.min(ms, 260) : ms); }), []);
  /** Pausa para ler: não encurta com o movimento reduzido. */
  const hold = useCallback((ms: number) => new Promise<void>((r) => { window.setTimeout(r, ms); }), []);

  const pegs = useMemo(() => pegLit(text.replace(/___/g, ''), infos), [text, infos]);
  const painting = read ? paintingOf(scene, read.repair, fixAt) : NOTHING;
  const seeing = phase === 'chega' || phase === 'escreve' || phase === 'envia' || phase === 'voa' ? 'write' : 'paint';

  // tudo o que a cena usa já fica na mão
  useEffect(() => {
    alive.current = true;
    const arts = [POSTO.quadro, POSTO.rolo, POSTO.pincel, ...POSTO.mancha, sceneArt(scene, '-vazia'), ...(scene.ideas.some((i) => i.um === 'arte') ? [sceneArt(scene, '-um')] : []), ...Object.values(FALCAO).map((f) => f.src)];
    arts.forEach((src) => { const im = new Image(); im.src = src; });
    prefetchAudio([scene.voz], PT_TALK);
    prefetchAudio([...(scene.ask ? [scene.ask] : []), ...scene.ideas.map(hearOf), ...scene.say]);
    return () => { alive.current = false; stopAudio(); };
  }, [scene]);

  // a chegada: o Olheiro olha pelo binóculo, a luneta abre e a primeira coisa é apontada
  useEffect(() => {
    let off = false;
    if (voltasHoje(uid, date, contract.id) >= VOLTAS_MAX) { if (sound.current) void playText(FALA_CANSOU, PT_TALK); return; }
    void (async () => {
      if (scene.ask) {
        // o falcão chega com a pergunta de quem vai receber o recado
        await wait(400); if (off) return;
        sfx('grito');
        let falling: Promise<void> = Promise.resolve();
        await land('volta', 'pousa', () => { sfx('bico'); falling = fall(); });
        await falling;
        if (off || !alive.current) return;
        sfx('enrola'); setAsked(true);
      }
      await wait(scene.ask ? 200 : 700); if (off) return;
      sfx('luneta'); setOpen(true);
      await wait(900); if (off) return;
      setPhase('escreve'); setFocus(0); started.current = Date.now();
      // a situação em português; na conversa, depois, a pergunta em inglês
      if (sound.current) void playText(scene.voz, PT_TALK).then((done) => { if (done && scene.ask && !off && sound.current) void playText(scene.ask); });
      if (window.matchMedia('(pointer: fine)').matches) sheet.current?.focus();
    })();
    return () => { off = true; };
    // (uid, date e o contrato não mudam com a cena aberta)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, sfx, wait]);

  // o selo acende quando aquela parte já está no papel, e a próxima é apontada
  useEffect(() => {
    if (phase !== 'escreve') return;
    const was = lit.current;
    lit.current = pegs;
    const fresh = pegs.findIndex((p, i) => p && !was[i]);
    if (fresh < 0) return;
    sfx('selo', fresh);
    const next = pegs.indexOf(false);
    setFocus(next < 0 ? null : next);
  }, [pegs, phase, sfx]);

  const hearAsk = (): void => { if (scene.ask) speak(scene.ask); };
  const hear = (i: number): void => {
    taps.current += 1;
    if (phase === 'escreve') setFocus(i);
    speak(hearOf(scene.ideas[i]!));
  };

  /** O bilhetinho da pergunta cai da pata do falcão até o alto do papel. */
  const fall = async (): Promise<void> => {
    const { perch, bird, paper } = place.current;
    const r = roll.current;
    if (!r || stillMotion()) return;
    const x0 = perch.x - 24 * bird, y0 = perch.y - 30 * bird, x1 = paper.left + 40, y1 = paper.top + 6;
    r.style.visibility = 'visible';
    await r.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 40}px) rotate(-90deg)`, offset: 0.4 }, { transform: `translate(${x1}px, ${y1}px) rotate(-200deg)` }], { duration: 520, easing: 'ease-in' }).finished.catch(() => undefined);
    r.style.visibility = 'hidden';
  };

  /** Sai do poleiro e some pela janela. */
  const leave = async (): Promise<void> => {
    const { perch, W, bird } = place.current;
    setAir({ act: 'decola', x: perch.x, y: perch.y });
    await wait(600); sfx('asa');
    setAir({ act: 'decola', x: W * 0.52, y: -20 * bird, ms: 620, ease: 'ease-in' });
    await wait(330); sfx('asa');
    await wait(300);
  };
  /** Volta pela janela com a carga e larga em cima da trave; `drop` é a hora em que ela cai. */
  const land = async (fly: 'volta' | 'bolsa', down: 'pousa' | 'entrega', drop: () => void): Promise<void> => {
    const { perch, W, bird } = place.current;
    setAir({ act: fly, x: W * 0.5, y: -10 * bird, flip: true });
    await wait(60);
    setAir({ act: fly, x: perch.x, y: perch.y, flip: true, ms: 900, ease: 'ease-out' });
    await wait(900);
    if (!alive.current) return;
    setAir({ act: down, x: perch.x, y: perch.y, flip: true });
    await wait(540);
    if (!alive.current) return;
    drop();
    await wait(680);
    if (alive.current) setAir(null);
  };

  const deliver = async (): Promise<void> => {
    if (!outcome.current) return;
    const { out, sec } = outcome.current;
    paying.current ??= pay(out, sec);
    const [res] = await Promise.all([paying.current, wait(1200)]);
    if (!alive.current) return;
    if ('fail' in res) { paying.current = null; setLost(res.fail); setPhase('falhou'); return; }
    const got = res.got;
    await land('bolsa', 'entrega', () => { sfx('bolsa'); setReward(got); setPhase('pago'); });
  };

  /** A primeira leitura é gravada assim que chega: sair no meio do conserto não dá outra chance. */
  const record = ({ j, repair, answer }: Read): void => {
    outcome.current = {
      sec: Math.max(1, Math.round((Date.now() - started.current) / 1000)),
      out: {
        score: j.score,
        max: 3,
        materialEarned: noteMaterial(j.score),
        answer,
        correction: j,
        details: {
          scene: scene.id,
          scaffoldStage: rung,
          templateUsed: rung === 0 ? contract.content.templates[0] ?? null : null,
          wordTaps: taps.current,
          attempts: 1,
          firstAnswer: answer,
          firstNote: j.note,
          // o papel que ele vai consertar, peça por peça; não é uma segunda nota
          secondAnswer: repair.fixes.length ? finalText(repair) : null,
          fixes: repair.fixes.map((f) => ({ kind: f.kind, idea: f.idea, wrong: f.wrong, right: f.right })),
        },
      },
    };
    paying.current = pay(outcome.current.out, outcome.current.sec);
  };

  const finish = async ({ repair }: Read): Promise<void> => {
    const text2 = finalText(repair);
    setFocus(null);
    setPhase('fim');
    sfx('festa');
    playTaskComplete();
    setHero('festa');
    setScout((s) => ({ act: 'acena', n: s.n + 1 }));
    speak(text2);
    await hold(1200);
    if (!alive.current) return;
    await leave();
    if (alive.current) await deliver();
  };

  /** A IA leu e não era o recado: o falcão traz o papel de volta, o quadro fica em branco e ele escreve de novo. */
  const giveBack = async (j: NoteJudgement): Promise<void> => {
    setBackLine(falaVolta(j));
    const n = voltasHoje(uid, date, contract.id);
    setPhase('volta');
    // o quadro chega em branco: ninguém entendeu nada para pintar
    await land('volta', 'pousa', () => { sfx('quadro'); setFrame(true); });
    if (!alive.current) return;
    sfx('naoServe');
    setScout((s) => ({ act: 'olha', n: s.n + 1 }));
    const last = n >= VOLTAS_MAX;
    if (last) {
      // na terceira, o falcão sai pela janela para descansar
      await hold(700);
      if (!alive.current) return;
      await leave();
      if (!alive.current) return;
      setAir({ act: 'volta', x: place.current.W * 0.5, y: -40 * place.current.bird, flip: true, gone: true });
      setPhase('cansou');
      if (sound.current) void playText(FALA_CANSOU, PT_TALK);
      return;
    }
    setPhase('devolve');
    if (sound.current) void playText(falaVolta(j), PT_TALK);
    await hold(3200);
    if (!alive.current) return;
    // o papel volta em branco (a IA às vezes chama rabisco de inglês: guardar o texto guardaria o rabisco)
    setFrame(false);
    setText('');
    setWhole(false);
    lit.current = [false, false, false];
    setPhase('escreve');
    setFocus(0);
    started.current = Date.now();
    if (window.matchMedia('(pointer: fine)').matches) window.setTimeout(() => sheet.current?.focus(), 60);
  };

  const send = async (): Promise<void> => {
    if (phase !== 'escreve' || !whole || leaving) return;
    if (voltasHoje(uid, date, contract.id) >= VOLTAS_MAX) { setAir({ act: 'volta', x: l.W * 0.5, y: -40 * l.bird, flip: true, gone: true }); setPhase('cansou'); if (sound.current) void playText(FALA_CANSOU, PT_TALK); return; }
    const answer = text.replace(/\s+/g, ' ').trim();
    stopAudio();
    (document.activeElement as HTMLElement | null)?.blur();
    setFocus(null);
    setPhase('envia');
    const reading = judgeNote({ text: answer, content: contract.content, level, scaffoldStage: rung, templateUsed: rung === 0 ? contract.content.templates[0] ?? null : null })
      .then((t) => { if (recadoNaoVale(t, answer, infos)) marcaVolta(uid, date, contract.id); return t; });

    // o papel se enrola, ele joga, o falcão pega e sai pela janela
    sfx('enrola');
    await wait(460);
    if (!alive.current) return;
    setHero('joga');
    await wait(THROW_AT);
    sfx('joga');
    const { hero: hx, s, feet, perch, bird } = place.current;
    const x0 = hx.write + 26 * s, y0 = feet - 48 * s, x1 = perch.x - 24 * bird, y1 = perch.y - 46 * bird;
    const r = roll.current;
    if (r && !stillMotion()) {
      r.style.visibility = 'visible';
      await r.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 50}px)` }, { transform: `translate(${x1}px, ${y1}px)` }], { duration: 300, easing: 'linear' }).finished.catch(() => undefined);
      r.style.visibility = 'hidden';
    }
    if (!alive.current) return;
    setAir({ act: 'pega', x: perch.x, y: perch.y });
    await wait(300); sfx('bico');
    await wait(600);
    if (!alive.current) return;
    setHero(null);
    await leave();
    if (!alive.current) return;

    // o céu dura o tempo da leitura
    setPhase('voa');
    sfx('grito');
    const [told] = await Promise.all([reading, wait(FLY_MIN)]);
    if (!alive.current) return;
    // rabisco, português ou fuga do assunto: não vale, o papel volta (nota baixa por esforço de verdade segue e é paga)
    if (recadoNaoVale(told, answer, infos)) { await giveBack(told); return; }
    const repair = repairOf(answer, told, scene, seedFromString(`${contract.id}|${date}|${answer}`));
    const now: Read = { j: { ...told, score: fairScore(told, repair) }, answer, repair };
    setRead(now);
    record(now);
    setPhase('volta');
    await land('volta', 'pousa', () => { sfx('quadro'); setFrame(true); });
    if (!alive.current) return;

    setPhase('pinta');
    for (let i = 0; i < 3; i++) {
      await wait(i ? PAINT_MS : 350);
      if (!alive.current) return;
      sfx('pincel');
      setShown(i + 1);
    }
    await hold(PAINT_MS + 200);
    if (!alive.current) return;
    if (!now.repair.fixes.length) { void finish(now); return; }
    sfx('mancha');
    setScout((v) => ({ act: 'acena', n: v.n + 1 }));
    setFocus(now.repair.fixes[0]!.idea);
    await wait(700);
    if (!alive.current) return;
    sfx('cai');
    setPhase('conserta');
  };

  const fixed = async (n: number): Promise<void> => {
    if (!read || busy) return;
    const { repair } = read;
    setBusy(true);
    const idea = repair.fixes[fixAt]!.idea, at = fixAt + 1;
    tries.current[fixAt] = n;
    sfx('encaixa');
    setFixAt(at);
    const ready = paintingOf(scene, repair, at)[idea] === 'ok';
    await wait(320);
    if (!alive.current) return;
    if (ready) { sfx('pincel'); window.setTimeout(() => { if (alive.current) sfx('certo', idea); }, 360); speak(scene.say[idea]!); }
    await hold(ready ? 1900 : 500);
    if (!alive.current) return;
    if (at >= repair.fixes.length) { void finish(read); return; }
    setBusy(false);
    setFocus(repair.fixes[at]!.idea);
    sfx('cai');
  };

  const over = phase === 'pago' || phase === 'falhou' || phase === 'cansou';
  const canLeave = phase === 'chega' || phase === 'escreve' || phase === 'conserta';
  // a cena andou: a pergunta de sair não vale mais
  useEffect(() => { if (!canLeave) setLeaving(false); }, [canLeave]);
  /** Nada escrito, ou o molde com os três buracos vazios. */
  const blank = !text.trim() || text.split('___').length > 3;
  const askLeave = useCallback((): void => { if (phase === 'chega' || (phase === 'escreve' && blank)) onQuit(); else setLeaving((v) => !v); }, [phase, blank, onQuit]);
  useEffect(() => {
    const f = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (over) onDone();
      else if (canLeave) askLeave();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [over, canLeave, askLeave, onDone]);

  const fix = read?.repair.fixes[fixAt];
  const says = ((): string => {
    if (phase === 'escreve') return focus === null ? 'O falcão espera o recado.' : `“${scene.ideas[focus]!.pt}”`;
    if (phase === 'volta' || phase === 'pinta') return 'O que será que entenderam?';
    if (phase === 'devolve') return backLine;
    if (phase === 'cansou') return FALA_CANSOU;
    if (phase === 'conserta') return fix ? fix.tip : 'Agora sim!';
    if (phase === 'fim' || phase === 'pago') return read?.repair.fixes.length ? 'Agora a pintura está igualzinha!' : read && read.j.score >= 3 ? 'Entenderam tudo, de primeira!' : 'Entenderam o seu recado!';
    if (phase === 'falhou') return lost === 'gone' ? 'Este recado já tinha sido entregue.' : 'O falcão se perdeu no caminho. Vamos mandar de novo?';
    return '';
  })();
  const ring = l.ring[seeing], say = l.say[seeing], perch = l.perch;
  const ready = phase === 'escreve' && whole;
  const paper = { left: l.paper.left, width: l.paper.width, height: l.paper.height };

  return createPortal(
    <div className={`sl-cena is-jogo is-posto is-${l.kind}${l.kind === 'larga' && l.H < 700 ? ' is-curta' : ''}`} data-testid="note-post" data-phase={phase} data-scene={scene.id}>
      <i className="po-fundo" style={{ backgroundImage: `url('${POSTO.fundo}')`, width: 1536 * l.bg.k, height: 864 * l.bg.k, left: l.bg.x, top: l.bg.y }} />
      <Olheiro x={l.olheiro[seeing]} feet={l.feet} s={l.s} act={scout.act} n={scout.n} />
      <Spyglass scene={scene} x={ring.x} y={ring.y} d={ring.d} open={open} look={phase === 'escreve' || phase === 'conserta' ? focus : null} />
      {frame && <Painting scene={scene} x={l.frame.x} y={l.frame.y} w={l.frame.w} states={painting} shown={shown} glow={phase === 'fim' || phase === 'pago'} />}
      {phase === 'fim' && <Sparks x={l.frame.x} y={l.frame.y + l.frame.w * 0.6} n={26} s={l.s * 1.6} />}
      <Hero character={village.character} gear={village.gear} x={l.hero[seeing]} feet={l.feet} s={l.s} move={hero} />
      {phase !== 'voa' && <Bird b={air ?? { act: 'quieto', x: perch.x, y: perch.y }} s={l.bird} onWing={() => sfx('asa')} />}
      <img ref={roll} className="po-rolo" src={POSTO.rolo} alt="" draggable={false} style={{ width: 23 * l.bird }} />

      {says && <p className="fg-fala po-fala" style={{ left: say.x - say.w / 2, top: say.y, width: say.w }} aria-live="polite" data-testid="post-say"><span key={says}>{says}</span></p>}

      {(phase === 'chega' || phase === 'escreve' || phase === 'envia' || phase === 'conserta' || phase === 'fim') && (
        <div key={phase === 'conserta' || phase === 'fim' ? 'conserto' : 'papel'} className={`po-papel${phase === 'envia' ? ' is-enrola' : ''}${phase === 'chega' || phase === 'conserta' ? ' is-chega' : ''}`} style={{ ...paper, top: l.paper.top - kb }} data-testid="post-paper">
          <SheetTop scene={scene} asked={asked && asking} onAsk={hearAsk} lit={read ? painting.map((p) => p === 'ok') : pegs} focus={focus} onTap={hear} />
          {read
            ? <RepairSheet repair={read.repair} at={fixAt} busy={busy} onRight={(n) => void fixed(n)} onWrong={() => sfx('naoServe')} />
            : <WriteSheet ref={sheet} scene={scene} rung={rung} focus={focus} bank={contract.content.wordBank} seed={`${contract.id}|${date}`} onText={(t, w) => { setText(t); setWhole(w); }} onPiece={() => sfx('peca')} onSend={() => void send()} />}
        </div>
      )}

      {/* o falcão é o botão de enviar */}
      {phase === 'escreve' && (
        <button type="button" className={`po-envia${ready ? ' is-pronto' : ''}`} disabled={!ready} onClick={() => void send()} aria-label="Enviar o recado pelo falcão" data-testid="post-send"
          style={{ left: perch.x - 26 * l.bird, top: perch.y - 46 * l.bird, width: 52 * l.bird, height: 50 * l.bird }}>
          {ready && <img src="/assets/ui/hud/btn-play.png" alt="" draggable={false} />}
        </button>
      )}

      {phase === 'voa' && (
        <div className="po-ceu" data-testid="post-sky">
          <i style={{ backgroundImage: `url('${POSTO.fundo}')` }} />
          <div className="po-voo"><Bird b={{ act: 'voa', x: 0, y: 0 }} s={Math.round(l.bird * 1.6)} onWing={() => sfx('asa')} /></div>
        </div>
      )}

      {over && (
        <div className="po-papel is-pago" style={{ ...paper, top: l.paper.top }} data-testid={phase === 'pago' ? 'contract-result' : phase === 'cansou' ? 'post-tired' : 'post-fail'}>
          {reward && (
            <div className="fg-pago">
              {reward.materialEarned > 0 && <b style={{ '--i': 0 } as React.CSSProperties}><img src={MATERIAL_ICONS[reward.material]} alt={MATERIAL_LABELS[reward.material]} draggable={false} />+{reward.materialEarned}</b>}
              {reward.xp > 0 && <b style={{ '--i': 1 } as React.CSSProperties}><img src={ESTRELA} alt="XP" draggable={false} />+{reward.xp}</b>}
              {reward.gold > 0 && <b style={{ '--i': 2 } as React.CSSProperties}><img src={GOLD} alt="gold" draggable={false} />+{reward.gold}</b>}
            </div>
          )}
          {reward && reward.unlockedBuildings.length > 0 && <p className="fg-lote">Novo lote na Vila: {reward.unlockedBuildings.map((id) => BUILDING_BY_ID[id].label).join(', ')}</p>}
          <div className="fg-saidas">
            {phase === 'falhou' && lost === 'net' && <button type="button" className="mc-btn mc-btn-green" onClick={() => { setPhase('fim'); void deliver(); }} data-testid="post-retry">Mandar de novo</button>}
            <button type="button" className={`mc-btn ${phase === 'pago' ? 'mc-btn-green' : 'mc-btn-stone'}`} onClick={onDone} data-testid="result-next">Voltar à Mina</button>
          </div>
        </div>
      )}

      {canLeave && <button type="button" className="sl-sair" aria-label="Sair do posto" data-testid="post-quit" onClick={askLeave} />}
      {leaving && (
        <div className="fg-sair" role="dialog" aria-modal="true" aria-label="Sair do posto" data-testid="post-leave">
          <p>{phase === 'conserta' ? 'Sair agora? O recado já foi entregue; a pintura fica sem consertar.' : 'Sair agora? O recado fica para depois, e o papel começa em branco.'}</p>
          <div>
            <button type="button" className="mc-btn mc-btn-stone" onClick={() => { stopAudio(); onQuit(); }}>Sair</button>
            <button type="button" className="mc-btn mc-btn-green" autoFocus onClick={() => setLeaving(false)}>Ficar</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

const NotePost: React.FC<Props> = (p) => {
  const scene = noteScene(p.contract.content.scene);
  return scene ? <Post {...p} scene={scene} /> : null;
};

export default NotePost;
