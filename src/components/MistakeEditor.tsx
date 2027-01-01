import { Check, Plus, Trash2, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { PHASE_LABELS } from '../constants/labels';
import { MAX_NOTE_LENGTH, MAX_TAG_LENGTH } from '../lib/tags';
import { cx } from '../lib/utils';
import { GAME_PHASES, type GamePhase, type Tag } from '../types';
import { SegmentedControl, type SegmentOption } from './ui/SegmentedControl';

export interface DraftMistake {
  id: string;
  tagId: string | null;
  phase: GamePhase | null;
  note: string;
}

interface Props {
  index: number;
  draft: DraftMistake;
  tags: readonly Tag[];
  usedTagIds: ReadonlySet<string>;
  onChange: (patch: Partial<DraftMistake>) => void;
  onRemove?: () => void;
  onAddTag: (label: string) => Tag | null;
  onRemoveTag: (tagId: string) => void;
}

const PHASE_OPTIONS: SegmentOption<GamePhase>[] = GAME_PHASES.map((p) => ({ value: p, label: PHASE_LABELS[p] }));

export function MistakeEditor({ index, draft, tags, usedTagIds, onChange, onRemove, onAddTag, onRemoveTag }: Props) {
  const [adding, setAdding] = useState(false);
  const [newTag, setNewTag] = useState('');

  const submitTag = () => {
    const tag = onAddTag(newTag);
    if (tag) onChange({ tagId: tag.id });
    setNewTag('');
    setAdding(false);
  };

  const onTagKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitTag();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setAdding(false);
      setNewTag('');
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-950/50">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Помилка {index + 1}</span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-500 transition-colors duration-200 hover:bg-rose-500/10 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:hover:text-rose-400"
          >
            <Trash2 className="size-3.5" /> Прибрати
          </button>
        )}
      </div>

      {/* Root cause */}
      <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Причина</p>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => {
          const active = draft.tagId === tag.id;
          const removable = tag.custom && !usedTagIds.has(tag.id);
          return (
            <span key={tag.id} className="group relative inline-flex max-w-full">
              <button
                type="button"
                onClick={() => onChange({ tagId: tag.id })}
                aria-pressed={active}
                className={cx(
                  'inline-flex max-w-full items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-left text-sm break-words transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-emerald-500',
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 font-medium text-emerald-800 dark:border-emerald-500/70 dark:font-normal dark:text-emerald-200'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-100',
                  tag.custom && !active && 'border-dashed',
                  removable && 'pr-7',
                )}
              >
                {active && <Check className="size-3.5 shrink-0" />}
                <span className="min-w-0 break-words">{tag.label}</span>
              </button>
              {removable && (
                <button
                  type="button"
                  onClick={() => onRemoveTag(tag.id)}
                  title="Видалити тег"
                  className="absolute right-1.5 top-1/2 grid size-4 -translate-y-1/2 place-items-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-800 dark:text-zinc-500 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          );
        })}

        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1 rounded-2xl border border-dashed border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition-colors duration-200 hover:border-zinc-400 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:border-zinc-700 dark:text-zinc-500 dark:hover:border-zinc-500 dark:hover:text-zinc-200"
          >
            <Plus className="size-3.5" /> Свій тег
          </button>
        )}
      </div>

      {adding && (
        <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-emerald-500/60 bg-white py-1 pl-3 pr-1.5 dark:border-emerald-500/50 dark:bg-zinc-900">
          <input
            autoFocus
            value={newTag}
            maxLength={MAX_TAG_LENGTH}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={onTagKey}
            placeholder="Опиши власну причину помилки…"
            className="min-w-0 flex-1 bg-transparent py-1 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-600"
          />
          <span className="shrink-0 text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            {newTag.length}/{MAX_TAG_LENGTH}
          </span>
          <button
            type="button"
            onClick={submitTag}
            disabled={newTag.trim() === ''}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-500/15 disabled:opacity-40 dark:text-emerald-400"
            title="Додати (Enter)"
          >
            <Check className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setNewTag('');
            }}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            title="Скасувати (Esc)"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Phase */}
      <p className="mb-2 mt-4 text-sm text-zinc-600 dark:text-zinc-400">Фаза гри</p>
      <SegmentedControl
        options={PHASE_OPTIONS}
        value={draft.phase}
        onChange={(phase) => onChange({ phase })}
        ariaLabel={`Фаза гри для помилки ${index + 1}`}
        fullWidth
      />

      {/* Note / detailed description */}
      <label className="mt-4 block">
        <span className="mb-2 flex items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <span>
            Опис / нотатка <span className="text-zinc-400 dark:text-zinc-600">(необов’язково)</span>
          </span>
          {draft.note.length > 0 && (
            <span className="text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
              {draft.note.length}/{MAX_NOTE_LENGTH}
            </span>
          )}
        </span>
        <textarea
          rows={3}
          value={draft.note}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder="Детальніше опиши позицію, хід або думки під час партії (напр.: 23…Nf4 — поспішив з розміном і пропустив зв’язку по діагоналі)…"
          className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 transition-colors duration-200 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600 dark:focus:border-emerald-500/60"
        />
      </label>
    </div>
  );
}
