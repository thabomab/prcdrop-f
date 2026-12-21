import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Check, Copy, ExternalLink, Loader2, Trash2, X } from 'lucide-react';
import { ProductThumbnail } from './ProductThumbnail';
import { useApp } from '../context/AppContext';
import {
  computeHistoryStats,
  convertPrice,
  filterHistoryByRange,
  formatPrice,
  formatRelativeTime,
  getCurrencyMeta,
} from '../lib/format';
import { API_CONFIG } from '../services/api';
import type { NotifyRule, Track, TrackAlertUpdatePayload } from '../types';

type ChartRange = '7D' | '30D' | '90D' | 'All';

interface DetailDrawerProps {
  track: Track | null;
  onClose: () => void;
  onSaveAlert: (
    trackId: string,
    payload: TrackAlertUpdatePayload
  ) => Promise<{ supported: boolean; track?: Track; message: string }>;
  onUntrack: (track: Track) => void;
}

export function DetailDrawer({ track, onClose, onSaveAlert, onUntrack }: DetailDrawerProps) {
  const { preferences, isDark, notify } = useApp();
  const [range, setRange] = useState<ChartRange>('90D');
  const [copied, setCopied] = useState(false);

  const [targetInput, setTargetInput] = useState('');
  const [notifyRule, setNotifyRule] = useState<NotifyRule>('any_drop');
  const [nicknameInput, setNicknameInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  const [confirmUntrack, setConfirmUntrack] = useState(false);

  useEffect(() => {
    if (!track) return;
    setRange('90D');
    setTargetInput(track.target_price ? String(track.target_price) : '');
    setNotifyRule(track.notify_rule ?? (track.target_price ? 'at_target' : 'any_drop'));
    setNicknameInput(track.nickname ?? '');
    setBackendNotice(null);
    setConfirmUntrack(false);
    setCopied(false);
  }, [track]);

  useEffect(() => {
    if (!track) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [track, onClose]);

  const chartData = useMemo(() => {
    if (!track) return [];
    const sliced = filterHistoryByRange(track.price_history, range);
    return sliced.map((pt) => {
      const d = new Date(pt.date);
      return {
        rawDate: pt.date,
        label: d.toLocaleDateString('en-ZA', { month: 'short', day: 'numeric' }),
        price: Number(convertPrice(pt.price, track.currency, preferences.currency).toFixed(2)),
      };
    });
  }, [track, range, preferences.currency]);

  const stats = useMemo(() => {
    if (!track) return null;
    return computeHistoryStats(track.price_history, track.current_price, track.initial_price);
  }, [track]);

  if (!track || !stats) return null;

  const currencyMeta = getCurrencyMeta(preferences.currency);
  const convertedTarget = track.target_price
    ? Number(convertPrice(track.target_price, track.currency, preferences.currency).toFixed(2))
    : null;

  const pricesForDomain = chartData.map((d) => d.price);
  if (convertedTarget) pricesForDomain.push(convertedTarget);
  const yMin = pricesForDomain.length ? Math.floor(Math.min(...pricesForDomain) * 0.94) : 0;
  const yMax = pricesForDomain.length ? Math.ceil(Math.max(...pricesForDomain) * 1.04) : 100;

  const isDropped = track.status === 'dropped' || track.status === 'at_target';
  const strokeColor = isDropped ? '#10B981' : isDark ? '#A1A1AA' : '#475569';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(track.cleaned_url ?? track.url);
      setCopied(true);
      notify('Product URL copied.', { durationMs: 1800 });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify('Unable to copy URL.', { tone: 'warning' });
    }
  };

  const handleSaveAlert = async (e: FormEvent) => {
    e.preventDefault();
    setBackendNotice(null);

    let parsedTarget: number | null = null;
    if (targetInput.trim()) {
      const n = Number(targetInput.replace(/[^0-9.]/g, ''));
      if (!Number.isFinite(n) || n <= 0) {
        notify('Target price must be a positive number.', { tone: 'warning' });
        return;
      }
      parsedTarget = n;
    }

    setSaving(true);
    try {
      const res = await onSaveAlert(track.id, {
        target_price: parsedTarget,
        notify_rule: notifyRule,
        nickname: nicknameInput.trim() || undefined,
      });
      if (!res.supported) {
        setBackendNotice(res.message);
        notify('Update endpoint is not enabled on the live backend yet.', { tone: 'warning' });
      } else {
        notify('Alert settings updated.', { tone: 'success' });
      }
    } catch {
      notify('Failed to save alert settings.', { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch justify-end bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-product-title"
        className="w-full md:max-w-lg max-h-[90vh] md:max-h-screen flex flex-col rounded-t-2xl md:rounded-none border-t md:border-t-0 md:border-l border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#0F172A] dark:text-[#F4F4F5] shadow-2xl animate-drawer-in overflow-hidden"
      >
        {/* Mobile grab indicator */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#3F3F46]" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#27272A] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <ProductThumbnail src={track.image_url} alt={track.title} size="md" />
            <div className="min-w-0">
              <h2
                id="drawer-product-title"
                className="text-sm font-semibold leading-snug line-clamp-2 text-[#0F172A] dark:text-[#F4F4F5]"
              >
                {track.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-[#A1A1AA]">
                <span className="font-mono text-[11px]">{track.domain}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Checked {formatRelativeTime(track.last_checked_at)}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-1.5 -mr-1.5 rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.85} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Quick link actions */}
          <div className="flex items-center gap-2">
            <a
              href={track.cleaned_url ?? track.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-9 px-3 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span>Open on {track.retailer_name}</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.85} />
            </a>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>

          {/* Scraper issue notice if present */}
          {track.status === 'error' && track.error_message && (
            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#FFFBEB] dark:bg-[#F59E0B]/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#B45309] dark:text-[#FCD34D]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.85} />
              <span>{track.error_message}</span>
            </div>
          )}

          {/* Price history chart */}
          <section aria-label="Price history" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
                Price history
              </h3>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B]">
                {(['7D', '30D', '90D', 'All'] as ChartRange[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                      range === r
                        ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                        : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {chartData.length >= 2 ? (
              <div className="h-52 w-full rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] p-3">
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                    <defs>
                      <linearGradient id="prcdrop-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={strokeColor} stopOpacity={0.18} />
                        <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? '#27272A' : '#E5E7EB'}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#64748B' }}
                      minTickGap={24}
                    />
                    <YAxis
                      domain={[yMin, yMax]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#64748B' }}
                      tickFormatter={(val: number) => `${currencyMeta.symbol}${Math.round(val)}`}
                      width={60}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const point = payload[0].payload as { rawDate: string; price: number };
                        const dateStr = new Date(point.rawDate).toLocaleDateString('en-ZA', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        });
                        return (
                          <div className="rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] shadow-md px-2.5 py-1.5 text-xs">
                            <p className="text-[#64748B] dark:text-[#A1A1AA]">{dateStr}</p>
                            <p className="font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F4F5] mt-0.5">
                              {currencyMeta.symbol} {point.price.toLocaleString('en-ZA', { maximumFractionDigits: 2 })}
                            </p>
                          </div>
                        );
                      }}
                    />
                    {convertedTarget !== null && (
                      <ReferenceLine
                        y={convertedTarget}
                        stroke="#10B981"
                        strokeDasharray="4 4"
                        strokeWidth={1.25}
                        label={{
                          value: 'Target',
                          position: 'insideTopLeft',
                          fill: '#10B981',
                          fontSize: 10,
                        }}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={strokeColor}
                      strokeWidth={1.85}
                      fill="url(#prcdrop-area)"
                      activeDot={{ r: 4, strokeWidth: 0, fill: strokeColor }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-32 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-xs text-[#64748B] dark:text-[#A1A1AA] px-4 text-center">
                Price history will populate automatically after the next scheduled checks.
              </div>
            )}

            {/* Compact stats row */}
            <div className="grid grid-cols-5 gap-1 pt-1">
              {[
                { label: 'Current', value: stats.current },
                { label: 'Lowest', value: stats.lowest },
                { label: 'Highest', value: stats.highest },
                { label: 'Average', value: stats.average },
                { label: 'Initial', value: stats.initial },
              ].map((cell) => (
                <div key={cell.label} className="space-y-0.5">
                  <p className="text-[11px] text-[#64748B] dark:text-[#A1A1AA]">{cell.label}</p>
                  <p className="text-xs font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F4F5]">
                    {formatPrice(cell.value, preferences.currency, track.currency, { decimals: 0 })}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Alert Settings */}
          <section className="pt-5 border-t border-[#E5E7EB] dark:border-[#27272A]">
            <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5] mb-3">
              Alert settings
            </h3>
            <form onSubmit={handleSaveAlert} className="space-y-3.5">
              <div>
                <span className="block text-xs text-[#64748B] dark:text-[#A1A1AA] mb-1">
                  Delivery email
                </span>
                <p className="text-xs font-mono text-[#0F172A] dark:text-[#F4F4F5] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#27272A] rounded-lg px-3 py-2">
                  {track.email}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="drawer-target-price"
                    className="block text-xs text-[#64748B] dark:text-[#A1A1AA] mb-1.5"
                  >
                    Target price ({track.currency})
                  </label>
                  <input
                    id="drawer-target-price"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="decimal"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder="No target set"
                    className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm tabular-nums text-[#0F172A] dark:text-[#F4F4F5] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
                  />
                </div>

                <div>
                  <span className="block text-xs text-[#64748B] dark:text-[#A1A1AA] mb-1.5">
                    Notify rule
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] h-9">
                    <button
                      type="button"
                      onClick={() => setNotifyRule('any_drop')}
                      className={`rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        notifyRule === 'any_drop'
                          ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                          : 'text-[#64748B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      Any drop
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifyRule('at_target')}
                      className={`rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        notifyRule === 'at_target'
                          ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                          : 'text-[#64748B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      At target
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="drawer-nickname"
                  className="block text-xs text-[#64748B] dark:text-[#A1A1AA] mb-1.5"
                >
                  Nickname <span className="opacity-70">(optional)</span>
                </label>
                <input
                  id="drawer-nickname"
                  type="text"
                  maxLength={48}
                  value={nicknameInput}
                  onChange={(e) => setNicknameInput(e.target.value)}
                  placeholder="Optional label for this track"
                  className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
                />
              </div>

              {backendNotice && (
                <p className="text-xs text-[#B45309] dark:text-[#FCD34D]">{backendNotice}</p>
              )}

              {!API_CONFIG.useMocks && !backendNotice && (
                <p className="text-[11px] text-[#64748B] dark:text-[#A1A1AA]">
                  Requires optional <span className="font-mono">PATCH /tracks/:id/alert</span> support on the Flask API.
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save alert settings</span>
              </button>
            </form>
          </section>
        </div>

        {/* Footer with two-step inline Untrack confirmation */}
        <div className="px-5 py-3.5 border-t border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] flex items-center justify-between gap-3 shrink-0">
          {confirmUntrack ? (
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#EF4444]">Stop tracking this item?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmUntrack(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmUntrack(false);
                    onUntrack(track);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EF4444] text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
                >
                  Confirm untrack
                </button>
              </div>
            </div>
          ) : (
            <>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A1A1AA] truncate">
                ID: {track.id}
              </span>
              <button
                type="button"
                onClick={() => setConfirmUntrack(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Untrack Item</span>
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
