import React from 'react';
import { Check, Pause, Play, Square, Timer } from 'lucide-react';
import { ActiveTimer, Meeting, Project, Task } from '../types';
import { formatClock } from '../utils/dateUtils';

interface ActiveTimerBarProps {
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  tasks: Task[];
  meetings: Meeting[];
  projects: Project[];
  onPauseTimer: () => void;
  onCompleteActive: () => void;
  onQuickStartTask: (taskId: string) => void;
}

export const ActiveTimerBar: React.FC<ActiveTimerBarProps> = ({
  activeTimer,
  elapsedSessionSeconds,
  tasks,
  meetings,
  projects,
  onPauseTimer,
  onCompleteActive,
  onQuickStartTask,
}) => {
  if (!activeTimer) {
    const nextPending = tasks.find((t) => !t.completed);
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Timer className="h-4 w-4 text-slate-400 shrink-0" />
          <div className="text-sm text-slate-600 dark:text-slate-300 truncate">
            Cronómetro parado.{' '}
            {nextPending ? (
              <span className="text-slate-500 dark:text-slate-400">
                Próxima actividade: <strong className="font-medium text-slate-800 dark:text-slate-200">{nextPending.title}</strong>
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Seleccione uma actividade abaixo para cronometrar.</span>
            )}
          </div>
        </div>
        {nextPending && (
          <button
            type="button"
            onClick={() => onQuickStartTask(nextPending.id)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Iniciar Cronómetro</span>
          </button>
        )}
      </div>
    );
  }

  const targetItem =
    activeTimer.targetType === 'task'
      ? tasks.find((t) => t.id === activeTimer.targetId)
      : meetings.find((m) => m.id === activeTimer.targetId);

  const project = targetItem?.projectId
    ? projects.find((p) => p.id === targetItem.projectId)?.name
    : undefined;

  const totalItemSeconds = activeTimer.accumulatedBeforeStart + elapsedSessionSeconds;

  return (
    <div className="bg-slate-900 dark:bg-slate-900 border border-slate-800 dark:border-blue-500/40 text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-medium text-blue-400">A cronometrar</span>
          <span aria-hidden="true">·</span>
          <span>{activeTimer.targetType === 'meeting' ? 'Reunião' : 'Actividade'}</span>
          {project && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{project}</span>
            </>
          )}
        </div>
        <p className="text-sm font-semibold text-white truncate mt-0.5">
          {targetItem ? targetItem.title : 'Actividade em curso'}
        </p>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="text-right">
          <div className="font-mono text-xl font-semibold tabular-nums tracking-tight text-white">
            {formatClock(elapsedSessionSeconds)}
          </div>
          <div className="font-mono text-[11px] tabular-nums text-slate-400">
            Total acumulado: {formatClock(totalItemSeconds)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPauseTimer}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            title="Pausar e guardar registo de tempo"
          >
            <Pause className="h-3.5 w-3.5" />
            <span>Pausar</span>
          </button>
          <button
            type="button"
            onClick={onCompleteActive}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            title="Concluir actividade e parar cronómetro"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Concluir</span>
          </button>
          <button
            type="button"
            onClick={onPauseTimer}
            aria-label="Parar cronómetro"
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
