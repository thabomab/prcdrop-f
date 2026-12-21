import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, Loader2, RotateCcw } from 'lucide-react';
import {
  AUTO_UNSUBSCRIBE_ON_LOAD,
  ApiClientError,
  createTrack,
  lookupUnsubscribeToken,
  untrackByToken,
} from '../services/api';
import { useApp } from '../context/AppContext';
import type { UnsubscribeLookupResponse } from '../types';

type PageState = 'loading' | 'confirm' | 'submitting' | 'success' | 'already_untracked' | 'invalid' | 'error';

export function UnsubscribePage() {
  const { token = '' } = useParams<{ token: string }>();
  const location = useLocation();
  const { activeEmail, notify } = useApp();

  const routeType: 'unsubscribe' | 'untrack' = location.pathname.startsWith('/untrack')
    ? 'untrack'
    : 'unsubscribe';

  const [state, setState] = useState<PageState>('loading');
  const [info, setInfo] = useState<UnsubscribeLookupResponse | null>(null);
  const [message, setMessage] = useState<string>('');
  const [retracking, setRetracking] = useState(false);

  useEffect(() => {
    document.title = 'Manage Alert — PrcDrop';
  }, []);

  const executeUnsubscribe = useCallback(async () => {
    setState('submitting');
    try {
      const res = await untrackByToken(token, routeType);
      setMessage(res.message);
      if (res.status === 'success') {
        setState('success');
      } else if (res.status === 'already_untracked') {
        setState('already_untracked');
      } else {
        setState('invalid');
      }
    } catch (err) {
      setMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Could not process unsubscribe request right now.'
      );
      setState('error');
    }
  }, [token, routeType]);

  useEffect(() => {
    let cancelled = false;
    setState('loading');

    lookupUnsubscribeToken(token)
      .then((res) => {
        if (cancelled) return;
        setInfo(res);
        if (res.status === 'invalid') {
          setMessage(res.message ?? 'This link is invalid or expired.');
          setState('invalid');
        } else if (res.status === 'already_untracked') {
          setMessage('Alerts for this product were already stopped.');
          setState('already_untracked');
        } else if (AUTO_UNSUBSCRIBE_ON_LOAD) {
          void executeUnsubscribe();
        } else {
          setState('confirm');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMessage('Could not verify this unsubscribe link.');
        setState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [token, executeUnsubscribe]);

  const handleRetrack = async () => {
    const url = info?.url || 'https://www.amazon.co.za/dp/B09XS7JWHH';
    const email = activeEmail || 'mabitselathabo07@gmail.com';
    setRetracking(true);
    try {
      await createTrack({ url, email });
      notify('Re-tracking started for this item.', { tone: 'success' });
      setState('confirm');
    } catch {
      notify('Could not re-track item.', { tone: 'error' });
    } finally {
      setRetracking(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        {state === 'loading' && (
          <div className="py-6 flex flex-col items-center gap-3 text-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#64748B] dark:text-[#A1A1AA]" />
            <p className="text-sm text-[#64748B] dark:text-[#A1A1AA]">Verifying alert link…</p>
          </div>
        )}

        {(state === 'confirm' || state === 'submitting') && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                Stop tracking this item?
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
                Confirm below to pause automated price alerts from{' '}
                <span className="font-mono text-[#0F172A] dark:text-[#F4F4F5]">
                  alerts@mail.prcdrop.me
                </span>
                .
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] p-4 space-y-1">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                {info?.title || 'Tracked product'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] dark:text-[#A1A1AA]">
                {info?.domain && <span className="font-mono">{info.domain}</span>}
                {info?.domain && info?.email_masked && <span aria-hidden="true">·</span>}
                {info?.email_masked && <span className="font-mono">{info.email_masked}</span>}
              </div>
              <p className="pt-1 text-[11px] font-mono text-[#94A3B8] dark:text-[#52525B] truncate">
                Token: {token}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <Link
                to="/tracks"
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] inline-flex items-center transition-colors"
              >
                Keep tracking
              </Link>
              <button
                type="button"
                disabled={state === 'submitting'}
                onClick={executeUnsubscribe}
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {state === 'submitting' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Unsubscribe</span>
              </button>
            </div>
          </div>
        )}

        {state === 'success' && (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" strokeWidth={1.9} />
              <div className="space-y-1">
                <h1 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                  Unsubscribed
                </h1>
                <p className="text-sm text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
                  {message || 'You will no longer receive price drop emails for this item.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#27272A]">
              <button
                type="button"
                onClick={handleRetrack}
                disabled={retracking}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>{retracking ? 'Restoring…' : 'Re-track'}</span>
              </button>
              <Link
                to="/tracks"
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center hover:opacity-90 transition-opacity"
              >
                Back to My Tracks
              </Link>
            </div>
          </div>
        )}

        {state === 'already_untracked' && (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#64748B] dark:text-[#A1A1AA] shrink-0 mt-0.5" strokeWidth={1.9} />
              <div className="space-y-1">
                <h1 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                  Already untracked
                </h1>
                <p className="text-sm text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
                  {info?.title ? `${info.title} is ` : 'This item is '}already paused. No further alerts will be sent.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#27272A]">
              <Link
                to="/"
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] inline-flex items-center transition-colors"
              >
                Track new URL
              </Link>
              <Link
                to="/tracks"
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center hover:opacity-90 transition-opacity"
              >
                Back to My Tracks
              </Link>
            </div>
          </div>
        )}

        {(state === 'invalid' || state === 'error') && (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  state === 'invalid' ? 'text-[#F59E0B]' : 'text-[#EF4444]'
                }`}
                strokeWidth={1.9}
              />
              <div className="space-y-1">
                <h1 className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                  {state === 'invalid' ? 'Invalid or expired link' : 'Something went wrong'}
                </h1>
                <p className="text-sm text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
                  {message || 'This unsubscribe token could not be verified.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#27272A]">
              {state === 'error' && (
                <button
                  type="button"
                  onClick={executeUnsubscribe}
                  className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] cursor-pointer"
                >
                  Retry
                </button>
              )}
              <Link
                to="/tracks"
                className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-xs font-medium inline-flex items-center hover:opacity-90 transition-opacity"
              >
                Go to My Tracks
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
