import React, { useState } from 'react';
import { Check, Edit2, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { ActiveTimer, Meeting, Project } from '../types';
import { formatClock, formatDatePT, getTodayISO } from '../utils/dateUtils';

interface MeetingsViewProps {
  meetings: Meeting[];
  projects: Project[];
  activeTimer: ActiveTimer | null;
  elapsedSessionSeconds: number;
  onNewMeeting: () => void;
  onEditMeeting: (meeting: Meeting) => void;
  onDeleteMeeting: (id: string) => void;
  onToggleCompleteMeeting: (id: string) => void;
  onToggleTimerMeeting: (meeting: Meeting) => void;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  meetings,
  projects,
  activeTimer,
  elapsedSessionSeconds,
  onNewMeeting,
  onEditMeeting,
  onDeleteMeeting,
  onToggleCompleteMeeting,
  onToggleTimerMeeting,
}) => {
  const [filter, setFilter] = useState<'proximas' | 'realizadas' | 'todas'>('proximas');
  const today = getTodayISO();

  const sorted = [...meetings]
    .filter((m) => {
      if (filter === 'proximas') return !m.completed && m.date >= today;
      if (filter === 'realizadas') return m.completed || m.date < today;
      return true;
    })
    .sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return cmp !== 0 ? cmp : a.startTime.localeCompare(b.startTime);
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Agenda de Reuniões
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Controle horários, alertas prévios e o tempo real gasto em cada reunião.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg">
            {(
              [
                { id: 'proximas', label: 'Próximas' },
                { id: 'realizadas', label: 'Realizadas / Passadas' },
                { id: 'todas', label: 'Todas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNewMeeting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agendar Reunião</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {sorted.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Nenhuma reunião encontrada neste filtro.
            </p>
            <button
              type="button"
              onClick={onNewMeeting}
              className="mt-3 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Agendar reunião
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.map((m) => {
              const projectName = m.projectId
                ? projects.find((p) => p.id === m.projectId)?.name
                : undefined;
              const isRunning =
                activeTimer?.targetType === 'meeting' && activeTimer.targetId === m.id;
              const secs = isRunning
                ? activeTimer.accumulatedBeforeStart + elapsedSessionSeconds
                : m.totalSeconds;

              return (
                <div
                  key={m.id}
                  className={`px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isRunning ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-24 shrink-0">
                      <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {m.startTime}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDatePT(m.date)}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          m.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {m.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span>{m.durationMinutes} min previstos</span>
                        {m.locationOrLink && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{m.locationOrLink}</span>
                          </>
                        )}
                        {projectName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{projectName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>Alerta {m.reminderMinutesBefore}m antes</span>
                      </div>
                      {(m.participants || m.notes) && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                          {m.participants ? `Participantes: ${m.participants}` : ''}
                          {m.participants && m.notes ? ' — ' : ''}
                          {m.notes || ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatClock(secs)}
                    </span>
                    {!m.completed && (
                      <button
                        type="button"
                        onClick={() => onToggleTimerMeeting(m)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          isRunning
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        <span>{isRunning ? 'Pausar' : 'Cronometrar'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleCompleteMeeting(m.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        m.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      <span>{m.completed ? 'Realizada' : 'Concluir'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditMeeting(m)}
                      aria-label="Editar reunião"
                      className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMeeting(m.id)}
                      aria-label="Eliminar reunião"
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md"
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
    </div>
  );
};
