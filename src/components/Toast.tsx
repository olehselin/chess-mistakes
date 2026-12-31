import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import type { ToastMessage } from '../hooks/useToast';
import { cx } from '../lib/utils';

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info } as const;
const TONES = {
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-rose-600 dark:text-rose-400',
  info: 'text-sky-600 dark:text-sky-400',
} as const;

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  if (!toast) return null;
  const Icon = ICONS[toast.tone];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <div
        key={toast.id}
        role="status"
        className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white/95 px-4 py-2.5 text-sm text-zinc-800 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200 dark:shadow-xl"
      >
        <Icon className={cx('size-4 shrink-0', TONES[toast.tone])} />
        <span>{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 text-zinc-400 transition-colors hover:text-zinc-800 dark:text-zinc-500 dark:hover:text-zinc-200"
          aria-label="Закрити"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
