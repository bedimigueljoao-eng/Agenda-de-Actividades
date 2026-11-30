import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Edit2,
  GripVertical,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import { ActiveTimer, Project, Task } from '../types';
import { formatClock, formatDatePT, isDeadlineOverdue } from '../utils/dateUtils';

interface TaskRowProps {
  task: Task;
  projects: Project[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onToggleComplete: (id: string) => void;
  onToggleTimer: (task: Task) => void;
  onMoveTomorrow: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  showScheduledDate?: boolean;
  // Reordering support
  canReorder?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onDragStartTask?: (id: string) => void;
  onDropOnTask?: (targetId: string) => void;
  // Quick schedule actions (for Sem Data tab)
  onAssignDate?: (id: string, dateISO: string) => void;
  quickScheduleActions?: { todayISO: string; tomorrowISO: string };
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  projects,
  activeTimer,
  elapsedSessionSeconds,
  onToggleComplete,
  onToggleTimer,
  onMoveTomorrow,
  onEdit,
  onDelete,
  showScheduledDate = false,
  canReorder = false,
  isFirst = false,
  isLast = false,
  onMoveUp,
  onMoveDown,
  onDragStartTask,
  onDropOnTask,
  onAssignDate,
  quickScheduleActions,
}) => {
  const isRunning = activeTimer?.targetType === 'task' && activeTimer.targetId === task.id;
  const displaySeconds = isRunning
    ? activeTimer.accumulatedBeforeStart + elapsedSessionSeconds
    : task.totalSeconds;

  const projectName = task.projectId
    ? projects.find((p) => p.id === task.projectId)?.name
    : undefined;

  const overdue = isDeadlineOverdue(task.deadlineDate, task.deadlineTime, task.completed);

  return (
    <div
      draggable={canReorder}
      onDragStart={() => onDragStartTask?.(task.id)}
      onDragOver={(e) => {
        if (canReorder) e.preventDefault();
      }}
      onDrop={(e) => {
        if (canReorder) {
          e.preventDefault();
          onDropOnTask?.(task.id);
        }
      }}
      className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 transition-colors ${
        isRunning
          ? 'bg-blue-50/60 dark:bg-blue-950/25'
          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        {canReorder && (
          <div className="flex items-center gap-0.5 mt-0.5 shrink-0">
            <span
              title="Arrastar para reordenar"
              className="cursor-grab active:cursor-grabbing p-0.5 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onToggleComplete(task.id)}
          aria-label={task.completed ? 'Reabrir actividade' : 'Marcar como concluída'}
          className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
            task.completed
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'border-slate-300 dark:border-slate-600 hover:border-blue-500 bg-white dark:bg-slate-950'
          }`}
        >
          {task.completed && <Check className="h-3.5 w-3.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-sm font-medium leading-snug ${
                task.completed
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span>{task.category === 'trabalho' ? 'Trabalho' : 'Pessoal na empresa'}</span>
            {projectName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[200px]">{projectName}</span>
              </>
            )}
            {task.priority === 'alta' && !task.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700 dark:text-amber-400">Importante</span>
              </>
            )}
            {showScheduledDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {task.scheduledDate ? `Agendada: ${formatDatePT(task.scheduledDate)}` : 'Sem data'}
                </span>
              </>
            )}
            {task.deadlineDate && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono tabular-nums ${
                    overdue ? 'font-semibold text-red-600 dark:text-red-400' : ''
                  }`}
                >
                  {overdue ? 'Prazo vencido: ' : 'Prazo: '}
                  {formatDatePT(task.deadlineDate)}
                  {task.deadlineTime ? ` ${task.deadlineTime}` : ''}
                </span>
              </>
            )}
            {task.rolloverCount > 0 && !task.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Transitada {task.rolloverCount}x
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 pl-8 sm:pl-0 shrink-0">
        {quickScheduleActions && onAssignDate && !task.completed && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAssignDate(task.id, quickScheduleActions.todayISO)}
              className="px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 rounded-md whitespace-nowrap"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => onAssignDate(task.id, quickScheduleActions.tomorrowISO)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
            >
              Amanhã
            </button>
            <input
              type="date"
              aria-label="Escolher outra data"
              title="Escolher data específica"
              onChange={(e) => {
                if (e.target.value) onAssignDate(task.id, e.target.value);
              }}
              className="px-2 py-1 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-xs tabular-nums ${
              isRunning
                ? 'font-semibold text-blue-700 dark:text-blue-400'
                : displaySeconds > 0
                ? 'text-slate-700 dark:text-slate-300'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {formatClock(displaySeconds)}
          </span>

          {!task.completed && (
            <button
              type="button"
              onClick={() => onToggleTimer(task)}
              aria-label={isRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
              title={isRunning ? 'Pausar cronómetro' : 'Cronometrar actividade'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                isRunning
                  ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isRunning ? 'Pausar' : 'Focar'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          {canReorder && (
            <>
              <button
                type="button"
                disabled={isFirst}
                onClick={() => onMoveUp?.(task.id)}
                title="Subir na lista"
                aria-label="Subir na lista"
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded-md transition-colors"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={() => onMoveDown?.(task.id)}
                title="Descer na lista"
                aria-label="Descer na lista"
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded-md transition-colors"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {!task.completed && task.scheduledDate && !quickScheduleActions && (
            <button
              type="button"
              onClick={() => onMoveTomorrow(task.id)}
              title="Passar para amanhã"
              aria-label="Passar para amanhã"
              className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Editar actividade"
            aria-label="Editar actividade"
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            title="Eliminar actividade"
            aria-label="Eliminar actividade"
            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
