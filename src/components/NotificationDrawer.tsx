import React from 'react';
import { ArrowRight, Bell, Check, Trash2, X } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  browserPermission: NotificationPermission | 'unsupported';
  onRequestBrowserPermission: () => void;
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onCompleteTaskFromNotif: (taskId: string, notifId: string) => void;
  onMoveTaskTomorrowFromNotif: (taskId: string, notifId: string) => void;
}

const TYPE_LABEL: Record<AppNotification['type'], string> = {
  prazo_vencido: 'Prazo vencido',
  prazo_hoje: 'Prazo pendente',
  reuniao: 'Reunião próxima',
  lembrete: 'Lembrete de rotina',
  rollover: 'Passagem automática',
  formacao_prazo: 'Alarme de formação',
};

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  notifications,
  browserPermission,
  onRequestBrowserPermission,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onCompleteTaskFromNotif,
  onMoveTaskTomorrowFromNotif,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-slate-700 dark:text-slate-200" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Central de Notificações
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar notificações"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Alertas do navegador:{' '}
            <strong className="font-medium text-slate-900 dark:text-slate-200">
              {browserPermission === 'granted'
                ? 'Activos'
                : browserPermission === 'denied'
                ? 'Bloqueados no browser'
                : browserPermission === 'unsupported'
                ? 'Não suportado'
                : 'Desactivados'}
            </strong>
          </span>
          {browserPermission === 'default' && (
            <button
              type="button"
              onClick={onRequestBrowserPermission}
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shrink-0"
            >
              Activar Alertas PC
            </button>
          )}
        </div>

        {notifications.length > 0 && (
          <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Marcar tudo como lido
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpar histórico</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Sem notificações pendentes
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Os avisos de prazos próximos, reuniões e lembretes da rotina aparecem aqui automaticamente.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-4 transition-colors ${
                  n.read ? 'bg-white dark:bg-slate-900 opacity-75' : 'bg-blue-50/40 dark:bg-blue-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={`font-medium ${
                      n.type === 'prazo_vencido'
                        ? 'text-red-600 dark:text-red-400'
                        : n.type === 'prazo_hoje' || n.type === 'reuniao'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {TYPE_LABEL[n.type]}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(n.createdAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {n.targetType === 'task' && n.targetId && (
                    <>
                      <button
                        type="button"
                        onClick={() => onCompleteTaskFromNotif(n.targetId!, n.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-md hover:bg-emerald-100"
                      >
                        <Check className="h-3 w-3" />
                        <span>Concluir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveTaskTomorrowFromNotif(n.targetId!, n.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        <ArrowRight className="h-3 w-3" />
                        <span>Passar para Amanhã</span>
                      </button>
                    </>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 ml-auto"
                    >
                      Marcar lida
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
