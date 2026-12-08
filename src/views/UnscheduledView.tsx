import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { ActiveTimer, Project, Task, TaskPriority } from '../types';
import { getCompletedLocalDate, getTodayISO, getTomorrowISO } from '../utils/dateUtils';
import { TaskRow } from '../components/TaskRow';

interface UnscheduledViewProps {
  tasks: Task[];
  projects: Project[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onQuickAddUnscheduled: (data: {
    title: string;
    category: 'trabalho' | 'pessoal_empresa';
    priority: TaskPriority;
    projectId?: string;
  }) => void;
  onAssignDate: (id: string, dateISO: string) => void;
  onReorderTasks: (orderedIds: string[]) => void;
  onToggleComplete: (id: string) => void;
  onToggleTimerTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenNewUnscheduledModal: () => void;
}

export const UnscheduledView: React.FC<UnscheduledViewProps> = ({
  tasks,
  projects,
  activeTimer,
  elapsedSessionSeconds,
  onQuickAddUnscheduled,
  onAssignDate,
  onReorderTasks,
  onToggleComplete,
  onToggleTimerTask,
  onEditTask,
  onDeleteTask,
  onOpenNewUnscheduledModal,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<'trabalho' | 'pessoal_empresa'>('trabalho');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('media');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const tomorrowISO = getTomorrowISO();

  const unscheduledTasks = tasks
    .filter(
      (t) =>
        !t.scheduledDate &&
        (!t.completed || getCompletedLocalDate(t.completedAt) === todayISO),
    )
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.sortOrder ?? 999999) - (b.sortOrder ?? 999999);
    });

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddUnscheduled({
      title: quickTitle.trim(),
      category: quickCategory,
      priority: quickPriority,
    });
    setQuickTitle('');
  };

  const moveItem = (id: string, direction: -1 | 1) => {
    const ids = unscheduledTasks.map((t) => t.id);
    const idx = ids.indexOf(id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    onReorderTasks(copy);
  };

  const handleDrop = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = unscheduledTasks.map((t) => t.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...ids];
    const [removed] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, removed);
    onReorderTasks(copy);
    setDraggedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Actividades Sem Data
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Guarde aqui actividades para decidir depois. Reorganize a ordem por arrasto ou setas e atribua para Hoje, Amanhã ou outra data quando desejar.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewUnscheduledModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nova Sem Data</span>
        </button>
      </div>

      {/* Quick add directly without date */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Registar actividade sem data definida..."
          className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center gap-2">
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as 'trabalho' | 'pessoal_empresa')}
            aria-label="Contexto"
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="trabalho">Trabalho</option>
            <option value="pessoal_empresa">Pessoal na empresa</option>
          </select>
          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
            aria-label="Prioridade"
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="normal">Normal</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 min-h-[36px]"
          >
            Guardar
          </button>
        </div>
      </form>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Lista em Espera (Arraste ou use as setas para ordenar)
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {unscheduledTasks.filter((t) => !t.completed).length} pendentes
          </span>
        </div>

        {unscheduledTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Não existem actividades sem data neste momento.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Qualquer tarefa criada sem data aparece aqui para poder organizar com calma.
            </p>
          </div>
        ) : (
          <div>
            {unscheduledTasks.map((task, idx) => (
              <TaskRow
                key={task.id}
                task={task}
                projects={projects}
                activeTimer={activeTimer}
                elapsedSessionSeconds={elapsedSessionSeconds}
                onToggleComplete={onToggleComplete}
                onToggleTimer={onToggleTimerTask}
                onMoveTomorrow={(id) => onAssignDate(id, tomorrowISO)}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
                canReorder
                isFirst={idx === 0}
                isLast={idx === unscheduledTasks.length - 1}
                onMoveUp={(id) => moveItem(id, -1)}
                onMoveDown={(id) => moveItem(id, 1)}
                onDragStartTask={(id) => setDraggedId(id)}
                onDropOnTask={handleDrop}
                onAssignDate={onAssignDate}
                quickScheduleActions={{ todayISO, tomorrowISO }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
