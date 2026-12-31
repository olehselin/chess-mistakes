import type { AppData, Game, Review } from '../types';

/** Union of cached games and review snapshots for the active player, newest first. */
export function collectGames(data: AppData, player: string): Game[] {
  const map = new Map<string, Game>();
  for (const g of Object.values(data.games)) map.set(g.id, g);
  for (const r of Object.values(data.reviews)) if (!map.has(r.gameId)) map.set(r.gameId, r.game);
  return [...map.values()]
    .filter((g) => !player || g.player === player)
    .sort((a, b) => b.endTime - a.endTime);
}

export function collectReviews(data: AppData, player: string): Review[] {
  return Object.values(data.reviews).filter((r) => !player || r.game.player === player);
}
