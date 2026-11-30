import React from 'react';
import { Bell, Edit2, Plus, Trash2 } from 'lucide-react';
import { AppSettings, RoutineReminder } from '../types';

interface RoutineViewProps {
  reminders: RoutineReminder[];
  settings: AppSettings;
  browserPermission: NotificationPermission | 'unsupported';
  onRequestBrowserPermission: () => void;
  onTestNotification: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onNewReminder: () => void;
  onEditReminder: (reminder: RoutineReminder) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
}

export const RoutineView: React.FC<RoutineViewProps> = ({
  reminders,
  settings,
  browserPermission,
  onRequestBrowserPermission,
  onTestNotification,
  onUpdateSettings,
  onNewReminder,
  onEditReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const sortedReminders = [...reminders].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Rotina Diária & Notificações
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure lembretes fixos para otimizar o dia de trabalho, pausas e transição automática de tarefas.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewReminder}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo Lembrete</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Reminders List */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Lembretes Programados
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {reminders.filter((r) => r.enabled).length} activos
            </span>
          </div>

          {sortedReminders.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Ainda não definiu lembretes diários.
              </p>
              <button
                type="button"
                onClick={onNewReminder}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Criar primeiro lembrete
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedReminders.map((r) => (
                <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0 mt-0.5">
                      {r.time}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          r.enabled
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500 line-through'
                        }`}
                      >
                        {r.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="capitalize">{r.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{r.days.join(', ')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleReminder(r.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                        r.enabled
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {r.enabled ? 'Activo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditReminder(r)}
                      aria-label="Editar lembrete"
                      className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(r.id)}
                      aria-label="Eliminar lembrete"
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Automation & Notification Settings */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Automação & Alertas no PC
          </h2>

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Transição automática ao mudar de dia
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Transfere automaticamente tarefas pendentes não concluídas para o novo dia ao abrir a aplicação.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ autoRolloverOnNewDay: !settings.autoRolloverOnNewDay })
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md border shrink-0 ${
                  settings.autoRolloverOnNewDay
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                    : 'bg-white text-slate-600 border-slate-300 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-700'
                }`}
              >
                {settings.autoRolloverOnNewDay ? 'Activado' : 'Desactivado'}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Notificações do Navegador (Desktop)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Mostra alertas no sistema operativo para prazos a expirar, reuniões e lembretes.
                </p>
              </div>
              {browserPermission === 'granted' ? (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ browserNotifications: !settings.browserNotifications })
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border shrink-0 ${
                    settings.browserNotifications
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-300 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-700'
                  }`}
                >
                  {settings.browserNotifications ? 'Activas' : 'Silenciadas'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequestBrowserPermission}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shrink-0"
                >
                  Permitir Alertas
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Hora habitual de fim de expediente
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Referência para revisão de tarefas pendentes.
                </p>
              </div>
              <input
                type="time"
                value={settings.workEndHour}
                onChange={(e) => onUpdateSettings({ workEndHour: e.target.value })}
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onTestNotification}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Testar Alerta de Notificação</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
