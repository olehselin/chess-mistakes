import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastTone = 'success' | 'error' | 'info';
export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

export function useToast(durationMs = 3200) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const showToast = useCallback(
    (text: string, tone: ToastTone = 'info') => {
      window.clearTimeout(timer.current);
      setToast({ id: Date.now(), text, tone });
      timer.current = window.setTimeout(() => setToast(null), durationMs);
    },
    [durationMs],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { toast, showToast, dismiss: () => setToast(null) };
}
