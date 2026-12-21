import { BarChart3, Copy, ExternalLink, Trash2 } from 'lucide-react';
import { ProductThumbnail } from './ProductThumbnail';
import { PriceSparkline } from './PriceSparkline';
import {
  computeDeltaPct,
  computeTargetProgress,
  formatPrice,
  formatRelativeTime,
} from '../lib/format';
import type { CurrencyCode, Track, TrackStatus } from '../types';

const STATUS_META: Record<TrackStatus, { label: string; dot: string; text: string }> = {
  at_target: {
    label: 'At target',
    dot: 'bg-[#10B981]',
    text: 'text-[#059669] dark:text-[#34D399]',
  },
  dropped: {
    label: 'Dropped',
    dot: 'bg-[#10B981]',
    text: 'text-[#059669] dark:text-[#34D399]',
  },
  watching: {
    label: 'Watching',
    dot: 'bg-[#94A3B8] dark:bg-[#52525B]',
    text: 'text-[#64748B] dark:text-[#A1A1AA]',
  },
  error: {
    label: 'Issue',
    dot: 'bg-[#F59E0B]',
    text: 'text-[#B45309] dark:text-[#FBBF24]',
  },
};

interface TrackRowProps {
  track: Track;
  displayCurrency: CurrencyCode;
  onSelect: (track: Track) => void;
  onCopyLink: (track: Track) => void;
  onUntrack: (track: Track) => void;
}

export function TrackRow({
  track,
  displayCurrency,
  onSelect,
  onCopyLink,
  onUntrack,
}: TrackRowProps) {
  const statusInfo = STATUS_META[track.status];
  const deltaPct = computeDeltaPct(track.current_price, track.initial_price);
  const showOriginal =
    track.current_price !== null &&
    track.initial_price !== null &&
    track.initial_price > track.current_price;
  const targetProgress = computeTargetProgress(
    track.initial_price,
    track.current_price,
    track.target_price
  );

  return (
    <div className="group flex items-center gap-3 sm:gap-4 px-4 py-3.5 hover:bg-[#F8FAFC] dark:hover:bg-[#18181B]/60 transition-colors">
      {/* Main clickable info area */}
      <button
        type="button"
        onClick={() => onSelect(track)}
        className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 dark:focus-visible:ring-[#F4F4F5]/20 rounded-lg"
      >
        <ProductThumbnail src={track.image_url} alt={track.title} size="md" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-[#0F172A] dark:text-[#F4F4F5] truncate">
              {track.nickname || track.title}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-[#A1A1AA]">
            <span className="font-mono text-[11px]">{track.domain}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1.5 font-medium ${statusInfo.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} aria-hidden="true" />
              {statusInfo.label}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="tabular-nums hidden sm:inline">
              {formatRelativeTime(track.last_checked_at)}
            </span>
          </div>

          {targetProgress !== null && track.target_price && (
            <div className="mt-2 hidden lg:flex items-center gap-2 max-w-[240px]">
              <div className="flex-1 h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    targetProgress >= 100 ? 'bg-[#10B981]' : 'bg-[#0F172A] dark:bg-[#A1A1AA]'
                  }`}
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-[#64748B] dark:text-[#A1A1AA] whitespace-nowrap">
                Target {formatPrice(track.target_price, displayCurrency, track.currency, { decimals: 0 })}
              </span>
            </div>
          )}
        </div>
      </button>

      {/* Inline sparkline */}
      <div className="hidden md:flex items-center justify-center w-24 shrink-0">
        <PriceSparkline history={track.price_history} status={track.status} />
      </div>

      {/* Price column */}
      <div className="text-right shrink-0 w-24 sm:w-28">
        <div className="text-sm font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F4F5]">
          {formatPrice(track.current_price, displayCurrency, track.currency, { decimals: 0 })}
        </div>
        <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px] tabular-nums">
          {showOriginal && (
            <span className="line-through text-[#94A3B8] dark:text-[#52525B]">
              {formatPrice(track.initial_price, displayCurrency, track.currency, { decimals: 0 })}
            </span>
          )}
          {deltaPct !== null && deltaPct !== 0 && (
            <span
              className={`font-medium ${
                deltaPct < 0
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : 'text-[#64748B] dark:text-[#A1A1AA]'
              }`}
            >
              {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
            </span>
          )}
          {(!showOriginal && (!deltaPct || deltaPct === 0)) && (
            <span className="text-[#94A3B8] dark:text-[#52525B]">No change</span>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-0.5 shrink-0 pl-1">
        <button
          type="button"
          onClick={() => onSelect(track)}
          aria-label={`View chart for ${track.nickname || track.title}`}
          title="View details & chart"
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#27272A] transition-colors cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
        <a
          href={track.cleaned_url ?? track.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${track.nickname || track.title} on ${track.domain}`}
          title="Open store"
          className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#27272A] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.8} />
        </a>
        <button
          type="button"
          onClick={() => onCopyLink(track)}
          aria-label={`Copy link for ${track.nickname || track.title}`}
          title="Copy link"
          className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#27272A] transition-colors cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          onClick={() => onUntrack(track)}
          aria-label={`Untrack ${track.nickname || track.title}`}
          title="Untrack"
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
