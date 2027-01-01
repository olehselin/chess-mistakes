import { ChartColumn, FilterX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { COLOR_LABELS, PHASE_LABELS } from '../constants/labels';
import { computeStats, type TagRow } from '../lib/stats';
import type { TagResolver } from '../lib/tags';
import { cx, formatPercent, pluralUk } from '../lib/utils';
import {
  GAME_PHASES,
  RECENT_SAMPLE_SIZE,
  type ColorFilter,
  type PhaseFilter,
  type Review,
  type StatsPeriod,
} from '../types';
import { EmptyState } from './ui/EmptyState';
import { SegmentedControl, type SegmentOption } from './ui/SegmentedControl';

interface Props {
  reviews: Review[];
  resolveTag: TagResolver;
}

const PERIOD_OPTIONS: SegmentOption<StatsPeriod>[] = [
  { value: 'last20', label: `Останні ${RECENT_SAMPLE_SIZE} партій` },
  { value: 'all', label: 'За весь час' },
];
const COLOR_OPTIONS: SegmentOption<ColorFilter>[] = [
  { value: 'any', label: 'Усі' },
  { value: 'white', label: 'Білі' },
  { value: 'black', label: 'Чорні' },
];
const PHASE_OPTIONS: SegmentOption<PhaseFilter>[] = [
  { value: 'any', label: 'Усі' },
  ...GAME_PHASES.map((p) => ({ value: p, label: PHASE_LABELS[p] })),
];

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-950/40">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 truncate text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{value}</p>
      {sub && <p className="mt-0.5 truncate text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

function Breakdown({ row }: { row: TagRow }) {
  const parts: string[] = [];
  if (row.topPhase) parts.push(`${PHASE_LABELS[row.topPhase]} ${formatPercent(row.byPhase[row.topPhase] / row.count)}`);
  if (row.topColor) parts.push(`${COLOR_LABELS[row.topColor]} ${formatPercent(row.byColor[row.topColor] / row.count)}`);
  return <span>{parts.join(' · ')}</span>;
}

export function StatsPanel({ reviews, resolveTag }: Props) {
  const [period, setPeriod] = useState<StatsPeriod>('last20');
  const [color, setColor] = useState<ColorFilter>('any');
  const [phase, setPhase] = useState<PhaseFilter>('any');

  const stats = useMemo(
    () => computeStats(reviews, { period, color, phase }, resolveTag),
    [reviews, period, color, phase, resolveTag],
  );
  const filtersActive = color !== 'any' || phase !== 'any';
  const maxCount = stats.rows[0]?.count ?? 0;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors duration-200 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/40 dark:shadow-none">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Статистика помилок</h2>
        <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} ariaLabel="Період" size="sm" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">Колір</span>
          <SegmentedControl options={COLOR_OPTIONS} value={color} onChange={setColor} ariaLabel="Колір" size="sm" />
        </div>
        <div className="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto">
          <span className="text-xs text-zinc-500">Фаза</span>
          <SegmentedControl options={PHASE_OPTIONS} value={phase} onChange={setPhase} ariaLabel="Фаза гри" size="sm" />
        </div>
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setColor('any');
              setPhase('any');
            }}
            className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            <FilterX className="size-3.5" /> Скинути
          </button>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={ChartColumn}
            title="Ще немає даних"
            description="Розбери кілька партій або натисни «Завантажити приклад», щоб побачити таблицю."
          />
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
            <Kpi
              label="Розібрано партій"
              value={String(stats.gamesCount)}
              sub={period === 'last20' ? `із останніх ${RECENT_SAMPLE_SIZE}` : 'за весь час'}
            />
            <Kpi
              label="Помилок зафіксовано"
              value={String(stats.mistakesCount)}
              sub={stats.gamesCount > 0 ? `${(stats.mistakesCount / stats.gamesCount).toFixed(1)} на партію` : undefined}
            />
            <Kpi
              label="Найпроблемніша фаза"
              value={stats.worstPhase ? PHASE_LABELS[stats.worstPhase.phase] : '—'}
              sub={stats.worstPhase ? `${stats.worstPhase.count} · ${formatPercent(stats.worstPhase.share)} помилок` : undefined}
            />
            <Kpi
              label="Найпроблемніший колір"
              value={stats.worstColor ? COLOR_LABELS[stats.worstColor.color] : '—'}
              sub={stats.worstColor ? `${stats.worstColor.perGame.toFixed(1)} пом. на партію` : undefined}
            />
          </div>

          {stats.rows.length === 0 ? (
            <div className="mt-5">
              <EmptyState icon={FilterX} title="Немає помилок для вибраних фільтрів" />
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-sm">
                <thead className="bg-zinc-100/80 text-left text-xs text-zinc-600 dark:bg-zinc-950/60 dark:text-zinc-500">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Тег помилки</th>
                    <th className="px-3 py-2.5 text-right font-medium">Разів</th>
                    <th className="w-[38%] px-3 py-2.5 font-medium">Частка</th>
                    <th className="hidden px-3 py-2.5 font-medium md:table-cell">Де найчастіше</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                  {stats.rows.map((row, i) => (
                    <tr key={row.tag.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                      <td className="px-3 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cx(
                              'font-medium break-words',
                              i === 0
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-zinc-800 dark:text-zinc-200',
                            )}
                          >
                            {row.tag.label}
                          </span>
                          {row.tag.custom && (
                            <span className="rounded bg-zinc-200/80 px-1 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-500">
                              свій
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500 md:hidden">
                          <Breakdown row={row} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right align-top font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {row.count}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                            <div
                              className={cx(
                                'h-full rounded-full',
                                i === 0 ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-emerald-500/60 dark:bg-emerald-500/50',
                              )}
                              style={{ width: `${maxCount ? (row.count / maxCount) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                            {formatPercent(row.share)}
                          </span>
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 align-top text-xs text-zinc-600 md:table-cell dark:text-zinc-400">
                        <Breakdown row={row} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-600">
            {stats.gamesCount} {pluralUk(stats.gamesCount, ['партія', 'партії', 'партій'])} у вибірці · ширина смуги — відносно
            найчастішої помилки, % — частка від усіх помилок.
          </p>
        </>
      )}
    </div>
  );
}
