import React, { useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Training, TrainingStatus } from '../types';
import { formatDatePT, getTodayISO } from '../utils/dateUtils';

interface TrainingAnalysisViewProps {
  trainings: Training[];
  onGoToTrainings: () => void;
}

const STATUS_LABEL: Record<TrainingStatus, string> = {
  planeada: 'Planeada',
  em_curso: 'Em Curso',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

export const TrainingAnalysisView: React.FC<TrainingAnalysisViewProps> = ({
  trainings,
  onGoToTrainings,
}) => {
  const today = getTodayISO();
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7)); // YYYY-MM

  const inProgress = trainings.filter((t) => t.status === 'em_curso');
  const planned = trainings.filter((t) => t.status === 'planeada');

  // Trainings finished in selectedMonth (checks completedAt, endDate, or plannedDate if concluida)
  const completedInMonth = trainings.filter((t) => {
    if (t.status !== 'concluida') return false;
    const refDate = t.completedAt || t.endDate || t.plannedDate || t.createdAt.slice(0, 10);
    return refDate.startsWith(selectedMonth);
  });

  const participantsInMonth = completedInMonth.reduce(
    (acc, t) => acc + (t.participantsCount || 0),
    0,
  );
  const participantsInProgress = inProgress.reduce(
    (acc, t) => acc + (t.participantsCount || 0),
    0,
  );

  // Overdue training tasks across non-cancelled trainings
  const overdueTasks = trainings
    .filter((t) => t.status !== 'cancelada')
    .flatMap((t) =>
      t.tasks
        .filter((task) => !task.completed && task.deadlineDate && task.deadlineDate < today)
        .map((task) => ({
          trainingId: t.id,
          trainingTitle: t.title,
          taskTitle: task.title,
          deadlineDate: task.deadlineDate!,
        })),
    );

  const exportTrainingsExcel = () => {
    const wb = XLSX.utils.book_new();
    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['Análise de Formações — Ritmo Diário'],
      ['Mês analisado', selectedMonth],
      ['Formações em curso', inProgress.length],
      ['Formações terminadas no mês', completedInMonth.length],
      ['Formações planeadas', planned.length],
      ['Participantes (concluídas no mês)', participantsInMonth],
      ['Participantes (em curso)', participantsInProgress],
      ['Tarefas de formação em atraso', overdueTasks.length],
    ]);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumo Formações');

    const rows = trainings.map((t) => ({
      Formação: t.title,
      Estado: STATUS_LABEL[t.status],
      'Data Prevista': t.plannedDate || '-',
      'Data Fim / Conclusão': t.completedAt || t.endDate || '-',
      Local: t.location || '-',
      Participantes: t.participantsCount ?? '-',
      'Tarefas Concluídas': `${t.tasks.filter((tk) => tk.completed).length}/${t.tasks.length}`,
    }));
    const listSheet = XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ Formação: 'Sem formações registadas' }],
    );
    listSheet['!cols'] = [
      { wch: 36 },
      { wch: 14 },
      { wch: 14 },
      { wch: 18 },
      { wch: 20 },
      { wch: 14 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, listSheet, 'Formações');
    XLSX.writeFile(wb, `analise_formacoes_${selectedMonth}.xlsx`);
  };

  const exportTrainingsPDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text('Análise da Área de Formação', 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Mês de referência: ${selectedMonth}  |  Gerado em ${new Date().toLocaleDateString('pt-PT')}`, 14, 25);

    autoTable(doc, {
      startY: 31,
      head: [['Indicador', 'Quantidade']],
      body: [
        ['Formações em Curso', String(inProgress.length)],
        [`Formações Terminadas em ${selectedMonth}`, String(completedInMonth.length)],
        ['Formações Planeadas', String(planned.length)],
        [`Participantes (Terminadas em ${selectedMonth})`, String(participantsInMonth)],
        ['Tarefas de Formação em Atraso', String(overdueTasks.length)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 3 },
    });

    const afterY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 75;
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Detalhe das Formações', 14, afterY + 10);

    autoTable(doc, {
      startY: afterY + 14,
      head: [['Formação', 'Estado', 'Data Prevista', 'Local', 'Participantes', 'Tarefas']],
      body:
        trainings.length > 0
          ? trainings.map((t) => [
              t.title,
              STATUS_LABEL[t.status],
              t.plannedDate || '-',
              t.location || '-',
              typeof t.participantsCount === 'number' ? String(t.participantsCount) : '-',
              `${t.tasks.filter((tk) => tk.completed).length}/${t.tasks.length}`,
            ])
          : [['Sem formações registadas', '-', '-', '-', '-', '-']],
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    doc.save(`analise_formacoes_${selectedMonth}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Análise de Formações
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Painel exclusivo da área de formação, separado da programação diária.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Seleccionar mês de análise"
            className="px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          />

          <button
            type="button"
            onClick={exportTrainingsExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-lg whitespace-nowrap min-h-[38px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={exportTrainingsPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg whitespace-nowrap min-h-[38px]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Formações em Curso</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400 mt-1">
            {inProgress.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {participantsInProgress} participantes activos
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Terminadas no Mês</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {completedInMonth.length}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Mês: {selectedMonth}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Participantes no Mês</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {participantsInMonth}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Em formações concluídas
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tarefas em Atraso</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              overdueTasks.length > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {overdueTasks.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Com alarme activo
          </div>
        </div>
      </div>

      {/* In progress + Completed this month */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Formações Em Curso
            </h2>
            <button
              type="button"
              onClick={onGoToTrainings}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Gerir formações
            </button>
          </div>
          {inProgress.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Nenhuma formação em curso neste momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {inProgress.map((t) => {
                const done = t.tasks.filter((tk) => tk.completed).length;
                return (
                  <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {t.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t.plannedDate && <span>Início: {formatDatePT(t.plannedDate)}</span>}
                        {t.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{t.location}</span>
                          </>
                        )}
                        {typeof t.participantsCount === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{t.participantsCount} participantes</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                      {done}/{t.tasks.length} tarefas
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Terminadas em {selectedMonth}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {completedInMonth.length}
            </span>
          </div>
          {completedInMonth.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Nenhuma formação concluída no mês seleccionado.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {completedInMonth.map((t) => (
                <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {t.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>
                        Conclusão: {formatDatePT(t.completedAt || t.endDate || t.plannedDate)}
                      </span>
                      {t.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    {typeof t.participantsCount === 'number'
                      ? `${t.participantsCount} part.`
                      : 'Concluída'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Overdue Training Tasks Radar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Alarmes de Tarefas de Formação Fora do Prazo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tarefas internas de formações cujo prazo já passou e geram alerta automático.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-red-600 dark:text-red-400 font-semibold">
            {overdueTasks.length}
          </span>
        </div>
        {overdueTasks.length === 0 ? (
          <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
            Todas as tarefas das formações estão dentro do prazo.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {overdueTasks.map((item, idx) => (
              <div key={`${item.trainingId}_${idx}`} className="px-5 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.taskTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Formação: {item.trainingTitle}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-red-600 dark:text-red-400 shrink-0">
                  Prazo: {formatDatePT(item.deadlineDate)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
