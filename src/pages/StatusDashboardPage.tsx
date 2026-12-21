import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, RotateCcw } from 'lucide-react';
import { StatusDashboardSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import { formatRelativeTime, SUPPORTED_RETAILERS } from '../lib/format';
import { ApiClientError, getSystemStatus, reloadSelectors } from '../services/api';
import type { ServiceState, SystemStatus } from '../types';

const STATE_BADGE: Record<ServiceState, { label: string; dot: string; pill: string }> = {
  healthy: {
    label: 'Operational',
    dot: 'bg-[#10B981]',
    pill: 'bg-[#10B981]/10 text-[#059669] dark:text-[#34D399]',
  },
  degraded: {
    label: 'Degraded',
    dot: 'bg-[#F59E0B]',
    pill: 'bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]',
  },
  down: {
    label: 'Offline',
    dot: 'bg-[#EF4444]',
    pill: 'bg-[#EF4444]/10 text-[#DC2626] dark:text-[#FCA5A5]',
  },
};

export function StatusDashboardPage() {
  const { notify } = useApp();
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const [reloadResult, setReloadResult] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'System Status — PrcDrop';
  }, []);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSystemStatus();
      setStatus(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load system status.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
    const onPreviewChange = () => void fetchStatus();
    window.addEventListener('prcdrop:preview-state', onPreviewChange);
    return () => window.removeEventListener('prcdrop:preview-state', onPreviewChange);
  }, [fetchStatus]);

  const handleReloadSelectors = async () => {
    setReloading(true);
    setReloadResult(null);
    try {
      const res = await reloadSelectors();
      setReloadResult(res.message);
      notify(res.message, { tone: 'success' });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Failed to reload scraper selectors.';
      notify(msg, { tone: 'error' });
    } finally {
      setReloading(false);
    }
  };

  const overallBadge = status ? STATE_BADGE[status.overall] : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
              System Status
            </h1>
            {overallBadge && !loading && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium ${overallBadge.pill}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${overallBadge.dot}`} aria-hidden="true" />
                {overallBadge.label}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A1A1AA]">
            Operational diagnostics for Flask API, workers, scrapers, and email delivery.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchStatus}
            disabled={loading}
            aria-label="Refresh status"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onClick={handleReloadSelectors}
            disabled={reloading}
            className="h-9 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {reloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
            )}
            <span>Reload Selectors</span>
          </button>
        </div>
      </div>

      {/* Reload confirmation banner */}
      {reloadResult && (
        <div
          role="status"
          className="rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] dark:bg-[#10B981]/10 px-4 py-2.5 flex items-center gap-2 text-xs text-[#047857] dark:text-[#6EE7B7] animate-fade-in"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.9} />
          <span>{reloadResult}</span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/30 bg-[#FEF2F2] dark:bg-[#EF4444]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#DC2626] dark:text-[#FCA5A5]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.9} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchStatus}
            className="h-8 px-3 rounded-lg border border-[#EF4444]/30 bg-white dark:bg-[#111113] font-medium hover:bg-[#FEE2E2] dark:hover:bg-[#EF4444]/20 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <StatusDashboardSkeleton />
      ) : status ? (
        <div className="space-y-6">
          {/* Summary KPI Bar */}
          <section
            aria-label="System metrics"
            className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] overflow-hidden"
          >
            {[
              {
                label: 'Total Active Tracks',
                value: status.metrics.total_active_tracks.toLocaleString('en-ZA'),
              },
              {
                label: 'Check Success Rate',
                value: `${status.metrics.check_success_rate.toFixed(1)}%`,
              },
              {
                label: 'Last Scrape Run',
                value: formatRelativeTime(status.metrics.last_scrape_run_at),
              },
              {
                label: 'Queue Backlog',
                value: String(status.metrics.queue_backlog),
              },
            ].map((m, idx) => (
              <div
                key={m.label}
                className={`px-4 py-3.5 sm:px-5 sm:py-4 ${
                  idx % 2 === 1 ? 'border-l border-[#E5E7EB] dark:border-[#27272A]' : ''
                } ${idx >= 2 ? 'border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#27272A]' : ''}`}
              >
                <p className="text-xs text-[#64748B] dark:text-[#A1A1AA]">{m.label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                  {m.value}
                </p>
              </div>
            ))}
          </section>

          {/* Service Health Grid */}
          <section aria-label="Services" className="space-y-3">
            <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              Core services
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {status.services.map((svc, idx) => {
                const badge = STATE_BADGE[svc.status];
                const isOddLast =
                  status.services.length % 2 === 1 && idx === status.services.length - 1;
                return (
                  <div
                    key={svc.id}
                    className={`rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 flex items-start justify-between gap-4 ${
                      isOddLast ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                          {svc.name}
                        </h3>
                        {svc.latency_ms !== null && svc.latency_ms !== undefined && (
                          <span className="font-mono text-[11px] tabular-nums text-[#94A3B8] dark:text-[#52525B]">
                            {svc.latency_ms}ms
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-[#A1A1AA] leading-snug">
                        {svc.detail}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 ${badge.pill}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Scraper / Domain Issues Table */}
          <section aria-label="Scraper and domain issues" className="space-y-3">
            <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              Scraper &amp; domain diagnostics
            </h2>
            <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] dark:border-[#27272A] text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA]">
                    <th className="px-4 py-2.5">Domain</th>
                    <th className="px-4 py-2.5">Engine</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Summary</th>
                    <th className="px-4 py-2.5 text-right">Last Seen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A] text-xs">
                  {status.issues.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[#64748B] dark:text-[#A1A1AA]">
                        No active scraper issues reported.
                      </td>
                    </tr>
                  ) : (
                    status.issues.map((issue) => {
                      const badge = STATE_BADGE[issue.status];
                      return (
                        <tr key={issue.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60">
                          <td className="px-4 py-3 font-mono text-[#0F172A] dark:text-[#F4F4F5] whitespace-nowrap">
                            {issue.domain}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#64748B] dark:text-[#A1A1AA] whitespace-nowrap">
                            {issue.engine}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium ${badge.pill}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}
                                aria-hidden="true"
                              />
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#64748B] dark:text-[#A1A1AA] max-w-sm">
                            {issue.error_summary}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-[#64748B] dark:text-[#A1A1AA] whitespace-nowrap">
                            {formatRelativeTime(issue.last_seen_at)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {/* Configured Store Selectors */}
      <section aria-label="Configured store selectors" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
            Configured store selectors ({SUPPORTED_RETAILERS.length})
          </h2>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-[#27272A] text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA]">
                <th className="px-4 py-2.5">Domain</th>
                <th className="px-4 py-2.5">Currency</th>
                <th className="px-4 py-2.5">CSS Selector</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A] text-xs">
              {SUPPORTED_RETAILERS.map((store) => (
                <tr key={store.domain} className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60">
                  <td className="px-4 py-2.5 font-mono text-[#0F172A] dark:text-[#F4F4F5] whitespace-nowrap">
                    {store.domain}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#64748B] dark:text-[#A1A1AA] whitespace-nowrap">
                    {store.currency}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#64748B] dark:text-[#A1A1AA] break-all">
                    {store.selector}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
