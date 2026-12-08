import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Meeting, Project, Task, TaskCategory, TimeLog } from '../types';
import { formatClock, formatDatePT, formatDurationHuman, getCompletedLocalDate } from './dateUtils';

const CATEGORY_LABEL: Record<TaskCategory, string> = {
  trabalho: 'Trabalho',
  pessoal_empresa: 'Pessoal na Empresa',
  reuniao: 'Reunião',
};

function getProjectName(projects: Project[], projectId?: string): string {
  if (!projectId) return 'Sem projecto';
  return projects.find((p) => p.id === projectId)?.name || 'Sem projecto';
}

export function buildWeeklySummary(
  weekDays: string[],
  tasks: Task[],
  meetings: Meeting[],
  timeLogs: TimeLog[],
  projects: Project[],
) {
  const start = weekDays[0];
  const end = weekDays[weekDays.length - 1];

  const weekLogs = timeLogs.filter((l) => l.date >= start && l.date <= end);
  const weekTasks = tasks.filter((t) => {
    const completedLocal = t.completed ? getCompletedLocalDate(t.completedAt, t.scheduledDate) : undefined;
    return (
      (Boolean(t.scheduledDate) && t.scheduledDate! >= start && t.scheduledDate! <= end) ||
      (Boolean(completedLocal) && completedLocal! >= start && completedLocal! <= end) ||
      weekLogs.some((l) => l.targetId === t.id)
    );
  });
  const weekMeetings = meetings.filter((m) => m.date >= start && m.date <= end);

  const totalSeconds = weekLogs.reduce((acc, l) => acc + l.durationSeconds, 0);
  const completedTasksCount = weekTasks.filter((t) => t.completed).length;
  const totalTasksCount = weekTasks.length;
  const completionRate = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const byCategory: Record<TaskCategory, number> = {
    trabalho: 0,
    pessoal_empresa: 0,
    reuniao: 0,
  };
  for (const log of weekLogs) {
    byCategory[log.category] = (byCategory[log.category] || 0) + log.durationSeconds;
  }

  const byDay = weekDays.map((day) => {
    const dayLogs = weekLogs.filter((l) => l.date === day);
    const trabalhoSec = dayLogs.filter((l) => l.category === 'trabalho').reduce((a, b) => a + b.durationSeconds, 0);
    const pessoalSec = dayLogs
      .filter((l) => l.category === 'pessoal_empresa')
      .reduce((a, b) => a + b.durationSeconds, 0);
    const reuniaoSec = dayLogs.filter((l) => l.category === 'reuniao').reduce((a, b) => a + b.durationSeconds, 0);
    return {
      date: day,
      label: formatDatePT(day, true),
      totalSeconds: trabalhoSec + pessoalSec + reuniaoSec,
      trabalhoSec,
      pessoalSec,
      reuniaoSec,
    };
  });

  const projectMap = new Map<string, { name: string; seconds: number; tasksDone: number; tasksTotal: number }>();
  for (const log of weekLogs) {
    const key = log.projectId || 'none';
    const current = projectMap.get(key) || {
      name: getProjectName(projects, log.projectId),
      seconds: 0,
      tasksDone: 0,
      tasksTotal: 0,
    };
    current.seconds += log.durationSeconds;
    projectMap.set(key, current);
  }
  for (const task of weekTasks) {
    const key = task.projectId || 'none';
    const current = projectMap.get(key) || {
      name: getProjectName(projects, task.projectId),
      seconds: 0,
      tasksDone: 0,
      tasksTotal: 0,
    };
    current.tasksTotal += 1;
    if (task.completed) current.tasksDone += 1;
    projectMap.set(key, current);
  }

  const byProject = Array.from(projectMap.values()).sort((a, b) => b.seconds - a.seconds);

  return {
    start,
    end,
    weekLogs,
    weekTasks,
    weekMeetings,
    totalSeconds,
    completedTasksCount,
    totalTasksCount,
    completionRate,
    byCategory,
    byDay,
    byProject,
  };
}

export function exportWeeklyExcel(
  weekDays: string[],
  tasks: Task[],
  meetings: Meeting[],
  timeLogs: TimeLog[],
  projects: Project[],
): void {
  const summary = buildWeeklySummary(weekDays, tasks, meetings, timeLogs, projects);
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumo Semanal
  const resumoRows = [
    ['Relatório Semanal de Produtividade — Ritmo Diário'],
    ['Período', `${summary.start} a ${summary.end}`],
    ['Exportado em', new Date().toLocaleString('pt-PT')],
    [],
    ['Indicador', 'Valor'],
    ['Tempo Total Cronometrado', formatClock(summary.totalSeconds)],
    ['Horas Totais (Decimal)', Number((summary.totalSeconds / 3600).toFixed(2))],
    ['Tarefas Concluídas / Total', `${summary.completedTasksCount} / ${summary.totalTasksCount}`],
    ['Taxa de Conclusão', `${summary.completionRate}%`],
    ['Reuniões na Semana', summary.weekMeetings.length],
    [],
    ['Distribuição por Categoria', 'Tempo Registado', 'Horas'],
    ['Trabalho', formatClock(summary.byCategory.trabalho), Number((summary.byCategory.trabalho / 3600).toFixed(2))],
    [
      'Pessoal na Empresa',
      formatClock(summary.byCategory.pessoal_empresa),
      Number((summary.byCategory.pessoal_empresa / 3600).toFixed(2)),
    ],
    ['Reuniões', formatClock(summary.byCategory.reuniao), Number((summary.byCategory.reuniao / 3600).toFixed(2))],
    [],
    ['Tempo por Dia', 'Trabalho', 'Pessoal na Empresa', 'Reuniões', 'Total'],
    ...summary.byDay.map((d) => [
      d.date,
      formatDurationHuman(d.trabalhoSec),
      formatDurationHuman(d.pessoalSec),
      formatDurationHuman(d.reuniaoSec),
      formatClock(d.totalSeconds),
    ]),
  ];
  const wsResumo = XLSX.utils.aoa_to_sheet(resumoRows);
  wsResumo['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 20 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo Semanal');

  // Sheet 2: Actividades e Prazos
  const taskRows = summary.weekTasks.map((t) => ({
    Estado: t.completed ? 'Concluída' : 'Pendente',
    Actividade: t.title,
    Categoria: CATEGORY_LABEL[t.category],
    Projecto: getProjectName(projects, t.projectId),
    Prioridade: t.priority.toUpperCase(),
    'Data Programada': t.scheduledDate || 'Sem data',
    Prazo: t.deadlineDate ? `${t.deadlineDate}${t.deadlineTime ? ' ' + t.deadlineTime : ''}` : 'Sem prazo',
    'Tempo Cronometrado': formatClock(t.totalSeconds),
    'Horas (Decimal)': Number((t.totalSeconds / 3600).toFixed(2)),
    'Adiamentos (Rollover)': t.rolloverCount,
  }));
  const wsTasks = XLSX.utils.json_to_sheet(
    taskRows.length > 0
      ? taskRows
      : [{ Estado: '-', Actividade: 'Sem tarefas registadas neste período' }],
  );
  wsTasks['!cols'] = [
    { wch: 12 },
    { wch: 40 },
    { wch: 20 },
    { wch: 24 },
    { wch: 12 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTasks, 'Actividades');

  // Sheet 3: Registo de Cronómetro
  const logRows = summary.weekLogs.map((l) => ({
    Data: l.date,
    Actividade: l.targetTitle,
    Tipo: l.targetType === 'meeting' ? 'Reunião' : 'Tarefa',
    Categoria: CATEGORY_LABEL[l.category],
    Projecto: getProjectName(projects, l.projectId),
    'Duração': formatClock(l.durationSeconds),
    'Minutos': Number((l.durationSeconds / 60).toFixed(1)),
  }));
  const wsLogs = XLSX.utils.json_to_sheet(
    logRows.length > 0 ? logRows : [{ Data: '-', Actividade: 'Sem sessões de cronómetro neste período' }],
  );
  wsLogs['!cols'] = [{ wch: 14 }, { wch: 40 }, { wch: 12 }, { wch: 20 }, { wch: 24 }, { wch: 14 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsLogs, 'Cronómetro');

  // Sheet 4: Reuniões
  const meetRows = summary.weekMeetings.map((m) => ({
    Data: m.date,
    Hora: m.startTime,
    Reunião: m.title,
    Projecto: getProjectName(projects, m.projectId),
    'Duração Prevista (min)': m.durationMinutes,
    'Tempo Cronometrado': formatClock(m.totalSeconds),
    Estado: m.completed ? 'Realizada' : 'Agendada',
    Participantes: m.participants || '',
  }));
  const wsMeets = XLSX.utils.json_to_sheet(
    meetRows.length > 0 ? meetRows : [{ Data: '-', Reunião: 'Sem reuniões agendadas nesta semana' }],
  );
  wsMeets['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 36 },
    { wch: 24 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMeets, 'Reuniões');

  XLSX.writeFile(wb, `produtividade_${summary.start}_a_${summary.end}.xlsx`);
}

export function exportWeeklyPDF(
  weekDays: string[],
  tasks: Task[],
  meetings: Meeting[],
  timeLogs: TimeLog[],
  projects: Project[],
): void {
  const summary = buildWeeklySummary(weekDays, tasks, meetings, timeLogs, projects);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('Relatório Semanal de Produtividade', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Ritmo Diário  |  Semana: ${summary.start} a ${summary.end}  |  Gerado em ${new Date().toLocaleDateString('pt-PT')}`, 14, 25);

  // Summary metrics table
  autoTable(doc, {
    startY: 31,
    head: [['Indicador', 'Resultado', 'Categoria', 'Tempo Registado']],
    body: [
      ['Tempo Total Cronometrado', formatClock(summary.totalSeconds), 'Trabalho', formatClock(summary.byCategory.trabalho)],
      [
        'Tarefas Concluídas',
        `${summary.completedTasksCount} de ${summary.totalTasksCount} (${summary.completionRate}%)`,
        'Pessoal na Empresa',
        formatClock(summary.byCategory.pessoal_empresa),
      ],
      ['Reuniões da Semana', `${summary.weekMeetings.length}`, 'Reuniões', formatClock(summary.byCategory.reuniao)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  // Project breakdown
  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 65;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Tempo e Entregas por Projecto', 14, afterSummaryY + 10);

  autoTable(doc, {
    startY: afterSummaryY + 14,
    head: [['Projecto', 'Tarefas Concluídas', 'Tempo Registado']],
    body:
      summary.byProject.length > 0
        ? summary.byProject.map((p) => [p.name, `${p.tasksDone} / ${p.tasksTotal}`, formatClock(p.seconds)])
        : [['Sem dados registados nesta semana', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  // Activities table
  const afterProjY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 110;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Detalhe das Actividades da Semana', 14, afterProjY + 10);

  autoTable(doc, {
    startY: afterProjY + 14,
    head: [['Estado', 'Actividade', 'Categoria', 'Prazo', 'Tempo']],
    body:
      summary.weekTasks.length > 0
        ? summary.weekTasks.map((t) => [
            t.completed ? 'Concluída' : 'Pendente',
            t.title,
            CATEGORY_LABEL[t.category],
            t.deadlineDate || '-',
            formatClock(t.totalSeconds),
          ])
        : [['-', 'Sem actividades nesta semana', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 72 },
      2: { cellWidth: 34 },
      3: { cellWidth: 26 },
      4: { cellWidth: 24 },
    },
  });

  doc.save(`produtividade_${summary.start}_a_${summary.end}.pdf`);
}
