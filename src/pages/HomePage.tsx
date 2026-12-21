import { useEffect, useImperativeHandle, useMemo, useRef, forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Check, Link2, RefreshCw } from 'lucide-react';
import { UrlTrackerBar, type UrlTrackerBarHandle } from '../components/UrlTrackerBar';
import { useApp } from '../context/AppContext';
import { useTracks } from '../hooks/useTracks';
import { SUPPORTED_RETAILERS, UPCOMING_RETAILERS } from '../lib/format';

export interface HomePageHandle {
  focusPrimaryInput: () => void;
}

export const HomePage = forwardRef<HomePageHandle>(function HomePage(_props, ref) {
  const { activeEmail, openStoreRequestModal } = useApp();
  const { tracks, refresh } = useTracks(activeEmail || null);
  const trackerRef = useRef<UrlTrackerBarHandle>(null);

  useImperativeHandle(ref, () => ({
    focusPrimaryInput: () => {
      trackerRef.current?.focusUrl();
    },
  }));

  useEffect(() => {
    document.title = 'PrcDrop — Automated Price Tracking & Drop Alerts';
  }, []);

  const summary = useMemo(() => {
    const active = tracks.length;
    const dropped = tracks.filter((t) => t.status === 'dropped' || t.status === 'at_target').length;
    return { active, dropped };
  }, [tracks]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-11 sm:pt-14 pb-10 sm:pb-12">
      {/* Focused Hero */}
      <div className="text-center mb-7 sm:mb-8">
        <h1 className="text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0F172A] dark:text-[#F4F4F5] [text-wrap:balance]">
          Track any price. Get alerted the moment it drops.
        </h1>
        <p className="mt-3.5 text-sm sm:text-[15px] text-[#64748B] dark:text-[#A1A1AA] max-w-xl mx-auto leading-relaxed">
          Paste a product URL from {SUPPORTED_RETAILERS.length} supported retailers. We check it on schedule and send one clean email from{' '}
          <span className="font-mono text-[13px] text-[#0F172A] dark:text-[#F4F4F5]">
            alerts@mail.prcdrop.me
          </span>{' '}
          when it drops.
        </p>
      </div>

      {/* Single Primary Action */}
      <UrlTrackerBar onTrackCreated={() => refresh()} />

      {/* Quiet link to existing tracked items */}
      {summary.active > 0 && (
        <div className="mt-5 flex justify-center">
          <Link
            to="/tracks"
            className="inline-flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors group"
          >
            <span>View your tracked items</span>
            <span className="text-[#94A3B8] dark:text-[#52525B]" aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-[#0F172A] dark:text-[#F4F4F5]">
              {summary.active} active
              {summary.dropped > 0 ? ` · ${summary.dropped} drop${summary.dropped === 1 ? '' : 's'}` : ''}
            </span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {/* Compact 3-step strip */}
      <section
        aria-label="How PrcDrop works"
        className="mt-14 sm:mt-16 pt-8 border-t border-[#E5E7EB] dark:border-[#27272A]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5]">
              <Link2 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A1A1AA]" strokeWidth={1.85} />
              <span>01. Paste link</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
              We strip tracking query parameters and validate the retailer domain automatically.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5]">
              <RefreshCw className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A1A1AA]" strokeWidth={1.85} />
              <span>02. Automated checks</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
              Background workers track price history quietly and retry smoothly if pages throttle.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5]">
              <Bell className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A1A1AA]" strokeWidth={1.85} />
              <span>03. Instant email alert</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
              Get notified on any drop or only at your target price, with one-click unsubscribe.
            </p>
          </div>
        </div>
      </section>

      {/* Supported stores row */}
      <section aria-label="Supported stores" className="mt-10 pt-6 border-t border-[#E5E7EB]/70 dark:border-[#27272A]/70 space-y-3">
        <p className="text-center text-xs text-[#64748B] dark:text-[#A1A1AA]">
          Supported stores ({SUPPORTED_RETAILERS.length})
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          {SUPPORTED_RETAILERS.map((r) => (
            <span
              key={r.domain}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#10B981]/30 bg-[#10B981]/8 text-[#059669] dark:text-[#34D399] font-mono text-[11px] font-medium"
            >
              <Check className="w-3 h-3 shrink-0" strokeWidth={2.3} />
              <span>{r.domain}</span>
            </span>
          ))}
          {UPCOMING_RETAILERS.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => openStoreRequestModal({ domain })}
              title={`Request support for ${domain}`}
              className="px-2.5 py-1 rounded-md border border-dashed border-[#E5E7EB] dark:border-[#27272A] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] font-mono text-[11px] transition-colors cursor-pointer"
            >
              + {domain}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
});
