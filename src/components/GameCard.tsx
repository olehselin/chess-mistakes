import { ClipboardPen, ExternalLink, Pencil, SkipForward, Undo2 } from 'lucide-react';
import { PHASE_LABELS } from '../constants/labels';
import type { TagResolver } from '../lib/tags';
import { cx, formatDateTime } from '../lib/utils';
import type { Game, Review } from '../types';
import { ColorDot, ResultBadge, TimeClassLabel } from './ui/Badges';

interface Props {
  game: Game;
  review: Review | undefined;
  skipped: boolean;
  resolveTag: TagResolver;
  onReview: () => void;
  onSkip: () => void;
  onUnskip: () => void;
}

const iconBtn =
  'grid size-8 place-items-center rounded-lg text-zinc-500 transition-colors duration-200 hover:bg-zinc-200/70 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200';

export function GameCard({ game, review, skipped, resolveTag, onReview, onSkip, onUnskip }: Props) {
  return (
    <li
      className={cx(
        'group rounded-xl border p-3 transition-colors duration-200',
        skipped
          ? 'border-zinc-200/70 bg-zinc-100/60 opacity-75 dark:border-zinc-800/60 dark:bg-zinc-900/20 dark:opacity-70'
          : 'border-zinc-200/90 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900/50',
      )}
    >
      <div className="flex items-start gap-3">
        <ColorDot color={game.color} className="mt-1.5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">{game.opponent}</span>
            <span className="text-sm tabular-nums text-zinc-500">{game.opponentRating}</span>
            <ResultBadge result={game.result} />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
            <TimeClassLabel timeClass={game.timeClass} />
            <span>·</span>
            <span>{formatDateTime(game.endTime)}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <a href={game.url} target="_blank" rel="noopener noreferrer" className={iconBtn} title="Відкрити на Chess.com">
            <ExternalLink className="size-4" />
          </a>
          {skipped ? (
            <button type="button" onClick={onUnskip} className={iconBtn} title="Повернути">
              <Undo2 className="size-4" />
            </button>
          ) : (
            !review && (
              <button type="button" onClick={onSkip} className={iconBtn} title="Пропустити">
                <SkipForward className="size-4" />
              </button>
            )
          )}
          {!skipped && (
            <button
              type="button"
              onClick={onReview}
              className={cx(
                'ml-1 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-emerald-500',
                review
                  ? 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                  : 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300',
              )}
            >
              {review ? <Pencil className="size-3.5" /> : <ClipboardPen className="size-3.5" />}
              <span className="hidden sm:inline">{review ? 'Редагувати' : 'Розібрати'}</span>
            </button>
          )}
          {skipped && (
            <button
              type="button"
              onClick={onUnskip}
              className="ml-1 hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors duration-200 hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500 sm:inline-flex dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              Повернути
            </button>
          )}
        </div>
      </div>

      {review && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 pl-6">
          {review.mistakes.map((m) => (
            <span
              key={m.id}
              title={m.note || undefined}
              className="inline-block max-w-full rounded-md bg-zinc-200/75 px-2 py-0.5 text-[11px] break-words text-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300"
            >
              {resolveTag(m.tagId).label}
              <span className="whitespace-nowrap text-zinc-500"> · {PHASE_LABELS[m.phase]}</span>
            </span>
          ))}
        </div>
      )}
    </li>
  );
}
