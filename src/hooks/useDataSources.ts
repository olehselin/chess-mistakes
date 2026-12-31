import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { gameDocToReview, subscribeUserData, type CloudProfile, type GameDoc } from '../lib/cloudRepo';
import {
  createEmptyUserState,
  loadGamesCache,
  loadLocalUserState,
  saveGamesCache,
  saveLocalUserState,
  type UserState,
} from '../lib/storage';
import { customTagsFromLabels } from '../lib/tags';
import type { Game, Review, Tag } from '../types';

/*
 * Low-level data sources. UI components never use these directly —
 * they go through `useUserData`, which picks local or cloud.
 */

// ---- Games cache (public Chess.com data, device-local in both modes) ----

export function useGamesCache() {
  const [games, setGames] = useState<Record<string, Game>>(loadGamesCache);

  useEffect(() => saveGamesCache(games), [games]);

  const mergeGames = useCallback((list: readonly Game[]) => {
    if (list.length === 0) return;
    setGames((prev) => {
      const next = { ...prev };
      for (const g of list) next[g.id] = g;
      return next;
    });
  }, []);
  const clearGames = useCallback(() => setGames({}), []);

  return { games, mergeGames, clearGames };
}

// ---- Guest store (localStorage) ----

export type LocalAction =
  | { type: 'setUsername'; username: string }
  | { type: 'saveReview'; review: Review }
  | { type: 'deleteReview'; gameId: string }
  | { type: 'skip'; gameId: string }
  | { type: 'unskip'; gameId: string }
  | { type: 'addTag'; tag: Tag }
  | { type: 'removeTag'; tagId: string }
  | { type: 'replace'; state: UserState }
  /** After migration to the cloud: drop migrated data, keep the username. */
  | { type: 'clearMigrated' };

function localReducer(state: UserState, action: LocalAction): UserState {
  switch (action.type) {
    case 'setUsername':
      return { ...state, username: action.username };
    case 'saveReview':
      return {
        ...state,
        reviews: { ...state.reviews, [action.review.gameId]: action.review },
        skipped: state.skipped.filter((id) => id !== action.review.gameId),
      };
    case 'deleteReview': {
      const reviews = { ...state.reviews };
      delete reviews[action.gameId];
      return { ...state, reviews };
    }
    case 'skip':
      return state.skipped.includes(action.gameId) ? state : { ...state, skipped: [...state.skipped, action.gameId] };
    case 'unskip':
      return { ...state, skipped: state.skipped.filter((id) => id !== action.gameId) };
    case 'addTag':
      return state.customTags.some((t) => t.id === action.tag.id)
        ? state
        : { ...state, customTags: [...state.customTags, action.tag] };
    case 'removeTag':
      return { ...state, customTags: state.customTags.filter((t) => t.id !== action.tagId) };
    case 'replace':
      return action.state;
    case 'clearMigrated':
      return { ...createEmptyUserState(), username: state.username };
  }
}

export function useLocalStore() {
  const [state, dispatch] = useReducer(localReducer, undefined, loadLocalUserState);
  useEffect(() => saveLocalUserState(state), [state]);
  return { state, dispatch };
}

// ---- Cloud store (Firestore, real-time) ----

export interface CloudView {
  loaded: boolean;
  pending: boolean;
  error: string | null;
  userState: UserState;
  /** Metadata of skipped games (so they show up on a fresh device too). */
  skippedGames: Game[];
}

export function useCloudStore(uid: string | null): CloudView {
  const [profile, setProfile] = useState<{ data: CloudProfile; pending: boolean } | null>(null);
  const [games, setGames] = useState<{ docs: GameDoc[]; pending: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(null);
    setGames(null);
    setError(null);
    if (!uid) return;
    return subscribeUserData(uid, {
      onProfile: (data, pending) => setProfile({ data, pending }),
      onGames: (docs, pending) => setGames({ docs, pending }),
      onError: (err) => {
        console.error('[ChessMistakes] Firestore subscription error', err);
        setError(err.message);
      },
    });
  }, [uid]);

  return useMemo<CloudView>(() => {
    const docs = games?.docs ?? [];
    const reviews: Record<string, Review> = {};
    const skipped: string[] = [];
    const skippedGames: Game[] = [];
    for (const d of docs) {
      if (d.status === 'reviewed') reviews[d.game.id] = gameDocToReview(d);
      else {
        skipped.push(d.game.id);
        skippedGames.push(d.game);
      }
    }
    return {
      loaded: profile !== null && games !== null,
      pending: Boolean(profile?.pending || games?.pending),
      error,
      userState: {
        username: profile?.data.chessUsername ?? '',
        reviews,
        skipped,
        customTags: customTagsFromLabels(profile?.data.customTags ?? []),
      },
      skippedGames,
    };
  }, [profile, games, error]);
}
