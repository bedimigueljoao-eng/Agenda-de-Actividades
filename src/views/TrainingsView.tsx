import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { Training, TrainingStatus } from '../types';
import { formatDatePT, getTodayISO } from '../utils/dateUtils';

interface TrainingsViewProps {
  trainings: Training[];
  onNewTraining: () => void;
  onEditTraining: (training: Training) => void;
  onDeleteTraining: (id: string) => void;
  onChangeTrainingStatus: (id: string, status: TrainingStatus) => void;
  onAddTrainingTask: (trainingId: string, title: string, deadlineDate?: string) => void;
  onToggleTrainingTask: (trainingId: string, taskId: string) => void;
  onDeleteTrainingTask: (trainingId: string, taskId: string) => void;
  onReorderTrainingTasks: (trainingId: string, orderedTaskIds: string[]) => void;
  onUpdateTrainingTaskDeadline: (trainingId: string, taskId: string, deadlineDate?: string) => void;
}

const STATUS_LABEL: Record<TrainingStatus, string> = {
  planeada: 'Planeada',
  em_curso: 'Em Curso',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

export const TrainingsView: React.FC<TrainingsViewProps> = ({
  trainings,
  onNewTraining,
  onEditTraining,
  onDeleteTraining,
  onChangeTrainingStatus,
  onAddTrainingTask,
  onToggleTrainingTask,
  onDeleteTrainingTask,
  onReorderTrainingTasks,
  onUpdateTrainingTaskDeadline,
}) => {
  const [statusFilter, setStatusFilter] = useState<'todas' | TrainingStatus>('todas');
  const [selectedId, setSelectedId] = useState<string | null>(trainings[0]?.id || null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');

  const today = getTodayISO();

  const filtered = trainings.filter((t) =>
    statusFilter === 'todas' ? true : t.status === statusFilter,
  );

  const selectedTraining =
    trainings.find((t) => t.id === selectedId) || filtered[0] || null;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTraining || !newTaskTitle.trim()) return;
    onAddTrainingTask(selectedTraining.id, newTaskTitle.trim(), newTaskDeadline || undefined);
    setNewTaskTitle('');
    setNewTaskDeadline('');
  };

  const sortedTasks = selectedTraining
    ? [...selectedTraining.tasks].sort(
        (a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999),
      )
    : [];

  const moveTrainingTask = (taskId: string, dir: -1 | 1) => {
    if (!selectedTraining) return;
    const ids = sortedTasks.map((t) => t.id);
    const idx = ids.indexOf(taskId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onReorderTrainingTasks(selectedTraining.id, copy);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Gestão de Formações
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Crie formações, defina local, participantes e tarefas internas com prazos (gera alarme automático no dia seguinte se não forem cumpridas).
          </p>
        </div>

        <button
          type="button"
          onClick={onNewTraining}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nova Formação</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg w-fit">
        {(
          [
            { id: 'todas', label: `Todas (${trainings.length})` },
            {
              id: 'em_curso',
              label: `Em Curso (${trainings.filter((t) => t.status === 'em_curso').length})`,
            },
            {
              id: 'planeada',
              label: `Planeadas (${trainings.filter((t) => t.status === 'planeada').length})`,
            },
            {
              id: 'concluida',
              label: `Concluídas (${trainings.filter((t) => t.status === 'concluida').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === tab.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Trainings Directory */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Lista de Formações
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-400">{filtered.length}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Sem formações neste filtro.
              </p>
              <button
                type="button"
                onClick={onNewTraining}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Criar formação
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((tr) => {
                const isSelected = selectedTraining?.id === tr.id;
                const overdueTasks = tr.tasks.filter(
                  (task) => !task.completed && task.deadlineDate && task.deadlineDate < today,
                ).length;
                const doneTasks = tr.tasks.filter((task) => task.completed).length;

                return (
                  <div
                    key={tr.id}
                    className={`px-4 py-3.5 transition-colors ${
                      isSelected
                        ? 'bg-slate-100/90 dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(tr.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {tr.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <span
                            className={`font-medium ${
                              tr.status === 'em_curso'
                                ? 'text-blue-600 dark:text-blue-400'
                                : tr.status === 'concluida'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : ''
                            }`}
                          >
                            {STATUS_LABEL[tr.status]}
                          </span>
                          {tr.plannedDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{formatDatePT(tr.plannedDate)}</span>
                            </>
                          )}
                          {tr.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[140px]">{tr.location}</span>
                            </>
                          )}
                          {typeof tr.participantsCount === 'number' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {tr.participantsCount} part.
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <span className="font-mono tabular-nums">
                            Tarefas: {doneTasks}/{tr.tasks.length}
                          </span>
                          {overdueTasks > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                {overdueTasks} em atraso
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditTraining(tr)}
                          aria-label="Editar formação"
                          className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTraining(tr.id)}
                          aria-label="Eliminar formação"
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Selected Training Details & Internal Tasks */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {!selectedTraining ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Seleccione uma formação à esquerda ou crie uma nova para gerir as suas tarefas e prazos.
            </div>
          ) : (
            <div>
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {selectedTraining.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>
                        Início previsto:{' '}
                        {selectedTraining.plannedDate
                          ? formatDatePT(selectedTraining.plannedDate)
                          : 'Por definir'}
                      </span>
                      {selectedTraining.endDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Fim: {formatDatePT(selectedTraining.endDate)}</span>
                        </>
                      )}
                      {selectedTraining.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Local: {selectedTraining.location}</span>
                        </>
                      )}
                      {typeof selectedTraining.participantsCount === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Participantes: {selectedTraining.participantsCount}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <select
                    value={selectedTraining.status}
                    onChange={(e) =>
                      onChangeTrainingStatus(selectedTraining.id, e.target.value as TrainingStatus)
                    }
                    aria-label="Alterar estado da formação"
                    className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 shrink-0"
                  >
                    <option value="planeada">Planeada</option>
                    <option value="em_curso">Em Curso</option>
                    <option value="concluida">Concluída</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>

                {selectedTraining.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {selectedTraining.notes}
                  </p>
                )}
              </div>

              {/* Add task inside this training */}
              <form
                onSubmit={handleAddTask}
                className="p-4 bg-slate-50/70 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Nova tarefa desta formação (ex.: Preparar sala, Enviar certificados)..."
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  title="Prazo da tarefa (gera alarme no dia seguinte se não cumprida)"
                  className="px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
                >
                  Adicionar Tarefa
                </button>
              </form>

              {/* Training Tasks List */}
              {sortedTasks.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Esta formação ainda não tem tarefas definidas. Adicione tarefas acima com os respectivos prazos.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sortedTasks.map((task, idx) => {
                    const isOverdue =
                      !task.completed && task.deadlineDate && task.deadlineDate < today;
                    const isDueToday =
                      !task.completed && task.deadlineDate && task.deadlineDate === today;

                    return (
                      <div
                        key={task.id}
                        className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isOverdue ? 'bg-red-50/40 dark:bg-red-950/15' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onToggleTrainingTask(selectedTraining.id, task.id)}
                            aria-label={
                              task.completed ? 'Reabrir tarefa da formação' : 'Concluir tarefa da formação'
                            }
                            className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 hover:border-blue-500 bg-white dark:bg-slate-950'
                            }`}
                          >
                            {task.completed && <Check className="h-3.5 w-3.5" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs mt-1">
                              {isOverdue ? (
                                <span className="font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" />
                                  Alarme: prazo ultrapassado ({formatDatePT(task.deadlineDate)})
                                </span>
                              ) : isDueToday ? (
                                <span className="font-medium text-amber-600 dark:text-amber-400">
                                  Prazo termina hoje
                                </span>
                              ) : task.deadlineDate ? (
                                <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                  Prazo: {formatDatePT(task.deadlineDate)}
                                </span>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">Sem prazo definido</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 pl-8 sm:pl-0 shrink-0">
                          <input
                            type="date"
                            value={task.deadlineDate || ''}
                            onChange={(e) =>
                              onUpdateTrainingTaskDeadline(
                                selectedTraining.id,
                                task.id,
                                e.target.value || undefined,
                              )
                            }
                            aria-label="Alterar prazo da tarefa"
                            className="px-2 py-1 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300"
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveTrainingTask(task.id, -1)}
                            aria-label="Subir tarefa"
                            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sortedTasks.length - 1}
                            onClick={() => moveTrainingTask(task.id, 1)}
                            aria-label="Descer tarefa"
                            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTrainingTask(selectedTraining.id, task.id)}
                            aria-label="Eliminar tarefa da formação"
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
