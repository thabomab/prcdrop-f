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

interface TrackCardProps {
  track: Track;
  displayCurrency: CurrencyCode;
  onSelect: (track: Track) => void;
  onCopyLink: (track: Track) => void;
  onUntrack: (track: Track) => void;
}

export function TrackCard({
  track,
  displayCurrency,
  onSelect,
  onCopyLink,
  onUntrack,
}: TrackCardProps) {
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
    <article className="flex flex-col rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] transition-colors">
      <button
        type="button"
        onClick={() => onSelect(track)}
        className="flex items-start gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 dark:focus-visible:ring-[#F4F4F5]/20 rounded-lg"
      >
        <ProductThumbnail src={track.image_url} alt={track.title} size="md" />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F4F4F5] line-clamp-2 leading-snug">
            {track.nickname || track.title}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#A1A1AA]">
            <span className="font-mono text-[11px] truncate">{track.domain}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${statusInfo.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} aria-hidden="true" />
              {statusInfo.label}
            </span>
          </div>
        </div>
      </button>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="text-lg font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F4F5] leading-none">
            {formatPrice(track.current_price, displayCurrency, track.currency, { decimals: 0 })}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs tabular-nums">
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
          </div>
        </div>
        <PriceSparkline history={track.price_history} status={track.status} width={84} height={36} />
      </div>

      {targetProgress !== null && track.target_price && (
        <div className="mt-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] tabular-nums text-[#64748B] dark:text-[#A1A1AA]">
            <span>Target {formatPrice(track.target_price, displayCurrency, track.currency, { decimals: 0 })}</span>
            <span>{targetProgress}%</span>
          </div>
          <div className="h-1 rounded-full bg-[#E5E7EB] dark:bg-[#27272A] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                targetProgress >= 100 ? 'bg-[#10B981]' : 'bg-[#0F172A] dark:bg-[#A1A1AA]'
              }`}
              style={{ width: `${targetProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between gap-2">
        <span className="text-[11px] tabular-nums text-[#64748B] dark:text-[#A1A1AA]">
          Checked {formatRelativeTime(track.last_checked_at)}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onSelect(track)}
            aria-label={`View chart for ${track.nickname || track.title}`}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
          <a
            href={track.cleaned_url ?? track.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${track.nickname || track.title} on ${track.domain}`}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.8} />
          </a>
          <button
            type="button"
            onClick={() => onCopyLink(track)}
            aria-label={`Copy link for ${track.nickname || track.title}`}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => onUntrack(track)}
            aria-label={`Untrack ${track.nickname || track.title}`}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </article>
  );
}
