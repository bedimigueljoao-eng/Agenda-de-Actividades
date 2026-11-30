import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  CheckSquare,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Inbox,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavView } from '../types';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  unreadCount: number;
  importantCount: number;
  todayCount: number;
  unscheduledCount: number;
  meetingsTodayCount: number;
  activeTrainingsCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenNotifications: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  unreadCount,
  importantCount,
  todayCount,
  unscheduledCount,
  meetingsTodayCount,
  activeTrainingsCount,
  theme,
  onToggleTheme,
  onOpenNotifications,
  mobileOpen,
  onCloseMobile,
}) => {
  const dailyItems: {
    id: NavView;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    { id: 'hoje', label: 'Hoje & Foco', icon: <CheckSquare className="h-4 w-4" />, count: todayCount },
    { id: 'sem_data', label: 'Sem Data', icon: <Inbox className="h-4 w-4" />, count: unscheduledCount },
    { id: 'projectos', label: 'Projectos & Tarefas', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'reunioes', label: 'Reuniões', icon: <Users className="h-4 w-4" />, count: meetingsTodayCount },
    { id: 'importantes', label: 'Importantes & Prazos', icon: <AlertTriangle className="h-4 w-4" />, count: importantCount },
    { id: 'rotina', label: 'Rotina & Lembretes', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'relatorios', label: 'Relatório Semanal', icon: <FileSpreadsheet className="h-4 w-4" /> },
  ];

  const trainingItems: {
    id: NavView;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    {
      id: 'formacoes',
      label: 'Formações',
      icon: <GraduationCap className="h-4 w-4" />,
      count: activeTrainingsCount,
    },
    {
      id: 'analise_formacoes',
      label: 'Análise Formações',
      icon: <BarChart3 className="h-4 w-4" />,
    },
  ];

  const handleNav = (id: NavView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const renderNavItem = (item: { id: NavView; label: string; icon: React.ReactNode; count?: number }) => {
    const isActive = activeView === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNav(item.id)}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
          isActive
            ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          {item.icon}
          <span className="truncate">{item.label}</span>
        </span>
        {typeof item.count === 'number' && item.count > 0 && (
          <span
            className={`font-mono text-xs tabular-nums ${
              isActive ? 'text-slate-200 dark:text-blue-100' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-slate-800">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            Ritmo Diário
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Navegação principal" className="px-3 py-4 space-y-5">
          <div className="space-y-1">
            <div className="px-3 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
              Agenda & Trabalho
            </div>
            {dailyItems.map(renderNavItem)}
          </div>

          <div className="space-y-1 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="px-3 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
              Área de Formação
            </div>
            {trainingItems.map(renderNavItem)}
          </div>
        </nav>
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={() => {
            onOpenNotifications();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
        >
          <span className="flex items-center gap-2.5">
            <Bell className="h-4 w-4" />
            <span>Notificações</span>
          </span>
          {unreadCount > 0 && (
            <span className="font-mono text-xs tabular-nums font-semibold text-amber-600 dark:text-amber-400">
              {unreadCount} novas
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            <span>{theme === 'light' ? 'Modo Escuro' : 'Modo Claro'}</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{content}</div>
        </div>
      )}
    </>
  );
};
