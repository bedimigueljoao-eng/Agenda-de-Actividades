export type TaskCategory = 'trabalho' | 'pessoal_empresa' | 'reuniao';
export type TaskPriority = 'alta' | 'media' | 'normal';
export type ProjectStatus = 'activo' | 'concluido' | 'pausado';
export type WeekdayKey = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';
export type TrainingStatus = 'planeada' | 'em_curso' | 'concluida' | 'cancelada';

export interface Project {
  id: string;
  name: string;
  area: string;
  deadline?: string; // YYYY-MM-DD
  status: ProjectStatus;
  notes?: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  category: Exclude<TaskCategory, 'reuniao'>;
  priority: TaskPriority;
  projectId?: string;
  scheduledDate?: string; // YYYY-MM-DD; undefined/empty means "Sem Data"
  deadlineDate?: string; // YYYY-MM-DD
  deadlineTime?: string; // HH:mm
  completed: boolean;
  completedAt?: string;
  rolloverCount: number;
  totalSeconds: number;
  estimatedMinutes?: number;
  sortOrder?: number;
  createdAt: string;
}

export interface TrainingTask {
  id: string;
  title: string;
  deadlineDate?: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  notes?: string;
  sortOrder?: number;
}

export interface Training {
  id: string;
  title: string;
  plannedDate?: string; // YYYY-MM-DD (opcional)
  endDate?: string; // YYYY-MM-DD (opcional)
  completedAt?: string; // YYYY-MM-DD (preenchido ao concluir)
  location?: string; // opcional
  participantsCount?: number; // opcional
  status: TrainingStatus;
  notes?: string;
  tasks: TrainingTask[];
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  locationOrLink?: string;
  participants?: string;
  projectId?: string;
  reminderMinutesBefore: number;
  notes?: string;
  completed: boolean;
  totalSeconds: number;
  createdAt: string;
}

export interface RoutineReminder {
  id: string;
  title: string;
  time: string; // HH:mm
  days: WeekdayKey[];
  enabled: boolean;
  type: 'rotina' | 'pausa' | 'revisao';
  lastTriggeredDate?: string; // YYYY-MM-DD
}

export interface TimeLog {
  id: string;
  targetId: string;
  targetType: 'task' | 'meeting';
  targetTitle: string;
  category: TaskCategory;
  projectId?: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO string
  endedAt: string; // ISO string
  durationSeconds: number;
}

export interface ActiveTimer {
  targetId: string;
  targetType: 'task' | 'meeting';
  startedAt: number; // epoch ms
  accumulatedBeforeStart: number; // seconds already logged on this item
}

export type NotificationType =
  | 'prazo_vencido'
  | 'prazo_hoje'
  | 'reuniao'
  | 'lembrete'
  | 'rollover'
  | 'formacao_prazo';

export interface AppNotification {
  id: string;
  type: NotificationType;
  dedupeKey: string;
  title: string;
  message: string;
  targetId?: string;
  targetType?: 'task' | 'meeting' | 'routine' | 'training';
  createdAt: string;
  read: boolean;
}

export interface AppSettings {
  workEndHour: string; // e.g. '18:00'
  browserNotifications: boolean;
  soundEnabled: boolean;
  autoRolloverOnNewDay: boolean;
  lastActiveDate: string; // YYYY-MM-DD
  theme: 'light' | 'dark';
}

export interface AppDataState {
  projects: Project[];
  tasks: Task[];
  meetings: Meeting[];
  reminders: RoutineReminder[];
  trainings: Training[];
  timeLogs: TimeLog[];
  activeTimer: ActiveTimer | null;
  notifications: AppNotification[];
  settings: AppSettings;
}

export type NavView =
  | 'hoje'
  | 'sem_data'
  | 'projectos'
  | 'reunioes'
  | 'importantes'
  | 'formacoes'
  | 'analise_formacoes'
  | 'rotina'
  | 'relatorios';
