import { WeekdayKey } from '../types';

export function toLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCompletedLocalDate(completedAt?: string, fallbackDate?: string): string | undefined {
  if (!completedAt) return fallbackDate;
  const parsed = new Date(completedAt);
  if (Number.isNaN(parsed.getTime())) {
    return completedAt.slice(0, 10);
  }
  return toLocalDateISO(parsed);
}

export function parseLocalDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseLocalDateISO(iso);
  d.setDate(d.getDate() + days);
  return toLocalDateISO(d);
}

export function getTodayISO(): string {
  return toLocalDateISO(new Date());
}

export function getTomorrowISO(): string {
  return addDaysISO(getTodayISO(), 1);
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function getWeekdayKey(date: Date = new Date()): WeekdayKey {
  const map: WeekdayKey[] = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  return map[date.getDay()];
}

export function getWeekBounds(offsetWeeks = 0): { start: string; end: string; days: string[] } {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun .. 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diffToMonday + offsetWeeks * 7);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    days.push(toLocalDateISO(d));
  }
  return {
    start: days[0],
    end: days[6],
    days,
  };
}

export function formatDatePT(iso?: string, includeWeekday = false): string {
  if (!iso) return 'Sem data';
  const today = getTodayISO();
  const tomorrow = getTomorrowISO();
  const yesterday = addDaysISO(today, -1);

  if (!includeWeekday) {
    if (iso === today) return 'Hoje';
    if (iso === tomorrow) return 'Amanhã';
    if (iso === yesterday) return 'Ontem';
  }

  const d = parseLocalDateISO(iso);
  return d.toLocaleDateString('pt-PT', {
    weekday: includeWeekday ? 'short' : undefined,
    day: '2-digit',
    month: 'short',
  });
}

export function formatFullDatePT(iso: string): string {
  const d = parseLocalDateISO(iso);
  return d.toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortWeekdayPT(iso: string): string {
  const d = parseLocalDateISO(iso);
  return d.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '');
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe === 0) return '0m';
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return `${mins}m`;
  }
  return `${secs}s`;
}

export function isDeadlineOverdue(deadlineDate?: string, deadlineTime?: string, completed?: boolean): boolean {
  if (!deadlineDate || completed) return false;
  const today = getTodayISO();
  if (deadlineDate < today) return true;
  if (deadlineDate > today) return false;
  if (!deadlineTime) return false;
  return deadlineTime < getCurrentTimeHHMM();
}

export function minutesBetweenNowAndTime(dateISO: string, timeHHMM: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return Math.round((target.getTime() - Date.now()) / 60000);
}
