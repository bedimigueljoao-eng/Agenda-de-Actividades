import React, { useState } from 'react';
import { Edit2, FolderPlus, Plus, Search, Trash2 } from 'lucide-react';
import { ActiveTimer, Project, Task } from '../types';
import { formatClock, formatDatePT } from '../utils/dateUtils';
import { TaskRow } from '../components/TaskRow';

interface ProjectsTasksViewProps {
  projects: Project[];
  tasks: Task[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
  onNewTask: (projectId?: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onToggleTimerTask: (task: Task) => void;
  onMoveTomorrow: (id: string) => void;
}

export const ProjectsTasksView: React.FC<ProjectsTasksViewProps> = ({
  projects,
  tasks,
  activeTimer,
  elapsedSessionSeconds,
  onNewProject,
  onEditProject,
  onDeleteProject,
  onNewTask,
  onEditTask,
  onDeleteTask,
  onToggleComplete,
  onToggleTimerTask,
  onMoveTomorrow,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'pendentes' | 'concluidas' | 'todas'>('pendentes');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | 'trabalho' | 'pessoal_empresa'>('todas');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTasks = tasks.filter((t) => {
    if (selectedProjectId === 'sem_projecto' && t.projectId) return false;
    if (selectedProjectId !== 'todos' && selectedProjectId !== 'sem_projecto' && t.projectId !== selectedProjectId) {
      return false;
    }
    if (statusFilter === 'pendentes' && t.completed) return false;
    if (statusFilter === 'concluidas' && !t.completed) return false;
    if (categoryFilter !== 'todas' && t.category !== categoryFilter) return false;
    if (searchQuery.trim() && !t.title.toLowerCase().includes(searchQuery.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const selectedProject =
    selectedProjectId !== 'todos' && selectedProjectId !== 'sem_projecto'
      ? projects.find((p) => p.id === selectedProjectId)
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Projectos & Tarefas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize frentes de trabalho, prazos de entrega e tarefas associadas.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>Novo Projecto</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onNewTask(
                selectedProjectId !== 'todos' && selectedProjectId !== 'sem_projecto'
                  ? selectedProjectId
                  : undefined,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova Tarefa</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Projects directory */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Carteira de Projectos
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-400">{projects.length}</span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <button
              type="button"
              onClick={() => setSelectedProjectId('todos')}
              className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors ${
                selectedProjectId === 'todos'
                  ? 'bg-slate-100/90 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <span className="text-sm">Todos os projectos</span>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {tasks.filter((t) => !t.completed).length} pendentes
              </span>
            </button>

            {projects.map((p) => {
              const pTasks = tasks.filter((t) => t.projectId === p.id);
              const done = pTasks.filter((t) => t.completed).length;
              const secs = pTasks.reduce((acc, t) => acc + t.totalSeconds, 0);
              const isSelected = selectedProjectId === p.id;
              return (
                <div
                  key={p.id}
                  className={`px-4 py-3 transition-colors ${
                    isSelected
                      ? 'bg-slate-100/90 dark:bg-slate-800'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(p.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span>{p.area}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {done}/{pTasks.length} tarefas
                        </span>
                        {secs > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{formatClock(secs)}</span>
                          </>
                        )}
                      </div>
                      {p.deadline && (
                        <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                          Prazo: {formatDatePT(p.deadline)}
                        </p>
                      )}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditProject(p)}
                        aria-label="Editar projecto"
                        className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedProjectId === p.id) setSelectedProjectId('todos');
                          onDeleteProject(p.id);
                        }}
                        aria-label="Eliminar projecto"
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedProjectId('sem_projecto')}
              className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors ${
                selectedProjectId === 'sem_projecto'
                  ? 'bg-slate-100/90 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <span className="text-sm">Avulsas (sem projecto)</span>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {tasks.filter((t) => !t.projectId && !t.completed).length}
              </span>
            </button>
          </div>
        </aside>

        {/* Right column: Filtered task list */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            {selectedProject && (
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedProject.name}
                  </h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
                    Estado: {selectedProject.status}
                  </span>
                </div>
                {selectedProject.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{selectedProject.notes}</p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Procurar tarefa pelo nome..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'todas' | 'trabalho' | 'pessoal_empresa')
                  }
                  aria-label="Filtrar por categoria"
                  className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="todas">Todas categorias</option>
                  <option value="trabalho">Trabalho</option>
                  <option value="pessoal_empresa">Pessoal na empresa</option>
                </select>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                  {(
                    [
                      { id: 'pendentes', label: 'Pendentes' },
                      { id: 'concluidas', label: 'Concluídas' },
                      { id: 'todas', label: 'Todas' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        statusFilter === st.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nenhuma tarefa encontrada com os filtros actuais.
              </p>
              <button
                type="button"
                onClick={() =>
                  onNewTask(
                    selectedProjectId !== 'todos' && selectedProjectId !== 'sem_projecto'
                      ? selectedProjectId
                      : undefined,
                  )
                }
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Criar primeira tarefa
              </button>
            </div>
          ) : (
            <div>
              {filteredTasks.map((task) => (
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
      </div>
    </div>
  );
};
