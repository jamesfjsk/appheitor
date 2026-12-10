import React from 'react';
import { Task } from '../../types';
import { useData } from '../../contexts/DataContext';
import TaskItem from './TaskItem';
import { useClock } from '../../contexts/ClockContext';
import { extraVisibleOn } from '../../services/village/schedule';
import IconTabs from '../hud/IconTabs';
import { TROFEU } from '../../config/arte';

const MAP = '/assets/english/ui/map.webp';
const SUN = '/assets/english/ui/sun.webp';
const SUNSET = '/assets/english/ui/sunset.webp';
const MOON = '/assets/english/ui/moon.webp';
const TROPHY = TROFEU;

const isTaskAvailableToday = (task: Task, weekday: number): boolean => {
  switch (task.frequency) {
    case 'daily':
      return true;
    case 'weekday':
      return weekday >= 1 && weekday <= 5;
    case 'weekend':
      return weekday === 0 || weekday === 6;
    default:
      return true;
  }
};

const isTaskCompletedToday = (task: Task, today: string): boolean => {
  return task.status === 'done' && task.lastCompletedDate === today;
};

interface DailyChecklistProps {
  tasks: Task[];
  selectedPeriod: 'morning' | 'afternoon' | 'evening';
  onPeriodChange: (period: 'morning' | 'afternoon' | 'evening') => void;
  guidedMode?: boolean;
  onToggleGuidedMode?: () => void;
  focusTaskId?: string | null;
  onSetFocus?: (taskId: string) => void;
}

const DailyChecklist: React.FC<DailyChecklistProps> = ({
  tasks,
  selectedPeriod,
  onPeriodChange,
  guidedMode = false,
  onToggleGuidedMode,
  focusTaskId = null,
  onSetFocus,
}) => {
  const { completeTask } = useData();
  const { weekday, today, period: clockPeriod } = useClock();

  const getCurrentPeriod = (): 'morning' | 'afternoon' | 'evening' => clockPeriod;

  React.useEffect(() => {
    const currentPeriod = getCurrentPeriod();
    if (selectedPeriod !== currentPeriod) {
      onPeriodChange(currentPeriod);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- atualiza quando o Relógio da Vila muda de período
  }, [clockPeriod]);

  const periods = [
    { id: 'morning' as const, label: 'Manhã', icon: SUN },
    { id: 'afternoon' as const, label: 'Tarde', icon: SUNSET },
    { id: 'evening' as const, label: 'Noite', icon: MOON },
  ];

  const filteredTasks = tasks.filter(task => 
    task.period === selectedPeriod && 
    task.active === true &&
    task.status !== 'proposed' &&
    !task.optional &&
    isTaskAvailableToday(task, weekday)
  );
  const orderedTasks = [...filteredTasks];
  const extraTasks = tasks.filter((task) => extraVisibleOn(task, today) && isTaskAvailableToday(task, weekday));

  const completedTasks = orderedTasks.filter(task => isTaskCompletedToday(task, today)).length;
  const totalTasks = orderedTasks.length;
  const completionPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  
  const currentPeriod = getCurrentPeriod();
  const isCurrentPeriod = selectedPeriod === currentPeriod;
  
  // Guided mode: show only current incomplete task
  const currentTask = guidedMode 
    ? orderedTasks.find(task => !isTaskCompletedToday(task, today)) 
    : null;
  
  const tasksToShow = guidedMode && currentTask ? [currentTask] : orderedTasks;

  const handleCompleteTask = async (taskId: string, completed: boolean) => {
    // Only allow completion, not un-completion
    if (!completed) {
      return;
    }
    
    // Check if task is already completed today before proceeding
    const task = tasks.find(t => t.id === taskId);
    if (task && isTaskCompletedToday(task, today)) {
      return;
    }
    
    try {
      await completeTask(taskId);
    } catch (error) {
      console.error('❌ Erro ao completar tarefa:', error);
      // Error is already handled in DataContext
    }
  };
  
  const periodLabel =
    selectedPeriod === 'morning' ? 'Manhã' :
    selectedPeriod === 'afternoon' ? 'Tarde' : 'Noite';

  return (
    <section className="mn-casa-sheet p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <IconTabs
          size="sm"
          value={selectedPeriod}
          onChange={(id) => onPeriodChange(id)}
          tabs={periods.map((period) => ({ id: period.id, icon: period.icon, label: period.id === currentPeriod ? `${period.label} (agora)` : period.label }))}
        />
        {onToggleGuidedMode && (
          <button
            type="button"
            onClick={onToggleGuidedMode}
            className={`mc-btn min-h-[44px] px-4 font-bold ${guidedMode ? 'mc-btn-green' : 'mc-btn-wood'}`}
          >
            {guidedMode ? 'Modo guiado ligado' : 'Iniciar missões'}
          </button>
        )}
      </div>
      
      <div className="mb-4 flex items-center gap-3" aria-label={`${periodLabel}: ${completedTasks} de ${totalTasks}`}>
        <div className="mc-bar flex-1">
          <div
            className={`mc-bar-fill ${completionPercentage === 100 ? 'is-gold' : ''}`}
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
        <span className="mc-num">{completedTasks}/{totalTasks}</span>
      </div>
      
      {guidedMode && currentTask && (
        <div className="mc-row rounded p-3 mb-4">
          <span className="mc-lbl">
            Missão {filteredTasks.findIndex(t => t.id === currentTask.id) + 1} de {totalTasks}
          </span>
        </div>
      )}

      {extraTasks.length > 0 && (
        <div className="mb-3">
          <p className="text-sm font-bold mb-1">Extra · 2x material</p>
          {extraTasks.map((task, index) => (
            <TaskItem key={task.id} task={task} index={index} onComplete={handleCompleteTask} guidedMode={false} />
          ))}
        </div>
      )}

      <div className="space-y-2">
        {tasksToShow.length > 0 ? (
          tasksToShow.map((task, index) => (
            <TaskItem
              key={task.id}
              task={task}
              index={index}
              onComplete={handleCompleteTask}
              guidedMode={guidedMode}
              isFocus={focusTaskId === task.id}
              onSetFocus={onSetFocus}
            />
          ))
        ) : (
          <div className="mc-row rounded p-6 text-center mc-pop">
            <img
              src={isCurrentPeriod ? MAP : MOON}
              alt=""
              className="w-14 h-14 mx-auto mb-3 mc-pixel"
              draggable={false}
            />
            <p className="font-bold text-[17px]">
              {isCurrentPeriod
                ? 'Todas as missões deste período estão feitas.'
                : 'Nenhuma missão para este período ainda.'}
            </p>
            {!isCurrentPeriod && (
              <p className="text-[13px] mc-muted mt-2">
                Peça para o papai adicionar algumas missões.
              </p>
            )}
          </div>
        )}
      </div>

      {completedTasks === totalTasks && totalTasks > 0 && (
        <div className="mc-row is-done rounded p-4 text-center mc-pop mt-4">
          <img src={TROPHY} alt="" className="w-10 h-10 mx-auto mb-2 mc-pixel" draggable={false} />
          <p className="font-bold text-[17px]">Período completo</p>
          <p className="text-[13px] mc-muted mt-1">Você fez todas as missões deste período.</p>
        </div>
      )}
    </section>
  );
};

export default DailyChecklist;
