import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ACHADO_ON } from '../../config/achado';
import ComicBackdrop from '../common/ComicBackdrop';
import { useData } from '../../contexts/DataContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { usePunishment } from '../../contexts/PunishmentContext';
import { VillageProvider, useVillage } from '../../contexts/VillageContext';
import PunishmentModeScreen from './PunishmentModeScreen';
import DailyQuiz from './DailyQuiz';
import SurpriseMissionQuiz from './SurpriseMissionQuiz';
import LoadingSpinner from '../common/LoadingSpinner';
import { ReadyBoot, SceneBoot } from '../common/useDismissBoot';
import VillageHome from './village/VillageHome';
import Onboarding from './village/Onboarding';
import LevelUpModal from './village/LevelUpModal';
import { getTodayBrazil } from '../../utils/clock';
import { quizLockedFor } from '../../services/village/quizGate';
import { getAppVersion, touchHealth } from '../../services/observability';
import { useClock } from '../../contexts/ClockContext';
import { useSound } from '../../contexts/SoundContext';
import { useModules } from '../../hooks/useModules';
import { useBenchFree } from '../../hooks/useTestBench';
import { TEST_QUIZ_EVENT } from '../../services/testBench';
import TestBench from './TestBench';
import InspectorLens from './lab/InspectorLens';

/** Ensaio do Achado do Dia (?achado=trex). Some do jogo publicado. */
const FindPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).has('achado') ? React.lazy(() => import('./achado/FindPreview')) : null;

/** O Museu no lugar da prova (config/achado.ts). Desligado, nem é baixado. */
const Museum = ACHADO_ON ? React.lazy(() => import('./achado/Museum')) : null;

const VillageGate: React.FC<{
  selectedPeriod: 'morning' | 'afternoon' | 'evening';
  onPeriodChange: (p: 'morning' | 'afternoon' | 'evening') => void;
  guidedMode: boolean;
  onToggleGuidedMode: () => void;
  onOpenQuiz: () => void;
  quizLocked: boolean;
  findWaiting?: boolean;
  punished?: boolean;
}> = (props) => {
  const { village } = useVillage();
  const forceOnboard = import.meta.env.DEV && new URLSearchParams(window.location.search).get('onboard') === '1';
  if (!village.onboardedAt || forceOnboard) return <><ReadyBoot /><Onboarding /></>;
  return <><SceneBoot /><VillageHome {...props} /></>;
};

const VillageShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading } = useVillage();
  if (loading) return <LoadingSpinner />;
  return <>{children}</>;
};

const AfterOnboard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { village, loading } = useVillage();
  const { requestPermission, permission } = useNotifications();
  const forceOnboard = import.meta.env.DEV && new URLSearchParams(window.location.search).get('onboard') === '1';
  const ready = !loading && Boolean(village.onboardedAt) && !forceOnboard;
  useEffect(() => {
    if (!ready || permission !== 'default') return;
    const timer = setTimeout(() => { void requestPermission(); }, 3000);
    return () => clearTimeout(timer);
  }, [ready, permission, requestPermission]);
  if (!ready) return null;
  return <>{children}</>;
};

const HeroPanel: React.FC = () => {
  const { progress, loading } = useData();
  const { isPunished } = usePunishment();
  const { period: clockPeriod, today: clockToday } = useClock();
  const { setBgmWanted, setMusicDuck } = useSound();
  const modules = useModules();
  const free = useBenchFree();
  const [selectedPeriod, setSelectedPeriod] = useState<'morning' | 'afternoon' | 'evening'>(clockPeriod);
  const [guidedMode, setGuidedMode] = useState(false);
  const [showSurpriseMission, setShowSurpriseMission] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizRequestId, setQuizRequestId] = useState(0);
  const [punishOpen, setPunishOpen] = useState(false);

  useEffect(() => {
    setBgmWanted(modules.music);
    return () => setBgmWanted(false);
  }, [modules.music, setBgmWanted]);

  useEffect(() => {
    setMusicDuck('surprise', showSurpriseMission);
    return () => setMusicDuck('surprise', false);
  }, [showSurpriseMission, setMusicDuck]);

  useEffect(() => {
    setSelectedPeriod(clockPeriod);
  }, [clockPeriod]);

  useEffect(() => {
    if (!progress.userId) return;
    void touchHealth(progress.userId, 'appVersion', getAppVersion());
  }, [progress.userId]);

  useEffect(() => {
    if (!progress.userId) return;
    const quizKey = `quiz_completed_${progress.userId}_${getTodayBrazil()}`;
    // com o museu ligado, quem sabe do dia é ele
    if (!ACHADO_ON) setQuizCompleted(Boolean(localStorage.getItem(quizKey)));
  }, [progress.userId, clockToday]);

  const markQuizPending = useCallback(() => {
    if (!progress.userId) return;
    // no ensaio do museu a marca da prova de verdade fica como está
    if (!ACHADO_ON) localStorage.removeItem(`quiz_completed_${progress.userId}_${getTodayBrazil()}`);
    setQuizCompleted(false);
  }, [progress.userId]);

  const markQuizDone = useCallback(() => {
    if (!progress.userId) return;
    if (!ACHADO_ON) localStorage.setItem(`quiz_completed_${progress.userId}_${getTodayBrazil()}`, '1');
    setQuizCompleted(true);
  }, [progress.userId]);

  useEffect(() => {
    const onQuiz = () => markQuizDone();
    window.addEventListener(TEST_QUIZ_EVENT, onQuiz);
    return () => window.removeEventListener(TEST_QUIZ_EVENT, onQuiz);
  }, [markQuizDone]);

  if (loading) return <LoadingSpinner size="lg" />;

  const quizLocked = !free && (quizLockedFor({
    quizEnabled: progress.quizEnabled,
    quizRequired: progress.quizRequired,
    completed: quizCompleted,
  }) || (import.meta.env.DEV && new URLSearchParams(window.location.search).get('quiz') === 'lock'));

  return (
    <>
      <VillageProvider>
        <VillageShell>
          <div className="mn-child-scale mn-page relative">
            <ComicBackdrop className="is-quiet" />
            <div className="relative z-10 h-full">
              <VillageGate
                selectedPeriod={selectedPeriod}
                onPeriodChange={setSelectedPeriod}
                guidedMode={guidedMode}
                onToggleGuidedMode={() => setGuidedMode((v) => !v)}
                onOpenQuiz={() => setQuizRequestId((n) => n + 1)}
                quizLocked={quizLocked}
                findWaiting={ACHADO_ON && !quizCompleted && progress.quizEnabled !== false}
                punished={isPunished && !free}
              />
            </div>
            <TestBench />
          </div>
          <AfterOnboard>
            {Museum
              ? <React.Suspense fallback={null}><Museum onComplete={markQuizDone} onPending={markQuizPending} openRequested={quizRequestId} /></React.Suspense>
              : <DailyQuiz onComplete={markQuizDone} onPending={markQuizPending} openRequested={quizRequestId} />}
            <LevelUpModal />
            <InspectorLens />
            {FindPreview && <React.Suspense fallback={null}><FindPreview /></React.Suspense>}
          </AfterOnboard>
        </VillageShell>
      </VillageProvider>

      {isPunished && !free && !punishOpen && (
        <button type="button" className="fixed top-24 right-4 z-50 mc-btn mc-btn-stone min-h-[44px] px-3" onClick={() => setPunishOpen(true)}>
          Tarefas da punição
        </button>
      )}
      {punishOpen && <PunishmentModeScreen onClose={() => setPunishOpen(false)} />}
      <AnimatePresence>
        {showSurpriseMission && (
          <SurpriseMissionQuiz isOpen={showSurpriseMission} onClose={() => setShowSurpriseMission(false)} onComplete={() => setShowSurpriseMission(false)} />
        )}
      </AnimatePresence>
    </>
  );
};

export default HeroPanel;
