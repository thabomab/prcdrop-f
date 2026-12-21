import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Loader2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCurrencyMeta, isValidEmail, validateAndCleanUrl } from '../lib/format';
import { ApiClientError, createTrack } from '../services/api';
import type { NotifyRule, Track } from '../types';

export interface UrlTrackerBarHandle {
  focusUrl: () => void;
}

interface UrlTrackerBarProps {
  onTrackCreated?: (track: Track) => void;
}

export const UrlTrackerBar = forwardRef<UrlTrackerBarHandle, UrlTrackerBarProps>(
  function UrlTrackerBar({ onTrackCreated }, ref) {
    const {
      user,
      activeEmail,
      setLookupEmail,
      preferences,
      openStoreRequestModal,
      notify,
    } = useApp();

    const urlInputRef = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => ({
      focusUrl: () => {
        urlInputRef.current?.focus();
        urlInputRef.current?.select();
      },
    }));

    const [url, setUrl] = useState('');
    const [email, setEmail] = useState(activeEmail);
    const emailDirtyRef = useRef(false);
    const prevUserEmailRef = useRef<string | undefined>(undefined);

    const [optionsOpen, setOptionsOpen] = useState(false);
    const [targetPrice, setTargetPrice] = useState('');
    const [notifyRule, setNotifyRule] = useState<NotifyRule>(preferences.defaultNotifyRule);
    const [nickname, setNickname] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [createdTrack, setCreatedTrack] = useState<Track | null>(null);

    useEffect(() => {
      if (user?.email && user.email !== prevUserEmailRef.current) {
        prevUserEmailRef.current = user.email;
        emailDirtyRef.current = false;
        setEmail(user.email);
      } else if (!user?.email) {
        prevUserEmailRef.current = undefined;
        if (!emailDirtyRef.current && activeEmail) {
          setEmail(activeEmail);
        }
      }
    }, [user?.email, activeEmail]);

    useEffect(() => {
      setNotifyRule(preferences.defaultNotifyRule);
    }, [preferences.defaultNotifyRule]);

    const validation = useMemo(() => validateAndCleanUrl(url), [url]);
    const currencyMeta = getCurrencyMeta(preferences.currency);

    const handlePaste = async () => {
      setSubmitError(null);
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          setUrl(text.trim());
          setCreatedTrack(null);
        } else {
          notify('Clipboard is empty.', { tone: 'warning' });
        }
      } catch {
        urlInputRef.current?.focus();
        notify('Press Ctrl/Cmd + V to paste your product URL.', { tone: 'default' });
      }
    };

    const handleClear = () => {
      setUrl('');
      setSubmitError(null);
      setCreatedTrack(null);
      urlInputRef.current?.focus();
    };

    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
      setSubmitError(null);
      setCreatedTrack(null);

      if (!url.trim()) {
        setSubmitError('Paste a product URL to start tracking.');
        urlInputRef.current?.focus();
        return;
      }

      if (!validation.isValid) {
        setSubmitError(validation.error ?? 'Enter a valid https:// product URL.');
        urlInputRef.current?.focus();
        return;
      }

      if (!validation.isSupported) {
        setSubmitError(
          `${validation.domain ?? 'This store'} is not supported yet. Request support below to get notified when it launches.`
        );
        return;
      }

      const targetEmail = (user?.email ?? email).trim().toLowerCase();
      if (!isValidEmail(targetEmail)) {
        setSubmitError('Enter a valid email address for drop alerts.');
        return;
      }

      let parsedTarget: number | undefined;
      if (targetPrice.trim()) {
        const n = Number(targetPrice.replace(/[^0-9.]/g, ''));
        if (!Number.isFinite(n) || n <= 0) {
          setSubmitError('Target price must be a positive number.');
          return;
        }
        parsedTarget = n;
      }

      setSubmitting(true);
      try {
        const res = await createTrack({
          url: validation.cleanedUrl ?? url.trim(),
          email: targetEmail,
          target_price: parsedTarget,
          notify_rule: parsedTarget ? notifyRule : 'any_drop',
          nickname: nickname.trim() || undefined,
        });
        setLookupEmail(targetEmail);
        setCreatedTrack(res.track);
        setUrl('');
        setTargetPrice('');
        setNickname('');
        setOptionsOpen(false);
        onTrackCreated?.(res.track);
        notify('Product added to your watchlist.', { tone: 'success' });
      } catch (err) {
        setSubmitError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to add this product right now. Please try again.'
        );
      } finally {
        setSubmitting(false);
      }
    };

    const isSignedIn = Boolean(user?.email);

    const submitButton = (
      <button
        type="submit"
        disabled={submitting}
        className={`${
          isSignedIn ? 'h-12' : 'h-11'
        } px-5 rounded-xl bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-sm font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60`}
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Starting…</span>
          </>
        ) : (
          <>
            <span>Track Price</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.9} />
          </>
        )}
      </button>
    );

    return (
      <div className="w-full">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4)] space-y-3.5"
        >
          {/* Product URL field (paired directly with CTA when signed in) */}
          <div>
            <div className={isSignedIn ? 'flex flex-col sm:flex-row gap-2.5' : ''}>
              <div className="relative flex items-center flex-1 min-w-0">
                <label htmlFor="track-url-input" className="sr-only">
                  Product URL
                </label>
                <input
                  ref={urlInputRef}
                  id="track-url-input"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setSubmitError(null);
                    setCreatedTrack(null);
                  }}
                  placeholder="https://www.takealot.com/... or amazon.co.za/dp/..."
                  className="w-full h-12 pl-4 pr-28 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm font-mono text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B] focus:ring-2 focus:ring-[#0F172A]/10 dark:focus:ring-[#F4F4F5]/10 transition-colors"
                />

                <div className="absolute right-2 flex items-center gap-1">
                  {url && (
                    <button
                      type="button"
                      onClick={handleClear}
                      aria-label="Clear URL"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#27272A] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handlePaste}
                    aria-label="Paste URL from clipboard"
                    className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Paste</span>
                  </button>
                </div>
              </div>

              {isSignedIn && submitButton}
            </div>

            {/* Live validation & retailer detection feedback */}
            {url.trim() && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs animate-fade-in">
                {!validation.isValid ? (
                  <span className="inline-flex items-center gap-1.5 text-[#EF4444]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                    <span>{validation.error}</span>
                  </span>
                ) : validation.isSupported ? (
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#10B981]/10 text-[#059669] dark:text-[#34D399] font-medium whitespace-nowrap">
                      <Check className="w-3 h-3" strokeWidth={2.2} />
                      <span>Supported · {validation.retailer?.name}</span>
                    </span>
                    {validation.cleanedUrl && validation.removedParamsCount > 0 && (
                      <span className="text-[#64748B] dark:text-[#A1A1AA] truncate max-w-[340px] font-mono text-[11px]">
                        Cleaned: {validation.cleanedUrl.replace(/^https?:\/\/(www\.)?/, '')}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24] font-medium whitespace-nowrap">
                      <AlertTriangle className="w-3 h-3" strokeWidth={2} />
                      <span>Not supported yet · {validation.domain}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openStoreRequestModal({
                          url: validation.cleanedUrl ?? url.trim(),
                          domain: validation.domain ?? undefined,
                        })
                      }
                      className="text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap"
                    >
                      Request support for {validation.domain}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Email + Primary CTA row (only when signed out) */}
          {!isSignedIn && (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <label htmlFor="track-email-input" className="sr-only">
                  Alert email address
                </label>
                <input
                  id="track-email-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    emailDirtyRef.current = true;
                    setEmail(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="Alert email (e.g. you@example.com)"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B] focus:ring-2 focus:ring-[#0F172A]/10 dark:focus:ring-[#F4F4F5]/10 transition-colors"
                />
              </div>

              {submitButton}
            </div>
          )}

          {/* Collapsible Alert Options */}
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setOptionsOpen((o) => !o)}
              aria-expanded={optionsOpen}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span>Alert Options</span>
              <span className="text-[#94A3B8] dark:text-[#52525B] font-normal">
                (optional target price, label)
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  optionsOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.8}
              />
            </button>

            {optionsOpen && (
              <div className="mt-3 pt-3.5 border-t border-[#E5E7EB] dark:border-[#27272A] grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fade-in">
                <div>
                  <label
                    htmlFor="track-target-price"
                    className="block text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-1.5"
                  >
                    Target price ({currencyMeta.symbol})
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#64748B] dark:text-[#A1A1AA] tabular-nums">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      id="track-target-price"
                      type="number"
                      min="1"
                      step="1"
                      inputMode="decimal"
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(e.target.value)}
                      placeholder="4500"
                      className="w-full h-9 pl-7 pr-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm tabular-nums text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-1.5">
                    Notify me on
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] h-9">
                    <button
                      type="button"
                      onClick={() => setNotifyRule('any_drop')}
                      className={`rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        notifyRule === 'any_drop'
                          ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                          : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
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
                          : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                      }`}
                    >
                      At target
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="track-nickname"
                    className="block text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-1.5"
                  >
                    Custom label
                  </label>
                  <input
                    id="track-nickname"
                    type="text"
                    maxLength={48}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g. Office headphones"
                    className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#52525B]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Inline submit error */}
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-[#EF4444]/30 bg-[#FEF2F2] dark:bg-[#EF4444]/10 px-3 py-2 text-xs text-[#DC2626] dark:text-[#FCA5A5] flex items-start gap-2 animate-fade-in"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={1.9} />
              <span>{submitError}</span>
            </div>
          )}

          {/* Inline creation confirmation */}
          {createdTrack && (
            <div
              role="status"
              className="rounded-lg border border-[#10B981]/30 bg-[#ECFDF5] dark:bg-[#10B981]/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs animate-fade-in"
            >
              <div className="flex items-center gap-2 min-w-0 text-[#047857] dark:text-[#6EE7B7]">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                <span className="truncate">
                  Tracking <strong className="font-medium">{createdTrack.nickname || createdTrack.title}</strong> · alerts to{' '}
                  <span className="font-mono">{createdTrack.email}</span>
                </span>
              </div>
              <Link
                to="/tracks"
                className="inline-flex items-center gap-1 font-medium text-[#047857] dark:text-[#6EE7B7] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Open My Tracks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </form>
      </div>
    );
  }
);
