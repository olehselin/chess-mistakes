import {
  RECENT_SAMPLE_SIZE,
  type ColorFilter,
  type GamePhase,
  type PhaseFilter,
  type PlayerColor,
  type Review,
  type StatsPeriod,
  type Tag,
} from '../types';
import { getFocusTip, type TagResolver } from './tags';
import { topKey } from './utils';

export const sortByRecency = (reviews: readonly Review[]): Review[] =>
  [...reviews].sort((a, b) => b.game.endTime - a.game.endTime);

const emptyPhases = (): Record<GamePhase, number> => ({ opening: 0, middlegame: 0, endgame: 0 });
const emptyColors = (): Record<PlayerColor, number> => ({ white: 0, black: 0 });

// ---- Focus for today ----

export interface FocusEntry {
  tag: Tag;
  count: number;
  gamesWithTag: number;
}

export interface FocusResult extends FocusEntry {
  tip: string;
  share: number;
  sampleSize: number;
  totalMistakes: number;
  runnerUp: FocusEntry | null;
}

export function computeFocus(reviews: readonly Review[], resolve: TagResolver): FocusResult | null {
  const sample = sortByRecency(reviews).slice(0, RECENT_SAMPLE_SIZE);
  if (sample.length === 0) return null;

  const acc = new Map<string, { count: number; games: Set<string>; lastSeen: number }>();
  let total = 0;
  for (const r of sample) {
    for (const m of r.mistakes) {
      total += 1;
      const entry = acc.get(m.tagId) ?? { count: 0, games: new Set<string>(), lastSeen: 0 };
      entry.count += 1;
      entry.games.add(r.gameId);
      entry.lastSeen = Math.max(entry.lastSeen, r.game.endTime);
      acc.set(m.tagId, entry);
    }
  }

  const ranked = [...acc.entries()].sort(
    ([, a], [, b]) => b.count - a.count || b.games.size - a.games.size || b.lastSeen - a.lastSeen,
  );
  const toEntry = ([id, e]: (typeof ranked)[number]): FocusEntry => ({
    tag: resolve(id),
    count: e.count,
    gamesWithTag: e.games.size,
  });

  const first = ranked[0];
  if (!first) return null;
  const top = toEntry(first);
  const second = ranked[1];

  return {
    ...top,
    tip: getFocusTip(top.tag),
    share: total > 0 ? top.count / total : 0,
    sampleSize: sample.length,
    totalMistakes: total,
    runnerUp: second ? toEntry(second) : null,
  };
}

// ---- Summary table ----

export interface StatsFilters {
  period: StatsPeriod;
  color: ColorFilter;
  phase: PhaseFilter;
}

export interface TagRow {
  tag: Tag;
  count: number;
  share: number;
  byPhase: Record<GamePhase, number>;
  byColor: Record<PlayerColor, number>;
  topPhase: GamePhase | null;
  topColor: PlayerColor | null;
}

export interface StatsResult {
  gamesCount: number;
  mistakesCount: number;
  rows: TagRow[];
  worstPhase: { phase: GamePhase; count: number; share: number } | null;
  worstColor: { color: PlayerColor; mistakes: number; games: number; perGame: number } | null;
}

export function computeStats(
  reviews: readonly Review[],
  filters: StatsFilters,
  resolve: TagResolver,
): StatsResult {
  let sample = sortByRecency(reviews);
  if (filters.period === 'last20') sample = sample.slice(0, RECENT_SAMPLE_SIZE);
  if (filters.color !== 'any') sample = sample.filter((r) => r.game.color === filters.color);

  const mistakes = sample.flatMap((r) =>
    r.mistakes
      .filter((m) => filters.phase === 'any' || m.phase === filters.phase)
      .map((m) => ({ tagId: m.tagId, phase: m.phase, color: r.game.color })),
  );
  const total = mistakes.length;

  const byTag = new Map<string, { byPhase: Record<GamePhase, number>; byColor: Record<PlayerColor, number>; count: number }>();
  const phaseTotals = emptyPhases();
  const colorMistakes = emptyColors();

  for (const m of mistakes) {
    const entry = byTag.get(m.tagId) ?? { byPhase: emptyPhases(), byColor: emptyColors(), count: 0 };
    entry.count += 1;
    entry.byPhase[m.phase] += 1;
    entry.byColor[m.color] += 1;
    byTag.set(m.tagId, entry);
    phaseTotals[m.phase] += 1;
    colorMistakes[m.color] += 1;
  }

  const rows: TagRow[] = [...byTag.entries()]
    .map(([tagId, e]) => ({
      tag: resolve(tagId),
      count: e.count,
      share: total > 0 ? e.count / total : 0,
      byPhase: e.byPhase,
      byColor: e.byColor,
      topPhase: topKey(e.byPhase),
      topColor: topKey(e.byColor),
    }))
    .sort((a, b) => b.count - a.count || a.tag.label.localeCompare(b.tag.label, 'uk'));

  const worstPhaseKey = topKey(phaseTotals);
  const worstPhase = worstPhaseKey
    ? { phase: worstPhaseKey, count: phaseTotals[worstPhaseKey], share: phaseTotals[worstPhaseKey] / total }
    : null;

  let worstColor: StatsResult['worstColor'] = null;
  for (const color of ['white', 'black'] as const) {
    const games = sample.filter((r) => r.game.color === color).length;
    if (games === 0 || colorMistakes[color] === 0) continue;
    const perGame = colorMistakes[color] / games;
    if (!worstColor || perGame > worstColor.perGame) {
      worstColor = { color, mistakes: colorMistakes[color], games, perGame };
    }
  }

  return { gamesCount: sample.length, mistakesCount: total, rows, worstPhase, worstColor };
}
