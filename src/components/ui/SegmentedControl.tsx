import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface Props<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cx(
        'rounded-lg border border-zinc-200 bg-zinc-100/90 p-0.5 transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-900/80',
        fullWidth ? 'flex w-full' : 'inline-flex',
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-emerald-500',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              fullWidth && 'flex-1',
              active
                ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200/80 dark:bg-zinc-700/80 dark:text-zinc-50 dark:shadow-sm dark:ring-0'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
            )}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && (
              <span
                className={cx(
                  'rounded px-1 text-[11px] tabular-nums',
                  active
                    ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300'
                    : 'text-zinc-500',
                )}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
