import { Flame, Timer, Zap } from 'lucide-react';
import { COLOR_LABELS, RESULT_LABELS, TIME_CLASS_LABELS } from '../../constants/labels';
import { cx } from '../../lib/utils';
import type { GameResult, PlayerColor, TimeClass } from '../../types';

const RESULT_STYLES: Record<GameResult, string> = {
  win: 'bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400 dark:ring-emerald-500/20',
  loss: 'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400 dark:ring-rose-500/20',
  draw: 'bg-zinc-500/10 text-zinc-700 ring-zinc-500/20 dark:text-zinc-300 dark:ring-zinc-500/20',
};

export function ResultBadge({ result }: { result: GameResult }) {
  return (
    <span className={cx('rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', RESULT_STYLES[result])}>
      {RESULT_LABELS[result]}
    </span>
  );
}

export function ColorDot({ color, className }: { color: PlayerColor; className?: string }) {
  return (
    <span
      title={`Грав за ${COLOR_LABELS[color].toLowerCase()}`}
      aria-label={COLOR_LABELS[color]}
      className={cx(
        'inline-block size-3 shrink-0 rounded-full ring-1',
        color === 'white'
          ? 'bg-white ring-zinc-400 dark:bg-zinc-100 dark:ring-zinc-300'
          : 'bg-zinc-800 ring-zinc-700 dark:bg-zinc-900 dark:ring-zinc-500',
        className,
      )}
    />
  );
}

const TIME_ICONS = { rapid: Timer, blitz: Flame, bullet: Zap } as const;

export function TimeClassLabel({ timeClass }: { timeClass: TimeClass }) {
  const Icon = TIME_ICONS[timeClass];
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className="size-3.5" />
      {TIME_CLASS_LABELS[timeClass]}
    </span>
  );
}
