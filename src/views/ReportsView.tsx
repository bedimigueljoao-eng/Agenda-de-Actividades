import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { Meeting, Project, Task, TimeLog } from '../types';
import {
  formatClock,
  formatDatePT,
  formatShortWeekdayPT,
  getWeekBounds,
} from '../utils/dateUtils';
import {
  buildWeeklySummary,
  exportWeeklyExcel,
  exportWeeklyPDF,
} from '../utils/exporters';

interface ReportsViewProps {
  tasks: Task[];
  meetings: Meeting[];
  timeLogs: TimeLog[];
  projects: Project[];
  onExportBackupJSON: () => void;
  onImportBackupJSON: (jsonText: string) => void;
  onResetEmptyData: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  tasks,
  meetings,
  timeLogs,
  projects,
  onExportBackupJSON,
  onImportBackupJSON,
  onResetEmptyData,
}) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { days } = getWeekBounds(weekOffset);
  const summary = buildWeeklySummary(days, tasks, meetings, timeLogs, projects);
  const maxDaySeconds = Math.max(3600, ...summary.byDay.map((d) => d.totalSeconds));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackupJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Relatório Semanal de Produtividade
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Analise o tempo cronometrado por actividade, projecto e exporte em PDF ou Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Semana anterior"
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="px-3 py-1 text-xs font-mono font-medium tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              {formatDatePT(summary.start, true)} — {formatDatePT(summary.end, true)}
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Próxima semana"
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => exportWeeklyExcel(days, tasks, meetings, timeLogs, projects)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Exportar Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => exportWeeklyPDF(days, tasks, meetings, timeLogs, projects)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Cronometrado</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatClock(summary.totalSeconds)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {(summary.totalSeconds / 3600).toFixed(1)} horas na semana
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Taxa de Conclusão</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summary.completionRate}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {summary.completedTasksCount} de {summary.totalTasksCount} actividades
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Trabalho vs Pessoal</div>
          <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatClock(summary.byCategory.trabalho)}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Pessoal na empresa: {formatClock(summary.byCategory.pessoal_empresa)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Reuniões na Semana</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summary.weekMeetings.length}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Tempo: {formatClock(summary.byCategory.reuniao)}
          </div>
        </div>
      </div>

      {/* Daily distribution chart + Project breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Tempo Cronometrado por Dia
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 inline-block" />
                Trabalho
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500 inline-block" />
                Pessoal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500 inline-block" />
                Reuniões
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4 border-b border-slate-200 dark:border-slate-800">
            {summary.byDay.map((d) => {
              const workPct = (d.trabalhoSec / maxDaySeconds) * 100;
              const personalPct = (d.pessoalSec / maxDaySeconds) * 100;
              const meetPct = (d.reuniaoSec / maxDaySeconds) * 100;
              return (
                <div key={d.date} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {d.totalSeconds > 0 ? `${(d.totalSeconds / 3600).toFixed(1)}h` : '0h'}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex flex-col justify-end bg-slate-100 dark:bg-slate-800/60 rounded-t-md overflow-hidden">
                    {d.reuniaoSec > 0 && (
                      <div
                        style={{ height: `${Math.max(4, meetPct)}%` }}
                        className="w-full bg-amber-500"
                        title={`Reuniões: ${formatClock(d.reuniaoSec)}`}
                      />
                    )}
                    {d.pessoalSec > 0 && (
                      <div
                        style={{ height: `${Math.max(4, personalPct)}%` }}
                        className="w-full bg-emerald-500"
                        title={`Pessoal na empresa: ${formatClock(d.pessoalSec)}`}
                      />
                    )}
                    {d.trabalhoSec > 0 && (
                      <div
                        style={{ height: `${Math.max(4, workPct)}%` }}
                        className="w-full bg-blue-600"
                        title={`Trabalho: ${formatClock(d.trabalhoSec)}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-7 gap-3 pt-2 text-center">
            {summary.byDay.map((d) => (
              <div key={d.date} className="text-xs text-slate-600 dark:text-slate-400 capitalize">
                <div className="font-medium">{formatShortWeekdayPT(d.date)}</div>
                <div className="font-mono text-[10px] text-slate-400">{d.date.slice(5)}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Project Breakdown */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Resumo por Projecto
            </h2>
          </div>
          {summary.byProject.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Sem sessões ou tarefas registadas nesta semana.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.byProject.map((p) => (
                <div key={p.name} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.tasksDone} de {p.tasksTotal} tarefas concluídas
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200 shrink-0">
                    {formatClock(p.seconds)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Backup & Portability Section for PC / GitHub Pages */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Cópia de Segurança Local (JSON)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Os seus dados ficam guardados localmente neste computador/navegador. Exporte em JSON para transferir para outro PC ou guardar cópia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportBackupJSON}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descarregar Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar Backup</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Limpar Dados</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetEmptyData();
                  setConfirmReset(false);
                }}
                className="px-3 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Confirmar Limpeza
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
