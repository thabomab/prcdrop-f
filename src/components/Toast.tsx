import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-[70] flex flex-col gap-2 items-stretch sm:items-end pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : toast.tone === 'warning'
                ? AlertCircle
                : Info;

        const iconColor =
          toast.tone === 'success'
            ? 'text-[#10B981]'
            : toast.tone === 'error'
              ? 'text-[#EF4444]'
              : toast.tone === 'warning'
                ? 'text-[#F59E0B]'
                : 'text-[#64748B] dark:text-[#A1A1AA]';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto animate-slide-up flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#0F172A] dark:text-[#F4F4F5] shadow-lg text-sm sm:max-w-sm"
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} strokeWidth={1.85} />
            <span className="flex-1 text-[13px] leading-snug">{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="text-xs font-semibold text-[#10B981] hover:text-[#059669] px-1.5 py-0.5 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] p-0.5 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
