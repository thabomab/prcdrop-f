import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Moon,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ENDPOINTS,
  MonitorApiError,
  fetchSystemStatus,
  loadSavedBaseUrl,
  loadSavedMode,
  saveBaseUrl,
  saveMode,
  triggerReloadSelectors,
} from './api';
import { SUPPORTED_STORES, formatRelativeTime } from './stores';
import type { LatencySample, MonitorMode, ServiceState, SystemStatus } from './types';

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

const REFRESH_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
] as const;

function useMonitorTheme() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('prcdrop_monitor_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    try {
      localStorage.setItem('prcdrop_monitor_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  return { isDark, toggle: () => setIsDark((d) => !d) };
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] overflow-hidden">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`px-4 py-4 space-y-2 ${
              idx % 2 === 1 ? 'border-l border-[#E5E7EB] dark:border-[#27272A]' : ''
            } ${idx >= 2 ? 'border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#27272A]' : ''}`}
          >
            <div className="h-3 w-24 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
            <div className="h-7 w-20 rounded bg-[#E5E7EB]/80 dark:bg-[#27272A]/80 animate-pulse" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 flex items-center justify-between"
          >
            <div className="space-y-2 flex-1">
              <div className="h-4 w-36 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
              <div className="h-3 w-52 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
            </div>
            <div className="h-6 w-20 rounded-md bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const { isDark, toggle: toggleTheme } = useMonitorTheme();

  const [baseUrl, setBaseUrl] = useState<string>(loadSavedBaseUrl);
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState(baseUrl);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [mode, setMode] = useState<MonitorMode>(loadSavedMode);
  const [refreshSec, setRefreshSec] = useState<number>(30);

  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<{ message: string; isCors: boolean } | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [latencyHistory, setLatencyHistory] = useState<LatencySample[]>([]);

  const [reloadingSelectors, setReloadingSelectors] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const [issueFilter, setIssueFilter] = useState<'all' | 'issues'>('all');
  const [storeQuery, setStoreQuery] = useState('');
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);

  const pollStatus = useCallback(
    async (opts?: { silent?: boolean }) => {
      const reqId = ++requestIdRef.current;
      if (opts?.silent && hasLoadedRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const result = await fetchSystemStatus(baseUrl, mode);
        if (reqId !== requestIdRef.current) return;
        setStatus(result.status);
        setLastCheckedAt(result.checkedAt);
        setLastLatencyMs(result.responseTimeMs);
        hasLoadedRef.current = true;

        const label = new Date(result.checkedAt).toLocaleTimeString('en-ZA', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        });
        setLatencyHistory((prev) => [
          ...prev.slice(-19),
          { time: label, ms: result.responseTimeMs, ok: true },
        ]);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        const message =
          err instanceof MonitorApiError ? err.message : 'Unable to fetch API status.';
        const isCors = err instanceof MonitorApiError && err.isNetworkOrCors;
        setError({ message, isCors });
        const label = new Date().toLocaleTimeString('en-ZA', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        });
        setLatencyHistory((prev) => [...prev.slice(-19), { time: label, ms: 0, ok: false }]);
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [baseUrl, mode]
  );

  useEffect(() => {
    void pollStatus();
  }, [pollStatus]);

  useEffect(() => {
    if (refreshSec <= 0) return;
    const id = window.setInterval(() => {
      void pollStatus({ silent: true });
    }, refreshSec * 1000);
    return () => window.clearInterval(id);
  }, [refreshSec, pollStatus]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleModeChange = (next: MonitorMode) => {
    if (next === mode) return;
    setMode(next);
    saveMode(next);
    setBanner(null);
    setLatencyHistory([]);
    hasLoadedRef.current = false;
  };

  const handleSaveBaseUrl = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = urlDraft.trim().replace(/\/$/, '');
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setUrlError('URL must start with https:// or http://');
        return;
      }
    } catch {
      setUrlError('Enter a valid API URL (e.g. https://api.prcdrop.me)');
      return;
    }
    const saved = saveBaseUrl(trimmed);
    setBaseUrl(saved);
    setUrlDraft(saved);
    setUrlError(null);
    setEditingUrl(false);
    setLatencyHistory([]);
    hasLoadedRef.current = false;
  };

  const handleReloadSelectors = async () => {
    setReloadingSelectors(true);
    setBanner(null);
    try {
      const res = await triggerReloadSelectors(baseUrl, mode);
      setBanner({ tone: 'success', message: res.message });
    } catch (err) {
      const msg =
        err instanceof MonitorApiError
          ? err.message
          : 'Failed to reload scraper selectors.';
      setBanner({ tone: 'error', message: msg });
    } finally {
      setReloadingSelectors(false);
    }
  };

  const handleCopySelector = async (domain: string, selector: string) => {
    try {
      await navigator.clipboard.writeText(selector);
      setCopiedDomain(domain);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedDomain(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const filteredIssues = useMemo(() => {
    const list = status?.issues ?? [];
    if (issueFilter === 'issues') {
      return list.filter((i) => i.status !== 'healthy');
    }
    return list;
  }, [status?.issues, issueFilter]);

  const filteredStores = useMemo(() => {
    const q = storeQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_STORES;
    return SUPPORTED_STORES.filter(
      (s) =>
        s.domain.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.selector.toLowerCase().includes(q)
    );
  }, [storeQuery]);

  const avgLatencyMs = useMemo(() => {
    const valid = latencyHistory.filter((s) => s.ok && s.ms > 0);
    if (valid.length === 0) return null;
    return Math.round(valid.reduce((sum, s) => sum + s.ms, 0) / valid.length);
  }, [latencyHistory]);

  const overallBadge = status
    ? STATE_BADGE[status.overall]
    : error
      ? STATE_BADGE.down
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F4F4F5] transition-colors duration-150">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA]/90 dark:bg-[#09090B]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] shrink-0">
              <Activity className="w-4 h-4" strokeWidth={2.1} />
            </span>
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-semibold tracking-tight text-sm text-[#0F172A] dark:text-[#F4F4F5] truncate">
                prcdrop
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A] text-[#64748B] dark:text-[#A1A1AA] shrink-0">
                monitor
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live / Demo toggle */}
            <div
              role="group"
              aria-label="Data source mode"
              className="inline-flex items-center p-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs"
            >
              <button
                type="button"
                onClick={() => handleModeChange('live')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  mode === 'live'
                    ? 'bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B]'
                    : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                Live
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('demo')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  mode === 'demo'
                    ? 'bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B]'
                    : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                Demo
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Heading + Primary Actions */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                API Status &amp; Diagnostics
              </h1>
              {overallBadge && !loading && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium ${overallBadge.pill}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${overallBadge.dot}`}
                    aria-hidden="true"
                  />
                  {overallBadge.label}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A1A1AA]">
              Health, worker queue, scraper diagnostics, and selector controls for the PrcDrop Flask API.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Auto-refresh selector */}
            <label htmlFor="auto-refresh-select" className="sr-only">
              Auto refresh interval
            </label>
            <select
              id="auto-refresh-select"
              value={refreshSec}
              onChange={(e) => setRefreshSec(Number(e.target.value))}
              aria-label="Auto refresh interval"
              className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B] cursor-pointer tabular-nums"
            >
              {REFRESH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value === 0 ? 'Auto: Off' : `Auto: ${opt.label}`}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void pollStatus({ silent: true })}
              disabled={loading || refreshing}
              aria-label="Refresh status"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`}
                strokeWidth={1.85}
              />
            </button>

            <button
              type="button"
              onClick={handleReloadSelectors}
              disabled={reloadingSelectors}
              className="h-9 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {reloadingSelectors ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
              )}
              <span>Reload Selectors</span>
            </button>
          </div>
        </div>

        {/* Target API Endpoint Bar */}
        <section
          aria-label="Target API endpoint"
          className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          {editingUrl ? (
            <form onSubmit={handleSaveBaseUrl} className="flex-1 flex flex-wrap items-center gap-2">
              <label htmlFor="api-base-url-input" className="sr-only">
                API base URL
              </label>
              <input
                id="api-base-url-input"
                type="url"
                value={urlDraft}
                onChange={(e) => {
                  setUrlDraft(e.target.value);
                  setUrlError(null);
                }}
                placeholder="https://api.prcdrop.me"
                autoFocus
                className="flex-1 min-w-[200px] h-8 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-xs font-mono text-[#0F172A] dark:text-[#F4F4F5] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingUrl(false);
                  setUrlDraft(baseUrl);
                  setUrlError(null);
                }}
                className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                Cancel
              </button>
              {urlError && (
                <p className="w-full text-[11px] text-[#EF4444]">{urlError}</p>
              )}
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA]">
                Endpoint
              </span>
              <code className="font-mono text-xs text-[#0F172A] dark:text-[#F4F4F5] truncate">
                {baseUrl}
                {ENDPOINTS.status}
              </code>
              <button
                type="button"
                onClick={() => {
                  setUrlDraft(baseUrl);
                  setEditingUrl(true);
                }}
                aria-label="Edit API endpoint URL"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
              >
                <Pencil className="w-3 h-3" strokeWidth={1.8} />
                <span>Edit</span>
              </button>
              {mode === 'demo' && (
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]">
                  simulated
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-[11px] tabular-nums text-[#64748B] dark:text-[#A1A1AA] shrink-0">
            {lastLatencyMs !== null && (
              <span className="font-mono">
                {lastLatencyMs}ms
              </span>
            )}
            {lastCheckedAt && (
              <span>Checked {formatRelativeTime(lastCheckedAt)}</span>
            )}
          </div>
        </section>

        {/* Action confirmation / error banner */}
        {banner && (
          <div
            role={banner.tone === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-2 text-xs animate-fade-in ${
              banner.tone === 'success'
                ? 'border-[#10B981]/30 bg-[#ECFDF5] dark:bg-[#10B981]/10 text-[#047857] dark:text-[#6EE7B7]'
                : 'border-[#EF4444]/30 bg-[#FEF2F2] dark:bg-[#EF4444]/10 text-[#DC2626] dark:text-[#FCA5A5]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {banner.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.9} />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.9} />
              )}
              <span>{banner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="p-0.5 hover:opacity-70 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* API Fetch Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444]/30 bg-[#FEF2F2] dark:bg-[#EF4444]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#DC2626] dark:text-[#FCA5A5]"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                <span>{error.message}</span>
              </div>
              {error.isCors && (
                <p className="text-[11px] text-[#B91C1C]/80 dark:text-[#FCA5A5]/80 pl-6">
                  Ensure Flask CORS allows this origin ({window.location.origin}) or switch to Demo mode above to inspect the dashboard layout.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
              <button
                type="button"
                onClick={() => handleModeChange('demo')}
                className="h-8 px-3 rounded-lg border border-[#EF4444]/30 bg-white dark:bg-[#111113] font-medium hover:bg-[#FEE2E2] dark:hover:bg-[#EF4444]/20 cursor-pointer"
              >
                Use Demo
              </button>
              <button
                type="button"
                onClick={() => void pollStatus()}
                className="h-8 px-3 rounded-lg bg-[#DC2626] text-white font-medium hover:opacity-90 cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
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

            {/* Latency Trend Chart */}
            {latencyHistory.length >= 2 && (
              <section
                aria-label="Response latency history"
                className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
                      /status response latency
                    </h2>
                    <p className="text-[11px] text-[#64748B] dark:text-[#A1A1AA]">
                      Measured over the last {latencyHistory.length} polls in this session
                    </p>
                  </div>
                  {avgLatencyMs !== null && (
                    <span className="font-mono text-xs tabular-nums text-[#64748B] dark:text-[#A1A1AA]">
                      avg {avgLatencyMs}ms
                    </span>
                  )}
                </div>
                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <AreaChart data={latencyHistory} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pdLatencyFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={isDark ? '#27272A' : '#E5E7EB'}
                      />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 10, fill: isDark ? '#71717A' : '#94A3B8' }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={32}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: isDark ? '#71717A' : '#94A3B8' }}
                        axisLine={false}
                        tickLine={false}
                        unit="ms"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                          border: `1px solid ${isDark ? '#27272A' : '#E5E7EB'}`,
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: isDark ? '#F4F4F5' : '#0F172A',
                        }}
                        formatter={(value) => [`${String(value)} ms`, 'Latency']}
                      />
                      <Area
                        type="monotone"
                        dataKey="ms"
                        stroke="#10B981"
                        strokeWidth={1.75}
                        fill="url(#pdLatencyFill)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Service Health Grid */}
            <section aria-label="Core services" className="space-y-3">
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
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}
                          aria-hidden="true"
                        />
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Scraper / Domain Issues Table */}
            <section aria-label="Scraper and domain diagnostics" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
                  Scraper &amp; domain diagnostics
                </h2>
                <div className="inline-flex items-center p-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setIssueFilter('all')}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer transition-colors ${
                      issueFilter === 'all'
                        ? 'bg-[#F4F4F5] dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5]'
                        : 'text-[#64748B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssueFilter('issues')}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer transition-colors ${
                      issueFilter === 'issues'
                        ? 'bg-[#F4F4F5] dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5]'
                        : 'text-[#64748B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    Issues
                  </button>
                </div>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] dark:border-[#27272A] text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA]">
                      <th className="px-4 py-2.5">Domain</th>
                      <th className="px-4 py-2.5">Engine</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Summary</th>
                      <th className="px-4 py-2.5 text-right">Affected</th>
                      <th className="px-4 py-2.5 text-right">Last Seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A] text-xs">
                    {filteredIssues.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-[#64748B] dark:text-[#A1A1AA]"
                        >
                          {issueFilter === 'issues'
                            ? 'No degraded or offline domains right now.'
                            : 'No scraper diagnostics reported.'}
                        </td>
                      </tr>
                    ) : (
                      filteredIssues.map((issue) => {
                        const badge = STATE_BADGE[issue.status];
                        return (
                          <tr
                            key={issue.id}
                            className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60"
                          >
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
                              {issue.affected_tracks}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              Configured store selectors ({SUPPORTED_STORES.length})
            </h2>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] dark:text-[#52525B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={storeQuery}
                onChange={(e) => setStoreQuery(e.target.value)}
                placeholder="Filter stores or selectors…"
                aria-label="Filter stores or selectors"
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[580px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#27272A] text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA]">
                  <th className="px-4 py-2.5">Domain</th>
                  <th className="px-4 py-2.5">Currency</th>
                  <th className="px-4 py-2.5">CSS Selector</th>
                  <th className="px-4 py-2.5 text-right w-20">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A] text-xs">
                {filteredStores.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-6 text-center text-[#64748B] dark:text-[#A1A1AA]"
                    >
                      No configured stores match “{storeQuery}”.
                    </td>
                  </tr>
                ) : (
                  filteredStores.map((store) => {
                    const isCopied = copiedDomain === store.domain;
                    return (
                      <tr
                        key={store.domain}
                        className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60"
                      >
                        <td className="px-4 py-2.5 font-mono text-[#0F172A] dark:text-[#F4F4F5] whitespace-nowrap">
                          {store.domain}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#64748B] dark:text-[#A1A1AA] whitespace-nowrap">
                          {store.currency}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-[#64748B] dark:text-[#A1A1AA] break-all">
                          {store.selector}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleCopySelector(store.domain, store.selector)}
                            aria-label={`Copy selector for ${store.domain}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={2.2} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] dark:border-[#27272A] mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2 text-xs text-[#64748B] dark:text-[#A1A1AA]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono text-[#0F172A] dark:text-[#F4F4F5]">status.prcdrop.me</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://prcdrop.me"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors"
            >
              <span>prcdrop.me</span>
              <ExternalLink className="w-3 h-3" strokeWidth={1.8} />
            </a>
          </div>
          <span className="font-mono text-[11px]">
            GET {ENDPOINTS.status} · POST {ENDPOINTS.reloadSelectors}
          </span>
        </div>
      </footer>
    </div>
  );
}
