import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTracks } from '../hooks/useTracks';
import { TrackRow } from '../components/TrackRow';
import { TrackCard } from '../components/TrackCard';
import { DetailDrawer } from '../components/DetailDrawer';
import { KpiStripSkeleton, TrackGridSkeleton, TrackListSkeleton } from '../components/Skeletons';
import {
  buildTracksCsv,
  computeDeltaPct,
  computeTracksKpis,
  formatPrice,
  isValidEmail,
  triggerCsvDownload,
} from '../lib/format';
import { EMPTY_STATE_SAMPLES } from '../mocks/data';
import { API_CONFIG, createTrack } from '../services/api';
import type { Track, TrackStatus } from '../types';

type FilterStatus = 'all' | TrackStatus;
type SortKey = 'biggest_drop' | 'recently_checked' | 'lowest_price' | 'newest';
type ViewMode = 'list' | 'grid';

const STATUS_FILTERS: { id: FilterStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'dropped', label: 'Dropped' },
  { id: 'at_target', label: 'At Target' },
  { id: 'watching', label: 'Watching' },
  { id: 'error', label: 'Issue' },
];

export interface TracksPageHandle {
  focusPrimaryInput: () => void;
}

export const TracksPage = forwardRef<TracksPageHandle>(function TracksPage(_props, ref) {
  const {
    user,
    lookupEmail,
    setLookupEmail,
    activeEmail,
    signInWithGoogle,
    preferences,
    notify,
  } = useApp();

  const { tracks, loading, error, refresh, removeTrackOptimistic, saveAlertSettings, populateSamples } =
    useTracks(activeEmail || null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({
    focusPrimaryInput: () => {
      searchInputRef.current?.focus();
    },
  }));

  const [emailDraft, setEmailDraft] = useState(lookupEmail);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(max-width: 639px)').matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('biggest_drop');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [addingSampleUrl, setAddingSampleUrl] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'My Tracks — PrcDrop';
  }, []);

  useEffect(() => {
    if (!user && lookupEmail) {
      setEmailDraft(lookupEmail);
    }
  }, [user, lookupEmail]);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? null,
    [tracks, selectedTrackId]
  );

  const kpis = useMemo(() => computeTracksKpis(tracks), [tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = tracks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.nickname ?? ''} ${t.domain} ${t.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'biggest_drop') {
        const da = computeDeltaPct(a.current_price, a.initial_price) ?? 0;
        const db = computeDeltaPct(b.current_price, b.initial_price) ?? 0;
        return da - db; // More negative first
      }
      if (sortBy === 'recently_checked') {
        return (
          new Date(b.last_checked_at ?? 0).getTime() - new Date(a.last_checked_at ?? 0).getTime()
        );
      }
      if (sortBy === 'lowest_price') {
        return (a.current_price ?? Number.MAX_SAFE_INTEGER) - (b.current_price ?? Number.MAX_SAFE_INTEGER);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    return sorted;
  }, [tracks, searchQuery, statusFilter, sortBy]);

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    const cleaned = emailDraft.trim().toLowerCase();
    if (!isValidEmail(cleaned)) {
      setEmailError('Enter a valid email address to load your tracks.');
      return;
    }
    setLookupEmail(cleaned);
    setEditingEmail(false);
  };

  const handleCopyLink = async (track: Track) => {
    try {
      await navigator.clipboard.writeText(track.cleaned_url ?? track.url);
      notify('Product URL copied.', { durationMs: 1800 });
    } catch {
      notify('Unable to copy link.', { tone: 'warning' });
    }
  };

  const handleUntrack = async (track: Track) => {
    const label = track.nickname || track.title;
    const { ok, error: errMsg, undo } = await removeTrackOptimistic(track);
    if (!ok) {
      notify(errMsg ?? 'Could not untrack item.', { tone: 'error' });
      return;
    }
    notify(`Untracked "${label.slice(0, 36)}${label.length > 36 ? '…' : ''}"`, {
      tone: 'default',
      durationMs: 5200,
      actionLabel: API_CONFIG.useMocks ? 'Undo' : undefined,
      onAction: API_CONFIG.useMocks
        ? () => {
            void undo();
            notify('Track restored.', { tone: 'success', durationMs: 2000 });
          }
        : undefined,
    });
  };

  const handleExportCsv = () => {
    if (filteredTracks.length === 0) {
      notify('No tracks to export.', { tone: 'warning' });
      return;
    }
    const csv = buildTracksCsv(filteredTracks, preferences.currency);
    triggerCsvDownload(csv, `prcdrop-tracks-${new Date().toISOString().slice(0, 10)}.csv`);
    notify(`Exported ${filteredTracks.length} item${filteredTracks.length === 1 ? '' : 's'} to CSV.`, {
      tone: 'success',
    });
  };

  const handleAddSample = async (sample: (typeof EMPTY_STATE_SAMPLES)[number]) => {
    const email = activeEmail || 'demo@prcdrop.me';
    setAddingSampleUrl(sample.url);
    try {
      await createTrack({
        url: sample.url,
        email,
        target_price: sample.target_price,
        notify_rule: 'at_target',
      });
      if (!activeEmail) setLookupEmail(email);
      refresh();
      notify(`Added ${sample.title}.`, { tone: 'success' });
    } catch {
      notify('Could not add sample product.', { tone: 'error' });
    } finally {
      setAddingSampleUrl(null);
    }
  };

  const handlePopulateAll = async () => {
    const email = activeEmail || 'demo@prcdrop.me';
    await populateSamples(email);
    if (!activeEmail) setLookupEmail(email);
    notify('Populated 7 sample tracks across supported stores.', { tone: 'success' });
  };

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Page Heading + Action */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            My Tracks
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2">
            {activeEmail ? (
              <>
                <span>
                  Alerts delivered to{' '}
                  <span className="font-mono text-[#0F172A] dark:text-[#F4F4F5]">{activeEmail}</span>
                </span>
                {!user && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setEditingEmail((v) => !v)}
                      className="text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] underline underline-offset-2 cursor-pointer"
                    >
                      {editingEmail ? 'Cancel' : 'Change email'}
                    </button>
                  </>
                )}
              </>
            ) : (
              'Load your monitored products by email or sign in with Google.'
            )}
          </p>
        </div>
        <Link
          to="/"
          className="h-9 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>Track URL</span>
        </Link>
      </div>

      {/* Email lookup bar (shown when signed out & no email active, or when switching email) */}
      {!user && (!activeEmail || editingEmail) && (
        <form
          onSubmit={handleLookupSubmit}
          className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] animate-fade-in"
        >
          <label htmlFor="lookup-email-input" className="sr-only">
            Email address
          </label>
          <input
            id="lookup-email-input"
            type="email"
            value={emailDraft}
            onChange={(e) => {
              setEmailDraft(e.target.value);
              setEmailError(null);
            }}
            placeholder="Enter your email to load tracks"
            className="flex-1 h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Load tracks
            </button>
            <span className="text-xs text-[#94A3B8] dark:text-[#52525B]">or</span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer whitespace-nowrap"
            >
              Continue with Google
            </button>
          </div>
          {emailError && (
            <p className="text-xs text-[#EF4444] sm:ml-2" role="alert">
              {emailError}
            </p>
          )}
        </form>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/30 bg-[#FEF2F2] dark:bg-[#EF4444]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.9} />
            <span className="text-xs sm:text-sm">{error}</span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="h-8 px-3 rounded-lg border border-[#EF4444]/30 bg-white dark:bg-[#111113] text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#EF4444]/20 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Compact 4-stat KPI Strip */}
      {loading ? (
        <KpiStripSkeleton />
      ) : (
        <section
          aria-label="Tracking summary"
          className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] overflow-hidden"
        >
          {[
            { label: 'Active Tracks', value: String(kpis.activeCount), accent: '' },
            {
              label: 'Price Drops',
              value: String(kpis.droppedCount),
              accent: kpis.droppedCount > 0 ? 'text-[#059669] dark:text-[#34D399]' : '',
            },
            {
              label: 'Targets Reached',
              value: String(kpis.atTargetCount),
              accent: kpis.atTargetCount > 0 ? 'text-[#059669] dark:text-[#34D399]' : '',
            },
            {
              label: 'Potential Savings',
              value: formatPrice(kpis.potentialSavings, preferences.currency, 'ZAR', { decimals: 0 }),
              accent: kpis.potentialSavings > 0 ? 'text-[#0F172A] dark:text-[#F4F4F5]' : '',
            },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={`px-4 py-3.5 sm:px-5 sm:py-4 ${
                idx % 2 === 1 ? 'border-l border-[#E5E7EB] dark:border-[#27272A]' : ''
              } ${idx >= 2 ? 'border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#27272A]' : ''}`}
            >
              <p className="text-xs text-[#64748B] dark:text-[#A1A1AA]">{stat.label}</p>
              <p
                className={`mt-1 text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${
                  stat.accent || 'text-[#0F172A] dark:text-[#F4F4F5]'
                }`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Controls Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 md:max-w-xs">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] dark:text-[#52525B]"
              strokeWidth={1.8}
            />
            <label htmlFor="tracks-search" className="sr-only">
              Filter tracked products
            </label>
            <input
              ref={searchInputRef}
              id="tracks-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, store, or URL…"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort, View toggle, CSV, Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tracks-sort" className="sr-only">
              Sort tracks
            </label>
            <select
              id="tracks-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 pl-3 pr-7 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B] cursor-pointer"
            >
              <option value="biggest_drop">Biggest Drop %</option>
              <option value="recently_checked">Recently Checked</option>
              <option value="lowest_price">Lowest Price</option>
              <option value="newest">Newest</option>
            </select>

            <div
              role="group"
              aria-label="View layout"
              className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] h-9"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`h-7.5 w-8 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#F4F4F5] dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5]'
                    : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <List className="w-3.5 h-3.5" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`h-7.5 w-8 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#F4F4F5] dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5]'
                    : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.85} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              aria-label="Export CSV"
              title="Export CSV"
              className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.85} />
              <span className="hidden lg:inline">CSV</span>
            </button>

            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              aria-label="Refresh tracks"
              title="Refresh"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {/* Status Filter Segmented Controls */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            const count =
              f.id === 'all' ? tracks.length : tracks.filter((t) => t.status === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B]'
                    : 'border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'opacity-75' : 'text-[#94A3B8] dark:text-[#52525B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        viewMode === 'list' ? <TrackListSkeleton /> : <TrackGridSkeleton />
      ) : tracks.length === 0 && !error ? (
        /* First-Run Empty State */
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#27272A] bg-white dark:bg-[#111113] p-8 sm:p-10 text-center space-y-6">
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              No tracked products yet
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
              Paste any supported retailer URL to monitor its price history and receive automated drop alerts.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/"
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <span>Track your first product</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {API_CONFIG.useMocks && (
                <button
                  type="button"
                  onClick={handlePopulateAll}
                  className="h-9 px-4 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                >
                  Load 7 demo tracks
                </button>
              )}
            </div>
          </div>

          {API_CONFIG.useMocks && (
            <div className="pt-6 border-t border-[#E5E7EB] dark:border-[#27272A] max-w-2xl mx-auto">
              <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] mb-3">
                Or add a sample product listing
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                {EMPTY_STATE_SAMPLES.map((sample) => (
                  <button
                    key={sample.url}
                    type="button"
                    disabled={addingSampleUrl === sample.url}
                    onClick={() => handleAddSample(sample)}
                    className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] hover:border-[#0F172A]/40 dark:hover:border-[#52525B] transition-colors cursor-pointer text-left space-y-1.5 disabled:opacity-60"
                  >
                    <p className="text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] line-clamp-1">
                      {sample.title}
                    </p>
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#059669] dark:text-[#34D399] font-medium">
                        {formatPrice(sample.current_price, preferences.currency, 'ZAR', { decimals: 0 })}
                      </span>
                      <span className="text-[#64748B] dark:text-[#A1A1AA]">
                        {addingSampleUrl === sample.url ? 'Adding…' : '+ Add'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : filteredTracks.length === 0 && !error ? (
        /* No filter matches */
        <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#0F172A] dark:text-[#F4F4F5]">
            No items match your filters
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#A1A1AA]">
            Try clearing your search query or switching status filter.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="mt-1 h-8 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : viewMode === 'grid' || isMobile ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredTracks.map((track) => (
            <TrackCard
              key={track.id}
              track={track}
              displayCurrency={preferences.currency}
              onSelect={(t) => setSelectedTrackId(t.id)}
              onCopyLink={handleCopyLink}
              onUntrack={handleUntrack}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] divide-y divide-[#E5E7EB] dark:divide-[#27272A] overflow-hidden">
          {filteredTracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              displayCurrency={preferences.currency}
              onSelect={(t) => setSelectedTrackId(t.id)}
              onCopyLink={handleCopyLink}
              onUntrack={handleUntrack}
            />
          ))}
        </div>
      )}

      {/* Slide-over Detail Drawer */}
      <DetailDrawer
        track={selectedTrack}
        onClose={() => setSelectedTrackId(null)}
        onSaveAlert={saveAlertSettings}
        onUntrack={handleUntrack}
      />
    </div>
  );
});
