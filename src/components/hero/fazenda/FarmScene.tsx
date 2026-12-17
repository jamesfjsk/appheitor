// ========================================
// A Fazenda (pai, 16/12/2026; prévia aprovada em design/fazenda-2026-12/momentos.html).
// Uma clareira cercada: planta, rega, espanta bicho, colhe e vende no caixote. O Comerciante fica no portão:
// o pedido dele em inglês é o contrato do dia (vender e fazer a conta em cobre, plantar o que ele pede,
// apontar ou contar as plantas). O gold só sai na troca com ele, até 3 por dia.
// Tudo acontece no mundo: nada de caixa de diálogo.
// ========================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { CADEADO, COBRE, GOLD, RELOGIO } from '../../../config/arte';
import { MATERIAL_ICONS } from '../../../config/englishBase';
import { merchantMaterial } from '../../../config/englishRewards';
import { COPPER_PER_GOLD, CROP_IDS, CROPS, PLOTS_MAX, plotCost, type CropId } from '../../../config/fazenda';
import { useData } from '../../../contexts/DataContext';
import { useSound } from '../../../contexts/SoundContext';
import { useVillage } from '../../../contexts/VillageContext';
import { completeContract, ensureDailyPlan, subscribePlan } from '../../../services/englishBaseService';
import { playText, stopAudio, TTS_SPEED_SLOW } from '../../../services/englishTts';
import { createRng, seededShuffle, seedFromString } from '../../../services/english/shuffle';
import { setAppBusy } from '../../../services/appUpdate';
import { getServerOffsetMs } from '../../../utils/clock';
import {
  canPlant, deliver, enNumber, exchangeQuote, giveGift, harvest, needsGift, orderFor, orderSteps, plant, plotView, resolve, sell, shooCrow,
  type FarmEventKind, type FarmOrder, type FarmState,
} from '../../../services/village/fazenda';
import { FarmRefused, exchangeFarm, mutateFarm, openFarmPlot, subscribeFarm } from '../../../services/village/fazendaStore';
import type { Contract, DailyPlan } from '../../../types/english';
import { stillMotion } from '../english/base/ForgeStage';
import FarmHero, { KNEEL_MS, WALK_SPEED, WATER_POUR_AT, type HeroApi } from './FarmHero';
import FarmMerchant, { type MerchantAct } from './FarmMerchant';
import { ASSET, BASKET, CRATE, CRATE_W, GATE, GATE_OUT, HOME, PLOTS, PLOT_K, WALK, WORLD_H, WORLD_W, cameraFor, panClamp, plotFoot, plotStand, route, toScreen, type Camera, type Pt } from './farmLayout';
import { slide } from './farmWalk';
import { farmSfx, type FarmSfx } from './farmSfx';
import '../../../styles/selos.css';
import '../../../styles/fazenda.css';

interface Props {
  uid: string;
  date: string;
  onExit: () => void;
}

type MerchantContract = Extract<Contract, { type: 'merchant' }>;
type SellOrder = Extract<FarmOrder, { kind: 'sell' }>;

/** O pedido em andamento: o que já foi feito e os passos que tiveram erro (a nota é o que saiu de primeira). */
interface OrderRun {
  order: FarmOrder;
  miss: string[];
  put: Partial<Record<CropId, number>>;
  planted: CropId[];
  /** Mostra as figuras embaixo das palavras (depois de errar ou de ficar parado). */
  hint: boolean;
  startedAt: number;
}

/** Pedido entregue: o material que ele levou (aparece voando). */
interface Paid { material: string; n: number }

type Fan = { kind: 'seed'; plot: number } | { kind: 'sell' } | { kind: 'deliver' };
type Phase = 'entra' | 'jogo' | 'conta' | 'troca' | 'sai';

interface Fly {
  id: number; src: string; from: Pt; to: Pt; w: number; ms: number; delay: number; lift: number; back?: boolean;
}
interface Pop { id: number; at: Pt; text: string; cls?: string; ms: number }

/** Hora do jogo: a do servidor (adiantar o relógio do aparelho não amadurece a plantação). */
const farmNow = (): number => Date.now() + getServerOffsetMs();
const sleep = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, stillMotion() ? Math.min(ms, 60) : ms));
const fruto = (c: CropId): string => `${ASSET}fruto-${c}.png`;
const pacote = (c: CropId): string => `${ASSET}pacote-${c}.png`;
const plantSrc = (c: CropId, stage: number): string => `${ASSET}${c}-${stage}.png`;
/** Largura da planta no mundo (metade da arte, que foi salva a 0,72 do tamanho da prévia). */
const PLANT_W: Record<string, number> = { 'carrot-0': 30, 'carrot-1': 30, 'carrot-2': 54, 'carrot-3': 70, 'tomato-0': 30, 'tomato-1': 40, 'tomato-2': 56, 'tomato-3': 73, 'pumpkin-0': 31, 'pumpkin-1': 49, 'pumpkin-2': 75, 'pumpkin-3': 88 };
const IDLE_HINT_MS = 9000;
/** Pragas, corvo e respingo: um pouco maiores que a planta (o canteiro ficou pequeno e o bicho precisa ser visto). */
const PEST_K = 0.72;
/** Onde o herói entra e sai: na trilha, ao lado do Comerciante. */
const DOOR: Pt = { x: GATE.x + 22, y: 700 };
/** Mato do canteiro fechado e erva daninha: três desenhos de cada, alternados (canteiros vizinhos nunca iguais). */
const matoSrc = (i: number): string => `${ASSET}mato-${i % 3}.png`;
const ervaSrc = (i: number): string => `${ASSET}erva-${i % 3}.png`;
const LAGARTA = `${ASSET}lagarta.png`;
const ZOOM = 2;

/** Erros do pedido do dia guardados na sessão: sair e voltar não zera a nota. */
const missKey = (uid: string, date: string, version: number | string): string => `fz-erros:${uid}:${date}:${version}`;
function missesOf(key: string): string[] {
  try { const v = JSON.parse(sessionStorage.getItem(key) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
}
function saveMisses(key: string, list: string[]): void { try { sessionStorage.setItem(key, JSON.stringify(list)); } catch { /* sem sessão: só esta visita */ } }
function clearMisses(key: string): void { try { sessionStorage.removeItem(key); } catch { /* idem */ } }

/** Meio (em x) de um grupo de canteiros: para onde a câmera em pé olha. */
function midX(plots: number[]): number {
  if (!plots.length) return GATE.x;
  const xs = plots.map((i) => plotFoot(i).x);
  return (Math.min(...xs) + Math.max(...xs)) / 2;
}

function stepKeyOf(o: FarmOrder, crop?: CropId): string {
  if (o.kind === 'sell') return crop ? `linha:${crop}` : 'conta';
  if (o.kind === 'plant') return `planta:${crop ?? o.crops[0]}`;
  return 'aponta';
}

/** Quanto falta para ficar pronta, em h:mm. */
function leftText(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

const FarmScene: React.FC<Props> = ({ uid, date, onExit }) => {
  const { isSoundEnabled: snd } = useSound();
  const { village, modules, materials } = useVillage();
  const { progress, adjustUserXP } = useData();
  const tts = modules.tts !== false;

  // ---------- tela e câmera ----------
  const [size, setSize] = useState(() => ({ W: innerWidth, H: innerHeight }));
  /** Em pé: o centro da câmera (segue o herói e o dedo). */
  const [panX, setPanX] = useState<number | null>(null);
  const cam = useMemo<Camera>(() => cameraFor(size.W, size.H, panX), [size, panX]);
  const camRef = useRef(cam);
  camRef.current = cam;
  /** Leva a câmera em pé até este ponto do mundo (nas telas largas tudo já está à vista). */
  const [panMs, setPanMs] = useState(600);
  const panTo = useCallback((x: number, ms = 600): void => {
    const c = camRef.current;
    if (c.kind !== 'alta') return;
    setPanMs(ms);
    setPanX(panClamp(c.W, c.H, x));
  }, []);
  useEffect(() => {
    const f = (): void => setSize({ W: innerWidth, H: innerHeight });
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const [phase, setPhase] = useState<Phase>('entra');
  /** Na conta, a câmera chega perto do caixote. */
  const view = useMemo<Camera>(() => {
    if (phase !== 'conta') return cam;
    const s = cam.s * ZOOM;
    const focus = { x: CRATE.x - 40, y: CRATE.y - 50 };
    const at = { x: cam.W * (cam.kind === 'alta' ? 0.5 : 0.62), y: cam.H * (cam.kind === 'alta' ? 0.34 : 0.42) };
    const tx = Math.min(0, Math.max(cam.W - WORLD_W * s, at.x - focus.x * s));
    const ty = Math.min(0, Math.max(cam.H - WORLD_H * s, at.y - focus.y * s));
    return { ...cam, s, tx, ty };
  }, [cam, phase]);
  // quem calcula a tela depois de andar (a câmera em pé andou junto) lê sempre a câmera de agora
  const viewRef = useRef(view);
  viewRef.current = view;
  const scr = useCallback((p: Pt): Pt => toScreen(viewRef.current, p), []);

  // ---------- o relógio da fazenda ----------
  const [now, setNow] = useState(() => farmNow());
  useEffect(() => {
    const t = window.setInterval(() => setNow(farmNow()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // ---------- estado: o do banco, com a jogada da tela na frente enquanto grava ----------
  const [farm, setFarm] = useState<FarmState | null>(null);
  const remote = useRef<FarmState | null>(null);
  const writing = useRef(0);
  useEffect(() => subscribeFarm(uid, (s) => {
    remote.current = s;
    if (writing.current === 0) setFarm(s);
  }, () => toast.error('A fazenda não carregou. Tente de novo.')), [uid]);
  const farmRef = useRef<FarmState | null>(null);
  farmRef.current = farm;

  type Act = (s: FarmState) => { ok: true; state: FarmState } | { ok: false; error: string };
  /** Joga na tela na hora e grava no banco; `saved` diz se o banco aceitou. A tela fica com a versão mais nova. */
  const write = useCallback((act: Act): { local: boolean; saved: Promise<boolean> } => {
    const cur = farmRef.current;
    const r = cur ? act(cur) : null;
    if (!r || !r.ok) return { local: false, saved: Promise.resolve(false) };
    farmRef.current = r.state;
    setFarm(r.state);
    writing.current += 1;
    const saved = mutateFarm(uid, act as Parameters<typeof mutateFarm>[1])
      .then((s) => {
        writing.current -= 1;
        if (writing.current === 0) {
          const db = remote.current;
          setFarm(db && (db.rev ?? 0) > (s.rev ?? 0) ? db : s);
        }
        return true;
      })
      .catch((e) => {
        writing.current -= 1;
        console.error('Fazenda: gravar', e);
        if (!(e instanceof FarmRefused)) toast.error('Não deu para salvar. Confira a internet.');
        if (writing.current === 0 && remote.current) setFarm(remote.current);
        return false;
      });
    return { local: true, saved };
  }, [uid]);
  const commit = useCallback((act: Act): boolean => write(act).local, [write]);

  // ---------- o contrato do Comerciante (o pedido do dia) ----------
  const [plan, setPlan] = useState<DailyPlan | null | undefined>(undefined);
  useEffect(() => subscribePlan(uid, date, setPlan, () => setPlan(null)), [uid, date]);
  useEffect(() => {
    if (plan === null) void ensureDailyPlan(uid, date).catch(() => undefined);
  }, [plan, uid, date]);
  const contract = useMemo<MerchantContract | null>(() => {
    if (!plan || plan.status !== 'ready') return null;
    const c = Object.values(plan.contracts).find((x) => x.type === 'merchant');
    return c && c.type === 'merchant' ? c : null;
  }, [plan]);
  const orderOpen = !!contract && contract.status === 'open';
  const [run, setRun] = useState<OrderRun | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const finishing = useRef(false);

  // ---------- atores e efeitos ----------
  const hero = useRef<HeroApi>(null);
  const [merchant, setMerchant] = useState<{ at: Pt; act: MerchantAct; n: number; ms: number }>({ at: GATE_OUT, act: 'idle', n: 0, ms: 0 });
  const [flies, setFlies] = useState<Fly[]>([]);
  const [pops, setPops] = useState<Pop[]>([]);
  const [fan, setFan] = useState<Fan | null>(null);
  const [shake, setShake] = useState<{ plot: number; n: number } | null>(null);
  const [tell, setTell] = useState<{ plot: number; n: number } | null>(null);
  const [splash, setSplash] = useState<number | null>(null);
  const [gone, setGone] = useState<{ plot: number; src: string; n: number; big?: boolean } | null>(null);
  /** O que está voando para o HUD e ainda não chegou (o número sobe quando chega). */
  const [inFlight, setInFlight] = useState<{ copper: number; basket: Partial<Record<CropId, number>> }>({ copper: 0, basket: {} });
  const busy = useRef(false);
  const idSeq = useRef(0);
  const left = useRef(false);
  const sfx = useCallback((n: FarmSfx, i?: number) => { if (!left.current) farmSfx(snd, n, i); }, [snd]);

  const fly = useCallback((f: Omit<Fly, 'id'>): Promise<void> => {
    const id = ++idSeq.current;
    const quick = stillMotion();
    const item = { ...f, id, ms: quick ? 1 : f.ms, delay: quick ? 0 : f.delay };
    setFlies((l) => [...l, item]);
    return new Promise((done) => {
      window.setTimeout(() => { setFlies((l) => l.filter((x) => x.id !== id)); done(); }, item.delay + item.ms * (f.back ? 2 : 1) + 20);
    });
  }, []);
  const pop = useCallback((at: Pt, text: string, ms = 1300, cls?: string): void => {
    const id = ++idSeq.current;
    setPops((l) => [...l, { id, at, text, ms, cls }]);
    window.setTimeout(() => setPops((l) => l.filter((x) => x.id !== id)), ms);
  }, []);

  /** Onde fica cada contador do HUD na tela. */
  const hudRef = useRef<HTMLDivElement>(null);
  const hudSpot = useCallback((what: 'cobre' | 'gold' | CropId): Pt => {
    const el = hudRef.current?.querySelector<HTMLElement>(`[data-hud="${what}"]`) ?? hudRef.current?.querySelector<HTMLElement>('[data-hud="cesto"]');
    const r = el?.getBoundingClientRect();
    return r ? { x: r.left + 18, y: r.top + r.height / 2 } : { x: 40, y: 30 };
  }, []);

  const speak = useCallback((text: string, slow = false): void => {
    if (!tts) return;
    void playText(text, slow ? { speed: TTS_SPEED_SLOW, lang: 'en' } : { lang: 'en' });
  }, [tts]);

  // ---------- fila de ações: criança toca rápido; cada toque espera a vez e lê o estado mais novo ----------
  const queue = useRef<Array<() => Promise<void>>>([]);
  const task = useCallback((fn: () => Promise<void>): void => {
    if (busy.current) {
      if (queue.current.length < 6) queue.current.push(fn);
      return;
    }
    busy.current = true;
    void (async () => {
      let next: (() => Promise<void>) | undefined = fn;
      while (next) {
        try { await next(); } catch (e) { console.error('Fazenda: ação', e); }
        next = queue.current.shift();
      }
      busy.current = false;
    })();
  }, []);
  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  const setPhaseNow = useCallback((p: Phase): void => { phaseRef.current = p; setPhase(p); }, []);
  const runRef = useRef<OrderRun | null>(run);
  runRef.current = run;
  const setRunNow = useCallback((next: OrderRun | null | ((r: OrderRun | null) => OrderRun | null)): void => {
    const v = typeof next === 'function' ? next(runRef.current) : next;
    runRef.current = v;
    setRun(v);
  }, []);

  // ---------- entrada: o herói passa pelo portão; o Comerciante chega pela trilha ----------
  const started = useRef(false);
  useEffect(() => {
    if (!farm || started.current) return;
    started.current = true;
    task(async () => {
      setMerchant({ at: GATE, act: 'north', n: 1, ms: stillMotion() ? 0 : 1300 });
      window.setTimeout(() => setMerchant((m) => ({ ...m, act: 'idle', ms: 0 })), stillMotion() ? 0 : 1300);
      await hero.current?.walk([DOOR, ...route(DOOR, HOME)]);
      // quem não tem nada ganha sementes do Comerciante (uma vez por dia)
      const cur = farmRef.current;
      if (cur && needsGift(cur, date)) {
        setMerchant((m) => ({ ...m, act: 'wave', n: m.n + 1 }));
        await sleep(400);
        const from = scr({ x: GATE.x + 20, y: GATE.y - 60 }), to = scr({ x: HOME.x, y: HOME.y - 60 });
        await Promise.all([0, 1, 2].map((k) => fly({ src: pacote('carrot'), from, to, w: 40, ms: 700, delay: k * 160, lift: 80 })));
        sfx('leque');
        pop({ x: HOME.x, y: HOME.y - 110 }, '+3', 1400, 'is-ganho');
        commit((s) => (needsGift(s, date) ? { ok: true, state: giveGift(s, date) } : { ok: false, error: 'nada' }));
      }
      setPhaseNow('jogo');
    });
  }, [farm, date, scr, fly, sfx, pop, commit, task, setPhaseNow]);

  // ---------- o pedido nasce quando o Comerciante está no portão e o contrato está aberto ----------
  useEffect(() => {
    if (phase !== 'jogo' || !orderOpen || run || finishing.current || !farm || !contract) return;
    const order = orderFor(farm, { level: contract.level ?? 1, now: farmNow(), seed: `${uid}:${date}:${contract.version}` });
    // erros de antes (saiu e voltou) continuam valendo: a nota é o que saiu de primeira
    const before = missesOf(missKey(uid, date, contract.version));
    setRunNow({ order, miss: before, put: {}, planted: [], hint: before.length > 0, startedAt: farmNow() });
    if (order.kind === 'count') panTo(midX(order.plots));
    setMerchant((m) => ({ ...m, act: 'wave', n: m.n + 1 }));
    speak(order.en);
  }, [phase, orderOpen, run, farm, contract, uid, date, speak, setRunNow, panTo]);
  // o contrato fechou por fora (outra aba, a bancada): o pedido sai da tela
  useEffect(() => {
    if (run && contract && !orderOpen && !finishing.current) setRunNow(null);
  }, [run, contract, orderOpen, setRunNow]);
  // parado sem acertar: as figuras aparecem embaixo das palavras
  useEffect(() => {
    if (!run || run.hint) return undefined;
    const t = window.setTimeout(() => setRunNow((r) => (r ? { ...r, hint: true } : r)), IDLE_HINT_MS);
    return () => window.clearTimeout(t);
  }, [run, setRunNow]);

  const miss = useCallback((key: string): void => {
    setRunNow((r) => {
      if (!r) return r;
      const list = r.miss.includes(key) ? r.miss : [...r.miss, key];
      if (contract) saveMisses(missKey(uid, date, contract.version), list);
      return { ...r, hint: true, miss: list };
    });
    setMerchant((m) => ({ ...m, act: 'idle' }));
  }, [setRunNow, contract, uid, date]);
  // pedido concluído e confirmado pelo banco: libera um pedido novo se a bancada reabrir o contrato
  useEffect(() => {
    if (!orderOpen && !pendingFinish.current) finishing.current = false;
  }, [orderOpen]);

  /**
   * Grava o pedido cumprido. A internet caiu: tenta de novo sozinho e, se ainda não der, no próximo toque no Comerciante
   * (o pedido não volta, a criança não refaz nem perde o que fez).
   */
  const pendingFinish = useRef<(() => ReturnType<typeof completeContract>) | null>(null);
  const saveFinish = useCallback(async (): Promise<void> => {
    for (const wait of [0, 1500, 4000]) {
      const job = pendingFinish.current;
      if (!job) return;
      if (wait) await sleep(wait);
      try {
        const got = await job();
        pendingFinish.current = null;
        if (contract) clearMisses(missKey(uid, date, contract.version));
        if (got.xp > 0) void adjustUserXP(got.xp, { silent: true }).catch(() => toast.error('O pedido foi salvo, mas o XP não entrou. Avise o papai.'));
        setPaid({ material: MATERIAL_ICONS[got.material], n: got.materialEarned });
        window.setTimeout(() => setPaid(null), 2600);
        return;
      } catch (e) {
        console.error('Fazenda: concluir o pedido', e);
      }
    }
    toast.error('O pedido não foi salvo ainda. Toque no Comerciante para tentar de novo.');
  }, [contract, uid, date, adjustUserXP]);

  /** Pedido cumprido: grava o contrato (a nota é o que saiu de primeira) e o Comerciante leva o caixote. */
  const finishOrder = useCallback(async (r: OrderRun): Promise<void> => {
    if (!contract || finishing.current) return;
    finishing.current = true;
    const steps = orderSteps(r.order);
    const hits = Math.max(0, steps - r.miss.length);
    const words = r.order.kind === 'sell'
      ? r.order.lines.flatMap((l) => [CROPS[l.crop].en, enNumber(l.qty)])
      : r.order.kind === 'plant' ? r.order.crops.map((c) => CROPS[c].en) : [CROPS[r.order.crop].en];
    const out = {
      score: hits,
      max: steps,
      materialEarned: merchantMaterial(hits, steps, false),
      details: { farm: true, kind: r.order.kind, en: r.order.en, words, miss: r.miss },
    };
    setMerchant((m) => ({ ...m, act: 'wave', n: m.n + 1 }));
    sfx('festa');
    void hero.current?.act('cheer');
    setRunNow(null);
    const c = contract, secs = Math.round((farmNow() - r.startedAt) / 1000);
    pendingFinish.current = () => completeContract(uid, date, c.id, c.version, out, secs);
    await saveFinish();
  }, [contract, uid, date, sfx, setRunNow, saveFinish]);

  // ---------- ações no campo (sempre dentro da fila) ----------
  const walkTo = useCallback(async (p: Pt): Promise<void> => {
    const h = hero.current;
    if (!h) return;
    const path = route(h.at(), p);
    // a câmera anda junto com o herói, no passo dele
    let len = 0, prev = h.at();
    for (const q of path) { len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
    panTo(p.x, Math.max(400, (len / WALK_SPEED) * 1000));
    await h.walk(path);
  }, [panTo]);

  const doPlant = useCallback(async (i: number, crop: CropId): Promise<void> => {
    const f = farmRef.current;
    if (!f || f.plots[i] || !canPlant(f, crop)) { setFan(null); return; }
    const r = runRef.current;
    // pedido de plantar: só a semente que ele pediu entra
    if (r && r.order.kind === 'plant') {
      const want = r.order.crops.filter((c) => !r.planted.includes(c));
      if (!want.includes(crop)) {
        const from = scr({ x: plotFoot(i).x, y: PLOTS[i]!.y - 30 });
        sfx('volta');
        await fly({ src: pacote(crop), from, to: scr(plotFoot(i)), w: 46, ms: 380, delay: 0, lift: 40, back: true });
        miss(stepKeyOf(r.order, want[0]));
        speak(r.order.en, true);
        return;
      }
    }
    setFan(null);
    if (!(Number(f.seeds[crop]) > 0)) {
      // sem semente guardada: o cobre sai do contador e vira a semente
      const cost = CROPS[crop].seedCost;
      await Promise.all(Array.from({ length: cost }, (_, k) => fly({ src: COBRE, from: hudSpot('cobre'), to: scr({ x: plotFoot(i).x, y: plotFoot(i).y - 30 }), w: 26, ms: 520, delay: k * 90, lift: 60 }).then(() => sfx('cobre', k))));
    }
    speak(CROPS[crop].en);
    const act = hero.current?.act('kneel');
    await sleep(300);
    sfx('planta');
    const at = farmNow();
    const planted0 = commit((s) => plant(s, i, crop, at, uid));
    await act;
    const r2 = runRef.current;
    if (planted0 && r2 && r2.order.kind === 'plant') {
      const planted = [...r2.planted, crop];
      const next = { ...r2, planted };
      setRunNow(next);
      if (r2.order.crops.every((c) => planted.includes(c))) void finishOrder(next);
    }
  }, [scr, sfx, fly, miss, speak, hudSpot, commit, uid, finishOrder, setRunNow]);

  const fix = useCallback(async (i: number, kind: FarmEventKind): Promise<void> => {
    await walkTo(plotStand(i));
    if (kind === 'thirst') {
      const act = hero.current?.act('water');
      await sleep(WATER_POUR_AT);
      sfx('rega');
      setSplash(i);
      await sleep(900);
      setSplash(null);
      const at = farmNow();
      commit((s) => resolve(s, i, 'thirst', at));
      sfx('bebe');
      await act;
    } else {
      const act = hero.current?.act('kneel');
      await sleep(KNEEL_MS * 0.55);
      sfx('arranca');
      setGone({ plot: i, src: kind === 'weed' ? ervaSrc(i) : LAGARTA, n: farmNow() });
      const at = farmNow();
      commit((s) => resolve(s, i, kind, at));
      await act;
    }
  }, [walkTo, sfx, commit]);

  const doHarvest = useCallback(async (i: number): Promise<void> => {
    const p = farmRef.current?.plots[i];
    if (!p) return;
    await walkTo(plotStand(i));
    const act = hero.current?.act('kneel');
    await sleep(350);
    const crop = p.crop, qty = CROPS[crop].yield;
    setInFlight((x) => ({ ...x, basket: { ...x.basket, [crop]: (x.basket[crop] ?? 0) + qty } }));
    commit((s) => harvest(s, i, farmNow()));
    // o contador do fruto aparece no HUD neste quadro: só então se sabe para onde voar
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const from = scr({ x: plotFoot(i).x, y: plotFoot(i).y - 20 });
    const to = hudSpot(crop);
    const flights = Array.from({ length: qty }, (_, k) => fly({ src: fruto(crop), from, to, w: 40, ms: 760, delay: k * 380, lift: 110 }).then(() => {
      sfx('colhe', k);
      setInFlight((x) => ({ ...x, basket: { ...x.basket, [crop]: Math.max(0, (x.basket[crop] ?? 0) - 1) } }));
    }));
    const counts = Array.from({ length: qty }, (_, k) => sleep(k * 380 + 120).then(() => pop({ x: plotFoot(i).x, y: PLOTS[i]!.y - 6 }, `${enNumber(k + 1)}${k === qty - 1 ? '!' : ','}`, 900, 'is-conta')));
    await act;
    // o herói já pode ir para o próximo: os frutos terminam o voo sozinhos
    void Promise.all([...flights, ...counts]);
  }, [walkTo, commit, scr, hudSpot, fly, sfx, pop]);

  const doCrow = useCallback(async (i: number): Promise<void> => {
    sfx('corvo');
    const from = scr({ x: plotFoot(i).x + 6, y: plotFoot(i).y - 40 });
    commit((s) => shooCrow(s, i, farmNow()));
    void fly({ src: `${ASSET}corvo-voa.png`, from, to: { x: from.x + 220, y: from.y - 260 }, w: 64 * view.s, ms: 900, delay: 0, lift: 0 });
    await sleep(250);
  }, [sfx, scr, commit, fly, view.s]);

  const doOpen = useCallback(async (i: number): Promise<void> => {
    const f = farmRef.current;
    if (!f || i !== f.plots.length || f.plots.length >= PLOTS_MAX) return;
    const cost = plotCost(i);
    if ((materials.madeira ?? 0) < cost.madeira || (materials.pedra ?? 0) < cost.pedra) {
      sfx('volta');
      setShake({ plot: i, n: farmNow() });
      return;
    }
    await walkTo(plotStand(i));
    const act = hero.current?.act('kneel');
    sfx('abre');
    await act;
    try {
      await openFarmPlot(uid, i);
      sfx('certo');
      setGone({ plot: i, src: matoSrc(i), n: farmNow(), big: true });
    } catch (e) {
      console.error('Fazenda: abrir canteiro', e);
      sfx('volta');
      setShake({ plot: i, n: farmNow() });
    }
  }, [materials, sfx, walkTo, uid]);

  /** Toque no canteiro: o que fazer depende do que está nele (e do pedido de apontar). */
  const tapPlot = useCallback((i: number): void => task(async () => {
    const f = farmRef.current;
    if (!f || phaseRef.current !== 'jogo') return;
    if (i >= f.plots.length) { await doOpen(i); return; }
    const p = f.plots[i];
    const r = runRef.current;
    if (p && r && r.order.kind === 'show') {
      if (p.crop === r.order.crop) {
        sfx('certo');
        setTell({ plot: i, n: farmNow() });
        void finishOrder(r);
      } else {
        sfx('volta');
        setShake({ plot: i, n: farmNow() });
        miss('aponta');
        speak(r.order.en, true);
      }
      return;
    }
    if (!p) {
      await walkTo(plotStand(i));
      sfx('leque');
      setFan({ kind: 'seed', plot: i });
      return;
    }
    const v = plotView(p, farmNow());
    if (v.crow) { await doCrow(i); return; }
    if (v.blocked) { await fix(i, v.blocked); return; }
    if (v.ripe) { await doHarvest(i); return; }
    sfx('tique');
    setTell({ plot: i, n: farmNow() });
  }), [task, doOpen, sfx, finishOrder, miss, speak, walkTo, doCrow, fix, doHarvest]);

  const pickSeed = useCallback((i: number, crop: CropId): void => task(() => doPlant(i, crop)), [task, doPlant]);

  // ---------- caixote: venda comum, ou a entrega do pedido ----------
  const tapCrate = useCallback((): void => task(async () => {
    const f = farmRef.current;
    if (!f || phaseRef.current !== 'jogo') return;
    const r = runRef.current;
    if (r && r.order.kind !== 'sell') { speak(r.order.en, true); return; }
    await walkTo(HOME);
    const has = CROP_IDS.some((c) => (Number(f.basket[c]) || 0) > 0);
    if (!has) { sfx('volta'); setShake({ plot: -1, n: farmNow() }); return; }
    sfx('leque');
    setFan({ kind: r ? 'deliver' : 'sell' });
  }), [task, speak, walkTo, sfx]);

  const crateIn = useCallback((k: number): Pt => ({ x: CRATE.x + ((k % 3) - 1) * 18, y: CRATE.y - 30 }), []);

  const putFruit = useCallback((crop: CropId): void => task(async () => {
    const f = farmRef.current, r = runRef.current;
    if (!f || phaseRef.current !== 'jogo') return;
    const from = scr({ x: BASKET.x, y: BASKET.y - 30 });
    if (!r) {
      // venda comum: um fruto por toque, a moeda sai do caixote para o contador
      if (!(Number(f.basket[crop]) > 0)) return;
      await fly({ src: fruto(crop), from, to: scr(crateIn(0)), w: 34 * view.s, ms: 360, delay: 0, lift: 50 });
      sfx('caixote');
      const price = CROPS[crop].sell;
      setInFlight((x) => ({ ...x, copper: x.copper + price }));
      commit((s) => sell(s, crop, 1));
      if (!CROP_IDS.some((c) => Number(farmRef.current?.basket[c]) > 0)) setFan(null);
      void Promise.all(Array.from({ length: price }, (_, k) => fly({ src: COBRE, from: scr({ x: CRATE.x, y: CRATE.y - 50 }), to: hudSpot('cobre'), w: 26, ms: 620, delay: k * 110, lift: 70 }).then(() => {
        sfx('cobre', k);
        setInFlight((x) => ({ ...x, copper: Math.max(0, x.copper - 1) }));
      })));
      return;
    }
    if (r.order.kind !== 'sell') return;
    const order = r.order;
    const line = order.lines.find((l) => l.crop === crop);
    const putN = r.put[crop] ?? 0;
    const placed = Object.values(r.put).reduce((t, n) => t + (n ?? 0), 0);
    if ((Number(f.basket[crop]) || 0) - putN <= 0) return;
    if (!line || putN >= line.qty) {
      // não era esse, ou já tem o bastante: o fruto pula de volta para o cesto
      sfx('volta');
      await fly({ src: fruto(crop), from, to: scr(crateIn(placed)), w: 34 * view.s, ms: 380, delay: 0, lift: 50, back: true });
      const open = order.lines.find((l) => (r.put[l.crop] ?? 0) < l.qty);
      miss(`linha:${line ? crop : open?.crop ?? crop}`);
      speak(order.en, true);
      return;
    }
    await fly({ src: fruto(crop), from, to: scr(crateIn(placed)), w: 34 * view.s, ms: 360, delay: 0, lift: 50 });
    sfx('caixote');
    const put = { ...r.put, [crop]: putN + 1 };
    setRunNow({ ...r, put });
    if (order.lines.every((l) => (put[l.crop] ?? 0) >= l.qty)) {
      queue.current = [];
      setFan(null);
      await sleep(350);
      setPhaseNow('conta');
    }
  }), [task, scr, fly, view.s, crateIn, sfx, commit, hudSpot, miss, speak, setRunNow, setPhaseNow]);

  // ---------- a conta, de perto ----------
  const [fallen, setFallen] = useState<number[]>([]);
  const [counting, setCounting] = useState(-1);
  const [coinsOut, setCoinsOut] = useState(false);
  const answer = useCallback((n: number): void => task(async () => {
    const r = runRef.current;
    if (!r || r.order.kind !== 'sell' || phaseRef.current !== 'conta') return;
    const order = r.order as SellOrder;
    if (n !== order.total) {
      sfx('tomba');
      setFallen((l) => [...l, n]);
      miss('conta');
      // as pilhas contam sozinhas, uma por vez
      const items = order.lines.flatMap((l) => Array.from({ length: l.qty }, () => l.crop));
      for (let k = 0; k < items.length; k++) {
        setCounting(k);
        sfx('conta', k);
        await sleep(520);
      }
      queue.current = [];
      return;
    }
    sfx('certo');
    setCoinsOut(true);
    setInFlight((x) => ({ ...x, copper: x.copper + order.total }));
    // o pagamento só sai com a entrega gravada (o cesto pode ter mudado em outra aba)
    const ok = await write((s) => deliver(s, order)).saved;
    // os frutos saíram do cesto (ou voltaram, se não gravou): o caixote esvazia
    setRunNow((x) => (x ? { ...x, put: {} } : x));
    if (!ok) {
      setInFlight((x) => ({ ...x, copper: Math.max(0, x.copper - order.total) }));
      setCoinsOut(false);
      setFallen([]);
      setCounting(-1);
      setPhaseNow('jogo');
      sfx('volta');
      toast.error('A entrega não foi salva. Ponha as frutas no caixote de novo.');
      return;
    }
    await sleep(250);
    setPhaseNow('jogo');
    setFallen([]);
    setCounting(-1);
    const from = scr({ x: CRATE.x, y: CRATE.y - 50 });
    const coins = Math.min(order.total, 24);
    await Promise.all(Array.from({ length: coins }, (_, k) => fly({ src: COBRE, from, to: hudSpot('cobre'), w: 28, ms: 700, delay: k * 70, lift: 90 }).then(() => {
      sfx('cobre', k);
      // cada moeda sobe o número; a última leva o resto (pedido de mais de 24 cobre)
      setInFlight((x) => ({ ...x, copper: Math.max(0, x.copper - (k === coins - 1 ? x.copper : 1)) }));
    })));
    setCoinsOut(false);
    void finishOrder(r);
  }), [task, sfx, miss, write, scr, fly, hudSpot, finishOrder, setRunNow, setPhaseNow]);

  const countAnswer = useCallback((n: number): void => task(async () => {
    const r = runRef.current;
    if (!r || r.order.kind !== 'count' || phaseRef.current !== 'jogo') return;
    if (n === r.order.count) { sfx('certo'); setFallen([]); void finishOrder(r); return; }
    sfx('tomba');
    setFallen((l) => [...l, n]);
    miss('aponta');
    panTo(midX(r.order.plots));
    for (let k = 0; k < r.order.plots.length; k++) {
      const i = r.order.plots[k]!;
      sfx('conta', k);
      pop({ x: plotFoot(i).x, y: PLOTS[i]!.y + 4 }, String(k + 1), 2400, 'is-numero');
      await sleep(600);
    }
    queue.current = [];
  }), [task, sfx, finishOrder, miss, pop, panTo]);

  // ---------- a troca com o Comerciante ----------
  const quote = farm ? exchangeQuote(farm, date) : { gold: 0, copperLeft: 0, capLeft: 0 };
  const canTrade = !run && !orderOpen && quote.gold > 0;
  const [goldMin, setGoldMin] = useState(0);
  type Trade = { copper: number; gold: number; asked: boolean; fallen: number[]; counted: number; done: number; goldBefore: number; landed: number };
  const [trade, setTrade] = useState<Trade | null>(null);
  const tradeRef = useRef<Trade | null>(null);
  const setTradeNow = useCallback((next: Trade | null | ((t: Trade | null) => Trade | null)): void => {
    const v = typeof next === 'function' ? next(tradeRef.current) : next;
    tradeRef.current = v;
    setTrade(v);
  }, []);
  /** A troca acontece no meio da tela, como a conta: montes em fila, a pergunta em cima e as placas embaixo. */
  // cada monte tem 64 px de largura antes da escala; a escala diminui quando a fila não cabe (celular em pé)
  const tradeFit = useCallback((): { n: number; gap: number; sc: number } => {
    const t = tradeRef.current;
    const n = Math.max(1, t ? Math.min(Math.floor(t.copper / COPPER_PER_GOLD), 6) + (t.copper % COPPER_PER_GOLD > 0 ? 1 : 0) : 1);
    const room = (size.W - 24) / n;
    const sc = Math.max(0.55, Math.min(size.H < 500 ? 1.25 : 1.6, (room - 10) / 64));
    return { n, gap: Math.min(130, Math.max(64 * sc + 10, room * 0.9)), sc };
  }, [size.W, size.H]);
  const tradeSpot = useCallback((k: number): Pt => {
    const { n, gap } = tradeFit();
    return { x: size.W / 2 + (k - (n - 1) / 2) * gap, y: Math.round(size.H * 0.52) };
  }, [tradeFit, size.W, size.H]);

  const runTrade = useCallback(async (): Promise<void> => {
    const t0 = tradeRef.current;
    if (!t0) return;
    try {
      const got = await exchangeFarm(uid, date);
      for (let k = 0; k < got.gold; k++) {
        setTradeNow((t) => (t ? { ...t, done: k + 1 } : t));
        sfx('gold', k);
        await fly({ src: GOLD, from: tradeSpot(k), to: hudSpot('gold'), w: 40, ms: 760, delay: 0, lift: 120 });
        setTradeNow((t) => (t ? { ...t, landed: t.landed + 1 } : t));
      }
      await sleep(600);
    } catch (e) {
      console.error('Fazenda: troca', e);
      toast.error('A troca não foi feita. Tente de novo.');
    }
    // até o progresso chegar do banco, o número não volta para trás
    setGoldMin(t0.goldBefore + (tradeRef.current?.landed ?? 0));
    setTradeNow(null);
    setPhaseNow('jogo');
  }, [uid, date, sfx, fly, hudSpot, tradeSpot, setTradeNow, setPhaseNow]);

  const tapMerchant = useCallback((): void => task(async () => {
    if (phaseRef.current !== 'jogo') return;
    setMerchant((m) => ({ ...m, act: 'wave', n: m.n + 1 }));
    if (pendingFinish.current) { await saveFinish(); return; }
    const r = runRef.current;
    if (r) { speak(r.order.en, r.hint); return; }
    const f = farmRef.current;
    if (!f || orderOpen) return;
    const q = exchangeQuote(f, date);
    if (q.gold <= 0) return;
    const full = Math.floor(f.copper / COPPER_PER_GOLD);
    // a conta só é perguntada quando o teto do dia não corta a troca
    const asked = full === q.gold;
    setTradeNow({ copper: f.copper, gold: q.gold, asked, fallen: [], counted: -1, done: 0, goldBefore: Math.max(Number(progress.availableGold) || 0, goldMin), landed: 0 });
    panTo(GATE.x - 40);
    setPhaseNow('troca');
    if (!asked) { await sleep(900); await runTrade(); }
  }), [task, speak, orderOpen, date, progress.availableGold, goldMin, setTradeNow, setPhaseNow, runTrade, panTo, saveFinish]);

  const tradeAnswer = useCallback((n: number): void => task(async () => {
    const t = tradeRef.current;
    if (!t || phaseRef.current !== 'troca') return;
    if (n === t.gold) { sfx('certo'); setTradeNow({ ...t, asked: false }); await runTrade(); return; }
    sfx('tomba');
    setTradeNow({ ...t, fallen: [...t.fallen, n] });
    for (let k = 0; k < Math.ceil(t.copper / COPPER_PER_GOLD); k++) {
      setTradeNow((x) => (x ? { ...x, counted: k } : x));
      sfx('conta', k);
      await sleep(600);
    }
    queue.current = [];
  }), [task, sfx, setTradeNow, runTrade]);

  // ---------- sair: o herói volta pelo portão ----------
  const leave = useCallback(async (): Promise<void> => {
    if (phaseRef.current === 'sai') return;
    left.current = true;
    stopAudio();
    queue.current = [];
    setFan(null);
    setPhaseNow('sai');
    busy.current = true;
    panTo(GATE.x);
    const h = hero.current;
    if (h) await h.walk([...route(h.at(), DOOR), { x: DOOR.x, y: GATE_OUT.y }]);
    onExit();
  }, [onExit, setPhaseNow, panTo]);
  useEffect(() => {
    // em captura: a Vila e a Mina por trás da fazenda não recebem a tecla (Esc não fecha a Mina sem a cena de saída)
    const f = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (fan) setFan(null); else void leave();
    };
    window.addEventListener('keydown', f, true);
    return () => window.removeEventListener('keydown', f, true);
  }, [fan, leave]);
  useEffect(() => () => stopAudio(), []);

  // ---------- andar livre: tocar no chão, ou setas / WASD no computador ----------
  const [mark, setMark] = useState<{ at: Pt; n: number } | null>(null);
  const fanOpen = useRef(false);
  fanOpen.current = fan !== null;
  const tapGround = (e: React.MouseEvent): void => {
    if (phaseRef.current !== 'jogo' || fanOpen.current || busy.current) return;
    const t = e.target as HTMLElement;
    if (t !== e.currentTarget && !t.classList.contains('fz-fundo')) return;
    // a posição de verdade do mundo na tela (em pé a câmera ainda pode estar deslizando)
    const r = e.currentTarget.getBoundingClientRect(), k = r.width / WORLD_W;
    const p = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    if (p.y < 250) return; // céu e mata do fundo: nada a fazer lá
    setMark({ at: p, n: performance.now() });
    void walkTo(p);
  };
  useEffect(() => {
    // pela tecla física (e.code): Shift ou Caps Lock no meio não deixam tecla presa
    const DIR: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
      ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    };
    const held = new Set<string>();
    // em captura: com a fazenda aberta (pela Vila ou pela Mina) as teclas de andar são só dela
    const down = (e: KeyboardEvent): void => {
      if (!DIR[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      held.add(e.code);
    };
    const up = (e: KeyboardEvent): void => { held.delete(e.code); };
    const clear = (): void => held.clear();
    let raf = 0, last = performance.now(), moving = false, panAt = 0;
    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const h = hero.current;
      let vx = 0, vy = 0;
      held.forEach((k) => { const d = DIR[k]; if (d) { vx += d[0]; vy += d[1]; } });
      if (!h || (!vx && !vy)) {
        if (moving) { h?.stop(); moving = false; }
        return;
      }
      // uma ação da fila (ou o leque) tomou o boneco: o teclado espera sem mexer no quadro dele
      if (phaseRef.current !== 'jogo' || busy.current || fanOpen.current) { moving = false; return; }
      const len = Math.hypot(vx, vy), step = WALK_SPEED * dt;
      const p = slide(WALK, h.at(), (vx / len) * step, (vy / len) * step);
      h.stepTo(p);
      moving = true;
      if (now - panAt > 150) { panAt = now; panTo(p.x, 150); }
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', clear);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', clear);
    };
  }, [panTo]);
  // aberta pela Vila ou pela Mina: atualização do app não recarrega no meio da conta ou da troca
  useEffect(() => {
    setAppBusy('farm', true);
    return () => setAppBusy('farm', false);
  }, []);

  // ---------- em pé: arrastar o dedo anda a câmera (o toque que arrastou não vira clique) ----------
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null);
  const draggedAt = useRef(0);
  const [dragging, setDragging] = useState(false);
  const onDown = (e: React.PointerEvent): void => {
    if (cam.kind !== 'alta' || phase !== 'jogo' || fan) return;
    drag.current = { x: e.clientX, pan: (cam.W / 2 - cam.tx) / cam.s, moved: false };
  };
  const onMove = (e: React.PointerEvent): void => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 10) return;
    if (!d.moved) { d.moved = true; setDragging(true); }
    setPanX(panClamp(cam.W, cam.H, d.pan - dx / cam.s));
  };
  const onUp = (): void => {
    if (drag.current?.moved) draggedAt.current = performance.now();
    drag.current = null;
    setDragging(false);
  };
  const onClickCapture = (e: React.MouseEvent): void => {
    if (performance.now() - draggedAt.current < 350) { e.stopPropagation(); e.preventDefault(); }
  };

  // ---------- desenho ----------
  const W = cam.W, H = cam.H;
  const shownBasket = (c: CropId): number => Math.max(0, (Number(farm?.basket[c]) || 0) - (inFlight.basket[c] ?? 0) - (run?.put[c] ?? 0));
  const copperShown = Math.max(0, (farm?.copper ?? 0) - inFlight.copper);
  const goldShown = trade ? trade.goldBefore + trade.landed : Math.max(Number(progress.availableGold) || 0, goldMin);
  const order = run?.order ?? null;
  const merchantTop = scr({ x: GATE.x, y: GATE.y - 104 });
  // a fala fica solta perto do Comerciante sem cobrir canteiro: embaixo dele (na trilha) quando cabe; senão ao lado, na altura da cabeça
  const feet = scr({ x: GATE.x, y: GATE.y + 12 });
  // no pedido de contar as placas ficam embaixo dele: a fala vai para o lado
  const below = H - feet.y >= 84 && order?.kind !== 'count';
  // ao lado só quando sobra lugar à esquerda dele; senão (celular em pé) a fala vai para o alto, embaixo do HUD
  // as placas de contar: embaixo do Comerciante; se não cabem (tela baixa), à esquerda dele, na grama (e a fala sobe)
  const countTop = scr({ x: GATE.x, y: GATE.y + 10 }).y;
  const countLeft = order?.kind === 'count' && countTop + 98 > H;
  const side = !below && !countLeft && feet.x - 36 * view.s >= 200;
  const hudBottom = cam.kind === 'alta' ? 104 : 64;
  const sayStyle: React.CSSProperties = below
    ? { left: Math.min(Math.max(feet.x, 160), W - 160), top: feet.y, transform: 'translate(-50%, 0)' }
    : !side
      ? { left: W / 2, top: hudBottom, transform: 'translate(-50%, 0)' }
      : { right: W - (feet.x - 36 * view.s), top: scr({ x: GATE.x, y: GATE.y - 62 }).y, transform: 'translate(0, -50%)', textAlign: 'right', maxWidth: Math.max(180, feet.x - 36 * view.s - 12) };

  const words = order && phase === 'jogo' && !coinsOut ? (
    <div className={`fz-fala${below ? ' is-baixo' : side ? ' is-lado' : ' is-topo'}`} style={sayStyle} data-testid="fz-pedido" data-kind={order.kind} data-lines={order.kind === 'sell' ? order.lines.map((l) => `${l.crop}:${l.qty}`).join(',') : order.kind === 'plant' ? order.crops.join(',') : order.crop} data-total={order.kind === 'sell' ? order.total : order.kind === 'count' ? order.count : undefined}>
      <span className="fz-fala-txt">{order.en}</span>
      {run?.hint && (
        <span className="fz-dica" aria-hidden>
          {order.kind === 'sell' && order.lines.map((l) => (
            <b key={l.crop}>{Array.from({ length: l.qty }, (_, k) => <img key={k} src={fruto(l.crop)} alt="" draggable={false} />)}</b>
          ))}
          {order.kind === 'plant' && order.crops.map((c) => <b key={c}><img src={pacote(c)} alt="" draggable={false} /></b>)}
          {(order.kind === 'show' || order.kind === 'count') && <b><img src={fruto(order.crop)} alt="" draggable={false} />{order.kind === 'count' ? <i>?</i> : null}</b>}
        </span>
      )}
    </div>
  ) : null;

  // o leque: pacotes de semente, frutos do cesto (venda ou entrega)
  const fanEl = (() => {
    if (!fan || !farm) return null;
    const plantMode = run?.order.kind === 'plant';
    if (fan.kind === 'seed') {
      const p = PLOTS[fan.plot]!;
      const at = scr({ x: p.x + p.w / 2, y: p.y });
      const items = CROP_IDS;
      const gap = Math.min(86, (W - 24) / items.length);
      const x0 = Math.min(Math.max(at.x - ((items.length - 1) * gap) / 2, 12 + gap / 2), W - 12 - gap / 2 - (items.length - 1) * gap);
      const y = Math.max(at.y - 20, 150);
      return items.map((c, k) => {
        const have = Number(farm.seeds[c]) || 0;
        const ok = canPlant(farm, c);
        return (
          <button key={c} type="button" className={`fz-pacote${ok ? '' : ' is-sem'}`} style={{ left: x0 + k * gap, top: y, animationDelay: `${k * 0.06}s` }}
            onClick={() => { if (ok) pickSeed(fan.plot, c); else sfx('volta'); }} aria-label={`Plantar ${CROPS[c].pt}`} data-testid={`fz-pacote-${c}`}>
            <img src={pacote(c)} alt="" draggable={false} />
            {have > 0 ? <b className="fz-qtd">{have}</b> : <b className="fz-preco"><img src={COBRE} alt="" draggable={false} />{CROPS[c].seedCost}</b>}
            {!plantMode && <span className="fz-rotulo">{CROPS[c].en}</span>}
          </button>
        );
      });
    }
    const items = CROP_IDS.filter((c) => shownBasket(c) > 0);
    const at = scr({ x: BASKET.x - 60, y: BASKET.y - 70 });
    const gap = Math.min(86, (W - 24) / Math.max(1, items.length));
    const x0 = Math.min(Math.max(at.x - ((items.length - 1) * gap) / 2, 12 + gap / 2), W - 12 - gap / 2 - (items.length - 1) * gap);
    return items.map((c, k) => (
      <button key={c} type="button" className="fz-pacote is-fruto" style={{ left: x0 + k * gap, top: Math.max(at.y, 150), animationDelay: `${k * 0.06}s` }}
        onClick={() => putFruit(c)} aria-label={`${fan.kind === 'sell' ? 'Vender' : 'Pôr no caixote'}: ${CROPS[c].pt}`} data-testid={`fz-fruto-${c}`}>
        <img src={fruto(c)} alt="" draggable={false} />
        <b className="fz-qtd">{shownBasket(c)}</b>
        {fan.kind === 'sell' && <b className="fz-preco"><img src={COBRE} alt="" draggable={false} />{CROPS[c].sell}</b>}
      </button>
    ));
  })();

  // a conta: uma pilha de cobre por fruto, e as placas fincadas na grama
  const contaEl = (() => {
    if (phase !== 'conta' || !order || order.kind !== 'sell') return null;
    const items = order.lines.flatMap((l) => Array.from({ length: l.qty }, () => l.crop));
    const tall = cam.kind === 'alta';
    // cabe a fileira inteira com o "= ?" no fim (cerca de 90 px) e o espaço entre as pilhas
    const unit = Math.max(22, Math.min(60, (W * (tall ? 0.94 : 0.7) - 90) / (items.length * 1.12)));
    let run2 = 0;
    const sums = items.map((c) => (run2 += CROPS[c].order));
    return (
      <div className={`fz-conta${tall ? ' is-alta' : ''}`} data-testid="fz-conta">
        <div className="fz-pilhas" style={{ ['--u' as string]: `${unit}px` }}>
          {items.map((c, k) => (
            <div key={k} className={`fz-pilha${counting >= k ? ' is-contada' : ''}${coinsOut ? ' is-vazia' : ''}`} style={{ animationDelay: `${k * 0.12}s` }}>
              {counting >= k && <b className="fz-soma">{sums[k]}</b>}
              {Array.from({ length: CROPS[c].order }, (_, m) => <img key={m} className="m" src={COBRE} alt="" draggable={false} />)}
              <img className="f" src={fruto(c)} alt="" draggable={false} />
            </div>
          ))}
          <b className="fz-igual">= <span>?</span></b>
        </div>
        <div className="fz-placas">
          {order.options.map((n) => (
            <button key={n} type="button" className={`fz-placa${fallen.includes(n) ? ' is-caida' : ''}`} disabled={fallen.includes(n)} onClick={() => answer(n)} data-testid={`fz-placa-${n}`} aria-label={String(n)}>
              <img src={`${ASSET}placa.png`} alt="" draggable={false} /><b>{n}</b>
            </button>
          ))}
        </div>
      </div>
    );
  })();

  const countAt: React.CSSProperties = !countLeft
    ? { left: Math.min(Math.max(merchantTop.x, 150), W - 150), top: countTop }
    : { left: Math.max(150, feet.x - 36 * view.s - 140), top: H - 100 };
  const countEl = order && order.kind === 'count' && phase === 'jogo' ? (
    <div className="fz-placas is-contar" style={countAt}>
      {order.options.map((n) => (
        <button key={n} type="button" className={`fz-placa${fallen.includes(n) ? ' is-caida' : ''}`} disabled={fallen.includes(n)} onClick={() => countAnswer(n)} data-testid={`fz-placa-${n}`} aria-label={String(n)}>
          <img src={`${ASSET}placa.png`} alt="" draggable={false} /><b>{n}</b>
        </button>
      ))}
    </div>
  ) : null;

  const tradeEl = (() => {
    if (!trade) return null;
    const piles = Math.floor(trade.copper / COPPER_PER_GOLD);
    const loose = trade.copper % COPPER_PER_GOLD;
    const shownPiles = Math.min(piles, 6);
    const { sc } = tradeFit();
    // três placas diferentes: a certa, uma a mais e o erro de quem conta as moedas soltas (ou outra vizinha)
    const opts = seededShuffle([...new Set([trade.gold, trade.gold + 1, loose, trade.gold + 2, trade.gold - 1].filter((n) => n > 0))].slice(0, 3), createRng(seedFromString(`${date}:${trade.copper}`)));
    return (
      <div className="fz-troca" data-testid="fz-troca">
        {Array.from({ length: shownPiles }, (_, k) => {
          const at = tradeSpot(k);
          const gold = k < trade.done;
          const locked = k >= trade.gold;
          return (
            <div key={k} className={`fz-monte${gold ? ' is-gold' : ''}`} style={{ left: at.x, top: at.y, scale: String(sc) }}>
              {trade.counted >= k && <b className="fz-soma">{(k + 1) * COPPER_PER_GOLD}</b>}
              {!gold && Array.from({ length: COPPER_PER_GOLD }, (_, m) => <img key={m} src={COBRE} alt="" draggable={false} style={{ left: (m % 5) * 10 - 32, top: -Math.floor(m / 5) * 9 - (m % 2) * 2 - 6 }} />)}
              {locked && <img className="fz-cadeado" src={CADEADO} alt="" draggable={false} />}
            </div>
          );
        })}
        {loose > 0 && (
          <div className="fz-monte is-solto" style={{ left: tradeSpot(shownPiles).x, top: tradeSpot(0).y, scale: String(sc) }}>
            {Array.from({ length: loose }, (_, m) => <img key={m} src={COBRE} alt="" draggable={false} style={{ left: (m % 4) * 12 - 30, top: -Math.floor(m / 4) * 9 - 6 }} />)}
          </div>
        )}
        {trade.asked && (
          <>
            <b className="fz-troca-conta" style={{ left: W / 2, top: Math.max(64, tradeSpot(0).y - 160) }}>
              {trade.copper} <img src={COBRE} alt="" draggable={false} /> = <span>?</span> <img src={GOLD} alt="" draggable={false} />
            </b>
            <div className="fz-placas is-troca" style={{ left: W / 2, top: Math.min(H - 104, tradeSpot(0).y + 60) }}>
              {opts.map((n) => (
                <button key={n} type="button" className={`fz-placa${trade.fallen.includes(n) ? ' is-caida' : ''}`} disabled={trade.fallen.includes(n)} onClick={() => tradeAnswer(n)} data-testid={`fz-troca-${n}`} aria-label={String(n)}>
                  <img src={`${ASSET}placa.png`} alt="" draggable={false} /><b>{n}</b>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  })();

  const plotsEl = PLOTS.map((p, i) => {
    if (!farm) return null;
    const open = i < farm.plots.length;
    const foot = plotFoot(i);
    const isShake = shake?.plot === i;
    if (!open) {
      const next = i === farm.plots.length;
      const cost = plotCost(i);
      return (
        <React.Fragment key={i}>
          {/* terra ainda não aberta: um pedaço de mato que cobre o canteiro inteiro */}
          <img className="fz-peca is-mato" src={matoSrc(i)} alt="" draggable={false} style={{ left: p.x + p.w / 2, top: p.y + p.h + 3, width: p.w + 8, zIndex: Math.round(p.y + p.h * 0.5) }} />
          {next && (
            <div key={isShake ? shake?.n : 'p'} className={`fz-placa-custo${isShake ? ' is-treme' : ''}`} style={{ left: foot.x, top: p.y + p.h * 0.7, zIndex: Math.round(foot.y) + 1 }}>
              <img src={`${ASSET}placa.png`} alt="" draggable={false} />
              <span>
                {cost.madeira > 0 && <em className={(materials.madeira ?? 0) < cost.madeira ? 'is-falta' : ''}><img src={MATERIAL_ICONS.madeira} alt="" draggable={false} />{cost.madeira}</em>}
                {cost.pedra > 0 && <em className={(materials.pedra ?? 0) < cost.pedra ? 'is-falta' : ''}><img src={MATERIAL_ICONS.pedra} alt="" draggable={false} />{cost.pedra}</em>}
              </span>
            </div>
          )}
          {next && <button type="button" className="fz-toque" style={{ left: p.x - 8, top: p.y - 8, width: p.w + 16, height: p.h + 16 }} onClick={() => tapPlot(i)} aria-label="Abrir este canteiro" data-testid={`fz-canteiro-${i}`} />}
        </React.Fragment>
      );
    }
    const plot = farm.plots[i];
    const v = plot ? plotView(plot, now) : null;
    const isTell = tell?.plot === i;
    const target = fan?.kind === 'seed' && fan.plot === i;
    const w = plot && v ? (PLANT_W[`${plot.crop}-${v.stage}`] ?? 50) * PLOT_K : 0;
    const gone2 = gone?.plot === i ? gone : null;
    return (
      <React.Fragment key={i}>
        {v?.blocked === 'thirst' && <i className="fz-solo is-seca" style={{ left: p.x + 4, top: p.y + 4, width: p.w - 8, height: p.h - 8 }} />}
        {splash === i && <i className="fz-solo is-molhada" style={{ left: p.x + 4, top: p.y + 4, width: p.w - 8, height: p.h - 8 }} />}
        {target && <i className="fz-solo is-alvo" style={{ left: p.x + 4, top: p.y + 4, width: p.w - 8, height: p.h - 8 }} />}
        {plot && v && (
          <img key={`${plot.plantedAt}-${v.stage}`} className={`fz-planta${v.ripe ? ' is-pronta' : ''}${isShake ? ' is-treme' : ''}${isTell && v.ripe === false ? ' is-cutuca' : ''}`}
            src={plantSrc(plot.crop, v.stage)} alt="" draggable={false} style={{ left: foot.x, top: foot.y, width: w, zIndex: Math.round(foot.y) }} />
        )}
        {plot && v && !v.ripe && !v.blocked && v.stage > 0 && (
          <i className="fz-tempo" style={{ left: foot.x - 17, top: p.y + p.h - 7, zIndex: Math.round(foot.y) + 1 }}><i style={{ width: `${Math.round(v.progress * 100)}%` }} /></i>
        )}
        {plot && v && !v.ripe && !v.blocked && v.stage === 0 && (
          <i className="fz-tempo" style={{ left: foot.x - 17, top: p.y + p.h - 7, zIndex: Math.round(foot.y) + 1 }}><i style={{ width: `${Math.max(4, Math.round(v.progress * 100))}%` }} /></i>
        )}
        {v?.blocked === 'thirst' && <img className="fz-gota" src={`${ASSET}gota.svg`} alt="" draggable={false} style={{ left: foot.x - 9, top: p.y + 2, zIndex: Math.round(foot.y) + 2 }} />}
        {/* erva daninha: tufo pequeno ao pé da planta, sem cobrir a planta */}
        {v?.blocked === 'weed' && <img className="fz-peca is-bicho" src={ervaSrc(i)} alt="" draggable={false} style={{ left: foot.x - 26 * PEST_K, top: foot.y + 10 * PEST_K, width: 64 * PEST_K, zIndex: Math.round(foot.y) + 2 }} />}
        {v?.blocked === 'bug' && <img className="fz-peca is-bicho" src={LAGARTA} alt="" draggable={false} style={{ left: foot.x + 22 * PEST_K, top: foot.y - 8 * PEST_K, width: 38 * PEST_K, zIndex: Math.round(foot.y) + 2 }} />}
        {v?.crow && <img className="fz-peca is-corvo" src={`${ASSET}corvo.png`} alt="" draggable={false} style={{ left: foot.x + 4 * PEST_K, top: foot.y - 16 * PEST_K, width: 56 * PEST_K, zIndex: Math.round(foot.y) + 2 }} />}
        {splash === i && <img className="fz-peca is-respingo" src={`${ASSET}respingo.png`} alt="" draggable={false} style={{ left: foot.x + 4 * PEST_K, top: foot.y + 2, width: 40 * PEST_K, zIndex: Math.round(foot.y) + 2 }} />}
        {gone2 && <img key={gone2.n} className="fz-peca is-sai" src={gone2.src} alt="" draggable={false} style={gone2.big ? { left: p.x + p.w / 2, top: p.y + p.h + 3, width: p.w + 8, zIndex: Math.round(foot.y) + 3 } // a lagarta sai de onde estava, do tamanho que tinha
          : gone2.src === LAGARTA ? { left: foot.x + 22 * PEST_K, top: foot.y - 8 * PEST_K, width: 38 * PEST_K, zIndex: Math.round(foot.y) + 3 }
          : { left: foot.x - 26 * PEST_K, top: foot.y + 10 * PEST_K, width: 64 * PEST_K, zIndex: Math.round(foot.y) + 3 }} />}
        {isTell && plot && v && !v.ripe && !v.blocked && (
          <span key={tell?.n} className="fz-relogio" style={{ left: foot.x, top: p.y - 2, zIndex: 900 }}>
            <img src={RELOGIO} alt="" draggable={false} />{v.readyAt ? leftText(v.readyAt - now) : ''}
          </span>
        )}
        <button type="button" className="fz-toque" style={{ left: p.x - 8, top: p.y - 8, width: p.w + 16, height: p.h + 16 }} onClick={() => tapPlot(i)}
          aria-label={!plot ? 'Plantar aqui' : v?.ripe ? 'Colher' : v?.blocked === 'thirst' ? 'Regar' : v?.blocked ? 'Tirar o bicho' : 'Ver quanto falta'} data-testid={`fz-canteiro-${i}`} />
      </React.Fragment>
    );
  });

  // o caixote com os frutos do pedido dentro (as abóboras atrás, o resto na frente; a frente do caixote cobre o pé)
  const inCrate = order?.kind === 'sell' ? order.lines.flatMap((l) => Array.from({ length: run?.put[l.crop] ?? 0 }, () => l.crop)) : [];
  const crateH = CRATE_W * 267 / 304;
  const crateEl = (
    <>
      <img className={`fz-peca${order?.kind === 'sell' && phase === 'jogo' ? ' is-chama' : ''}`} src={`${ASSET}caixote.png`} alt="" draggable={false} style={{ left: CRATE.x, top: CRATE.y, width: CRATE_W, zIndex: Math.round(CRATE.y) }} />
      {!coinsOut && inCrate.map((c, k) => (
        <img key={k} className="fz-peca" src={fruto(c)} alt="" draggable={false}
          style={{ left: CRATE.x + ((k % 3) - 1) * CRATE_W * 0.27, top: CRATE.y - crateH * (k < 3 ? 0.66 : 0.47), width: CRATE_W * 0.3, zIndex: Math.round(CRATE.y) + 1 }} />
      ))}
      <img className="fz-peca is-frente" src={`${ASSET}caixote.png`} alt="" draggable={false} style={{ left: CRATE.x, top: CRATE.y, width: CRATE_W, zIndex: Math.round(CRATE.y) + 2 }} />
      <img className={`fz-peca${shake?.plot === -1 ? ' is-treme' : ''}`} key={shake?.plot === -1 ? shake.n : 'c'} src={`${ASSET}${CROP_IDS.some((c) => shownBasket(c) > 0) ? 'cesto-cheio' : 'cesto'}.png`} alt="" draggable={false}
        style={{ left: BASKET.x, top: BASKET.y, width: 50, zIndex: Math.round(BASKET.y) }} />
      <button type="button" className="fz-toque is-caixote" style={{ left: CRATE.x - 46, top: CRATE.y - 70, width: BASKET.x - CRATE.x + 76, height: 80 }}
        onClick={() => tapCrate()} aria-label={order?.kind === 'sell' ? 'Entregar o pedido no caixote' : 'Vender no caixote'} data-testid="fz-caixote" />
    </>
  );

  const flyEls = flies.map((f) => (
    <i key={f.id} className={`fz-voo${f.back ? ' is-volta' : ''}`} style={{ left: f.from.x, top: f.from.y, ['--dx' as string]: `${f.to.x - f.from.x}px`, ['--dy' as string]: `${f.to.y - f.from.y}px`, ['--lift' as string]: `${f.lift}px`, animationDuration: `${f.ms}ms`, animationDelay: `${f.delay}ms` }}>
      <img src={f.src} alt="" draggable={false} style={{ width: f.w, animationDuration: `${f.ms}ms`, animationDelay: `${f.delay}ms` }} />
    </i>
  ));
  const popEls = pops.map((p) => {
    const at = scr(p.at);
    return <b key={p.id} className={`fz-pop ${p.cls ?? ''}`} style={{ left: at.x, top: at.y, animationDuration: `${p.ms}ms` }}>{p.text}</b>;
  });

  const trading = phase === 'troca';
  const coinOver = canTrade && phase === 'jogo';
  return createPortal(
    <div className={`fz is-${cam.kind} is-${phase}${dragging ? ' is-arrasta' : ''}`} data-testid="fazenda" data-phase={phase}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture}>
      <div className="fz-mundo" onClick={tapGround} style={{ transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`, transitionDuration: phase === 'jogo' && cam.kind === 'alta' ? `${Math.round(panMs)}ms` : undefined, transitionTimingFunction: phase === 'jogo' && cam.kind === 'alta' && panMs > 600 ? 'ease-in-out' : undefined }}>
        <img className="fz-fundo" src={`${ASSET}campos.webp`} alt="" draggable={false} />
        {mark && <i key={mark.n} className="fz-marca" style={{ left: mark.at.x, top: mark.at.y }} />}
        {plotsEl}
        {crateEl}
        <FarmMerchant at={merchant.at} act={merchant.act} n={merchant.n} ms={merchant.ms} onClick={tapMerchant} label={run ? 'Ouvir o pedido de novo' : canTrade ? 'Trocar cobre por gold' : 'Comerciante'} />
        <FarmHero ref={hero} character={village.character} gear={village.gear} start={{ x: DOOR.x, y: GATE_OUT.y }} />
      </div>
      {trading && <i className="fz-tarde" />}
      {fan && <i className="fz-veu" onClick={() => setFan(null)} />}
      {words}
      {coinOver && (
        <button type="button" className="fz-moeda-chama" style={{ left: merchantTop.x, top: merchantTop.y }} onClick={tapMerchant} aria-label="Trocar cobre por gold" data-testid="fz-trocar">
          <img src={GOLD} alt="" draggable={false} />
        </button>
      )}
      {fanEl}
      {contaEl}
      {countEl}
      {tradeEl}
      {paid && paid.n > 0 && (
        <div className="fz-pago" style={{ left: merchantTop.x, top: merchantTop.y }}>
          {Array.from({ length: paid.n }, (_, k) => <img key={k} src={paid.material} alt="" draggable={false} style={{ animationDelay: `${k * 0.15}s` }} />)}
        </div>
      )}
      <div className="fz-hud" ref={hudRef}>
        <span className="fz-hud-cobre" data-hud="cobre"><img src={COBRE} alt="" draggable={false} />{copperShown}</span>
        <span className="fz-hud-gold" data-hud="gold"><img src={GOLD} alt="" draggable={false} />{goldShown}</span>
        {CROP_IDS.filter((c) => shownBasket(c) > 0 || (inFlight.basket[c] ?? 0) > 0).map((c) => (
          <span key={c} data-hud={c}><img src={fruto(c)} alt="" draggable={false} />{shownBasket(c)}</span>
        ))}
        <span className="fz-hud-oco" data-hud="cesto" />
      </div>
      {flyEls}
      {popEls}
      <button type="button" className="sl-sair" onClick={() => void leave()} aria-label="Voltar para a Vila" data-testid="fz-sair" />
      {phase === 'sai' && <i className="fz-fecha" />}
    </div>,
    document.body,
  );
};

export default FarmScene;
