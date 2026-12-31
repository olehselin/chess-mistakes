import { ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { COLOR_LABELS } from '../constants/labels';
import { cx, formatDateTime, uid } from '../lib/utils';
import { MAX_MISTAKES_PER_GAME, type Game, type Mistake, type Review, type Tag } from '../types';
import { MistakeEditor, type DraftMistake } from './MistakeEditor';
import { ColorDot, ResultBadge, TimeClassLabel } from './ui/Badges';

interface Props {
  game: Game;
  review: Review | undefined;
  tags: readonly Tag[];
  /** Tag ids referenced by any saved review. */
  savedTagIds: ReadonlySet<string>;
  onSave: (mistakes: Mistake[]) => void;
  onDelete: () => void;
  onClose: () => void;
  onAddTag: (label: string) => Tag | null;
  onRemoveTag: (tagId: string) => void;
}

const emptyDraft = (): DraftMistake => ({ id: uid(), tagId: null, phase: null, note: '' });

export function ReviewModal({ game, review, tags, savedTagIds, onSave, onDelete, onClose, onAddTag, onRemoveTag }: Props) {
  const [drafts, setDrafts] = useState<DraftMistake[]>(() =>
    review ? review.mistakes.map((m) => ({ ...m })) : [emptyDraft()],
  );

  const usedTagIds = useMemo(() => {
    const set = new Set(savedTagIds);
    for (const d of drafts) if (d.tagId) set.add(d.tagId);
    return set;
  }, [savedTagIds, drafts]);

  const isComplete = (d: DraftMistake): d is DraftMistake & { tagId: string; phase: NonNullable<DraftMistake['phase']> } =>
    d.tagId !== null && d.phase !== null;
  const canSave = drafts.length >= 1 && drafts.every(isComplete);

  const save = () => {
    if (!canSave) return;
    onSave(
      drafts.filter(isComplete).map((d) => ({ id: d.id, tagId: d.tagId, phase: d.phase, note: d.note.trim() })),
    );
  };

  // Esc to close, Ctrl/Cmd+Enter to save, lock body scroll.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  });

  const update = (id: string, patch: Partial<DraftMistake>) =>
    setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const missingHint = (() => {
    const idx = drafts.findIndex((d) => !isComplete(d));
    const d = drafts[idx];
    if (!d) return null;
    const what = !d.tagId && !d.phase ? 'причину і фазу' : !d.tagId ? 'причину' : 'фазу гри';
    return `Помилка ${idx + 1}: обери ${what}`;
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 backdrop-blur-sm sm:items-center sm:p-4 dark:bg-black/70"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-title"
    >
      <div className="flex max-h-[94vh] w-full flex-col rounded-t-2xl border border-zinc-200 bg-white shadow-2xl transition-colors duration-200 sm:max-w-2xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 p-4 sm:p-5 dark:border-zinc-800">
          <div className="min-w-0">
            <h2 id="review-title" className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {review ? 'Редагувати розбір' : 'Швидкий розбір'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <ColorDot color={game.color} />
              <span>{COLOR_LABELS[game.color]} проти</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-200">{game.opponent}</span>
              <span className="tabular-nums text-zinc-500">({game.opponentRating})</span>
              <ResultBadge result={game.result} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <TimeClassLabel timeClass={game.timeClass} />
              <span>·</span>
              <span>{formatDateTime(game.endTime)}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-700 transition-colors duration-200 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">Chess.com</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-lg text-zinc-500 transition-colors duration-200 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              title="Закрити (Esc)"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {drafts.map((d, i) => (
            <MistakeEditor
              key={d.id}
              index={i}
              draft={d}
              tags={tags}
              usedTagIds={usedTagIds}
              onChange={(patch) => update(d.id, patch)}
              onRemove={drafts.length > 1 ? () => setDrafts((ds) => ds.filter((x) => x.id !== d.id)) : undefined}
              onAddTag={onAddTag}
              onRemoveTag={onRemoveTag}
            />
          ))}
          {drafts.length < MAX_MISTAKES_PER_GAME && (
            <button
              type="button"
              onClick={() => setDrafts((ds) => [...ds, emptyDraft()])}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 py-3 text-sm text-zinc-600 transition-colors duration-200 hover:border-zinc-400 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:border-zinc-800 dark:text-zinc-500 dark:hover:border-zinc-600 dark:hover:bg-transparent dark:hover:text-zinc-200"
            >
              <Plus className="size-4" /> Додати ще помилку ({drafts.length}/{MAX_MISTAKES_PER_GAME})
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-zinc-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-zinc-800">
          <div>
            {review && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-zinc-500 transition-colors duration-200 hover:bg-rose-500/10 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:hover:text-rose-400"
              >
                <Trash2 className="size-4" /> Видалити розбір
              </button>
            )}
          </div>
          <div className="flex items-center justify-end gap-3">
            {missingHint && <span className="text-xs text-amber-600 dark:text-amber-300/80">{missingHint}</span>}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm text-zinc-600 transition-colors duration-200 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              Скасувати
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!canSave}
              title="Ctrl + Enter"
              className={cx(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-emerald-500',
                canSave
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
                  : 'cursor-not-allowed bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500',
              )}
            >
              Зберегти
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
