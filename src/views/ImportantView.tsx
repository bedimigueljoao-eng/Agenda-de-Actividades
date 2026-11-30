import React from 'react';
import { ActiveTimer, Project, Task } from '../types';
import { getTodayISO, isDeadlineOverdue } from '../utils/dateUtils';
import { TaskRow } from '../components/TaskRow';

interface ImportantViewProps {
  tasks: Task[];
  projects: Project[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onToggleComplete: (id: string) => void;
  onToggleTimerTask: (task: Task) => void;
  onMoveTomorrow: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export const ImportantView: React.FC<ImportantViewProps> = ({
  tasks,
  projects,
  activeTimer,
  elapsedSessionSeconds,
  onToggleComplete,
  onToggleTimerTask,
  onMoveTomorrow,
  onEditTask,
  onDeleteTask,
}) => {
  const today = getTodayISO();

  const pending = tasks.filter((t) => !t.completed);
  const overdueTasks = pending.filter((t) =>
    isDeadlineOverdue(t.deadlineDate, t.deadlineTime, t.completed),
  );
  const dueTodayOrSoon = pending.filter(
    (t) =>
      !isDeadlineOverdue(t.deadlineDate, t.deadlineTime, t.completed) &&
      t.deadlineDate &&
      t.deadlineDate >= today,
  );
  const highPriorityNoDeadline = pending.filter(
    (t) => t.priority === 'alta' && !t.deadlineDate,
  );

  const sections = [
    {
      title: 'Prazos Vencidos',
      subtitle: 'Tarefas cujo prazo limite já expirou e ainda estão por concluir.',
      items: overdueTasks,
      emptyText: 'Sem prazos vencidos. Excelente controlo.',
    },
    {
      title: 'Prazos Activos (Por Cumprir)',
      subtitle: 'Actividades com data limite definida, ordenadas da mais próxima para a mais distante.',
      items: [...dueTodayOrSoon].sort((a, b) =>
        (a.deadlineDate || '').localeCompare(b.deadlineDate || ''),
      ),
      emptyText: 'Nenhuma tarefa pendente com prazo próximo.',
    },
    {
      title: 'Prioridade Alta (Sem Prazo Fixo)',
      subtitle: 'Tarefas marcadas como importantes que requerem atenção prioritária.',
      items: highPriorityNoDeadline,
      emptyText: 'Nenhuma tarefa de alta prioridade sem prazo definido.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Tarefas Importantes & Radar de Prazos
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Acompanhe o que está vencido, próximo do limite e todas as prioridades críticas por cumprir.
        </p>
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <section
            key={section.title}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {section.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{section.subtitle}</p>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                {section.items.length}
              </span>
            </div>

            {section.items.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                {section.emptyText}
              </div>
            ) : (
              <div>
                {section.items.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    projects={projects}
                    activeTimer={activeTimer}
                    elapsedSessionSeconds={elapsedSessionSeconds}
                    onToggleComplete={onToggleComplete}
                    onToggleTimer={onToggleTimerTask}
                    onMoveTomorrow={onMoveTomorrow}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                    showScheduledDate
                  />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
