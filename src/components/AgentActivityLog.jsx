import { Activity, Download } from 'lucide-react';
import { buildAuditCsv, buildAuditJson, triggerFileDownload } from '../utils/exportAudit';

const AGENT_DOT_STYLES = {
  'Vision Intake Agent': { dot: 'bg-vermilion', label: 'Vision' },
  'Detective Matching Agent': { dot: 'bg-amber-500', label: 'Matcher' },
  'Ownership Verifier Agent': { dot: 'bg-sky-600', label: 'Verifier' },
  'Recovery Coordinator Agent': { dot: 'bg-teal', label: 'Coordinator' },
};

export function AgentActivityLog({ logs, claims = [], items = [] }) {
  function handleExportCsv() {
    const csv = buildAuditCsv({ logs, claims });
    triggerFileDownload(csv, 'campus-detective-audit-log.csv', 'text/csv;charset=utf-8;');
  }

  function handleExportJson() {
    const json = buildAuditJson({ logs, claims, items });
    triggerFileDownload(json, 'campus-detective-audit-log.json', 'application/json');
  }

  return (
    <section
      aria-label="Live Multi-Agent Activity Log"
      className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-vermilion" aria-hidden="true" />
          <h2 className="font-serif text-lg text-ink dark:text-cream">Live Agent Activity Log</h2>
          <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-gray-500 tabular-nums dark:bg-[#111520] dark:text-slate-300">
            {logs.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportCsv}
            title="Export Agent Log & Claims as CSV"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-medium text-ink transition hover:bg-ink hover:text-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            title="Export Agent Log & Claims as JSON"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-medium text-ink transition hover:bg-ink hover:text-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      <div
        aria-live="polite"
        className="custom-scrollbar max-h-[280px] divide-y divide-line overflow-y-auto pr-1 dark:divide-slate-800"
      >
        {logs.length === 0 ? (
          <p className="py-8 text-center text-xs text-gray-500 dark:text-slate-400">
            No agent activity yet. Submit a report or run matching to inspect live agent steps.
          </p>
        ) : (
          logs.map((entry) => {
            const meta = AGENT_DOT_STYLES[entry.agent] || { dot: 'bg-gray-400', label: entry.agent };
            return (
              <article key={entry.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-1 last:pb-1">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink dark:text-cream">
                      <span className="mr-1.5 font-semibold text-gray-500 dark:text-slate-400">
                        [{meta.label}]
                      </span>
                      {entry.step}
                    </p>
                    {entry.detail && (
                      <p className="mt-0.5 truncate text-[11px] text-gray-500 dark:text-slate-400">
                        {entry.detail}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {typeof entry.latencyMs === 'number' && (
                    <span className="rounded-full bg-teal/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal tabular-nums">
                      {entry.latencyMs}ms
                    </span>
                  )}
                  <time className="font-mono text-[10px] text-gray-400">{entry.displayTime}</time>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
