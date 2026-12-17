import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { farmEnabled } from '../../../config/fazenda';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useVillage } from '../../../contexts/VillageContext';
import { useData } from '../../../contexts/DataContext';
import { useSound } from '../../../contexts/SoundContext';
import { useAuth } from '../../../contexts/AuthContext';
import { DAY_CHANGED_EVENT, useClock } from '../../../contexts/ClockContext';
import { houseSprite, kidName, villageLabel, visibleCracks, crackedListSentence } from '../../../config/village';
import { isNatal } from '../../../config/natal';
import { BUILDING_BY_ID, MATERIAL_ICONS, MATERIAL_LABELS } from '../../../config/englishBase';
import { dueTasksOn, periodAllowedAt } from '../../../services/village/schedule';
import { chestMapLook, warehouseHoldsChest } from '../../../services/village/chest';
import { useBauDoDia } from '../../../hooks/useBauDoDia';
import { CHEST_DAILY } from '../../../config/village';
import { useBenchFree } from '../../../hooks/useTestBench';
import { liveBuildingLevel } from '../../../services/village/repair';
import { noticesForNow, habitTipForNow, pickLine } from '../../../services/village/notices';
import { orderFatherNotices } from '../../../services/assignments/placa';
import { nextEvents, occurrencesBetween, reminderDue } from '../../../services/village/agenda';
import { markAgendaDone, subscribeAgenda, updateAgendaItem, weeklyOrganizedBonus } from '../../../services/agendaService';
import { completeNight, repairLot, settleAfter, talkToNpc } from '../../../services/villageService';
import { claimKey, hasClaim } from '../../../services/village/claims';
import { createMineSfx } from '../english/mine/sfx';
import { CHILD_BIRTHDAY_MMDD } from '../../../config/rules';
import { VILLAGE_LINES, buildLine, repairLine } from '../../../data/villageLines';
import { HABIT_LINES } from '../../../data/habitLines';
import { addDays, clockDriftWarning, isoWeekOf, isBeforeLaunch } from '../../../utils/clock';
import { usePunishment } from '../../../contexts/PunishmentContext';
import { useVacation } from '../../../contexts/VacationContext';
import { pickDialogue, type DialogueCtx } from '../../../services/village/dialogue';
import { sageReplyFor } from '../../../services/village/checkin';
import { FirestoreService } from '../../../services/firestoreService';
import type { AgendaItem, NpcId, VillageSceneEvent } from '../../../types/village';
import HeroHeader, { HudRoundButton } from '../HeroHeader';
import Casa from './Casa';
import YesterdaySummary from '../YesterdaySummary';
import VillageScene from './VillageScene';
import CharacterPreview from './CharacterPreview';
import BauDoDia from './BauDoDia';
import MiniBau from './MiniBau';
import { useChestSfx } from './chestSfx';
import Oficina from './Oficina';
import Mercado from './Mercado';
import EnglishBase from '../english/base/EnglishBase';
import Torre from './Torre';
import Laboratorio from './Laboratorio';
import { subscribeCareer, type CareerState } from '../../../services/careerService';
import { labCall } from '../../../services/village/cases';
import { useInspector } from '../lab/useInspector';
import Conversa from './Conversa';
import { GOLD, RELOGIO, TOCHA } from '../../../config/arte';
// A Arena (xadrez) só carrega quando ele abre
const ArenaScene = React.lazy(() => import('./arena/ArenaScene'));
const FarmScene = React.lazy(() => import('../fazenda/FarmScene'));
import { subscribeChat, subscribeChatMeta, type ChatMeta } from '../../../services/familyChatService';
import { unreadFor, type ChatMessage } from '../../../services/village/familyChat';
import { subscribeMatch } from '../../../services/arena/matchStore';
import { payChessPai } from '../../../services/arenaService';
import { labLevelOf } from '../../../services/village/career';
import EstanteDoSabio from './EstanteDoSabio';
import Cofrinho from './Cofrinho';
import Agenda from './Agenda';
import Mochila, { type PackTab } from './Mochila';
import BuildingCard from './BuildingCard';
import type { DollSlot } from './CharacterEditor';
import type { BuildingId } from '../../../types/english';
import type { Period } from '../../../types/village';
import { getLevelFromXP } from '../../../utils/levelSystem';
import { ACHADO_ON, DAY_CALL, DAY_NAME } from '../../../config/achado';
import { quizBlocksDest, quizGateActive } from '../../../services/village/quizGate';
import { furnaceOpensForge, type ForgeTab } from '../../../services/village/furnace';

const LETTER = '/assets/english/ui/base/c_letter.webp';
const BOOK = '/assets/english/ui/book.webp';
const CLOCK = RELOGIO;
const SUN = '/assets/english/ui/sun.webp';
const CREEPER = '/assets/english/ui/creeper.webp';
const CAKE = '/assets/english/ui/base/i_cake.webp';
const TORCH = TOCHA;

function MailNote({
  icon,
  kicker,
  body,
  meta,
  action,
}: {
  icon: string;
  kicker?: string;
  body: string;
  meta?: string;
  action?: React.ReactNode;
}) {
  return (
    <article className="hk-card mn-mail-note">
      <img src={icon} alt="" className="mn-mail-note-ico mc-pixel" draggable={false} />
      <div className="mn-mail-note-copy">
        {kicker ? <p className="mn-mail-note-kicker">{kicker}</p> : null}
        <p className="mn-mail-note-body">{body}</p>
        {meta ? <p className="mn-mail-note-meta">{meta}</p> : null}
      </div>
      {action ? <div className="mn-mail-note-act">{action}</div> : null}
    </article>
  );
}

function noticeLook(key: string, kind: string): { icon: string; kicker: string } {
  if (key.startsWith('father:asg')) return { icon: GOLD, kicker: 'Encomenda' };
  if (kind === 'father') return { icon: LETTER, kicker: 'Papai' };
  if (key.includes(':chest:')) return { icon: CHEST_DAILY, kicker: 'Baú do Dia' };
  if (key.includes(':quiz:')) return { icon: BOOK, kicker: DAY_NAME };
  if (key.includes(':sage:')) return { icon: BOOK, kicker: 'Sábio' };
  if (key.includes(':birthday:')) return { icon: CAKE, kicker: 'Aniversário' };
  if (key.includes(':pause:') || key.includes(':vacation:')) return { icon: SUN, kicker: 'Folga' };
  if (key.includes(':gold:')) return { icon: GOLD, kicker: 'Gold' };
  if (key.includes(':agenda:')) return { icon: CLOCK, kicker: 'Hoje' };
  if (key.includes(':ruin:')) return { icon: '/assets/english/ui/crafting.webp', kicker: 'Obra' };
  return { icon: TORCH, kicker: 'Placa' };
}

const nightInFlight = new Set<string>();

function shopBlocksDest(id: string): boolean {
  return id === 'market' || id === 'chest' || id === 'pack' || id === 'chest_streak';
}

type District = 'mine' | 'library' | 'workshop' | 'market' | 'tower' | 'chest' | 'bank' | 'pack' | 'agenda' | 'house' | 'extrato' | 'books' | 'lab' | 'chat' | 'arena' | 'farm' | null;

interface Props {
  selectedPeriod: Period;
  onPeriodChange: (p: Period) => void;
  guidedMode: boolean;
  onToggleGuidedMode: () => void;
  onOpenQuiz: () => void;
  quizLocked: boolean;
  /** A caixa do achado de hoje espera na porta do Museu, mesmo quando o dia não é obrigatório. */
  findWaiting?: boolean;
  punished?: boolean;
}

const VillageHome: React.FC<Props> = ({
  selectedPeriod, onPeriodChange, guidedMode, onToggleGuidedMode,
  onOpenQuiz, quizLocked, findWaiting = false, punished = false,
}) => {
  const { village, materials, buildings, economy, pauseDays, notices, ackNotice, modules } = useVillage();
  const { tasks, progress, flashReminders, loading: dataLoading } = useData();
  const { playClick, playHammer, playNotification, setMusicDuck } = useSound();
  const { hour, today, now, driftMs } = useClock();
  const { isPunished } = usePunishment();
  const { isActive: vacationOn, config: vacation } = useVacation();
  const free = useBenchFree();
  const lockedShop = !free && (punished || isPunished);
  const driftLine = clockDriftWarning(driftMs);
  const [district, setDistrict] = useState<District>(null);
  const [packTab, setPackTab] = useState<PackTab>('ficha');
  const [packSlot, setPackSlot] = useState<DollSlot>('top');
  const [lot, setLot] = useState<BuildingId | null>(null);
  // Baú do Dia já aberto tocado de novo: range e mostra a ampulheta no mapa, sem abrir cena (pai, 11/12/2026)
  const [chestPing, setChestPing] = useState<number | null>(null);
  const chestSfx = useChestSfx();
  const [forgeTab, setForgeTab] = useState<ForgeTab>('gear');
  const [dockTab, setDockTab] = useState<'vila' | 'missoes'>('vila');
  const [speech, setSpeech] = useState<{ npc: string; text: string; rest?: string[] } | null>(null);
  const [buildFx, setBuildFx] = useState<{ id: BuildingId; level: number; at: number } | null>(null);
  const [repairFx, setRepairFx] = useState<{ ids: string[]; at: number } | null>(null);
  const [sceneEvent, setSceneEvent] = useState<VillageSceneEvent | null>(null);
  const [sageLine, setSageLine] = useState<string | null>(null);
  const [yesterdayCtx, setYesterdayCtx] = useState<{ missed: boolean; complete: boolean }>({ missed: false, complete: false });
  const [placaOpen, setPlacaOpen] = useState(false);
  const [casaTab, setCasaTab] = useState<'missoes' | 'encomendas' | 'fechar'>('missoes');
  const [compactHud, setCompactHud] = useState(
    typeof window !== 'undefined' ? window.innerHeight < 800 : false,
  );
  const [goalPreset, setGoalPreset] = useState<{ title: string; targetGold: number; rewardId?: string } | undefined>();
  const [agendaItems, setAgendaItems] = useState<AgendaItem[]>([]);
  const [agendaFlash, setAgendaFlash] = useState<string | null>(null);
  const { childUid } = useAuth();
  const [career, setCareer] = useState<CareerState | null>(null);
  const job = useInspector();
  const inspector = Boolean(job.state);

  useEffect(() => {
    if (!childUid) return;
    return subscribeCareer(childUid, setCareer);
  }, [childUid]);

  // Xadrez com o pai: aviso quando ele joga e prêmio quando a partida acaba (uma vez por partida)
  const lastPaiLance = useRef<string | null | undefined>(undefined);
  const districtRef = useRef<District>(null);
  districtRef.current = district;
  useEffect(() => {
    if (!childUid) return;
    return subscribeMatch(childUid, (m) => {
      if (!m) return;
      const key = m.lastMove && m.lastMove.by === 'pai' ? `${m.n}:${m.moves}` : null;
      const before = lastPaiLance.current;
      lastPaiLance.current = key;
      // Dentro da Arena o tabuleiro já mostra; o aviso é para quando ele está na Vila
      if (before !== undefined && key && key !== before && m.status === 'playing' && districtRef.current !== 'arena') {
        toast((t) => (
          <button type="button" className="text-left" onClick={() => { toast.dismiss(t.id); setLot(null); setDistrict('arena'); }}>
            <b>O pai jogou no xadrez: {m.lastMove?.line}.</b> Sua vez! Toque para abrir a Arena.
          </button>
        ), { duration: 9000 });
      }
      if (m.status === 'over' && m.result) {
        void payChessPai(childUid, m.n, m.result, m.childColor, m.moves).then((r) => {
          if (r.paid) toast.success(`Partida com o pai: +${r.xp} XP${r.material ? ' e 1 redstone' : ''}.`);
        }).catch(() => undefined);
      }
    });
  }, [childUid]);

  // Conversa com o pai: selo de não lidas no topo e aviso quando chega mensagem nova
  const [chat, setChat] = useState<ChatMessage[] | null>(null);
  const [chatMeta, setChatMeta] = useState<ChatMeta>({});
  const lastPaiMsg = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!childUid) return;
    const a = subscribeChat(childUid, setChat);
    const b = subscribeChatMeta(childUid, setChatMeta);
    return () => { a(); b(); };
  }, [childUid]);
  const chatUnread = chat ? unreadFor(chat, 'filho', chatMeta.childReadAt) : 0;
  useEffect(() => {
    if (!chat) return;
    const last = [...chat].reverse().find((m) => m.from === 'pai');
    const id = last?.id ?? null;
    const before = lastPaiMsg.current;
    lastPaiMsg.current = id;
    if (before === undefined || !id || id === before || district === 'chat') return;
    playNotification();
    toast((t) => (
      <button
        type="button"
        className="text-left"
        data-testid="chat-toast"
        onClick={() => { toast.dismiss(t.id); setLot(null); setPlacaOpen(false); setDistrict('chat'); }}
      >
        <b>O pai mandou uma mensagem.</b> Toque para abrir.
      </button>
    ), { duration: 8000 });
  }, [chat, district, playNotification]);

  // só no desenvolvimento: ?farm=abre abre a fazenda direto (o portão do Achado continua valendo no jogo)
  useEffect(() => {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('farm') === 'abre') setDistrict('farm');
  }, []);
  useEffect(() => {
    setMusicDuck('mine', district === 'mine' || district === 'farm');
    return () => setMusicDuck('mine', false);
  }, [district, setMusicDuck]);
  const dismissSpeech = useCallback(() => {
    setSpeech((cur) => {
      if (cur?.rest && cur.rest.length) {
        return { npc: cur.npc, text: cur.rest[0], rest: cur.rest.slice(1) };
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (!placaOpen) return;
    const onDown = (ev: MouseEvent) => {
      const node = ev.target as HTMLElement | null;
      if (node?.closest('[data-testid="placa-panel"]') || node?.closest('[data-testid="placa-chip"]') || node?.closest('[data-testid="placa-peek"]')) return;
      setPlacaOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [placaOpen]);
  useEffect(() => {
    if (speech) setPlacaOpen(false);
  }, [speech]);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reminderSfx = useRef<ReturnType<typeof createMineSfx> | null>(null);
  const reminderCtx = useRef<AudioContext | null>(null);
  const remindedStamp = useRef(new Set<string>());
  const repairing = useRef(false);

  useEffect(() => {
    const onResize = () => setCompactHud(window.innerHeight < 800);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onDay = () => toast.success('Novo dia na Vila');
    window.addEventListener(DAY_CHANGED_EVENT, onDay);
    return () => window.removeEventListener(DAY_CHANGED_EVENT, onDay);
  }, []);

  useEffect(() => {
    const onEv = (ev: Event) => {
      const kind = (ev as CustomEvent<{ kind?: VillageSceneEvent['kind'] }>).detail?.kind;
      if (!kind) return;
      setSceneEvent({ kind, at: performance.now() });
    };
    window.addEventListener('village-event', onEv);
    const onLevel = () => setSceneEvent({ kind: 'level_up', at: performance.now() });
    window.addEventListener('miner-level-up', onLevel);
    return () => {
      window.removeEventListener('village-event', onEv);
      window.removeEventListener('miner-level-up', onLevel);
    };
  }, []);

  useEffect(() => {
    if (!childUid) return;
    const yest = addDays(today, -1);
    if (isBeforeLaunch(yest, village.launchedOn)) {
      setYesterdayCtx({ missed: false, complete: false });
      return;
    }
    void FirestoreService.getDailyProgress(childUid, yest).then((d) => {
      if (d?.checkin) setSageLine(sageReplyFor(d.checkin, yest));
      const dueY = d?.totalTasksAvailable || 0;
      const doneY = d?.tasksCompleted || 0;
      setYesterdayCtx({ missed: dueY > 0 && doneY < dueY, complete: dueY > 0 && doneY >= dueY });
    });
  }, [childUid, today, village.launchedOn]);

  useEffect(() => {
    if (!district && !lot) return;
    window.history.pushState({ villageModal: true }, '');
    const onPop = () => { setDistrict(null); setLot(null); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [district, lot]);

  useEffect(() => {
    if (!childUid) return;
    return subscribeAgenda(childUid, setAgendaItems);
  }, [childUid]);

  useEffect(() => {
    if (!childUid) return;
    const week = isoWeekOf(today);
    if (now.weekday !== 0 || now.hour < 18) return;
    void weeklyOrganizedBonus(childUid, week).then((ok) => {
      if (ok) {
        toast.success('Semana organizada: +1 madeira');
        setSpeech({ npc: 'sabio', text: 'Semana organizada. Um material a mais, minerador.' });
      }
    }).catch(() => undefined);
  }, [childUid, today, now.weekday, now.hour]);

  useEffect(() => {
    if (!reminderSfx.current) {
      reminderSfx.current = createMineSfx(() => {
        if (!reminderCtx.current) {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          reminderCtx.current = AC ? new AC() : null;
        }
        return reminderCtx.current;
      }, () => true);
    }
    const tick = () => {
      for (const item of occurrencesBetween(agendaItems, addDays(today, -1), addDays(today, 1))) {
        if (!item.title.trim()) continue;
        if (!reminderDue(item, now)) continue;
        const stamp = `${item.id}:${item.date}`;
        if (remindedStamp.current.has(stamp)) continue;
        remindedStamp.current.add(stamp);
        if (childUid) {
          void updateAgendaItem(item.id, { remindedFor: item.date, remindedAt: now.iso }).catch(() => undefined);
        }
        setAgendaFlash(item.id);
        reminderSfx.current?.checkpoint();
        toast((t) => (
          <span className="flex items-center gap-2">
            {item.time ? `${item.time} · ` : ''}{item.title}
            <button type="button" className="mc-btn mc-btn-green min-h-[36px] px-2" onClick={() => { toast.dismiss(t.id); setAgendaFlash(null); }}>Ok</button>
          </span>
        ), { duration: 20000, id: 'child-notice' });
        break;
      }
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [agendaItems, today, now, childUid]);

  const due = useMemo(() => dueTasksOn(tasks, today), [tasks, today]);
  const done = due.filter((t) => {
    const full = tasks.find((x) => x.id === t.id);
    return full?.status === 'done' && full.lastCompletedDate === today;
  }).length;
  const cracks = visibleCracks(village.cracks);
  const broken = (bid: string) => cracks.includes(bid);
  const liveBau = liveBuildingLevel(buildings, village.cracks, 'bau');
  // Baú do Dia de 3 cadeados (pai, 11/12/2026): Mina, jogos e missões; abre a qualquer hora
  const bau = useBauDoDia();
  const gate = { ok: bau.ok, reason: bau.reason };
  // baú das tochas (7, 14 e 21 dias seguidos) ainda por pegar: com o do dia já vazio, só ele abre a cena
  const streakDays = village.fullDays >= 21 ? 21 : village.fullDays >= 14 ? 14 : 7;
  const streakChestOpen = Boolean(!bau.preview && village.fullDays >= 7 && childUid && !hasClaim(village, claimKey('streak', streakDays, village.fullDaysStart || today)));
  const chestLook = chestMapLook({
    bauLevel: liveBau,
    ruined: broken('bau'),
    ready: gate.ok,
    already: gate.reason === 'already',
  });
  const board = noticesForNow({
    due: due.length,
    done,
    minDueForChest: economy.minDueForChest,
    chestOpenHour: economy.chestOpenHour,
    chestOpened: hasClaim(village, claimKey('daily', today)),
    birthdayMmDd: CHILD_BIRTHDAY_MMDD,
    gold: progress.availableGold || 0,
    nearestReward: null,
    avgGoldPerDay: 10,
    tomorrowQuizTitle: null,
    pauseDates: pauseDays.dates,
    vacation: false,
    fatherNotices: orderFatherNotices(notices),
    dismissed: village.noticesDismissed,
  }, today, hour);
  const habit = habitTipForNow(today, hour);
  const habitLine = useMemo(() => {
    const lines = HABIT_LINES[habit.npc];
    const dayKey = `habit-tip:${today}:${habit.npc}`;
    try {
      const saved = localStorage.getItem(dayKey);
      const hit = lines.find((l) => l.id === saved);
      if (hit) return hit;
    } catch { /* ignore */ }
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem('habit-line-recent') || '[]') as string[]; } catch { recent = []; }
    const picked = pickLine(lines, recent);
    try {
      localStorage.setItem(dayKey, picked.id);
      localStorage.setItem('habit-line-recent', JSON.stringify([...recent, picked.id].slice(-14)));
    } catch { /* ignore */ }
    return picked;
  }, [habit.npc, today]);
  const turnFull = due.length > 0 && done >= due.length && gate.reason === 'already';
  const todayAgenda = occurrencesBetween(agendaItems, today, today);
  const tomorrowAgenda = occurrencesBetween(agendaItems, addDays(today, 1), addDays(today, 1));
  const upcoming = nextEvents(agendaItems, today, 1)[0];
  const nextEventLabel = upcoming && upcoming.date <= addDays(today, 7)
    ? `${upcoming.date === today ? 'Hoje' : upcoming.date === addDays(today, 1) ? 'Amanhã' : upcoming.date.slice(8)}: ${upcoming.title}`
    : undefined;

  const quizGate = quizGateActive(quizLocked);
  const dashReminders = flashReminders.filter((r) => r.active && r.showOnDashboard);
  const placaCount = board.length
    + todayAgenda.filter((item) => !item.doneAt).length
    + (sageLine ? 1 : 0)
    + (cracks.length > 0 || yesterdayCtx.missed ? 1 : 0)
    + dashReminders.length;
  const peek = (() => {
    const item = board.find((n) => n.kind === 'father') || board[0];
    if (item) return { key: item.key, kind: item.kind, text: item.text };
    const undone = todayAgenda.find((n) => !n.doneAt);
    if (undone) {
      return { key: ':agenda:', kind: 'auto' as const, text: `${undone.time ? `${undone.time} · ` : ''}${undone.title}` };
    }
    if (sageLine) return { key: ':sage:', kind: 'auto' as const, text: sageLine };
    if (dashReminders[0]) return { key: ':note:', kind: 'auto' as const, text: dashReminders[0].message || dashReminders[0].title };
    if (cracks.length) return { key: ':ruin:', kind: 'auto' as const, text: crackedListSentence(cracks) };
    return null;
  })();
  const peekLook = peek ? noticeLook(peek.key, peek.kind) : null;
  const minerLevel = getLevelFromXP(progress.totalXP || 0);
  const chestDone = gate.reason === 'already' || hasClaim(village, claimKey('daily', today));
  const quotasPaid = due.length > 0 && done >= due.length && !quizLocked && chestDone;
  const nightClosed = hour >= 21 && quotasPaid;

  useEffect(() => {
    if (!childUid || !nightClosed || (village.stats.nightComplete || 0) >= 1) return;
    const key = `night:${today}`;
    if (village.claimed[key]) return;
    const flight = `${childUid}:${today}`;
    if (nightInFlight.has(flight)) return;
    nightInFlight.add(flight);
    void completeNight(childUid, today).catch(() => {
      nightInFlight.delete(flight);
    });
  }, [childUid, nightClosed, today, village.claimed, village.stats.nightComplete]);

  const openDistrict = useCallback((id: string) => {
    playClick();
    if (quizGate && quizBlocksDest(id)) {
      onOpenQuiz();
      return;
    }
    if (id === 'build:arena' || id === 'arena') {
      // Arena (25/10/2026): abre a cena dos jogos; começa pelo xadrez
      setLot(null);
      setDistrict('arena');
      return;
    }
    if (lockedShop && shopBlocksDest(id)) {
      toast.error(ACHADO_ON ? 'Em punição: Mercado, Baú e Loja fechados. Achado e Mina continuam abertos.' : 'Em punição: Mercado, Baú e Loja fechados. Prova e Mina continuam abertas.');
      return;
    }
    if (nightClosed && (id === 'market' || id === 'chest' || id === 'chest_streak')) {
      toast('Por hoje é isso. Amanhã tem mais.', { id: 'child-notice' });
      return;
    }
    const lv = (bid: BuildingId) => buildings[bid] || 0;
    if (id === 'character') { setPackTab('ficha'); setPackSlot('top'); setDistrict('pack'); return; }
    if (id === 'house') { setCasaTab('missoes'); setDistrict('house'); return; }
    if (id === 'mine') { setDistrict('mine'); return; }
    if (id === 'farm') { setLot(null); setDistrict('farm'); return; }
    if (id === 'pack') { setPackTab('ficha'); setPackSlot('top'); setDistrict('pack'); return; }
    if (id === 'market') {
      if (broken('mercado') || lv('mercado') < 1) setLot('mercado');
      else setDistrict('market');
      return;
    }
    if (id === 'workshop') {
      if (broken('fornalha') || lv('fornalha') < 1) {
        setDistrict(null);
        setLot('fornalha');
      } else {
        setForgeTab('gear');
        setLot(null);
        setDistrict('workshop');
      }
      return;
    }
    if (id === 'npc:comerciante' && (hour >= 21 || hour < 7)) {
      toast('volta às 7h');
      return;
    }
    if (id === 'agenda') {
      if (broken('agenda') || lv('agenda') < 1) setLot('agenda');
      else setDistrict('agenda');
      return;
    }
    if (id === 'chest' || id === 'chest_streak') {
      if (!warehouseHoldsChest(liveBau, broken('bau'))) setLot('bau');
      else if (bau.reason === 'already' && (id === 'chest' || !streakChestOpen)) {
        // o baú de hoje já está vazio: nada de cena, o próprio baú responde no mapa
        chestSfx().creak();
        setChestPing(performance.now());
      } else setDistrict('chest');
      return;
    }
    if (id.startsWith('npc:')) {
      const npc = id.slice(4) as NpcId;
      const state = village.npcs[npc];
      const ctx: DialogueCtx = {
        hour,
        weekday: now.weekday,
        level: minerLevel,
        tier: state?.tier || 0,
        fullDays: village.fullDays,
        baseLevels: buildings,
        yesterday: yesterdayCtx,
        today: { done, due: due.length, quizDone: !quizLocked },
        pause: pauseDays.dates.includes(today),
        punish: lockedShop,
        firstTime: new Set(state?.lastTalkDate ? [] : [npc]),
      };
      const entry = pickDialogue(npc, ctx, state?.seen || [], (state?.seen || []).slice(-14));
      const lines = entry?.lines?.length ? entry.lines : [VILLAGE_LINES[npc]?.[0]?.text].filter(Boolean) as string[];
      if (lines[0]) setSpeech({ npc, text: lines[0], rest: lines.slice(1) });
      if (childUid) void talkToNpc(childUid, npc, today, 0, entry?.id).catch(() => undefined);
      return;
    }
    if (id.startsWith('build:')) {
      const bid = id.slice('build:'.length);
      if (bid === 'bau' && ACHADO_ON && lv('bau') >= 1 && !broken('bau')) {
        onOpenQuiz();
        return;
      }
      if (bid === 'fornalha' && furnaceOpensForge(lv('fornalha'), broken('fornalha'))) {
        setForgeTab('fire');
        setLot(null);
        setDistrict('workshop');
        return;
      }
      if (bid in BUILDING_BY_ID) setLot(bid as BuildingId);
      return;
    }
    if (id === 'reserva') {
      if (career || inspector) { setDistrict('lab'); return; }
      toast('Esse lote espera outra obra.');
      return;
    }
    // broken() deriva de village.cracks, já na lista
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildings, hour, lockedShop, onOpenQuiz, playClick, quizGate, village.cracks, village.npcs, village.fullDays, village.claimed, today, childUid, due, done, minerLevel, pauseDays.dates, now.weekday, yesterdayCtx, quizLocked, nightClosed, liveBau, career, inspector, bau.reason, chestSfx, streakChestOpen]); // broken() usa village.cracks

  useEffect(() => {
    if (!buildFx) return;
    const speak = window.setTimeout(() => {
      setSpeech({ npc: 'ferreiro', text: buildLine(buildFx.id, buildFx.level) });
    }, reduced ? 0 : 420);
    const end = window.setTimeout(() => setBuildFx(null), reduced ? 200 : 1200);
    return () => {
      window.clearTimeout(speak);
      window.clearTimeout(end);
    };
  }, [buildFx, reduced]);

  useEffect(() => {
    const onRep = (ev: Event) => {
      const detail = (ev as CustomEvent<{ gold?: number; lots?: string[] }>).detail;
      const ids = (detail?.lots || []).filter(Boolean);
      if (!ids.length) return;
      playHammer();
      setRepairFx({ ids, at: performance.now() });
    };
    window.addEventListener('miner-repaired', onRep);
    return () => window.removeEventListener('miner-repaired', onRep);
  }, [playHammer]);

  useEffect(() => {
    if (!repairFx) return;
    const speak = window.setTimeout(() => {
      setSpeech({ npc: 'ferreiro', text: repairLine() });
    }, reduced ? 0 : 380);
    const end = window.setTimeout(() => setRepairFx(null), reduced ? 200 : 1100);
    return () => {
      window.clearTimeout(speak);
      window.clearTimeout(end);
    };
  }, [repairFx, reduced]);

  useEffect(() => {
    if (!childUid || repairing.current) return;
    const cracks = village.cracks || [];
    if (!cracks.length || due.length === 0 || done < due.length) return;
    repairing.current = true;
    const lots = [...cracks];
    void repairLot(childUid, addDays(today, -1))
      .then((gold) => {
        window.dispatchEvent(new CustomEvent('miner-repaired', { detail: { gold, lots } }));
        toast.success(gold > 0 ? `Lote consertado: +${gold} gold` : 'Lote consertado');
      })
      .catch(() => undefined)
      .finally(() => { repairing.current = false; });
  }, [childUid, village.cracks, done, due.length, today]);

  // na fazenda as teclas são dela (Esc fecha o leque e sai pelo portão, com a cena de saída)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (districtRef.current === 'farm') return;
      if (e.key === 'Escape') { setPlacaOpen(false); setDistrict(null); setLot(null); return; }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === '1') { setDistrict(null); setLot(null); setDockTab('vila'); }
      if (k === '2' || k === 'm') { setCasaTab('missoes'); setDistrict('house'); setLot(null); setDockTab('missoes'); }
      if (k === '3' || k === 'e') openDistrict('mine');
      if (k === '4' || k === 'l') openDistrict('market');
      if (k === '5' || k === 'i') openDistrict('pack');
      if (k === 'b') openDistrict('chest');
      if (k === 'a') openDistrict('agenda');
      if (k === 'o') openDistrict('workshop');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openDistrict]);

  const fullscreen = () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) void el.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };

  return (
    <div className={`relative z-10 mn-village ${compactHud ? 'is-compact-hud' : ''}`}>
      <div className="mn-hud-wrap">
      <HeroHeader
        progress={progress}
        onOpenGold={() => { if (broken('cofre')) setLot('cofre'); else setDistrict('extrato'); }}
        onOpenPack={() => openDistrict('pack')}
        onOpenTower={() => { setLot(null); setDistrict('tower'); }}
        nextEventLabel={nextEventLabel}
        hour={hour}
        avatar={<CharacterPreview character={village.character} size={64} portrait />}
        materials={(Object.keys(MATERIAL_LABELS) as Array<keyof typeof MATERIAL_LABELS>).map((m) => ({ id: m, icon: MATERIAL_ICONS[m], label: MATERIAL_LABELS[m], value: materials[m] || 0 }))}
        subtitle={`${kidName(village.characterName)} · ${villageLabel(village.name)}`}
        fullDays={village.fullDays}
        compact={compactHud}
        crackLine={cracks.length ? crackedListSentence(cracks) : undefined}
        placaCount={placaCount}
        placaOpen={placaOpen}
        onOpenPlaca={() => setPlacaOpen((v) => !v)}
        chatCount={chatUnread}
        onOpenChat={() => { setLot(null); setPlacaOpen(false); setDistrict('chat'); }}
        extraButton={<HudRoundButton icon="/assets/ui/hud/btn-tela.png" label="Tela cheia" desk onClick={() => { playClick(); fullscreen(); }} />}
      />
      {placaOpen && (
          <div className="hk-bar mc-pop mn-placa-inbox" data-testid="placa-panel" role="dialog" aria-label="Placa da Vila">
            <div className="mn-mail-head">
              <p className="mc-title mn-mail-head-title">Placa</p>
              <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" onClick={() => { playClick(); setPlacaOpen(false); }} aria-label="Fechar">
                <X className="w-5 h-5" />
              </button>
            </div>
            {vacationOn && vacation && (
              <MailNote icon={SUN} kicker="Férias" body={vacation.title} meta={vacation.message} />
            )}
            {lockedShop && (
              <MailNote icon={CREEPER} kicker="Punição" body="Mercado, Baú e Loja fechados." />
            )}
            <YesterdaySummary compact />
            {driftLine && (
              <MailNote icon={CLOCK} kicker="Relógio" body={driftLine} />
            )}
            {todayAgenda.map((item) => (
              <MailNote
                key={item.id + item.date}
                icon={CLOCK}
                kicker="Hoje"
                body={`${item.time ? `${item.time} · ` : ''}${item.title}`}
                action={!item.doneAt && childUid ? (
                  <button type="button" className={`mc-btn mc-btn-green min-h-[36px] px-2 shrink-0 ${agendaFlash === item.id ? 'mc-pop' : ''}`} onClick={() => {
                    playClick();
                    void markAgendaDone(childUid, item.id).then((xp) => {
                      toast.success(xp >= 10 ? '+10 XP, planejou com antecedência' : '+5 XP');
                      setAgendaFlash(null);
                    }).catch((e) => toast.error(e instanceof Error ? e.message : 'Não deu certo'));
                  }}>Feito</button>
                ) : undefined}
              />
            ))}
            {tomorrowAgenda.length > 0 && (
              <MailNote icon={CLOCK} kicker="Amanhã" body={tomorrowAgenda.map((i) => i.title).join(', ')} />
            )}
            {board.map((item) => {
              const look = noticeLook(item.key, item.kind);
              return (
                <MailNote
                  key={item.key}
                  icon={look.icon}
                  kicker={look.kicker}
                  body={item.text}
                  action={item.key.startsWith('father:asg') ? (
                    <span className="flex gap-1 shrink-0">
                      <button type="button" data-testid="placa-ver-casa" className="mc-btn mc-btn-green min-h-[44px] px-2" onClick={() => { playClick(); void ackNotice(item.key.replace('father:', '')); setCasaTab('encomendas'); setDistrict('house'); setLot(null); setPlacaOpen(false); }}>Ver na Casa</button>
                      <button type="button" className="mc-btn mc-btn-stone min-h-[44px] px-2" onClick={() => { playClick(); void ackNotice(item.key.replace('father:', '')); }}>Combinado</button>
                    </span>
                  ) : item.kind === 'father' ? (
                    <button type="button" className="mc-btn mc-btn-green min-h-[36px] px-2 shrink-0" onClick={() => { playClick(); void ackNotice(item.key.replace('father:', '')); }}>Combinado</button>
                  ) : undefined}
                />
              );
            })}
            {sageLine && (
              <MailNote icon={BOOK} kicker="Sábio" body={sageLine} />
            )}
            {dashReminders.map((item) => (
              <MailNote key={item.id} icon={TORCH} kicker={item.title} body={item.message} />
            ))}
            {placaCount === 0 ? (
              <MailNote icon={LETTER} body="A placa está limpa hoje." meta={habitLine.text || undefined} />
            ) : null}
          </div>
      )}
      {!placaOpen && !district && !lot && peek && peekLook && (
        <button
          type="button"
          className="hk-card mc-pop mn-mail-toast"
          data-testid="placa-peek"
          onClick={() => { playClick(); setPlacaOpen(true); }}
        >
          <img src={peekLook.icon} alt="" className="mn-mail-toast-ico mc-pixel" draggable={false} />
          <span className="mn-mail-toast-copy">
            <span className="mn-mail-toast-kicker">{peekLook.kicker}</span>
            <span className="mn-mail-toast-body">{peek.text}</span>
          </span>
        </button>
      )}
      </div>
      <div className="mn-village-main">
      <div className={`mn-stage mt-2${isNatal(today) ? ' is-natal' : ''}`}>
        <VillageScene
          village={village}
          buildings={buildings}
          hour={hour}
          gated={quizGate}
          reducedMotion={reduced}
          speech={speech}
          onClickSpot={openDistrict}
          farmSpot={farmEnabled(modules.farm)}
          onDismissSpeech={dismissSpeech}
          frozen={Boolean(district || lot)}
          houseSmoke={due.length > 0 && done >= due.length}
          buildFx={buildFx ? { id: buildFx.id, at: buildFx.at } : null}
          repairFx={repairFx}
          date={today}
          event={sceneEvent}
          chestLook={chestLook}
          chestPing={chestPing}
          chestLocks={bau.locks.map((l) => ({ id: l.id, full: l.full, seen: bau.seen.includes(l.id) }))}
          labLevel={career ? labLevelOf(career.rank) : inspector ? 1 : 0}
          labCall={labCall(job.state, job.cases, job.claimed, today)}
          missoes={dataLoading ? null : { done, due: due.length }}
          findWaiting={findWaiting}
        />
        <MiniBau bau={bau} ping={chestPing} className="is-float" testId="float-chest" onOpen={() => { playClick(); openDistrict('chest'); }} />
        {speech && (
          <button type="button" className="mc-btn mc-btn-wood min-h-[44px] px-3 mn-speech-next" onClick={dismissSpeech}>Continuar</button>
        )}
      </div>
      </div>

      <footer className="hk-dock hk-bar" data-testid="dock">
        {(() => {
          // Missão atual num cartão de pergaminho: ícone, título curto, barra do dia; tocar abre a Casa.
          const next = due.find((t) => {
            const full = tasks.find((x) => x.id === t.id);
            return !(full?.status === 'done' && full.lastCompletedDate === today);
          });
          const full = next ? tasks.find((x) => x.id === next.id) : undefined;
          const open = full ? (free || periodAllowedAt(full.period, hour, economy)) : false;
          const abre = full?.period === 'afternoon' ? economy.periodStartHours.afternoon : economy.periodStartHours.evening;
          const allDone = due.length > 0 && done >= due.length;
          const pct = due.length ? Math.round((done / due.length) * 100) : 0;
          const goHouse = () => { playClick(); setCasaTab('missoes'); setDistrict('house'); setLot(null); setDockTab('missoes'); };
          return (
            <button type="button" className="hk-track hk-card text-left" onClick={goHouse} title={full ? `Próxima missão: ${full.title}` : 'Missões do dia'} data-testid="dock-track">
              <img src={allDone ? TORCH : houseSprite(village.season)} alt="" className="hk-track-ico" draggable={false} />
              <span className="hk-track-body">
                <span className="hk-track-title block">{allDone ? (turnFull ? 'Dia completo!' : 'Missões feitas!') : full ? full.title : 'Sem missão agora'}</span>
                <span className="hk-track-bar block" aria-hidden><i style={{ width: `${pct}%` }} /></span>
                <span className="hk-track-n block">{done}/{due.length}{full && !open ? ` · às ${abre}h` : ''}</span>
              </span>
            </button>
          );
        })()}
        <nav className="hk-dock-nav" aria-label="Lugares da Vila">
          {([
            ['Vila', 'vila', '/assets/ui/hud/dock-vila.png', () => { setDistrict(null); setLot(null); setDockTab('vila'); }],
            ['Missões', 'missoes', '/assets/ui/hud/dock-casa.png', () => { setCasaTab('missoes'); setDistrict('house'); setLot(null); setDockTab('missoes'); }],
            ['Mina', 'mine', '/assets/ui/hud/dock-mina.png', () => openDistrict('mine')],
            ['Mercado', 'market', '/assets/ui/hud/dock-mercado.png', () => openDistrict('market')],
            ['Mochila', 'pack', '/assets/ui/hud/dock-mochila.png', () => openDistrict('pack')],
          ] as Array<[string, string, string, () => void]>).map(([label, id, icon, fn]) => {
            const on = id === 'vila'
              ? !district && !lot && dockTab !== 'missoes'
              : id === 'missoes'
                ? district === 'house'
                : district === id;
            const locked = quizGate && quizBlocksDest(id);
            const tip = locked ? `${label}: ${DAY_CALL.toLowerCase()}` : label;
            return (
              <button
                key={label}
                type="button"
                data-testid={`hotbar-${id}`}
                aria-label={tip}
                aria-current={on ? 'page' : undefined}
                className={`hk-tile ${on ? 'is-on' : ''} ${locked ? 'is-lock' : ''}`}
                onClick={() => { playClick(); fn(); }}
              >
                <img src={icon} alt="" className="hk-ico" draggable={false} />
                <span className="hk-tip" aria-hidden>{tip}</span>
              </button>
            );
          })}
        </nav>
        <div className="hk-chest">
          <MiniBau bau={bau} ping={chestPing} onOpen={() => { playClick(); openDistrict('chest'); }} />
        </div>
      </footer>

      {lot && (
        <BuildingCard
          id={lot}
          onClose={() => setLot(null)}
          findDone={!findWaiting}
          onOpenMine={() => { setLot(null); openDistrict('mine'); }}
          onOpenTower={() => { setLot(null); setDistrict('tower'); }}
          onOpenBooks={() => { setLot(null); setDistrict('books'); }}
          onOpenWorkshop={(tab?: ForgeTab) => {
            if (visibleCracks(village.cracks).includes('fornalha') || (buildings.fornalha || 0) < 1) {
              setDistrict(null);
              setLot('fornalha');
              return;
            }
            setForgeTab(tab || 'gear');
            setLot(null);
            setDistrict('workshop');
          }}
          onOpenQuiz={() => { setLot(null); onOpenQuiz(); }}
          onOpenBank={() => { setLot(null); setDistrict('bank'); }}
          onOpenAgenda={() => { setLot(null); openDistrict('agenda'); }}
          onOpenMarket={() => { setLot(null); openDistrict('market'); }}
          onCreateGoal={(title, gold, rewardId) => {
            setGoalPreset({ title, targetGold: gold, rewardId });
            if ((buildings.cofre || 0) < 1) {
              setLot('cofre');
              toast('Constrói o Cofre. Aí o gold tem onde esperar.');
              return;
            }
            setLot(null);
            setDistrict('bank');
          }}
          shopLocked={lockedShop}
          onBuilt={(id, newLevel) => {
            setLot(null);
            setDistrict(null);
            playHammer();
            setBuildFx({ id, level: newLevel, at: performance.now() });
            setSceneEvent({ kind: 'build', at: performance.now(), lot: id });
            if (childUid) void settleAfter(childUid, 'ferreiro');
          }}
        />
      )}
      {district === 'chest' && (
        <BauDoDia
          bau={bau}
          onClose={() => setDistrict(null)}
          onGo={(id) => {
            if (id === 'missoes') { setCasaTab('missoes'); setDistrict('house'); setDockTab('missoes'); return; }
            openDistrict('mine');
          }}
        />
      )}
      {district === 'workshop' && (
        <Oficina
          initialTab={forgeTab}
          onClose={() => setDistrict(null)}
          onOpenPack={() => { setPackTab('ficha'); setPackSlot('pickaxe'); setDistrict('pack'); }}
          onOpenLot={(bid) => { setDistrict(null); setLot(bid as BuildingId); }}
        />
      )}
      {district === 'market' && (
        <Mercado
          onClose={() => setDistrict(null)}
          onOpenRewards={() => openDistrict('market')}
          onCreateGoal={(title, gold, rewardId) => {
            setGoalPreset({ title, targetGold: gold, rewardId });
            if ((buildings.cofre || 0) < 1) {
              setDistrict(null);
              setLot('cofre');
              toast('Constrói o Cofre. Aí o gold tem onde esperar.');
              return;
            }
            setDistrict('bank');
          }}
        />
      )}
      {district === 'pack' ? <Mochila startTab={packTab} startSlot={packSlot} onClose={() => setDistrict(null)} onOpenWorkshop={() => openDistrict('workshop')} onOpenMarket={() => openDistrict('market')} /> : null}
      {district === 'mine' && (
        <EnglishBase
          onClose={() => setDistrict(null)}
          onOpenLot={(id) => { setDistrict(null); setLot(id); }}
        />
      )}
      {district === 'bank' && (
        <Cofrinho
          onClose={() => { setDistrict(null); setGoalPreset(undefined); }}
          preset={goalPreset}
        />
      )}
      {district === 'extrato' && (
        <Cofrinho
          initialTab="extrato"
          onClose={() => setDistrict(null)}
        />
      )}
      {district === 'agenda' && <Agenda onClose={() => setDistrict(null)} />}
      {district === 'house' && (
        <Casa
          initialTab={casaTab}
          onClose={() => setDistrict(null)}
          selectedPeriod={selectedPeriod}
          onPeriodChange={onPeriodChange}
          guidedMode={guidedMode}
          onToggleGuidedMode={onToggleGuidedMode}
          hour={hour}
          done={done}
          due={due.length}
          chestReady={gate.ok && !bau.preview}
          onOpenChest={() => openDistrict('chest')}
          agendaItems={agendaItems}
        />
      )}
      {district === 'tower' && <Torre onClose={() => setDistrict(null)} />}
      {district === 'lab' && <Laboratorio onClose={() => setDistrict(null)} />}
      {district === 'arena' && (
        <React.Suspense fallback={<div className="ar-scene" data-testid="arena-loading"><p className="p-6 text-center">Abrindo a Arena...</p></div>}>
          <ArenaScene onClose={() => setDistrict(null)} />
        </React.Suspense>
      )}
      {district === 'chat' && childUid && (
        <Conversa childUid={childUid} messages={chat ?? []} meta={chatMeta} onClose={() => setDistrict(null)} />
      )}
      {district === 'farm' && childUid && (
        <React.Suspense fallback={<div className="fz" />}>
          <FarmScene uid={childUid} date={today} onExit={() => setDistrict(null)} />
        </React.Suspense>
      )}
      {district === 'books' && <EstanteDoSabio onClose={() => setDistrict(null)} quizLocked={quizLocked} />}
    </div>
  );
};

export default VillageHome;
