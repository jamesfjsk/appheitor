import { ACHADO_ON, DAY_NAME } from '../../../config/achado';
import { readRehearsal } from '../../../services/achado/rehearsal';
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useVillage } from '../../../contexts/VillageContext';
import { useData } from '../../../contexts/DataContext';
import { useSound } from '../../../contexts/SoundContext';
import { useAuth } from '../../../contexts/AuthContext';
import { houseSprite, houseWelcome } from '../../../config/village';
import type { AgendaItem, DailyCheckinAnswers, DayMood, Period } from '../../../types/village';
import DailyChecklist from '../DailyChecklist';
import IconTabs from '../../hud/IconTabs';
import CharacterPreview from './CharacterPreview';
import ChildSheet from './ChildSheet';
import EncomendasQuadro from './EncomendasQuadro';
import { dayTimeline, occurrencesBetween } from '../../../services/village/agenda';
import { markAgendaDone } from '../../../services/agendaService';
import { addDays, getTodayBrazil, isNightHour, nowBrazil } from '../../../utils/clock';
import { submitCheckin } from '../../../services/villageService';
import { listGoldTransactions } from '../../../services/goldTx';
import { subscribePlan } from '../../../services/englishBaseService';
import { FirestoreService } from '../../../services/firestoreService';
import { getDailyQuiz } from '../../../services/dailyQuizService';
import { hasClaim, claimKey } from '../../../services/village/claims';
import { GOLD, TOCHA } from '../../../config/arte';

const MOON = '/assets/english/ui/moon.webp';
const PAPER = '/assets/english/ui/map.webp';
const LANTERN = '/assets/village/items/lantern.png';
const CHEST = '/assets/village/items/chest_daily.png';
const TORCH = TOCHA;
const BOOK = '/assets/english/ui/book.webp';
const MOOD = {
  bom: '/assets/village/ui/mood-bom.png',
  normal: '/assets/village/ui/mood-normal.png',
  dificil: '/assets/village/ui/mood-dificil.png',
} as const;

type Tab = 'missoes' | 'encomendas' | 'fechar';

const Casa: React.FC<{
  onClose: () => void;
  selectedPeriod: Period;
  onPeriodChange: (p: Period) => void;
  guidedMode: boolean;
  onToggleGuidedMode: () => void;
  hour: number;
  done: number;
  due: number;
  chestReady?: boolean;
  onOpenChest?: () => void;
  agendaItems?: AgendaItem[];
  initialTab?: Tab;
}> = ({
  onClose, selectedPeriod, onPeriodChange, guidedMode, onToggleGuidedMode,
  hour, done, due, chestReady, onOpenChest, agendaItems = [], initialTab = 'missoes',
}) => {
  const { village } = useVillage();
  const { tasks } = useData();
  const { childUid } = useAuth();
  const { playClick } = useSound();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [lineOpen, setLineOpen] = useState(false);
  const [check, setCheck] = useState<DailyCheckinAnswers>({ tomorrow: '' });
  const [closed, setClosed] = useState(false);
  const [closeBusy, setCloseBusy] = useState(false);
  const [quizLine, setQuizLine] = useState('ainda não fez');
  const [tomorrowTheme, setTomorrowTheme] = useState('');
  const [goldToday, setGoldToday] = useState(0);
  const [mineToday, setMineToday] = useState('—');
  const night = isNightHour(hour);
  const allDone = due > 0 && done >= due;
  const src = houseSprite(village.season);
  const today = getTodayBrazil();
  const line = dayTimeline(agendaItems, tasks, village.plan, today);
  const tomorrow = occurrencesBetween(agendaItems, addDays(today, 1), addDays(today, 1));
  const closeAllowed = hour >= 20 || Boolean(chestReady);
  const closeWhy = closed
    ? 'Dia fechado'
    : !closeAllowed
      ? 'Abre às 20h ou depois do Baú'
      : !check.mood
        ? 'Escolha como foi o dia'
        : check.tomorrow.trim().split(/\s+/).filter(Boolean).length < 3
          ? 'Escreva o amanhã em 3 palavras'
          : 'Fechar o dia';

  useEffect(() => { setTab(initialTab); }, [initialTab]);

  useEffect(() => {
    if (!childUid) return;
    void FirestoreService.getDailyProgress(childUid, today).then((d) => {
      if (d?.checkin) {
        setClosed(true);
        setCheck({
          mood: d.checkin.mood,
          tomorrow: d.checkin.tomorrow,
        });
      }
    });
    // Ouro de hoje: soma do que entrou hoje (dailyProgress.goldEarned só existe depois do fechamento) (18/09)
    void listGoldTransactions(childUid, 300).then((txs) => {
      const sum = txs.reduce((acc, t) => {
        if (t.metadata && (t.metadata as { launch?: boolean }).launch === true) return acc;
        const raw = t.createdAt;
        const ms = (raw instanceof Date ? raw : new Date(raw as unknown as string)).getTime();
        if (Number.isNaN(ms) || nowBrazil(ms).date !== today) return acc;
        return t.amount > 0 ? acc + t.amount : acc;
      }, 0);
      setGoldToday(sum);
    }).catch(() => undefined);
    void getDailyQuiz(childUid, today).then((q) => {
      // o achado não mostra nota: só se já abriu a caixa de hoje
      if (ACHADO_ON) setQuizLine(q?.completed || readRehearsal(childUid).some((e) => e.date === today && e.completed) ? 'feito' : 'ainda não fez');
      else if (q?.completed) setQuizLine(`acertou ${q.score ?? 0} de ${q.totalQuestions || q.questions.length || 0}`);
      else setQuizLine('ainda não fez');
    }).catch(() => undefined);
    if (!ACHADO_ON) void getDailyQuiz(childUid, addDays(today, 1)).then((q) => {
      setTomorrowTheme(q?.theme?.title || '');
    }).catch(() => undefined);
    return subscribePlan(childUid, today, (p) => {
      if (!p || p.order.length === 0) {
        setMineToday('—');
        return;
      }
      const n = p.order.filter((id) => p.contracts[id]?.status === 'done').length;
      setMineToday(`${n}/${p.order.length}`);
    });
  }, [childUid, today]);

  const closeDay = async () => {
    if (!childUid || closeBusy || closed || !closeAllowed) return;
    setCloseBusy(true);
    try {
      const xp = await submitCheckin(childUid, today, check);
      setClosed(true);
      toast.success(`Dia fechado · +${xp} XP`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu para fechar o dia');
    } finally {
      setCloseBusy(false);
    }
  };

  const header = (
    <div className="mn-casa-hero">
      <img src={src} alt="" className="mn-casa-sprite mc-pixel" draggable={false} />
      <CharacterPreview character={village.character} gear={village.gear} size={72} />
      <div className="min-w-0 flex-1">
        <h2 className="mc-title text-sm hk-title"><span className="hidden sm:inline">Casa do Minerador</span><span className="sm:hidden">Casa</span></h2>
        <p className="text-sm mt-1 mn-casa-welcome">
          {houseWelcome(village.season, village.characterName, allDone)}
        </p>
        <div className="mn-casa-day" title={`${done} de ${due} missões hoje`} aria-label={`${done} de ${due} missões hoje`}>
          <div className="mc-bar flex-1"><div className="mc-bar-fill" style={{ width: `${due ? Math.round((done / due) * 100) : 0}%` }} /></div>
          <span className="mc-num">{done}/{due}</span>
        </div>
      </div>
      <span className={`mn-casa-window ${night ? '' : 'is-day'}`} aria-hidden />
      <button type="button" className="mc-btn mc-btn-dark w-11 h-11 p-0" onClick={onClose} aria-label="Fechar">
        <X />
      </button>
    </div>
  );

  const tabs = (
    <IconTabs
      className="px-4 pt-2"
      value={tab}
      onChange={(id) => setTab(id)}
      tabs={[
        { id: 'missoes', icon: src, label: 'Missões' },
        { id: 'encomendas', icon: PAPER, label: 'Encomendas do pai' },
        { id: 'fechar', icon: MOON, label: 'Fechar o dia' },
      ]}
    />
  );

  const footer = tab === 'fechar' ? (
    <button
      type="button"
      data-testid="fechar-dia-btn"
      className="mc-btn mc-btn-gold min-h-[44px] w-full px-4"
      disabled={closeBusy || closed || !childUid || !closeAllowed || !check.mood || check.tomorrow.trim().split(/\s+/).filter(Boolean).length < 3}
      onClick={() => { playClick(); void closeDay(); }}
    >
      {closeWhy}
    </button>
  ) : null;

  return (
    <ChildSheet onClose={onClose} header={header} tabs={tabs} footer={footer} wide="xl" className="mn-casa">
      <div className="mn-casa-hearth" aria-hidden />
      <div className="p-4 space-y-3">
        {tab === 'missoes' && (
          <>
            {chestReady && onOpenChest && (
              <button
                type="button"
                className="mc-btn mc-btn-gold min-h-[44px] px-4"
                onClick={() => { playClick(); onOpenChest(); }}
              >
                <img src={CHEST} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
                Baú do Dia
              </button>
            )}
            <DailyChecklist
              tasks={tasks}
              selectedPeriod={selectedPeriod}
              onPeriodChange={onPeriodChange}
              guidedMode={guidedMode}
              onToggleGuidedMode={onToggleGuidedMode}
            />
            {line.length > 0 && (
              <div className="mc-card p-3 space-y-2">
                <button type="button" className="text-sm font-bold w-full text-left" onClick={() => { playClick(); setLineOpen((v) => !v); }}>
                  {lineOpen ? 'Esconder a linha do dia' : 'Ver a linha do dia'}
                </button>
                {lineOpen && line.map((row) => (
                  <div key={row.id} className="flex justify-between items-center gap-2">
                    <p className="text-sm">
                      {row.time || (row.period === 'morning' ? 'Manhã' : row.period === 'afternoon' ? 'Tarde' : row.period === 'evening' ? 'Noite' : '')}
                      {' · '}{row.title}
                    </p>
                    {row.kind === 'agenda' && row.agendaId && childUid && (
                      <button type="button" className="mc-btn mc-btn-green min-h-[36px] px-2" onClick={() => {
                        playClick();
                        void markAgendaDone(childUid, row.agendaId!).then((xp) => toast.success(xp >= 10 ? '+10 XP, planejou com antecedência' : '+5 XP'));
                      }}>Feito</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {tab === 'encomendas' && <EncomendasQuadro />}
        {tab === 'fechar' && (
          <div className="mn-casa-sheet p-4 space-y-3">
            <h3 className="mc-h">
              <img src={LANTERN} alt="" className="mc-pixel" draggable={false} />
              O dia de hoje
            </h3>
            <div className="mc-row rounded p-2 flex items-center gap-2">
              <img src={TORCH} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
              <span className="text-sm">Missões {done} de {due}{allDone ? ' · tocha acesa' : ''}</span>
            </div>
            <div className="mc-row rounded p-2 flex items-center gap-2">
              <img src={BOOK} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
              <span className="text-sm">{DAY_NAME}: {quizLine}</span>
            </div>
            <div className="mc-row rounded p-2 flex items-center gap-2">
              <span className="text-sm">Mina: {mineToday}</span>
            </div>
            <div className="mc-row rounded p-2 flex items-center gap-2">
              <img src={GOLD} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
              <span className="text-sm">Ouro de hoje: {goldToday}</span>
            </div>
            <div className="mc-row rounded p-2 flex items-center gap-2">
              <img src={CHEST} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
              <span className="text-sm">Baú: {hasClaim(village, claimKey('daily', today)) ? 'aberto' : 'quebre os 3 cadeados'}</span>
            </div>

            {closed ? (
              <div className="mc-card p-3 space-y-1">
                <p className="text-sm mc-good">Dia fechado</p>
                {check.mood && (
                  <p className="text-sm flex items-center gap-2">
                    <img src={MOOD[check.mood]} alt="" className="w-8 h-8 mc-pixel" />
                    {check.mood === 'bom' ? 'Foi bom' : check.mood === 'normal' ? 'Normal' : 'Difícil'}
                  </p>
                )}
                {check.tomorrow && <p className="text-sm">Amanhã eu {check.tomorrow}</p>}
              </div>
            ) : (
              <>
                <p className="text-sm font-bold">Como foi o dia?</p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['bom', 'Foi bom'],
                    ['normal', 'Normal'],
                    ['dificil', 'Difícil'],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`mc-btn mn-mood-btn flex flex-col items-center gap-1 px-2 ${check.mood === id ? 'mc-btn-gold' : 'mc-btn-dark'}`}
                      onClick={() => { playClick(); setCheck((c) => ({ ...c, mood: id as DayMood })); }}
                    >
                      <img src={MOOD[id]} alt="" draggable={false} />
                      <span className="text-sm">{label}</span>
                    </button>
                  ))}
                </div>
                <label className="block text-sm">
                  Amanhã eu...
                  <input
                    value={check.tomorrow}
                    maxLength={80}
                    onChange={(e) => setCheck((c) => ({ ...c, tomorrow: e.target.value }))}
                    className="mc-slot w-full mt-1 px-3 py-2 text-white"
                    placeholder="Ex.: treinar bola cedo"
                  />
                </label>
              </>
            )}
            {tomorrow.length > 0 && (
              <p className="text-sm">Amanhã você tem: {tomorrow.map((i) => i.title).join(', ')}</p>
            )}
            {tomorrowTheme && (
              <p className="text-sm">Amanhã a prova é sobre {tomorrowTheme}</p>
            )}
          </div>
        )}
      </div>
    </ChildSheet>
  );
};

export default Casa;
