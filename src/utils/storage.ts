import { AppDataState, AppNotification, AppSettings } from '../types';
import { addDaysISO, getTodayISO, getTomorrowISO } from './dateUtils';

const STORAGE_KEY = 'ritmo_diario_state_v1';
const INITIALIZED_KEY = 'ritmo_diario_initialized_v1';

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultSettings(): AppSettings {
  return {
    workEndHour: '18:00',
    browserNotifications: false,
    soundEnabled: true,
    autoRolloverOnNewDay: true,
    lastActiveDate: getTodayISO(),
    theme: 'light',
  };
}

export function getSeedData(): AppDataState {
  const today = getTodayISO();
  const tomorrow = getTomorrowISO();
  const yesterday = addDaysISO(today, -1);
  const inTwoDays = addDaysISO(today, 2);
  const inFourDays = addDaysISO(today, 4);
  const nowIso = new Date().toISOString();

  return {
    projects: [
      {
        id: 'proj_q4',
        name: 'Fecho Financeiro & Orçamento',
        area: 'Gestão Operacional',
        deadline: inFourDays,
        status: 'activo',
        notes: 'Consolidação mensal de centros de custo e validação com direcção.',
        createdAt: nowIso,
      },
      {
        id: 'proj_portal',
        name: 'Actualização do Portal Interno',
        area: 'Sistemas & Processos',
        deadline: inTwoDays,
        status: 'activo',
        notes: 'Documentação de fluxos e revisão dos formulários de pedido.',
        createdAt: nowIso,
      },
      {
        id: 'proj_rotina',
        name: 'Organização Pessoal no Escritório',
        area: 'Pessoal',
        status: 'activo',
        notes: 'Assuntos pessoais que podem ser resolvidos durante pausas ou horário laboral.',
        createdAt: nowIso,
      },
    ],
    tasks: [
      {
        id: 'task_1',
        title: 'Validar mapa de despesas departamentais',
        notes: 'Confirmar faturas pendentes de fornecedores externos antes do envio.',
        category: 'trabalho',
        priority: 'alta',
        projectId: 'proj_q4',
        scheduledDate: today,
        deadlineDate: today,
        deadlineTime: '17:00',
        completed: false,
        rolloverCount: 1,
        totalSeconds: 2740,
        estimatedMinutes: 60,
        sortOrder: 1,
        createdAt: nowIso,
      },
      {
        id: 'task_2',
        title: 'Rever proposta técnica dos novos formulários',
        notes: 'Focar na validação dos campos obrigatórios e exportação CSV.',
        category: 'trabalho',
        priority: 'media',
        projectId: 'proj_portal',
        scheduledDate: today,
        deadlineDate: tomorrow,
        deadlineTime: '12:00',
        completed: false,
        rolloverCount: 0,
        totalSeconds: 1800,
        estimatedMinutes: 45,
        sortOrder: 2,
        createdAt: nowIso,
      },
      {
        id: 'task_3',
        title: 'Ligar para a clínica e confirmar consulta de rotina',
        notes: 'Fazer durante a pausa da manhã (10h30–11h00).',
        category: 'pessoal_empresa',
        priority: 'media',
        projectId: 'proj_rotina',
        scheduledDate: today,
        deadlineDate: today,
        deadlineTime: '15:30',
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        estimatedMinutes: 10,
        sortOrder: 3,
        createdAt: nowIso,
      },
      {
        id: 'task_4',
        title: 'Renovar seguro automóvel e guardar comprovativo PDF',
        category: 'pessoal_empresa',
        priority: 'alta',
        projectId: 'proj_rotina',
        scheduledDate: today,
        deadlineDate: tomorrow,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 420,
        estimatedMinutes: 15,
        sortOrder: 4,
        createdAt: nowIso,
      },
      {
        id: 'task_5',
        title: 'Enviar resumo executivo da semana passada',
        category: 'trabalho',
        priority: 'alta',
        projectId: 'proj_q4',
        scheduledDate: yesterday,
        deadlineDate: yesterday,
        completed: true,
        completedAt: nowIso,
        rolloverCount: 0,
        totalSeconds: 3250,
        estimatedMinutes: 50,
        sortOrder: 5,
        createdAt: nowIso,
      },
      {
        id: 'task_6',
        title: 'Preparar apresentação de alinhamento semanal',
        category: 'trabalho',
        priority: 'normal',
        projectId: 'proj_portal',
        scheduledDate: tomorrow,
        deadlineDate: inTwoDays,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        estimatedMinutes: 40,
        sortOrder: 6,
        createdAt: nowIso,
      },
      {
        id: 'task_7',
        title: 'Organizar arquivo digital de documentos antigos',
        notes: 'Agendar para um dia mais calmo da semana.',
        category: 'trabalho',
        priority: 'normal',
        scheduledDate: undefined,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        sortOrder: 7,
        createdAt: nowIso,
      },
      {
        id: 'task_8',
        title: 'Pesquisar plano de internet fibra para casa',
        category: 'pessoal_empresa',
        priority: 'normal',
        scheduledDate: undefined,
        completed: false,
        rolloverCount: 0,
        totalSeconds: 0,
        sortOrder: 8,
        createdAt: nowIso,
      },
    ],
    meetings: [
      {
        id: 'meet_1',
        title: 'Ponto de situação — Fecho Orçamental',
        date: today,
        startTime: '11:00',
        durationMinutes: 45,
        locationOrLink: 'Sala de Reuniões 2 / Teams',
        participants: 'Direcção Financeira, Equipa Operações',
        projectId: 'proj_q4',
        reminderMinutesBefore: 15,
        notes: 'Levar mapa de desvios actualizado.',
        completed: false,
        totalSeconds: 0,
        createdAt: nowIso,
      },
      {
        id: 'meet_2',
        title: 'Alinhamento semanal — Portal Interno',
        date: tomorrow,
        startTime: '14:30',
        durationMinutes: 30,
        locationOrLink: 'Google Meet',
        participants: 'Equipa Produto & TI',
        projectId: 'proj_portal',
        reminderMinutesBefore: 15,
        notes: 'Definir prioridades da próxima entrega.',
        completed: false,
        totalSeconds: 0,
        createdAt: nowIso,
      },
    ],
    reminders: [
      {
        id: 'rem_1',
        title: 'Revisão da manhã: definir 3 prioridades do dia',
        time: '09:00',
        days: ['seg', 'ter', 'qua', 'qui', 'sex'],
        enabled: true,
        type: 'revisao',
      },
      {
        id: 'rem_2',
        title: 'Pausa rápida: hidratar e tratar assuntos pessoais curtos',
        time: '11:30',
        days: ['seg', 'ter', 'qua', 'qui', 'sex'],
        enabled: true,
        type: 'pausa',
      },
      {
        id: 'rem_3',
        title: 'Fecho do dia: rever prazos e passar pendentes para amanhã',
        time: '17:30',
        days: ['seg', 'ter', 'qua', 'qui', 'sex'],
        enabled: true,
        type: 'rotina',
      },
    ],
    trainings: [
      {
        id: 'form_1',
        title: 'Excel Avançado para Equipas Financeiras',
        plannedDate: today,
        endDate: inTwoDays,
        location: 'Sala de Formação A',
        participantsCount: 18,
        status: 'em_curso',
        notes: 'Formação prática de 12 horas dividida em 3 sessões.',
        createdAt: nowIso,
        tasks: [
          {
            id: 'ft_1',
            title: 'Enviar manual de apoio e ficheiros de exercício aos formandos',
            deadlineDate: yesterday,
            completed: false,
            sortOrder: 1,
          },
          {
            id: 'ft_2',
            title: 'Confirmar lista de presenças do 1.º dia',
            deadlineDate: today,
            completed: true,
            completedAt: nowIso,
            sortOrder: 2,
          },
          {
            id: 'ft_3',
            title: 'Emitir certificados digitais após avaliação final',
            deadlineDate: inTwoDays,
            completed: false,
            sortOrder: 3,
          },
        ],
      },
      {
        id: 'form_2',
        title: 'Atendimento ao Cliente & Comunicação Eficaz',
        plannedDate: addDaysISO(today, -6),
        endDate: yesterday,
        completedAt: yesterday,
        location: 'Auditório Central',
        participantsCount: 24,
        status: 'concluida',
        notes: 'Avaliação média de satisfação: 4,8/5.',
        createdAt: nowIso,
        tasks: [
          {
            id: 'ft_4',
            title: 'Recolher fichas de avaliação da formação',
            deadlineDate: yesterday,
            completed: true,
            completedAt: nowIso,
            sortOrder: 1,
          },
        ],
      },
    ],
    timeLogs: [
      {
        id: 'log_1',
        targetId: 'task_5',
        targetType: 'task',
        targetTitle: 'Enviar resumo executivo da semana passada',
        category: 'trabalho',
        projectId: 'proj_q4',
        date: yesterday,
        startedAt: nowIso,
        endedAt: nowIso,
        durationSeconds: 3250,
      },
      {
        id: 'log_2',
        targetId: 'task_1',
        targetType: 'task',
        targetTitle: 'Validar mapa de despesas departamentais',
        category: 'trabalho',
        projectId: 'proj_q4',
        date: today,
        startedAt: nowIso,
        endedAt: nowIso,
        durationSeconds: 2740,
      },
      {
        id: 'log_3',
        targetId: 'task_2',
        targetType: 'task',
        targetTitle: 'Rever proposta técnica dos novos formulários',
        category: 'trabalho',
        projectId: 'proj_portal',
        date: today,
        startedAt: nowIso,
        endedAt: nowIso,
        durationSeconds: 1800,
      },
      {
        id: 'log_4',
        targetId: 'task_4',
        targetType: 'task',
        targetTitle: 'Renovar seguro automóvel e guardar comprovativo PDF',
        category: 'pessoal_empresa',
        projectId: 'proj_rotina',
        date: today,
        startedAt: nowIso,
        endedAt: nowIso,
        durationSeconds: 420,
      },
    ],
    activeTimer: null,
    notifications: [],
    settings: getDefaultSettings(),
  };
}

export function getEmptyData(): AppDataState {
  return {
    projects: [],
    tasks: [],
    meetings: [],
    reminders: [],
    trainings: [],
    timeLogs: [],
    activeTimer: null,
    notifications: [],
    settings: getDefaultSettings(),
  };
}

export function performDailyRollover(state: AppDataState): AppDataState {
  const today = getTodayISO();
  if (!state.settings.autoRolloverOnNewDay) {
    return {
      ...state,
      settings: { ...state.settings, lastActiveDate: today },
    };
  }

  if (state.settings.lastActiveDate >= today) {
    return state;
  }

  let rolledCount = 0;
  const updatedTasks = state.tasks.map((task) => {
    if (!task.completed && task.scheduledDate && task.scheduledDate < today) {
      rolledCount += 1;
      return {
        ...task,
        scheduledDate: today,
        rolloverCount: task.rolloverCount + 1,
      };
    }
    return task;
  });

  const newNotifications: AppNotification[] = [...state.notifications];
  if (rolledCount > 0) {
    const dedupeKey = `rollover_${today}`;
    if (!newNotifications.some((n) => n.dedupeKey === dedupeKey)) {
      newNotifications.unshift({
        id: createId('notif'),
        type: 'rollover',
        dedupeKey,
        title: 'Transição automática de actividades',
        message: `${rolledCount} ${rolledCount === 1 ? 'actividade não concluída foi transferida' : 'actividades não concluídas foram transferidas'} para a lista de Hoje.`,
        createdAt: new Date().toISOString(),
        read: false,
      });
    }
  }

  return {
    ...state,
    tasks: updatedTasks,
    notifications: newNotifications,
    settings: {
      ...state.settings,
      lastActiveDate: today,
    },
  };
}

export function loadAppState(): AppDataState {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!initialized && !raw) {
      const seed = getSeedData();
      localStorage.setItem(INITIALIZED_KEY, 'true');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppDataState>;
      const merged: AppDataState = {
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        trainings: Array.isArray(parsed.trainings) ? parsed.trainings : [],
        timeLogs: Array.isArray(parsed.timeLogs) ? parsed.timeLogs : [],
        activeTimer: parsed.activeTimer ?? null,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        settings: {
          ...getDefaultSettings(),
          ...(parsed.settings || {}),
        },
      };
      return performDailyRollover(merged);
    }
  } catch (err) {
    console.error('Erro ao carregar dados locais:', err);
  }

  return getEmptyData();
}

export function saveAppState(state: AppDataState): void {
  try {
    localStorage.setItem(INITIALIZED_KEY, 'true');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Erro ao guardar dados locais:', err);
  }
}

export function exportBackupJSON(state: AppDataState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ritmo-diario-backup-${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
