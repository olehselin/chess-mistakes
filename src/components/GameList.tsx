import { CircleCheck, Inbox, ListChecks, SkipForward } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TIME_CLASS_LABELS } from '../constants/labels';
import type { TagResolver } from '../lib/tags';
import { TIME_CLASSES, type Game, type ListFilter, type Review, type TimeFilter } from '../types';
import { GameCard } from './GameCard';
import { EmptyState } from './ui/EmptyState';
import { SegmentedControl, type SegmentOption } from './ui/SegmentedControl';

interface Props {
  games: Game[];
  reviews: Record<string, Review>;
  skipped: ReadonlySet<string>;
  resolveTag: TagResolver;
  onReview: (gameId: string) => void;
  onSkip: (gameId: string) => void;
  onUnskip: (gameId: string) => void;
}

const PAGE_SIZE = 25;

const TIME_OPTIONS: SegmentOption<TimeFilter>[] = [
  { value: 'any', label: 'Будь-який' },
  ...TIME_CLASSES.map((tc) => ({ value: tc, label: TIME_CLASS_LABELS[tc] })),
];

export function GameList({ games, reviews, skipped, resolveTag, onReview, onSkip, onUnskip }: Props) {
  const [filter, setFilter] = useState<ListFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('any');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const byTime = useMemo(
    () => (timeFilter === 'any' ? games : games.filter((g) => g.timeClass === timeFilter)),
    [games, timeFilter],
  );

  const buckets = useMemo(() => {
    const result: Record<ListFilter, Game[]> = { all: [], unreviewed: [], reviewed: [], skipped: [] };
    for (const g of byTime) {
      if (skipped.has(g.id) && !reviews[g.id]) {
        result.skipped.push(g);
        continue;
      }
      result.all.push(g);
      (reviews[g.id] ? result.reviewed : result.unreviewed).push(g);
    }
    return result;
  }, [byTime, reviews, skipped]);

  const tabs: SegmentOption<ListFilter>[] = [
    { value: 'all', label: 'Усі', count: buckets.all.length },
    { value: 'unreviewed', label: 'Не розібрані', count: buckets.unreviewed.length },
    { value: 'reviewed', label: 'Розібрані', count: buckets.reviewed.length },
    { value: 'skipped', label: 'Пропущені', count: buckets.skipped.length },
  ];

  const list = buckets[filter];
  const visible = list.slice(0, limit);

  const changeFilter = (f: ListFilter) => {
    setFilter(f);
    setLimit(PAGE_SIZE);
  };

  const renderEmpty = () => {
    if (games.length === 0) {
      return (
        <EmptyState
          icon={Inbox}
          title="Партій поки немає"
          description="Введи свій username на Chess.com і завантаж партії — або натисни «Завантажити приклад» у хедері."
        />
      );
    }
    switch (filter) {
      case 'unreviewed':
        return <EmptyState icon={CircleCheck} title="Боргів немає" description="Усі партії з цього списку розібрані або пропущені." />;
      case 'reviewed':
        return <EmptyState icon={ListChecks} title="Ще немає розборів" description="Відкрий будь-яку партію й познач 1–3 помилки — це займе пів хвилини." />;
      case 'skipped':
        return <EmptyState icon={SkipForward} title="Пропущених партій немає" description="Нецікаві партії можна прибрати кнопкою «Пропустити»." />;
      case 'all':
        return <EmptyState icon={Inbox} title="Немає партій із таким контролем часу" />;
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-900/40 dark:shadow-none">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Партії</h2>
        <span className="text-xs text-zinc-500">{games.length} всього</span>
      </div>

      <div className="no-scrollbar -mx-1 mt-3 overflow-x-auto px-1">
        <SegmentedControl options={tabs} value={filter} onChange={changeFilter} ariaLabel="Фільтр партій" size="sm" />
      </div>
      <div className="no-scrollbar -mx-1 mt-2 overflow-x-auto px-1">
        <SegmentedControl options={TIME_OPTIONS} value={timeFilter} onChange={setTimeFilter} ariaLabel="Контроль часу" size="sm" />
      </div>

      <div className="mt-4">
        {list.length === 0 ? (
          renderEmpty()
        ) : (
          <>
            <ul className="space-y-2">
              {visible.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  review={reviews[g.id]}
                  skipped={filter === 'skipped'}
                  resolveTag={resolveTag}
                  onReview={() => onReview(g.id)}
                  onSkip={() => onSkip(g.id)}
                  onUnskip={() => onUnskip(g.id)}
                />
              ))}
            </ul>
            {list.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE_SIZE)}
                className="mt-3 w-full rounded-lg border border-zinc-200 py-2 text-sm text-zinc-600 transition-colors duration-200 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200"
              >
                Показати ще ({list.length - limit})
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
