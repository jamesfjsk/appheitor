// Baú do Dia de 3 cadeados (pai, 11/12/2026). A Vila escurece e o próprio baú vem para a cena.
// 12/12/2026 (pai: "grotesco", "não fala nada, não explica", "enfeitou demais"): o baú ficou menor e sem garras,
// a cena fala o que fazer, e ao lado do baú há uma placa de madeira por cadeado: o mesmo cadeado, o nome,
// uma barra que enche e o ▶ que leva até lá. Cadeado cheio quebra na frente dela e a placa fica verde;
// os três quebrados abrem o baú, e o prêmio voa até o contador.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import { FEITO, GOLD, GOLD_GIRO } from '../../../config/arte';
import { BAU_ABERTO, BAU_CADEADOS, BAU_CHAO, BAU_FECHADO, BAU_VAZIO, BAU_H, BAU_NOME, BAU_ROTULO, BAU_TOPO, BAU_W, type BauCadeado } from '../../../config/bau';
import { MATERIAL_ICONS } from '../../../config/englishBase';
import { ITEM_BY_ID } from '../../../config/items';
import { useAuth } from '../../../contexts/AuthContext';
import { useClock } from '../../../contexts/ClockContext';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import type { BauDoDia as BauState } from '../../../hooks/useBauDoDia';
import type { Material } from '../../../types/english';
import type { ChestContents } from '../../../types/village';
import { playText, stopAudio } from '../../../services/englishTts';
import { PT_NARRADORA } from '../../../services/quiz/provaSpeak';
import { markLockSeen } from '../../../services/village/bauSeen';
import { dailyChestContents, type ChestLockId } from '../../../services/village/chest';
import { claimKey, hasClaim } from '../../../services/village/claims';
import { openStreakChest } from '../../../services/villageService';
import { useChestSfx } from './chestSfx';
import '../../../styles/bau.css';

type Fase = 'pendurado' | 'treme' | 'estoura' | 'chao';

const STREAK = '/assets/village/items/chest_streak.png';
const PLAY = '/assets/ui/hud/btn-play.png';
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** O que a cena diz, curto na tela e um pouco mais longo na voz. */
const FALA = {
  falta: { tela: 'Abra os 3 cadeados e o baú é seu!', voz: 'Abra os três cadeados e o baú é seu! Toque numa placa para ir até lá.' },
  pronto: { tela: 'Os 3 cadeados quebraram! Toque no baú.', voz: 'Os três cadeados quebraram! Toque no baú para abrir.' },
  vazio: { tela: 'O baú de hoje já foi aberto. Amanhã tem outro!', voz: 'O baú de hoje já foi aberto. Amanhã ele enche de novo!' },
} as const;

interface Lay {
  /** Escala do baú: meio pixel no máximo, para a arte não borrar. */
  s: number;
  /** Celular em pé: placas embaixo do baú; deitado: ao lado. */
  alto: boolean;
  /** Onde a cena começa: abaixo da barra do topo quando sobra lugar; em tela pequena, logo abaixo do X. */
  topo: number;
  placaW: number;
  placaH: number;
}

/** Altura que o baú ocupa: o quadro da arte e os cadeados quebrados, que caem um pouco abaixo dos pés. */
const ALTO = BAU_CHAO + 16;

const meio = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(n * 2) / 2));

function layAt(w: number, h: number, topo: number): Lay {
  if (w < h * 1.1) {
    const placaH = h < 700 ? 58 : 66;
    const fala = w < 400 ? 60 : 44;
    const livre = h - topo - fala - (placaH * 3 + 16) - 30;
    return { s: meio(Math.min((w - 40) / BAU_W, livre / ALTO), 1, 2), alto: true, topo, placaW: Math.min(w - 24, 460), placaH };
  }
  const placaH = h < 520 ? 54 : h < 700 ? 70 : 84;
  const placaW = Math.round(Math.max(300, Math.min(520, w * 0.42)));
  const fala = h < 520 ? 40 : 54;
  const livreW = w - placaW - 48 - 48;
  const livreH = h - topo - fala - 28;
  return { s: meio(Math.min(livreW / BAU_W, livreH / ALTO), 1, 2.5), alto: false, topo, placaW, placaH };
}

/** Tamanho do baú: menor do que antes (pai, 12/12/2026: "grotesco"), até 2,5x deitado e 2x em pé. */
function layFor(w: number, h: number): Lay {
  const hud = typeof document !== 'undefined' ? document.querySelector('.hk-top')?.getBoundingClientRect() : undefined;
  const abaixo = layAt(w, h, Math.round(Math.max(56, (hud?.bottom ?? 90) + 6)));
  if (abaixo.s >= 2) return abaixo;
  // a barra do topo fica escurecida embaixo da cena: em tela pequena a cena sobe até perto do X
  const alto = layAt(w, h, w < h * 1.1 ? 66 : 14);
  return alto.s > abaixo.s ? alto : abaixo;
}

/** Onde cada cadeado quebrado para: no chão, na frente do baú, entre os pés e um pouco abaixo deles. */
const CHAO_X = [28, 92, 126];
const CHAO_FUNDO = [BAU_CHAO + 10, BAU_CHAO + 14, BAU_CHAO + 8];
const chaoX = (_c: BauCadeado, i: number): number => CHAO_X[i]!;
const chaoY = (c: BauCadeado, i: number): number => CHAO_FUNDO[i]! - c.h;

interface Voo { key: string; src: string; gira: boolean; x: number; y: number; tx: number; ty: number; t: number }
interface Item { key: string; src: string; n: number; alvo: string | null; gira: boolean }
interface Chegada { key: string; n: number; x: number; y: number; t: number }

const BauDoDia: React.FC<{
  bau: BauState;
  onClose: () => void;
  onGo: (id: ChestLockId) => void;
}> = ({ bau, onClose, onGo }) => {
  const { childUid } = useAuth();
  const { today } = useClock();
  const { village, economy, materials, openChest } = useVillage();
  const { playClick, isSoundEnabled } = useSound();
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [lay, setLay] = useState(() => layFor(window.innerWidth, window.innerHeight));
  const s = lay.s;
  const live = useRef(true);
  const palco = useRef<HTMLDivElement>(null);

  // preso na montagem: abrir grava no banco e o reason vira 'already' no meio da festa
  const [aberto0] = useState(() => bau.reason === 'already');
  const [fase, setFase] = useState<Record<ChestLockId, Fase>>(() => {
    const out = {} as Record<ChestLockId, Fase>;
    bau.locks.forEach((l) => { out[l.id] = aberto0 || (l.full && bau.seen.includes(l.id)) ? 'chao' : 'pendurado'; });
    return out;
  });
  /** A placa que o toque no baú ou no cadeado aponta: ela pisca para dizer "é aqui". */
  const [aponta, setAponta] = useState<ChestLockId | null>(null);
  // aberto hoje: o baú já está vazio; cheio de ouro só no instante em que abre (pai, 11/12/2026)
  const [tampa, setTampa] = useState<'fechada' | 'abrindo' | 'aberta' | 'vazia'>(aberto0 ? 'vazia' : 'fechada');
  const [itens, setItens] = useState<Item[] | null>(null);
  const [voos, setVoos] = useState<Voo[]>([]);
  const [chegadas, setChegadas] = useState<Chegada[]>([]);
  const [chacoalha, setChacoalha] = useState(false);
  const [quebrando, setQuebrando] = useState(false);
  const busy = useRef(false);

  const sfx = useChestSfx();

  useEffect(() => {
    live.current = true;
    const onResize = () => setLay(layFor(window.innerWidth, window.innerHeight));
    // a barra do topo pode terminar de montar depois da cena
    const t = window.setTimeout(onResize, 60);
    window.addEventListener('resize', onResize);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      live.current = false;
      window.clearTimeout(t);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  /** Cadeado cheio que ela ainda não viu quebrar: treme, estoura, congela um instante e cai no chão. */
  const emQuebra = useRef(new Set<ChestLockId>());
  const quebra = useCallback(async (id: ChestLockId) => {
    // um cadeado quebra uma vez só, mesmo com toque no meio da fila
    if (emQuebra.current.has(id)) return;
    emQuebra.current.add(id);
    setQuebrando(true);
    const fim = () => {
      emQuebra.current.delete(id);
      if (live.current && emQuebra.current.size === 0) setQuebrando(false);
    };
    const fx = sfx();
    if (reduced) {
      fx.snap();
      setFase((f) => ({ ...f, [id]: 'chao' }));
      markLockSeen(childUid, today, id, bau.preview);
      fim();
      return;
    }
    setFase((f) => ({ ...f, [id]: 'treme' }));
    fx.rattle();
    await wait(420);
    if (!live.current) return;
    fx.snap();
    setFase((f) => ({ ...f, [id]: 'estoura' }));
    await wait(110); // a congelada do impacto
    if (!live.current) return;
    setFase((f) => ({ ...f, [id]: 'chao' }));
    await wait(420);
    markLockSeen(childUid, today, id, bau.preview);
    fim();
  }, [childUid, today, bau.preview, reduced, sfx]);

  // os cadeados que encheram desde a última vez quebram um de cada vez: ao abrir a cena e
  // também se um encher com a cena aberta (o pai marcou a missão, por exemplo)
  const rodando = useRef(false);
  const [rodada, setRodada] = useState(0);
  useEffect(() => {
    if (aberto0 || rodando.current) return;
    const fila = bau.locks.filter((l) => l.full && !bau.seen.includes(l.id) && fase[l.id] === 'pendurado').map((l) => l.id);
    if (!fila.length) return;
    rodando.current = true;
    void (async () => {
      await wait(reduced ? 0 : 450);
      for (const id of fila) {
        if (!live.current) return;
        await quebra(id);
        await wait(reduced ? 0 : 160);
      }
      rodando.current = false;
      if (live.current) setRodada((n) => n + 1);
    })();
  }, [aberto0, bau.locks, bau.seen, fase, quebra, reduced, rodada]);

  const streakDays = village.fullDays >= 21 ? 21 : village.fullDays >= 14 ? 14 : 7;
  const streakOpen = Boolean(!bau.preview && village.fullDays >= 7 && childUid && !hasClaim(village, claimKey('streak', streakDays, village.fullDaysStart || today)));
  const streakRef = useRef(streakOpen);
  streakRef.current = streakOpen;

  const todosNoChao = BAU_CADEADOS.every((c) => fase[c.id] === 'chao');
  const pronto = bau.ok && todosNoChao && tampa === 'fechada' && !quebrando;

  // a cena diz o que fazer, na tela e em voz; durante a abertura ela fica quieta
  const fala = aberto0 ? FALA.vazio
    : tampa !== 'fechada' ? null
      : pronto ? FALA.pronto
        : bau.ok ? null // os cadeados ainda estão quebrando
          : FALA.falta;
  const falou = useRef('');
  useEffect(() => {
    if (!fala || !isSoundEnabled || falou.current === fala.voz) return undefined;
    // marca como dita só quando toca: som ligado depois, ou o efeito refeito, ainda falam
    const t = window.setTimeout(() => {
      if (!live.current) return;
      falou.current = fala.voz;
      void playText(fala.voz, PT_NARRADORA);
    }, reduced ? 0 : 450);
    return () => window.clearTimeout(t);
  }, [fala, isSoundEnabled, reduced]);
  useEffect(() => () => stopAudio(), []);

  /** O prêmio sai do baú, para um instante em cima dele e voa até o contador do topo. Devolve quantos ms faltam para o último número sumir. */
  const solta = async (loot: ChestContents): Promise<number> => {
    const fx = sfx();
    const lista: Item[] = [
      ...(loot.gold > 0 ? [{ key: 'gold', src: GOLD, n: loot.gold, alvo: '.hk-plaque.is-gold', gira: true }] : []),
      ...(Object.entries(loot.materials) as Array<[Material, number]>).filter(([, n]) => n > 0)
        .map(([m, n]) => ({ key: m, src: MATERIAL_ICONS[m], n, alvo: `[data-testid="hud-mat-${m}"]`, gira: false })),
      ...(loot.esmeralda > 0 ? [{ key: 'esmeralda', src: ITEM_BY_ID.esmeralda?.icon ?? GOLD, n: loot.esmeralda, alvo: null, gira: false }] : []),
    ];
    setItens(lista);
    if (reduced) return 1800;
    await wait(1300);
    if (!live.current) return 0;
    const box = palco.current?.getBoundingClientRect();
    if (!box) return 600;
    const boca = { x: box.left + box.width / 2, y: box.top + BAU_TOPO * s + 20 };
    const out: Voo[] = [];
    const fim: Chegada[] = [];
    lista.forEach((it, k) => {
      const el = it.alvo ? document.querySelector(it.alvo) : null;
      const r = el?.getBoundingClientRect();
      const tx = r ? r.left + r.width / 2 : boca.x;
      const ty = r ? r.top + r.height / 2 : boca.y - 160;
      const quantos = Math.min(it.gira ? 8 : 4, it.n);
      for (let i = 0; i < quantos; i++) {
        const x = boca.x + (k - (lista.length - 1) / 2) * 64 + (i % 3 - 1) * 10;
        out.push({ key: `${it.key}${i}`, src: it.src, gira: it.gira, x, y: boca.y - 40, tx, ty, t: k * 140 + i * 70 });
      }
      // o número aparece em cima do contador quando a última peça chega
      if (r) fim.push({ key: it.key, n: it.n, x: tx, y: r.bottom + 4, t: k * 140 + (quantos - 1) * 70 + 620 });
    });
    setVoos(out);
    // o ouro saiu: o baú fica vazio na hora em que as moedas levantam
    setTampa('vazia');
    setChegadas(fim);
    out.forEach((v, i) => window.setTimeout(() => { if (live.current) fx.coin(i); }, v.t + 620));
    const ultimoVoo = out.reduce((m, v) => Math.max(m, v.t + 620), 0);
    const ultimoNumero = fim.reduce((m, c) => Math.max(m, c.t + 1400), 0);
    return Math.max(ultimoVoo + 300, ultimoNumero);
  };

  const abre = async () => {
    if (busy.current || !pronto) return;
    busy.current = true;
    const fx = sfx();
    playClick();
    stopAudio();
    fx.creak();
    setTampa('abrindo');
    const t0 = performance.now();
    try {
      const loot = bau.preview
        ? dailyChestContents(childUid || 'teste', today, village, economy, materials, bau.bauLevel)
        : await openChest();
      await wait(Math.max(0, (reduced ? 120 : 650) - (performance.now() - t0)));
      if (!live.current) return;
      fx.ding();
      setTampa('aberta');
      const resta = await solta(loot);
      // o prêmio foi para o contador: o baú fica vazio e a cena se fecha sozinha
      await wait(resta);
      if (!live.current) return;
      setTampa('vazia');
      setItens(null);
      fx.thud();
      await wait(reduced ? 600 : 1100);
      if (live.current && !streakRef.current) onClose();
    } catch (e) {
      fx.thud();
      if (live.current) setTampa('fechada');
      toast.error(e instanceof Error ? e.message : 'Não deu para abrir');
    } finally {
      busy.current = false;
    }
  };

  /** Pisca a placa do cadeado que falta: o baú e o cadeado apontam para onde ir. */
  const apontaTimer = useRef(0);
  const mostra = (id: ChestLockId) => {
    setAponta(null);
    window.clearTimeout(apontaTimer.current);
    window.requestAnimationFrame(() => {
      if (!live.current) return;
      setAponta(id);
      apontaTimer.current = window.setTimeout(() => { if (live.current) setAponta(null); }, 1400);
    });
  };
  useEffect(() => () => window.clearTimeout(apontaTimer.current), []);

  const tocaCadeado = (id: ChestLockId) => {
    if (fase[id] !== 'pendurado') return;
    const lock = bau.locks.find((l) => l.id === id);
    if (lock?.full) { if (!rodando.current) void quebra(id); return; }
    playClick();
    sfx().rattle();
    mostra(id);
  };

  const tocaBau = () => {
    if (pronto) { void abre(); return; }
    if (tampa === 'vazia') { sfx().creak(); setChacoalha(true); window.setTimeout(() => { if (live.current) setChacoalha(false); }, 380); return; }
    if (tampa !== 'fechada' || quebrando) return;
    // cadeado cheio ainda pendurado: quebra agora
    const cheio = bau.locks.find((l) => l.full && fase[l.id] === 'pendurado');
    if (cheio) { if (!rodando.current) void quebra(cheio.id); return; }
    // baú fechado: chacoalha e aponta a placa do primeiro cadeado que falta
    sfx().rattle();
    setChacoalha(true);
    window.setTimeout(() => { if (live.current) setChacoalha(false); }, 380);
    const falta = bau.locks.find((l) => !l.full);
    if (falta) mostra(falta.id);
  };

  // o voo parte da posição inicial e, no quadro seguinte, vai para o alvo
  const [voando, setVoando] = useState(false);
  useLayoutEffect(() => {
    if (!voos.length) return undefined;
    setVoando(false);
    const id = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setVoando(true)));
    return () => window.cancelAnimationFrame(id);
  }, [voos]);

  const px = (n: number) => `${Math.round(n * s)}px`;
  const ph = lay.placaH;
  const mostraPlacas = tampa === 'fechada' || (tampa === 'vazia' && aberto0);

  return (
    <div
      className={`bau-cena${lay.alto ? ' is-alto' : ''}`}
      role="dialog"
      aria-label="Baú do Dia"
      data-testid="chest-place"
      style={{ paddingTop: lay.topo }}
    >
      <button type="button" className="mc-btn mc-btn-dark bau-fecha" aria-label="Fechar" onClick={() => { playClick(); onClose(); }}>
        <X className="w-6 h-6" />
      </button>

      <p className={`bau-fala${fala ? '' : ' is-quieta'}`} data-testid="bau-fala" aria-live="polite">
        <span key={fala?.tela ?? 'quieta'}>{fala?.tela ?? ' '}</span>
      </p>

      <div className="bau-mesa">
        <div
          ref={palco}
          className={`bau-palco${pronto ? ' is-pronto' : ''}${chacoalha ? ' is-chacoalha' : ''}${tampa !== 'fechada' ? ' is-aberto' : ''}`}
          style={{ width: px(BAU_W), height: px(BAU_H), marginBottom: px(ALTO - BAU_H), ['--s' as string]: s }}
        >
          <span className="bau-sombra" style={{ left: px(14), width: px(BAU_W - 28), top: px(BAU_CHAO - 8), height: px(12) }} aria-hidden />
          {(pronto || tampa === 'abrindo' || tampa === 'aberta') && <span className="bau-luz" aria-hidden />}
          <button
            type="button"
            className="bau-corpo"
            onClick={tocaBau}
            aria-label={pronto ? 'Abrir o Baú do Dia' : tampa === 'vazia' ? 'Baú do Dia vazio: volta amanhã' : tampa === 'aberta' ? 'Baú do Dia aberto' : 'Baú do Dia fechado'}
            data-testid="chest-open"
            disabled={tampa === 'abrindo'}
          >
            <img src={tampa === 'fechada' ? BAU_FECHADO : tampa === 'vazia' ? BAU_VAZIO : BAU_ABERTO} alt="" draggable={false} />
          </button>

          {BAU_CADEADOS.map((c, i) => {
            const lock = bau.locks.find((l) => l.id === c.id);
            const f = fase[c.id];
            const noChao = f === 'chao';
            const quebrado = f === 'estoura' || noChao;
            const x = noChao ? chaoX(c, i) : c.x;
            const y = noChao ? chaoY(c, i) : c.y;
            const w = quebrado ? c.wq : c.w;
            return (
              <button
                key={c.id}
                type="button"
                className={`bau-cadeado is-${f}${lock?.full && f === 'pendurado' ? ' is-cheio' : ''}${aponta === c.id ? ' is-dica' : ''}`}
                style={{ left: px(x - w / 2), top: px(y), width: px(w), height: px(c.h) }}
                onClick={() => tocaCadeado(c.id)}
                disabled={noChao}
                aria-label={lock && lock.need > 0 ? `${BAU_ROTULO[c.id]}: ${lock.done} de ${lock.need}` : `${BAU_ROTULO[c.id]}: pronto`}
                data-testid={`bau-lock-${c.id}`}
                data-state={f}
              >
                <img src={quebrado ? c.quebrado : c.inteiro} alt="" draggable={false} />
                {f === 'estoura' && !reduced && Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="bau-lasca" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${18 + (k % 3) * 8}px` }} aria-hidden />
                ))}
              </button>
            );
          })}

          {itens && (
            <div className={`bau-premio${voos.length ? ' is-saiu' : ''}`} style={{ top: px(BAU_TOPO - 6) }} data-testid="chest-loot">
              {itens.map((it, k) => (
                <span key={it.key} className="bau-item" style={{ ['--k' as string]: k }}>
                  <img src={it.src} alt="" draggable={false} />
                  <b>+{it.n}</b>
                </span>
              ))}
            </div>
          )}

          {streakOpen && (
            <button
              type="button"
              className="bau-tochas"
              aria-label="Baú das tochas"
              onClick={() => {
                playClick();
                if (!childUid) return;
                void openStreakChest(childUid).then((r) => r && toast.success(`Baú das tochas: +${r.gold} gold`)).catch((err) => toast.error(err instanceof Error ? err.message : 'Não deu certo'));
              }}
            >
              <img src={STREAK} alt="" draggable={false} />
            </button>
          )}
        </div>

        {/* na abertura as placas apagam devagar no lugar: o baú não pula para o meio */}
        <div
          className={`bau-placas${mostraPlacas ? '' : ' is-some'}`}
          style={{ width: lay.placaW, ['--ph' as string]: `${ph}px` }}
          data-testid="bau-placas"
          aria-hidden={!mostraPlacas}
        >
            {BAU_CADEADOS.map((c, i) => {
              const lock = bau.locks.find((l) => l.id === c.id);
              const need = lock?.need ?? 0;
              const done = Math.min(lock?.done ?? 0, need);
              // verde só depois que ela viu o cadeado quebrar no baú
              const feita = fase[c.id] === 'chao';
              const cheia = Boolean(lock?.full);
              const pct = need > 0 ? (100 * done) / need : 100;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`bau-placa${feita ? ' is-feita' : cheia ? ' is-cheia' : ''}${aponta === c.id ? ' is-aponta' : ''}`}
                  style={{ ['--i' as string]: i }}
                  disabled={cheia || !mostraPlacas}
                  onClick={() => { playClick(); onGo(c.id); }}
                  aria-label={cheia ? `${BAU_NOME[c.id]}: pronto` : `${BAU_ROTULO[c.id]}: ${done} de ${need}. Ir até lá`}
                  data-testid={`bau-go-${c.id}`}
                >
                  <img className="bau-placa-cad" src={feita ? c.quebrado : c.inteiro} alt="" draggable={false} />
                  <b className="bau-placa-nome">{BAU_NOME[c.id]}</b>
                  <span className="bau-barra" aria-hidden><i style={{ width: `${pct}%` }} /></span>
                  {need > 0 && <span className="bau-conta" aria-hidden>{done}/{need}</span>}
                  {cheia
                    ? <img className="bau-placa-fim" src={FEITO} alt="" draggable={false} />
                    : <img className="bau-placa-fim is-vai" src={PLAY} alt="" draggable={false} />}
                </button>
              );
            })}
        </div>
      </div>

      {chegadas.map((c) => (
        <b key={`chega-${c.key}`} className="bau-chega" style={{ left: c.x, top: c.y, ['--t' as string]: `${c.t}ms` }} aria-hidden>+{c.n}</b>
      ))}
      {voos.map((v) => (
        <span
          key={v.key}
          className={`bau-voo${voando ? ' is-indo' : ''}`}
          style={{ left: v.x, top: v.y, ['--x' as string]: `${v.tx - v.x}px`, ['--y' as string]: `${v.ty - v.y}px`, ['--t' as string]: `${v.t}ms` }}
          aria-hidden
        >
          {v.gira ? <em style={{ backgroundImage: `url('${GOLD_GIRO}')` }} /> : <img src={v.src} alt="" draggable={false} />}
        </span>
      ))}
    </div>
  );
};

export default BauDoDia;
