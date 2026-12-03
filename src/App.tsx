import { useCallback, useEffect, useState } from 'react';
import { Bell, Menu, Plus, X } from 'lucide-react';
import {
  AppDataState,
  AppNotification,
  AppSettings,
  Meeting,
  NavView,
  Project,
  RoutineReminder,
  Task,
  TaskPriority,
  TimeLog,
  Training,
  TrainingStatus,
} from './types';
import {
  formatClock,
  getCurrentTimeHHMM,
  getTodayISO,
  getTomorrowISO,
  getWeekdayKey,
  isDeadlineOverdue,
  minutesBetweenNowAndTime,
} from './utils/dateUtils';
import {
  createId,
  exportBackupJSON,
  getEmptyData,
  loadAppState,
  performDailyRollover,
  saveAppState,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { ActiveTimerBar } from './components/ActiveTimerBar';
import { NotificationDrawer } from './components/NotificationDrawer';
import {
  MeetingModal,
  ProjectModal,
  ReminderModal,
  TaskModal,
  TrainingModal,
} from './components/Modals';
import { TodayView } from './views/TodayView';
import { UnscheduledView } from './views/UnscheduledView';
import { ProjectsTasksView } from './views/ProjectsTasksView';
import { MeetingsView } from './views/MeetingsView';
import { ImportantView } from './views/ImportantView';
import { TrainingsView } from './views/TrainingsView';
import { TrainingAnalysisView } from './views/TrainingAnalysisView';
import { RoutineView } from './views/RoutineView';
import { ReportsView } from './views/ReportsView';

export default function App() {
  const [state, setState] = useState<AppDataState>(() => loadAppState());
  const [activeView, setActiveView] = useState<NavView>('hoje');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState<{ id: string; title: string; message: string } | null>(null);

  // Modals state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskProjectId, setDefaultTaskProjectId] = useState<string | undefined>(undefined);
  const [defaultTaskUnscheduled, setDefaultTaskUnscheduled] = useState(false);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<RoutineReminder | null>(null);

  const [trainingModalOpen, setTrainingModalOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState<Training | null>(null);

  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  // Sync state to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Tick every second when timer is active
  const elapsedSessionSeconds = state.activeTimer
    ? Math.max(0, Math.floor((nowMs - state.activeTimer.startedAt) / 1000))
    : 0;

  useEffect(() => {
    if (!state.activeTimer) {
      document.title = 'Ritmo Diário — Organizador de Trabalho & Cronómetro';
      return;
    }
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [state.activeTimer]);

  useEffect(() => {
    if (!state.activeTimer) return;
    const target =
      state.activeTimer.targetType === 'task'
        ? state.tasks.find((t) => t.id === state.activeTimer?.targetId)
        : state.meetings.find((m) => m.id === state.activeTimer?.targetId);
    document.title = `${formatClock(elapsedSessionSeconds)} · ${target?.title || 'Cronómetro'} — Ritmo Diário`;
  }, [state.activeTimer, elapsedSessionSeconds, state.tasks, state.meetings]);

  const showToast = useCallback((title: string, message: string) => {
    const id = createId('toast');
    setToast({ id, title, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fireBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (
        state.settings.browserNotifications &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore browser environments where Notification constructor is restricted
        }
      }
    },
    [state.settings.browserNotifications],
  );

  // Automatic deadline, meeting, training next-day deadline alarm, routine reminder & midnight rollover monitor
  useEffect(() => {
    const evaluateAlertsAndRollover = () => {
      setState((prev) => {
        const next = performDailyRollover(prev);
        const today = getTodayISO();
        const nowHHMM = getCurrentTimeHHMM();
        const weekday = getWeekdayKey();
        const createdNotifs: AppNotification[] = [];
        let updatedReminders = next.reminders;

        const hasDedupe = (key: string) =>
          next.notifications.some((n) => n.dedupeKey === key) ||
          createdNotifs.some((n) => n.dedupeKey === key);

        // 1. Task deadlines overdue or due today soon
        for (const task of next.tasks) {
          if (task.completed || !task.deadlineDate) continue;

          if (isDeadlineOverdue(task.deadlineDate, task.deadlineTime, false)) {
            const key = `overdue_${task.id}_${today}`;
            if (!hasDedupe(key)) {
              createdNotifs.push({
                id: createId('notif'),
                type: 'prazo_vencido',
                dedupeKey: key,
                title: `Prazo vencido: ${task.title}`,
                message: `O prazo limite (${task.deadlineDate}${task.deadlineTime ? ' ' + task.deadlineTime : ''}) já foi ultrapassado.`,
                targetId: task.id,
                targetType: 'task',
                createdAt: new Date().toISOString(),
                read: false,
              });
            }
          } else if (task.deadlineDate === today) {
            const minsLeft = task.deadlineTime
              ? minutesBetweenNowAndTime(today, task.deadlineTime)
              : 999;
            if (!task.deadlineTime || (minsLeft >= 0 && minsLeft <= 120)) {
              const key = `duetoday_${task.id}_${today}`;
              if (!hasDedupe(key)) {
                createdNotifs.push({
                  id: createId('notif'),
                  type: 'prazo_hoje',
                  dedupeKey: key,
                  title: `Prazo hoje: ${task.title}`,
                  message: task.deadlineTime
                    ? `Vence hoje às ${task.deadlineTime} (faltam cerca de ${minsLeft} min).`
                    : 'Esta actividade tem prazo limite para hoje.',
                  targetId: task.id,
                  targetType: 'task',
                  createdAt: new Date().toISOString(),
                  read: false,
                });
              }
            }
          }
        }

        // 2. Training tasks not completed by deadline -> automatic alarm on the next day (today > deadlineDate)
        for (const training of next.trainings) {
          if (training.status === 'cancelada') continue;
          for (const trTask of training.tasks) {
            if (trTask.completed || !trTask.deadlineDate) continue;
            if (trTask.deadlineDate < today) {
              const key = `training_overdue_${training.id}_${trTask.id}_${today}`;
              if (!hasDedupe(key)) {
                createdNotifs.push({
                  id: createId('notif'),
                  type: 'formacao_prazo',
                  dedupeKey: key,
                  title: `Alarme de Formação: ${trTask.title}`,
                  message: `Da formação «${training.title}» — prazo era ${trTask.deadlineDate} e ainda não foi concluída.`,
                  targetId: training.id,
                  targetType: 'training',
                  createdAt: new Date().toISOString(),
                  read: false,
                });
              }
            }
          }
        }

        // 3. Upcoming meetings today
        for (const meeting of next.meetings) {
          if (meeting.completed || meeting.date !== today) continue;
          const minsLeft = minutesBetweenNowAndTime(meeting.date, meeting.startTime);
          if (minsLeft >= 0 && minsLeft <= meeting.reminderMinutesBefore) {
            const key = `meeting_${meeting.id}_${today}`;
            if (!hasDedupe(key)) {
              createdNotifs.push({
                id: createId('notif'),
                type: 'reuniao',
                dedupeKey: key,
                title: `Reunião em ${minsLeft <= 1 ? 'instantes' : minsLeft + ' min'}: ${meeting.title}`,
                message: `Marcada para as ${meeting.startTime}${meeting.locationOrLink ? ' · ' + meeting.locationOrLink : ''}.`,
                targetId: meeting.id,
                targetType: 'meeting',
                createdAt: new Date().toISOString(),
                read: false,
              });
            }
          }
        }

        // 4. Routine reminders
        let remindersChanged = false;
        updatedReminders = next.reminders.map((rem) => {
          if (!rem.enabled || !rem.days.includes(weekday) || rem.lastTriggeredDate === today) {
            return rem;
          }
          if (nowHHMM >= rem.time) {
            const minsSince = -minutesBetweenNowAndTime(today, rem.time);
            if (minsSince >= 0 && minsSince <= 10) {
              const key = `rem_${rem.id}_${today}`;
              if (!hasDedupe(key)) {
                createdNotifs.push({
                  id: createId('notif'),
                  type: 'lembrete',
                  dedupeKey: key,
                  title: 'Lembrete de Rotina Diária',
                  message: `${rem.time} — ${rem.title}`,
                  targetId: rem.id,
                  targetType: 'routine',
                  createdAt: new Date().toISOString(),
                  read: false,
                });
              }
              remindersChanged = true;
              return { ...rem, lastTriggeredDate: today };
            }
          }
          return rem;
        });

        if (createdNotifs.length === 0 && !remindersChanged && next === prev) {
          return prev;
        }

        if (createdNotifs.length > 0) {
          const first = createdNotifs[0];
          setTimeout(() => {
            showToast(first.title, first.message);
            fireBrowserNotification(first.title, first.message);
          }, 0);
        }

        return {
          ...next,
          reminders: updatedReminders,
          notifications: [...createdNotifs, ...next.notifications].slice(0, 60),
        };
      });
    };

    evaluateAlertsAndRollover();
    const interval = setInterval(evaluateAlertsAndRollover, 20000);
    const onFocus = () => evaluateAlertsAndRollover();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fireBrowserNotification, showToast]);

  // Helper to commit active timer into state
  const commitActiveTimer = (prev: AppDataState): AppDataState => {
    if (!prev.activeTimer) return prev;
    const elapsed = Math.max(0, Math.floor((Date.now() - prev.activeTimer.startedAt) / 1000));
    const today = getTodayISO();
    const endedAt = new Date().toISOString();
    const startedAtIso = new Date(prev.activeTimer.startedAt).toISOString();

    let nextTasks = prev.tasks;
    let nextMeetings = prev.meetings;
    const newLogs: TimeLog[] = [...prev.timeLogs];

    if (prev.activeTimer.targetType === 'task') {
      const target = prev.tasks.find((t) => t.id === prev.activeTimer?.targetId);
      if (target && elapsed > 0) {
        nextTasks = prev.tasks.map((t) =>
          t.id === target.id ? { ...t, totalSeconds: t.totalSeconds + elapsed } : t,
        );
        newLogs.unshift({
          id: createId('log'),
          targetId: target.id,
          targetType: 'task',
          targetTitle: target.title,
          category: target.category,
          projectId: target.projectId,
          date: today,
          startedAt: startedAtIso,
          endedAt,
          durationSeconds: elapsed,
        });
      }
    } else {
      const target = prev.meetings.find((m) => m.id === prev.activeTimer?.targetId);
      if (target && elapsed > 0) {
        nextMeetings = prev.meetings.map((m) =>
          m.id === target.id ? { ...m, totalSeconds: m.totalSeconds + elapsed } : m,
        );
        newLogs.unshift({
          id: createId('log'),
          targetId: target.id,
          targetType: 'meeting',
          targetTitle: target.title,
          category: 'reuniao',
          projectId: target.projectId,
          date: today,
          startedAt: startedAtIso,
          endedAt,
          durationSeconds: elapsed,
        });
      }
    }

    return {
      ...prev,
      tasks: nextTasks,
      meetings: nextMeetings,
      timeLogs: newLogs,
      activeTimer: null,
    };
  };

  const handleToggleTimerTask = (task: Task) => {
    setNowMs(Date.now());
    setState((prev) => {
      const isSame =
        prev.activeTimer?.targetType === 'task' && prev.activeTimer.targetId === task.id;
      const settled = commitActiveTimer(prev);
      if (isSame) return settled;

      const updatedTask = settled.tasks.find((t) => t.id === task.id) || task;
      return {
        ...settled,
        activeTimer: {
          targetId: task.id,
          targetType: 'task',
          startedAt: Date.now(),
          accumulatedBeforeStart: updatedTask.totalSeconds,
        },
      };
    });
  };

  const handleToggleTimerMeeting = (meeting: Meeting) => {
    setNowMs(Date.now());
    setState((prev) => {
      const isSame =
        prev.activeTimer?.targetType === 'meeting' && prev.activeTimer.targetId === meeting.id;
      const settled = commitActiveTimer(prev);
      if (isSame) return settled;

      const updatedMeeting = settled.meetings.find((m) => m.id === meeting.id) || meeting;
      return {
        ...settled,
        activeTimer: {
          targetId: meeting.id,
          targetType: 'meeting',
          startedAt: Date.now(),
          accumulatedBeforeStart: updatedMeeting.totalSeconds,
        },
      };
    });
  };

  const handlePauseTimer = () => {
    setState((prev) => commitActiveTimer(prev));
  };

  const handleCompleteActive = () => {
    setState((prev) => {
      if (!prev.activeTimer) return prev;
      const { targetId, targetType } = prev.activeTimer;
      const settled = commitActiveTimer(prev);
      if (targetType === 'task') {
        return {
          ...settled,
          tasks: settled.tasks.map((t) =>
            t.id === targetId
              ? { ...t, completed: true, completedAt: new Date().toISOString() }
              : t,
          ),
        };
      }
      return {
        ...settled,
        meetings: settled.meetings.map((m) =>
          m.id === targetId ? { ...m, completed: true } : m,
        ),
      };
    });
  };

  // Task CRUD & Ordering
  const nextSortOrder = (tasks: Task[]) =>
    tasks.reduce((max, t) => Math.max(max, t.sortOrder ?? 0), 0) + 1;

  const handleQuickAddTask = (data: {
    title: string;
    category: 'trabalho' | 'pessoal_empresa';
    priority: TaskPriority;
    deadlineDate?: string;
    projectId?: string;
  }) => {
    setState((prev) => {
      const newTask: Task = {
        id: createId('task'),
        title: data.title,
        category: data.category,
        priority: data.priority,
        projectId: data.projectId,
        scheduledDate: getTodayISO(),
        deadlineDate: data.deadlineDate,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        sortOrder: nextSortOrder(prev.tasks),
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tasks: [newTask, ...prev.tasks] };
    });
  };

  const handleQuickAddUnscheduled = (data: {
    title: string;
    category: 'trabalho' | 'pessoal_empresa';
    priority: TaskPriority;
    projectId?: string;
  }) => {
    setState((prev) => {
      const newTask: Task = {
        id: createId('task'),
        title: data.title,
        category: data.category,
        priority: data.priority,
        projectId: data.projectId,
        scheduledDate: undefined,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        sortOrder: nextSortOrder(prev.tasks),
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tasks: [newTask, ...prev.tasks] };
    });
  };

  const handleSaveTask = (
    data: Omit<Task, 'id' | 'createdAt' | 'rolloverCount' | 'totalSeconds' | 'completed' | 'completedAt'>,
    editId?: string,
  ) => {
    setState((prev) => {
      if (editId) {
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === editId ? { ...t, ...data } : t)),
        };
      }
      const created: Task = {
        id: createId('task'),
        ...data,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        sortOrder: nextSortOrder(prev.tasks),
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tasks: [created, ...prev.tasks] };
    });
  };

  const handleReorderTasks = (orderedIds: string[]) => {
    setState((prev) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, index) => orderMap.set(id, index + 1));
      const baseOffset = orderedIds.length + 1;
      let extra = 0;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (orderMap.has(t.id)) {
            return { ...t, sortOrder: orderMap.get(t.id)! };
          }
          extra += 1;
          return { ...t, sortOrder: baseOffset + extra };
        }),
      };
    });
  };

  const handleAssignTaskDate = (id: string, dateISO: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, scheduledDate: dateISO } : t)),
    }));
    const todayISO = getTodayISO();
    const tomorrowISO = getTomorrowISO();
    const label =
      dateISO === todayISO ? 'Hoje' : dateISO === tomorrowISO ? 'Amanhã' : dateISO;
    showToast('Data atribuída', `Actividade agendada para ${label}.`);
  };

  const handleToggleCompleteTask = (id: string) => {
    setState((prev) => {
      const isRunningThis =
        prev.activeTimer?.targetType === 'task' && prev.activeTimer.targetId === id;
      const base = isRunningThis ? commitActiveTimer(prev) : prev;
      return {
        ...base,
        tasks: base.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: !t.completed,
                completedAt: !t.completed ? new Date().toISOString() : undefined,
              }
            : t,
        ),
      };
    });
  };

  const handleMoveTaskTomorrow = (id: string) => {
    const tomorrow = getTomorrowISO();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? { ...t, scheduledDate: tomorrow, rolloverCount: t.rolloverCount + 1 }
          : t,
      ),
    }));
    showToast('Actividade reagendada', 'A tarefa foi transferida para o plano de Amanhã.');
  };

  const handleMoveAllPendingToTomorrow = () => {
    const today = getTodayISO();
    const tomorrow = getTomorrowISO();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (!t.completed && t.scheduledDate && t.scheduledDate <= today) {
          return { ...t, scheduledDate: tomorrow, rolloverCount: t.rolloverCount + 1 };
        }
        return t;
      }),
    }));
    showToast(
      'Transição concluída',
      'As tarefas pendentes de hoje foram transferidas para Amanhã.',
    );
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      const isRunning = prev.activeTimer?.targetType === 'task' && prev.activeTimer.targetId === id;
      const shouldDiscardTime = !target?.completed;
      const base = isRunning && !shouldDiscardTime ? commitActiveTimer(prev) : prev;
      return {
        ...base,
        activeTimer: isRunning && shouldDiscardTime ? null : base.activeTimer,
        tasks: base.tasks.filter((t) => t.id !== id),
        timeLogs: shouldDiscardTime
          ? base.timeLogs.filter((log) => log.targetId !== id)
          : base.timeLogs,
      };
    });
  };

  // Project CRUD
  const handleSaveProject = (data: Omit<Project, 'id' | 'createdAt'>, editId?: string) => {
    setState((prev) => {
      if (editId) {
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === editId ? { ...p, ...data } : p)),
        };
      }
      const created: Project = {
        id: createId('proj'),
        ...data,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, projects: [created, ...prev.projects] };
    });
  };

  const handleDeleteProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
      tasks: prev.tasks.map((t) => (t.projectId === id ? { ...t, projectId: undefined } : t)),
      meetings: prev.meetings.map((m) => (m.projectId === id ? { ...m, projectId: undefined } : m)),
    }));
  };

  // Meeting CRUD
  const handleSaveMeeting = (
    data: Omit<Meeting, 'id' | 'createdAt' | 'totalSeconds' | 'completed'>,
    editId?: string,
  ) => {
    setState((prev) => {
      if (editId) {
        return {
          ...prev,
          meetings: prev.meetings.map((m) => (m.id === editId ? { ...m, ...data } : m)),
        };
      }
      const created: Meeting = {
        id: createId('meet'),
        ...data,
        completed: false,
        totalSeconds: 0,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, meetings: [created, ...prev.meetings] };
    });
  };

  const handleToggleCompleteMeeting = (id: string) => {
    setState((prev) => {
      const isRunning =
        prev.activeTimer?.targetType === 'meeting' && prev.activeTimer.targetId === id;
      const base = isRunning ? commitActiveTimer(prev) : prev;
      return {
        ...base,
        meetings: base.meetings.map((m) =>
          m.id === id ? { ...m, completed: !m.completed } : m,
        ),
      };
    });
  };

  const handleDeleteMeeting = (id: string) => {
    setState((prev) => {
      const target = prev.meetings.find((m) => m.id === id);
      const isRunning =
        prev.activeTimer?.targetType === 'meeting' && prev.activeTimer.targetId === id;
      const shouldDiscardTime = !target?.completed;
      const base = isRunning && !shouldDiscardTime ? commitActiveTimer(prev) : prev;
      return {
        ...base,
        activeTimer: isRunning && shouldDiscardTime ? null : base.activeTimer,
        meetings: base.meetings.filter((m) => m.id !== id),
        timeLogs: shouldDiscardTime
          ? base.timeLogs.filter((log) => log.targetId !== id)
          : base.timeLogs,
      };
    });
  };

  // Training CRUD & Internal Training Tasks
  const handleSaveTraining = (
    data: Omit<Training, 'id' | 'createdAt' | 'tasks'>,
    editId?: string,
  ) => {
    setState((prev) => {
      if (editId) {
        return {
          ...prev,
          trainings: prev.trainings.map((tr) => (tr.id === editId ? { ...tr, ...data } : tr)),
        };
      }
      const created: Training = {
        id: createId('form'),
        ...data,
        tasks: [],
        createdAt: new Date().toISOString(),
      };
      return { ...prev, trainings: [created, ...prev.trainings] };
    });
  };

  const handleDeleteTraining = (id: string) => {
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.filter((tr) => tr.id !== id),
    }));
  };

  const handleChangeTrainingStatus = (id: string, status: TrainingStatus) => {
    const todayISO = getTodayISO();
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) =>
        tr.id === id
          ? {
              ...tr,
              status,
              completedAt:
                status === 'concluida' ? tr.completedAt || tr.endDate || todayISO : undefined,
            }
          : tr,
      ),
    }));
  };

  const handleAddTrainingTask = (
    trainingId: string,
    title: string,
    deadlineDate?: string,
  ) => {
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) => {
        if (tr.id !== trainingId) return tr;
        const maxOrder = tr.tasks.reduce((m, tk) => Math.max(m, tk.sortOrder ?? 0), 0);
        return {
          ...tr,
          tasks: [
            ...tr.tasks,
            {
              id: createId('ft'),
              title,
              deadlineDate,
              completed: false,
              sortOrder: maxOrder + 1,
            },
          ],
        };
      }),
    }));
  };

  const handleToggleTrainingTask = (trainingId: string, taskId: string) => {
    const todayISO = getTodayISO();
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) => {
        if (tr.id !== trainingId) return tr;
        return {
          ...tr,
          tasks: tr.tasks.map((tk) =>
            tk.id === taskId
              ? {
                  ...tk,
                  completed: !tk.completed,
                  completedAt: !tk.completed ? todayISO : undefined,
                }
              : tk,
          ),
        };
      }),
    }));
  };

  const handleDeleteTrainingTask = (trainingId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) =>
        tr.id === trainingId
          ? { ...tr, tasks: tr.tasks.filter((tk) => tk.id !== taskId) }
          : tr,
      ),
    }));
  };

  const handleReorderTrainingTasks = (trainingId: string, orderedTaskIds: string[]) => {
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) => {
        if (tr.id !== trainingId) return tr;
        const map = new Map<string, number>();
        orderedTaskIds.forEach((id, idx) => map.set(id, idx + 1));
        return {
          ...tr,
          tasks: tr.tasks.map((tk) => ({
            ...tk,
            sortOrder: map.get(tk.id) ?? tk.sortOrder,
          })),
        };
      }),
    }));
  };

  const handleUpdateTrainingTaskDeadline = (
    trainingId: string,
    taskId: string,
    deadlineDate?: string,
  ) => {
    setState((prev) => ({
      ...prev,
      trainings: prev.trainings.map((tr) =>
        tr.id === trainingId
          ? {
              ...tr,
              tasks: tr.tasks.map((tk) =>
                tk.id === taskId ? { ...tk, deadlineDate } : tk,
              ),
            }
          : tr,
      ),
    }));
  };

  // Reminder CRUD
  const handleSaveReminder = (
    data: Omit<RoutineReminder, 'id' | 'lastTriggeredDate'>,
    editId?: string,
  ) => {
    setState((prev) => {
      if (editId) {
        return {
          ...prev,
          reminders: prev.reminders.map((r) => (r.id === editId ? { ...r, ...data } : r)),
        };
      }
      const created: RoutineReminder = {
        id: createId('rem'),
        ...data,
      };
      return { ...prev, reminders: [...prev.reminders, created] };
    });
  };

  const handleToggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  // Notifications & Settings
  const handleRequestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setBrowserPermission(result);
    if (result === 'granted') {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, browserNotifications: true },
      }));
      showToast('Alertas activados', 'Receberá notificações automáticas de prazos, reuniões e formações.');
    }
  };

  const handleTestNotification = () => {
    const title = 'Teste de Lembrete — Ritmo Diário';
    const message = 'As notificações de prazos pendentes, reuniões, formações e rotina estão operacionais.';
    showToast(title, message);
    fireBrowserNotification(title, message);
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleImportBackupJSON = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as AppDataState;
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.projects)) {
        showToast('Erro na importação', 'O ficheiro seleccionado não é um backup válido.');
        return;
      }
      setState(
        performDailyRollover({
          ...parsed,
          trainings: Array.isArray(parsed.trainings) ? parsed.trainings : [],
        }),
      );
      showToast('Backup restaurado', 'Os seus projectos, tarefas, formações e registos foram carregados.');
    } catch {
      showToast('Erro na importação', 'Não foi possível ler o ficheiro JSON.');
    }
  };

  const today = getTodayISO();
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const todayPendingCount = state.tasks.filter(
    (t) => !t.completed && Boolean(t.scheduledDate) && t.scheduledDate! <= today,
  ).length;
  const unscheduledCount = state.tasks.filter((t) => !t.completed && !t.scheduledDate).length;
  const meetingsTodayCount = state.meetings.filter((m) => !m.completed && m.date === today).length;
  const activeTrainingsCount = state.trainings.filter((tr) => tr.status === 'em_curso').length;
  const importantCount = state.tasks.filter(
    (t) =>
      !t.completed &&
      (t.priority === 'alta' || isDeadlineOverdue(t.deadlineDate, t.deadlineTime, t.completed)),
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar & Mobile Drawer */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        unreadCount={unreadCount}
        importantCount={importantCount}
        todayCount={todayPendingCount}
        unscheduledCount={unscheduledCount}
        meetingsTodayCount={meetingsTodayCount}
        activeTrainingsCount={activeTrainingsCount}
        theme={state.settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: state.settings.theme === 'light' ? 'dark' : 'light' })
        }
        onOpenNotifications={() => setNotificationsOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Mobile Compact Header (strictly <=15% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menu"
            className="p-2 -ml-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            Ritmo Diário
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="Notificações"
            className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setDefaultTaskProjectId(undefined);
              setDefaultTaskUnscheduled(activeView === 'sem_data');
              setTaskModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
        <ActiveTimerBar
          activeTimer={state.activeTimer}
          elapsedSessionSeconds={elapsedSessionSeconds}
          tasks={state.tasks}
          meetings={state.meetings}
          projects={state.projects}
          onPauseTimer={handlePauseTimer}
          onCompleteActive={handleCompleteActive}
          onQuickStartTask={(taskId) => {
            const target = state.tasks.find((t) => t.id === taskId);
            if (target) handleToggleTimerTask(target);
          }}
        />

        {activeView === 'hoje' && (
          <TodayView
            tasks={state.tasks}
            meetings={state.meetings}
            projects={state.projects}
            reminders={state.reminders}
            timeLogs={state.timeLogs}
            activeTimer={state.activeTimer}
            elapsedSessionSeconds={elapsedSessionSeconds}
            onQuickAddTask={handleQuickAddTask}
            onToggleComplete={handleToggleCompleteTask}
            onToggleTimerTask={handleToggleTimerTask}
            onToggleTimerMeeting={handleToggleTimerMeeting}
            onToggleCompleteMeeting={handleToggleCompleteMeeting}
            onMoveTomorrow={handleMoveTaskTomorrow}
            onMoveAllPendingToTomorrow={handleMoveAllPendingToTomorrow}
            onReorderTasks={handleReorderTasks}
            onEditTask={(t) => {
              setEditingTask(t);
              setDefaultTaskUnscheduled(false);
              setTaskModalOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
            onOpenNewTaskModal={() => {
              setEditingTask(null);
              setDefaultTaskProjectId(undefined);
              setDefaultTaskUnscheduled(false);
              setTaskModalOpen(true);
            }}
            onOpenNewMeetingModal={() => {
              setEditingMeeting(null);
              setMeetingModalOpen(true);
            }}
            onNavigateView={(v) => setActiveView(v)}
          />
        )}

        {activeView === 'sem_data' && (
          <UnscheduledView
            tasks={state.tasks}
            projects={state.projects}
            activeTimer={state.activeTimer}
            elapsedSessionSeconds={elapsedSessionSeconds}
            onQuickAddUnscheduled={handleQuickAddUnscheduled}
            onAssignDate={handleAssignTaskDate}
            onReorderTasks={handleReorderTasks}
            onToggleComplete={handleToggleCompleteTask}
            onToggleTimerTask={handleToggleTimerTask}
            onEditTask={(t) => {
              setEditingTask(t);
              setDefaultTaskUnscheduled(true);
              setTaskModalOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
            onOpenNewUnscheduledModal={() => {
              setEditingTask(null);
              setDefaultTaskProjectId(undefined);
              setDefaultTaskUnscheduled(true);
              setTaskModalOpen(true);
            }}
          />
        )}

        {activeView === 'projectos' && (
          <ProjectsTasksView
            projects={state.projects}
            tasks={state.tasks}
            activeTimer={state.activeTimer}
            elapsedSessionSeconds={elapsedSessionSeconds}
            onNewProject={() => {
              setEditingProject(null);
              setProjectModalOpen(true);
            }}
            onEditProject={(p) => {
              setEditingProject(p);
              setProjectModalOpen(true);
            }}
            onDeleteProject={handleDeleteProject}
            onNewTask={(projectId) => {
              setEditingTask(null);
              setDefaultTaskProjectId(projectId);
              setDefaultTaskUnscheduled(false);
              setTaskModalOpen(true);
            }}
            onEditTask={(t) => {
              setEditingTask(t);
              setDefaultTaskUnscheduled(false);
              setTaskModalOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleCompleteTask}
            onToggleTimerTask={handleToggleTimerTask}
            onMoveTomorrow={handleMoveTaskTomorrow}
          />
        )}

        {activeView === 'reunioes' && (
          <MeetingsView
            meetings={state.meetings}
            projects={state.projects}
            activeTimer={state.activeTimer}
            elapsedSessionSeconds={elapsedSessionSeconds}
            onNewMeeting={() => {
              setEditingMeeting(null);
              setMeetingModalOpen(true);
            }}
            onEditMeeting={(m) => {
              setEditingMeeting(m);
              setMeetingModalOpen(true);
            }}
            onDeleteMeeting={handleDeleteMeeting}
            onToggleCompleteMeeting={handleToggleCompleteMeeting}
            onToggleTimerMeeting={handleToggleTimerMeeting}
          />
        )}

        {activeView === 'importantes' && (
          <ImportantView
            tasks={state.tasks}
            projects={state.projects}
            activeTimer={state.activeTimer}
            elapsedSessionSeconds={elapsedSessionSeconds}
            onToggleComplete={handleToggleCompleteTask}
            onToggleTimerTask={handleToggleTimerTask}
            onMoveTomorrow={handleMoveTaskTomorrow}
            onEditTask={(t) => {
              setEditingTask(t);
              setDefaultTaskUnscheduled(false);
              setTaskModalOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeView === 'formacoes' && (
          <TrainingsView
            trainings={state.trainings}
            onNewTraining={() => {
              setEditingTraining(null);
              setTrainingModalOpen(true);
            }}
            onEditTraining={(tr) => {
              setEditingTraining(tr);
              setTrainingModalOpen(true);
            }}
            onDeleteTraining={handleDeleteTraining}
            onChangeTrainingStatus={handleChangeTrainingStatus}
            onAddTrainingTask={handleAddTrainingTask}
            onToggleTrainingTask={handleToggleTrainingTask}
            onDeleteTrainingTask={handleDeleteTrainingTask}
            onReorderTrainingTasks={handleReorderTrainingTasks}
            onUpdateTrainingTaskDeadline={handleUpdateTrainingTaskDeadline}
          />
        )}

        {activeView === 'analise_formacoes' && (
          <TrainingAnalysisView
            trainings={state.trainings}
            onGoToTrainings={() => setActiveView('formacoes')}
          />
        )}

        {activeView === 'rotina' && (
          <RoutineView
            reminders={state.reminders}
            settings={state.settings}
            browserPermission={browserPermission}
            onRequestBrowserPermission={handleRequestBrowserPermission}
            onTestNotification={handleTestNotification}
            onUpdateSettings={handleUpdateSettings}
            onNewReminder={() => {
              setEditingReminder(null);
              setReminderModalOpen(true);
            }}
            onEditReminder={(r) => {
              setEditingReminder(r);
              setReminderModalOpen(true);
            }}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
          />
        )}

        {activeView === 'relatorios' && (
          <ReportsView
            tasks={state.tasks}
            meetings={state.meetings}
            timeLogs={state.timeLogs}
            projects={state.projects}
            onExportBackupJSON={() => exportBackupJSON(state)}
            onImportBackupJSON={handleImportBackupJSON}
            onResetEmptyData={() => {
              setState(getEmptyData());
              showToast('Dados limpos', 'O espaço de trabalho foi reiniciado.');
            }}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      <TaskModal
        open={taskModalOpen}
        initialTask={editingTask}
        projects={state.projects}
        defaultProjectId={defaultTaskProjectId}
        defaultUnscheduled={defaultTaskUnscheduled}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <ProjectModal
        open={projectModalOpen}
        initialProject={editingProject}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
      />

      <MeetingModal
        open={meetingModalOpen}
        initialMeeting={editingMeeting}
        projects={state.projects}
        onClose={() => {
          setMeetingModalOpen(false);
          setEditingMeeting(null);
        }}
        onSave={handleSaveMeeting}
      />

      <ReminderModal
        open={reminderModalOpen}
        initialReminder={editingReminder}
        onClose={() => {
          setReminderModalOpen(false);
          setEditingReminder(null);
        }}
        onSave={handleSaveReminder}
      />

      <TrainingModal
        open={trainingModalOpen}
        initialTraining={editingTraining}
        onClose={() => {
          setTrainingModalOpen(false);
          setEditingTraining(null);
        }}
        onSave={handleSaveTraining}
      />

      <NotificationDrawer
        open={notificationsOpen}
        notifications={state.notifications}
        browserPermission={browserPermission}
        onRequestBrowserPermission={handleRequestBrowserPermission}
        onClose={() => setNotificationsOpen(false)}
        onMarkRead={(id) =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
          }))
        }
        onMarkAllRead={() =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onClearAll={() => setState((prev) => ({ ...prev, notifications: [] }))}
        onCompleteTaskFromNotif={(taskId, notifId) => {
          handleToggleCompleteTask(taskId);
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, read: true } : n,
            ),
          }));
        }}
        onMoveTaskTomorrowFromNotif={(taskId, notifId) => {
          handleMoveTaskTomorrow(taskId);
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, read: true } : n,
            ),
          }));
        }}
      />

      {/* In-app Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 rounded-xl px-4 py-3 shadow-lg flex items-start justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">{toast.title}</p>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fechar aviso"
            className="p-1 text-slate-400 hover:text-white shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
