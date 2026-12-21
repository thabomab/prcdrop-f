import { useCallback, useState } from 'react';

export type ToastTone = 'default' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (
      message: string,
      options?: {
        tone?: ToastTone;
        durationMs?: number;
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      const id = `toast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const item: ToastItem = {
        id,
        message,
        tone: options?.tone ?? 'default',
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      };
      setToasts((prev) => [...prev.slice(-2), item]);

      const duration = options?.durationMs ?? (options?.onAction ? 5200 : 3600);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      return id;
    },
    []
  );

  return { toasts, push, dismiss };
}
