import { Crosshair, Lightbulb, Sparkles } from 'lucide-react';
import type { FocusResult } from '../lib/stats';
import { formatPercent, pluralUk } from '../lib/utils';
import { RECENT_SAMPLE_SIZE } from '../types';

interface Props {
  focus: FocusResult | null;
  onLoadDemo: () => void;
  canLoadDemo: boolean;
}

export function FocusBanner({ focus, onLoadDemo, canLoadDemo }: Props) {
  if (!focus) {
    return (
      <section className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-zinc-800/70 p-2.5 text-zinc-400">
              <Crosshair className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Focus for today</p>
              <p className="mt-1 font-medium text-zinc-200">Тут з’явиться твоя головна установка на гру</p>
              <p className="mt-1 text-sm text-zinc-500">
                Розбери 3–5 останніх партій — по 30 секунд на кожну: тег причини + фаза гри. Банер покаже
                помилку, яка повторюється найчастіше.
              </p>
            </div>
          </div>
          {canLoadDemo && (
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-600 hover:bg-zinc-800"
          >
            <Sparkles className="size-4" /> Спробувати на прикладі
          </button>
          )}
        </div>
      </section>
    );
  }

  const sampleText =
    focus.sampleSize >= RECENT_SAMPLE_SIZE
      ? `останніх ${RECENT_SAMPLE_SIZE} розібраних партій`
      : `${focus.sampleSize} ${pluralUk(focus.sampleSize, ['розібраної партії', 'розібраних партій', 'розібраних партій'])}`;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-zinc-900/60 to-zinc-900/40 p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
            <Crosshair className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400/90">Focus for today</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">{focus.tag.label}</h2>
            <p className="mt-2 flex items-start gap-2 text-base text-zinc-200 sm:text-lg">
              <Lightbulb className="mt-1 size-4 shrink-0 text-amber-300" />
              <span>{focus.tip}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 gap-6 border-t border-zinc-800 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          <div>
            <p className="text-3xl font-semibold tabular-nums text-zinc-50">{formatPercent(focus.share)}</p>
            <p className="text-xs text-zinc-500">усіх помилок</p>
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums text-zinc-50">
              {focus.count}
              <span className="text-base font-normal text-zinc-500">×</span>
            </p>
            <p className="text-xs text-zinc-500">
              у {focus.gamesWithTag} з {sampleText}
            </p>
          </div>
        </div>
      </div>
      {focus.runnerUp && (
        <p className="relative mt-4 text-xs text-zinc-500">
          Далі за частотою: <span className="text-zinc-300">{focus.runnerUp.tag.label}</span> ({focus.runnerUp.count}×)
        </p>
      )}
    </section>
  );
}
