import { useCallback, useEffect, useRef, useState } from 'react';
import { ChessApiError, fetchRecentGames, isValidUsername, type ChessApiErrorKind } from '../lib/chessApi';
import type { Game } from '../types';

export type SyncState =
  | { status: 'idle' }
  | { status: 'loading'; username: string }
  | { status: 'success'; username: string; total: number; added: number }
  | { status: 'error'; username: string; kind: ChessApiErrorKind | 'invalid'; httpStatus?: number };

export function useGameSync(
  knownGames: Record<string, Game>,
  onGames: (username: string, games: Game[]) => void,
): { state: SyncState; sync: (username: string) => Promise<void> } {
  const [state, setState] = useState<SyncState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);
  const knownRef = useRef(knownGames);
  knownRef.current = knownGames;
  const onGamesRef = useRef(onGames);
  onGamesRef.current = onGames;

  useEffect(() => () => abortRef.current?.abort(), []);

  const sync = useCallback(async (rawUsername: string) => {
    const username = rawUsername.trim();
    if (!isValidUsername(username)) {
      setState({ status: 'error', username, kind: 'invalid' });
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: 'loading', username });

    try {
      const games = await fetchRecentGames(username, controller.signal);
      const added = games.filter((g) => !(g.id in knownRef.current)).length;
      onGamesRef.current(username, games);
      setState({ status: 'success', username, total: games.length, added });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (err instanceof ChessApiError) {
        setState({ status: 'error', username, kind: err.kind, httpStatus: err.status });
      } else {
        setState({ status: 'error', username, kind: 'unknown' });
      }
    }
  }, []);

  return { state, sync };
}
