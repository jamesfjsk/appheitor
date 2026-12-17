// ========================================
// Mina: hub de jogos da criança. Contratos de inglês e o circuito de Redstone
// do dia. Obras ficam no lote da Vila, não aqui. Carrega o plano do dia e
// assina englishBase.
// ========================================

import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { farmEnabled } from '../../../../config/fazenda';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../../contexts/AuthContext';
import { useSound } from '../../../../contexts/SoundContext';
import { addDays, getTodayBrazil } from '../../../../utils/clock';
import type { BaseDoc, BuildingId, Contract, DailyPlan } from '../../../../types/english';
import { CONTRACT_ICONS, CONTRACT_TYPES, MATERIAL_ICONS, PLAN_SIZE } from '../../../../config/englishBase';
import { useBenchFree } from '../../../../hooks/useTestBench';
import {
  ensureDailyPlan,
  redoContract,
  subscribeBase,
  subscribePlan,
} from '../../../../services/englishBaseService';
import { createMineSfx } from '../mine/sfx';
import ContractBoard, { type GameCard } from './ContractBoard';
import { RUNS_PER_DAY, runsToday } from '../../../../services/village/tunnel';
import { ESTRELA, GOLD } from '../../../../config/arte';
import ContractShell from './ContractShell';
import MerchantDelivery from './MerchantDelivery';
import RecadoBoard from './RecadoBoard';
import { useData } from '../../../../contexts/DataContext';
import { useVillage } from '../../../../contexts/VillageContext';
import { claimKey, hasClaim } from '../../../../services/village/claims';
import { pickaxeInfo } from '../../../../config/village';
import { noteScene } from '../../../../config/recados';
import { setAppBusy } from '../../../../services/appUpdate';

const NotePost = lazy(() => import('../post/NotePost'));
const DilemaScene = lazy(() => import('../dilema/DilemaScene'));
const CartBench = lazy(() => import('./CartBench'));
const TunnelGame = lazy(() => import('../tunnel/TunnelGame'));
const FarmScene = lazy(() => import('../../fazenda/FarmScene'));

interface Props {
  onClose: () => void;
  /** Material ganho na Mina se gasta no lote da Vila (Construir / Melhorar). */
  onOpenLot?: (id: BuildingId) => void;
}

type View = 'loading' | 'board' | 'contract' | 'redstone' | 'tunnel' | 'merchant-v2' | 'note-v2' | 'post' | 'dilema' | 'farm';

const BANNER = '/assets/english/ui/banner.webp';
const TOTAL_CONTRACTS = PLAN_SIZE;

const copyContract = (c: Contract): Contract => JSON.parse(JSON.stringify(c)) as Contract;

/** Quadro só abre com o plano pronto; geração a meio fica na tela de espera. */
const planReady = (p: DailyPlan | null): boolean => p !== null && p.status === 'ready';

const EnglishBase: React.FC<Props> = ({ onClose, onOpenLot }) => {
  const { childUid } = useAuth();
  const { isSoundEnabled, playClick } = useSound();
  const { progress: userProgress } = useData();
  const { village, modules } = useVillage();
  const cartOn = modules.logic === true; // Vagoneta só com o módulo ligado no painel (18/09)
  const tunnelOn = modules.tunnel === true;
  /** Fazenda ligada no painel: o pedido do Comerciante é na fazenda (16/12/2026). */
  const farmOn = farmEnabled(modules.farm);
  const free = useBenchFree(); // conta de teste: Túnel sem limite de descidas, como no jogo
  const merchantV2 =
    modules.contractsV2 === true ||
    new URLSearchParams(window.location.search).get('contractsV2') === '1';
  const [today] = useState(() => getTodayBrazil());
  const [base, setBase] = useState<BaseDoc | null>(null);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [progress, setProgress] = useState({ ready: 0, total: TOTAL_CONTRACTS });
  const [genError, setGenError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [view, setView] = useState<View>('loading');
  const [active, setActive] = useState<Contract | null>(null);
  /** Jogo que pediu o Recado: ao terminar, volta para ele. */
  const [backTo, setBackTo] = useState<'redstone' | 'tunnel' | null>(null);

  const soundRef = useRef(isSoundEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [sfx] = useState(() => createMineSfx(() => audioCtxRef.current, () => soundRef.current));
  useEffect(() => {
    soundRef.current = isSoundEnabled;
  }, [isSoundEnabled]);

  const unlockAudio = () => {
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctor();
      if (audioCtxRef.current.state === 'suspended') void audioCtxRef.current.resume();
    } catch {
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    if (!childUid) return;
    const onErr = (e: Error) => {
      console.error('EnglishBase: erro na assinatura', e);
      setLoadError('Não deu para abrir a Mina. Tente de novo.');
    };
    const unsubBase = subscribeBase(childUid, setBase, onErr);
    const unsubPlan = subscribePlan(childUid, today, setPlan, onErr);
    return () => {
      unsubBase();
      unsubPlan();
    };
  }, [childUid, today]);

  useEffect(() => {
    if (!childUid) return;
    let cancelled = false;
    setGenError(null);
    void (async () => {
      try {
        await ensureDailyPlan(childUid, today, {
          onProgress: (ready, total) => {
            if (!cancelled) setProgress({ ready, total });
          },
        });
      } catch (e) {
        console.error('EnglishBase: erro ao gerar o plano de hoje', e);
        if (!cancelled) setGenError('Os vizinhos não conseguiram escrever os contratos de hoje.');
        return;
      }
      try {
        await ensureDailyPlan(childUid, addDays(today, 1));
      } catch (e) {
        console.warn('EnglishBase: plano de amanhã não gerado', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [childUid, today, retry]);

  const ready = planReady(plan);
  useEffect(() => {
    if (view === 'loading' && base && ready) setView('board');
  }, [view, base, ready]);

  useEffect(() => {
    const open = view === 'contract' || view === 'merchant-v2' || view === 'note-v2' || view === 'post' || view === 'dilema' || view === 'redstone' || view === 'tunnel' || view === 'farm';
    setAppBusy('mine', open);
    return () => setAppBusy('mine', false);
  }, [view]);

  /** Recado com cena abre no posto do Olheiro; sem cena, no quadro antigo. */
  const viewOf = (c: Contract): View => {
    if (c.type === 'note' && noteScene(c.content.scene)) return 'post';
    if (c.type === 'dilema') return 'dilema';
    if (c.type === 'merchant' && farmOn) return 'farm';
    return merchantV2 && c.type === 'merchant' ? 'merchant-v2' : merchantV2 && c.type === 'note' ? 'note-v2' : 'contract';
  };

  const openContract = (id: string) => {
    const c = plan?.contracts[id];
    if (!c || c.status !== 'open') return;
    playClick();
    setActive(copyContract(c));
    setView(viewOf(c));
  };

  const redo = async (id: string) => {
    if (!childUid) return;
    try {
      await redoContract(childUid, today, id);
      toast.success('O Comerciante espera de novo.');
    } catch (e) {
      console.error('EnglishBase: erro ao refazer contrato', e);
      toast.error('Não deu para reabrir o contrato.');
    }
  };

  const backToBoard = () => {
    setActive(null);
    if (backTo) {
      setBackTo(null);
      setView(backTo);
      return;
    }
    setView('board');
  };

  /**
   * Os jogos da Mina como cartões do quadro (pai, 11/12/2026): sem abas no alto.
   * Túnel e Vagoneta abrem sem o Recado (pai, 14/12/2026): o Recado continua pedido pelo cadeado da Mina no Baú do Dia.
   */
  const mineGames = (_p: DailyPlan): GameCard[] => {
    const open = (id: 'tunnel' | 'redstone') => () => { playClick(); setView(id); };
    const runs = runsToday(village.stats, today);
    return [
      ...(tunnelOn ? [{ id: 'tunnel', label: 'Túnel', title: 'Desça e vença o chefe', art: '/assets/village/tunnel/mole-boss.png', loot: [MATERIAL_ICONS.pedra, GOLD, ESTRELA], done: runs > 0, canPlay: free || runs < RUNS_PER_DAY, locked: false, onOpen: open('tunnel') }] : []),
      ...(cartOn ? [{ id: 'redstone', label: 'Vagoneta', title: 'Monte o circuito', art: '/assets/english/ui/cart/wagon.png', loot: [MATERIAL_ICONS.redstone, ESTRELA], done: hasClaim(village, claimKey('redstone', today)), canPlay: true, locked: false, onOpen: open('redstone') }] : []),
    ];
  };

  const openRecado = (from: 'redstone' | 'tunnel') => {
    playClick();
    const id = plan?.order.find((cid) => plan.contracts[cid]?.type === 'note' && plan.contracts[cid]?.status === 'open');
    if (!id || !plan) {
      setView('board');
      return;
    }
    setBackTo(from);
    const note = plan.contracts[id] as Contract;
    setActive(copyContract(note));
    setView(viewOf(note));
  };

  const spendOnLot = (id: BuildingId) => {
    playClick();
    if (onOpenLot) onOpenLot(id);
    else onClose();
  };

  const arrived = plan ? Object.keys(plan.contracts).length : 0;
  const shown = Math.min(progress.total || TOTAL_CONTRACTS, Math.max(progress.ready, arrived));
  const total = progress.total || TOTAL_CONTRACTS;
  const pick = pickaxeInfo(village.gear.pickaxe);
  const subtitle =
    view === 'loading'
      ? 'Preparando os jogos...'
      : view === 'board'
        ? `Jogos de hoje · ${pick.label}`
        : active?.title ?? '';
  const errorMsg = loadError ?? genError;

  if (childUid && view === 'merchant-v2' && merchantV2 && base && active && active.type === 'merchant') {
    return (
      <div onPointerDownCapture={unlockAudio}>
        <MerchantDelivery
          uid={childUid}
          date={today}
          contract={active}
          level={plan?.level ?? 1}
          base={base}
          sfx={sfx}
          onDone={backToBoard}
          onQuit={backToBoard}
          onBuildNow={spendOnLot}
        />
      </div>
    );
  }

  if (childUid && view === 'farm' && farmOn) {
    return (
      <div onPointerDownCapture={unlockAudio}>
        <Suspense fallback={<div className="fz" />}>
          <FarmScene uid={childUid} date={today} onExit={backToBoard} />
        </Suspense>
      </div>
    );
  }

  if (childUid && view === 'post' && base && active && active.type === 'note') {
    return (
      <div onPointerDownCapture={unlockAudio}>
        <Suspense fallback={<div className="sl-cena" />}>
          <NotePost uid={childUid} date={today} contract={active} level={plan?.level ?? 1} base={base} onDone={backToBoard} onQuit={backToBoard} />
        </Suspense>
      </div>
    );
  }

  if (childUid && view === 'dilema' && active && active.type === 'dilema') {
    return (
      <Suspense fallback={<div className="ac" />}>
        <DilemaScene uid={childUid} date={today} contract={active} onDone={backToBoard} onQuit={backToBoard} />
      </Suspense>
    );
  }

  if (childUid && view === 'note-v2' && merchantV2 && base && active && active.type === 'note') {
    return (
      <div onPointerDownCapture={unlockAudio}>
        <RecadoBoard
          uid={childUid}
          date={today}
          contract={active}
          level={plan?.level ?? 1}
          base={base}
          sfx={sfx}
          onDone={backToBoard}
          onQuit={backToBoard}
          onBuildNow={spendOnLot}
        />
      </div>
    );
  }

  if (childUid && view === 'redstone' && cartOn) {
    return (
      <Suspense fallback={<div className="rs-play" data-testid="redstone-play"><p className="rs-banner rs-play-note">Abrindo a bancada...</p></div>}>
        <CartBench
          uid={childUid}
          date={today}
          minerLevel={userProgress.level || 1}
          redstoneDone={Number(village.stats.redstoneDone) || 0}
          redstonePerfect={Number(village.stats.redstonePerfect) || 0}
          noteDone
          claimed={hasClaim(village, claimKey('redstone', today))}
          onQuit={() => {
            playClick();
            setBackTo(null);
            setView('board');
          }}
          onGoRecado={() => openRecado('redstone')}
        />
      </Suspense>
    );
  }

  if (childUid && view === 'tunnel' && tunnelOn) {
    return (
      <Suspense fallback={<div className="rs-play" />}>
        <TunnelGame
          uid={childUid}
          date={today}
          village={village}
          noteDone
          onQuit={() => {
            playClick();
            setBackTo(null);
            setView('board');
          }}
          onGoRecado={() => openRecado('tunnel')}
        />
      </Suspense>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-2 sm:p-4 mn-veil" onPointerDownCapture={unlockAudio}>
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        data-testid="english-base"
        className="mc-modal mn-child-sheet rounded-lg w-full text-white max-w-5xl overflow-hidden"
        style={{ fontFamily: 'var(--font-hero)' }}
      >
        <div className="mn-mine-head relative overflow-hidden border-b-4 border-[#17130f] h-16 sm:h-20 shrink-0">
          <img src={BANNER} alt="" className="absolute inset-0 w-full h-full object-cover mc-pixel" draggable={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#3a2416] via-[#3a2416]/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-4 pb-2 flex items-end gap-3">
            <img src={pick.sprite} alt="" className="w-10 h-10 sm:w-14 sm:h-14 mc-pixel drop-shadow-[2px_2px_0_rgba(0,0,0,0.6)]" draggable={false} />
            <div className="min-w-0 flex-1">
              <h2 className="mc-title text-sm sm:text-lg" title={subtitle}>Mina</h2>
              {view !== 'board' && <p className="text-xs sm:text-sm text-white/85 mt-1 truncate">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="mc-btn mc-btn-dark absolute top-2 right-2 w-9 h-9 p-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mn-child-body mn-mine-body p-3 sm:p-5">
          {!childUid && <p className="text-sm mc-bad text-center py-10">Entre com a conta da criança para jogar.</p>}

          {childUid && view === 'loading' && (
            <div className="text-center py-8" data-testid="base-loading">
              <div className="flex justify-center gap-3 mb-5">
                {Array.from({ length: total }).map((_, i) => (
                  <img key={i} src={CONTRACT_ICONS[CONTRACT_TYPES[i % CONTRACT_TYPES.length]]} alt="" draggable={false} className={`w-12 h-12 mc-pixel transition-opacity ${i < shown ? 'opacity-100' : 'opacity-30'}`} />
                ))}
              </div>
              {errorMsg ? (
                <>
                  <p className="text-sm mc-bad">{errorMsg}</p>
                  <div className="mt-5 flex justify-center gap-3 flex-wrap">
                    <button onClick={() => { setLoadError(null); setRetry((r) => r + 1); }} className="mc-btn mc-btn-green px-5 py-2.5 font-bold">Tentar de novo</button>
                    {base && plan && <button onClick={() => setView('board')} className="mc-btn mc-btn-stone px-5 py-2.5 font-bold">Ver os jogos</button>}
                  </div>
                </>
              ) : (
                <>
                  <p className="mc-font text-[10px] sm:text-xs text-white leading-relaxed">
                    {base ? 'Os vizinhos estão escrevendo os contratos...' : 'Abrindo a Mina...'} {base && `${shown}/${total}`}
                  </p>
                  <div className="mc-bar max-w-xs mx-auto mt-4"><div className="mc-bar-fill" style={{ width: `${(shown / total) * 100}%` }} /></div>
                </>
              )}
            </div>
          )}

          {childUid && view === 'board' && base && plan && (
            <ContractBoard
              plan={plan}
              base={base}
              onOpen={openContract}
              onRedo={redo}
              onGoVillage={onClose}
              games={mineGames(plan)}
            />
          )}
          {childUid && view === 'board' && !plan && (
            <p className="mc-font text-xs text-center mc-muted py-10">Os contratos ainda não chegaram.</p>
          )}

          {childUid && view === 'contract' && base && plan && active && (
            <ContractShell
              key={`${active.id}-${active.version}`}
              uid={childUid}
              date={today}
              contract={active}
              level={plan.level}
              base={base}
              sfx={sfx}
              willPay={!active.retryUsed}
              onDone={backToBoard}
              onQuit={backToBoard}
              onBuildNow={spendOnLot}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default EnglishBase;
