import React, { useState } from 'react';
import { ArrowRight, Play, Plus, Pause, Check } from 'lucide-react';
import { ActiveTimer, Meeting, Project, RoutineReminder, Task, TaskPriority, TimeLog } from '../types';
import {
  formatClock,
  formatDatePT,
  formatFullDatePT,
  getCompletedLocalDate,
  getTodayISO,
  getTomorrowISO,
  getWeekdayKey,
  isDeadlineOverdue,
} from '../utils/dateUtils';
import { TaskRow } from '../components/TaskRow';

interface TodayViewProps {
  tasks: Task[];
  meetings: Meeting[];
  projects: Project[];
  reminders: RoutineReminder[];
  timeLogs: TimeLog[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onQuickAddTask: (data: {
    title: string;
    category: 'trabalho' | 'pessoal_empresa';
    priority: TaskPriority;
    deadlineDate?: string;
    projectId?: string;
  }) => void;
  onToggleComplete: (id: string) => void;
  onToggleTimerTask: (task: Task) => void;
  onToggleTimerMeeting: (meeting: Meeting) => void;
  onToggleCompleteMeeting: (id: string) => void;
  onMoveTomorrow: (id: string) => void;
  onMoveAllPendingToTomorrow: () => void;
  onReorderTasks: (orderedIds: string[]) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenNewTaskModal: () => void;
  onOpenNewMeetingModal: () => void;
  onNavigateView: (view: 'projectos' | 'reunioes' | 'importantes' | 'rotina') => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  tasks,
  meetings,
  projects,
  reminders,
  timeLogs,
  activeTimer,
  elapsedSessionSeconds,
  onQuickAddTask,
  onToggleComplete,
  onToggleTimerTask,
  onToggleTimerMeeting,
  onToggleCompleteMeeting,
  onMoveTomorrow,
  onMoveAllPendingToTomorrow,
  onReorderTasks,
  onEditTask,
  onDeleteTask,
  onOpenNewTaskModal,
  onOpenNewMeetingModal,
  onNavigateView,
}) => {
  const today = getTodayISO();
  const tomorrow = getTomorrowISO();
  const weekdayKey = getWeekdayKey();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<'trabalho' | 'pessoal_empresa'>('trabalho');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('media');
  const [quickDeadline, setQuickDeadline] = useState('');
  const [tabFilter, setTabFilter] = useState<'todas' | 'trabalho' | 'pessoal_empresa' | 'amanha'>('todas');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const isCompletedToday = (t: Task) =>
    t.completed && getCompletedLocalDate(t.completedAt, t.scheduledDate) === today;

  const todayTasks = tasks.filter((t) => {
    if (!t.scheduledDate || t.scheduledDate > today) return false;
    return !t.completed || isCompletedToday(t);
  });
  const tomorrowTasks = tasks.filter(
    (t) => t.scheduledDate === tomorrow && (!t.completed || isCompletedToday(t)),
  );

  const pendingTodayCount = todayTasks.filter((t) => !t.completed).length;
  const completedTodayCount = tasks.filter((t) => isCompletedToday(t)).length;

  const todayMeetings = meetings
    .filter((m) => m.date === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const importantPending = tasks
    .filter(
      (t) =>
        !t.completed &&
        (t.priority === 'alta' || isDeadlineOverdue(t.deadlineDate, t.deadlineTime, t.completed)),
    )
    .sort((a, b) => (a.deadlineDate || '9999').localeCompare(b.deadlineDate || '9999'));

  const todayReminders = reminders
    .filter((r) => r.enabled && r.days.includes(weekdayKey))
    .sort((a, b) => a.time.localeCompare(b.time));

  const loggedTodayBase = timeLogs
    .filter((l) => l.date === today)
    .reduce((acc, l) => acc + l.durationSeconds, 0);
  const totalTrackedToday = loggedTodayBase + (activeTimer ? elapsedSessionSeconds : 0);

  const sortTasks = (list: Task[]) =>
    [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.sortOrder ?? 999999) - (b.sortOrder ?? 999999);
    });

  const displayedList =
    tabFilter === 'amanha'
      ? sortTasks(tomorrowTasks)
      : sortTasks(
          todayTasks.filter((t) => (tabFilter === 'todas' ? true : t.category === tabFilter)),
        );

  const moveItem = (id: string, direction: -1 | 1) => {
    const ids = displayedList.map((t) => t.id);
    const idx = ids.indexOf(id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    onReorderTasks(copy);
  };

  const handleDrop = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = displayedList.map((t) => t.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...ids];
    const [removed] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, removed);
    onReorderTasks(copy);
    setDraggedId(null);
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask({
      title: quickTitle.trim(),
      category: quickCategory,
      priority: quickPriority,
      deadlineDate: quickDeadline || undefined,
    });
    setQuickTitle('');
    setQuickDeadline('');
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
            {formatFullDatePT(today)}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
            Painel de Trabalho & Rotina
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {pendingTodayCount > 0 && (
            <button
              type="button"
              onClick={onMoveAllPendingToTomorrow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>Passar pendentes para Amanhã</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewTaskModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova Actividade</span>
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cronometrado Hoje</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatClock(totalTrackedToday)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Registo acumulado do dia
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Actividades de Hoje</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {completedTodayCount} / {todayTasks.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {pendingTodayCount} por concluir
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Reuniões Hoje</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {todayMeetings.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {todayMeetings.filter((m) => !m.completed).length} agendadas
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Importantes / Prazos</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {importantPending.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Prioridade alta ou prazo próximo
          </div>
        </div>
      </div>

      {/* Fast inline creation bar (PC optimized) */}
      <form
        onSubmit={handleQuickSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Adicionar tarefa rápida para hoje (trabalho ou assunto pessoal na empresa)..."
          className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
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
          <input
            type="date"
            value={quickDeadline}
            onChange={(e) => setQuickDeadline(e.target.value)}
            title="Prazo limite (opcional)"
            className="px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            Adicionar
          </button>
        </div>
      </form>

      {/* Main 2-column desktop split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 columns: Today's & Tomorrow's Tasks */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Actividades do Dia
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Arraste ou use as setas para reorganizar a ordem de execução
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'todas', label: `Todas (${todayTasks.length})` },
                  {
                    id: 'trabalho',
                    label: `Trabalho (${todayTasks.filter((t) => t.category === 'trabalho').length})`,
                  },
                  {
                    id: 'pessoal_empresa',
                    label: `Pessoal (${todayTasks.filter((t) => t.category === 'pessoal_empresa').length})`,
                  },
                  { id: 'amanha', label: `Amanhã (${tomorrowTasks.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTabFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tabFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {displayedList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {tabFilter === 'amanha'
                  ? 'Nenhuma actividade agendada para amanhã.'
                  : 'Sem actividades nesta lista para hoje.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Use a barra acima para registar rapidamente uma tarefa de trabalho ou assunto pessoal.
              </p>
            </div>
          ) : (
            <div>
              {displayedList.map((task, idx) => (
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
                  canReorder
                  isFirst={idx === 0}
                  isLast={idx === displayedList.length - 1}
                  onMoveUp={(id) => moveItem(id, -1)}
                  onMoveDown={(id) => moveItem(id, 1)}
                  onDragStartTask={(id) => setDraggedId(id)}
                  onDropOnTask={handleDrop}
                />
              ))}
            </div>
          )}
        </section>

        {/* Right 5 columns: Meetings Today + Important Pending + Routine */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's Meetings */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Reuniões de Hoje
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateView('reunioes')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Ver todas
                </button>
                <button
                  type="button"
                  onClick={onOpenNewMeetingModal}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  + Agendar
                </button>
              </div>
            </div>

            {todayMeetings.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Sem reuniões marcadas para hoje.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayMeetings.map((m) => {
                  const isRunning =
                    activeTimer?.targetType === 'meeting' && activeTimer.targetId === m.id;
                  const secs = isRunning
                    ? activeTimer.accumulatedBeforeStart + elapsedSessionSeconds
                    : m.totalSeconds;
                  return (
                    <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {m.startTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{m.durationMinutes} min</span>
                          {m.locationOrLink && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{m.locationOrLink}</span>
                            </>
                          )}
                        </div>
                        <p
                          className={`text-sm font-medium mt-0.5 truncate ${
                            m.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {m.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {secs > 0 && (
                          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {formatClock(secs)}
                          </span>
                        )}
                        {!m.completed && (
                          <button
                            type="button"
                            onClick={() => onToggleTimerMeeting(m)}
                            title={isRunning ? 'Pausar cronómetro' : 'Cronometrar reunião'}
                            className={`p-1.5 rounded-md border transition-colors ${
                              isRunning
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleCompleteMeeting(m.id)}
                          title={m.completed ? 'Reabrir reunião' : 'Marcar realizada'}
                          className={`p-1.5 rounded-md border transition-colors ${
                            m.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Important Tasks Pending */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Importantes por Cumprir
              </h2>
              <button
                type="button"
                onClick={() => onNavigateView('importantes')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Abrir radar
              </button>
            </div>
            {importantPending.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Todas as tarefas prioritárias estão em dia.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {importantPending.slice(0, 5).map((t) => {
                  const overdue = isDeadlineOverdue(t.deadlineDate, t.deadlineTime, t.completed);
                  return (
                    <div key={t.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {t.title}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{t.category === 'trabalho' ? 'Trabalho' : 'Pessoal na empresa'}</span>
                          {t.deadlineDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={overdue ? 'font-medium text-red-600 dark:text-red-400' : ''}>
                                {overdue ? 'Vencida: ' : 'Prazo: '}
                                {formatDatePT(t.deadlineDate)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleComplete(t.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0"
                      >
                        Concluir
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Routine Reminders */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Rotina de Hoje
              </h2>
              <button
                type="button"
                onClick={() => onNavigateView('rotina')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Gerir lembretes
              </button>
            </div>
            {todayReminders.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Sem lembretes de rotina configurados para hoje.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayReminders.map((r) => (
                  <div key={r.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                        {r.time}
                      </span>
                      <span className="text-xs text-slate-700 dark:text-slate-300 truncate">{r.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 capitalize shrink-0">
                      {r.type}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
