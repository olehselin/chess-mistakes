import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { DEFAULT_TAGS } from '../constants/labels';
import { loadData, saveData } from '../lib/storage';
import { buildTagMap, resolveTagFrom, type TagResolver } from '../lib/tags';
import type { AppData, Game, Review, Tag } from '../types';

export type AppAction =
  | { type: 'syncGames'; username: string; games: Game[] }
  | { type: 'saveReview'; review: Review }
  | { type: 'deleteReview'; gameId: string }
  | { type: 'skip'; gameId: string }
  | { type: 'unskip'; gameId: string }
  | { type: 'addTag'; tag: Tag }
  | { type: 'removeTag'; tagId: string }
  | { type: 'replace'; data: AppData };

function reducer(state: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'syncGames': {
      const games = { ...state.games };
      for (const g of action.games) games[g.id] = g;
      return { ...state, username: action.username, games };
    }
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
      return state.skipped.includes(action.gameId)
        ? state
        : { ...state, skipped: [...state.skipped, action.gameId] };
    case 'unskip':
      return { ...state, skipped: state.skipped.filter((id) => id !== action.gameId) };
    case 'addTag':
      return state.customTags.some((t) => t.id === action.tag.id)
        ? state
        : { ...state, customTags: [...state.customTags, action.tag] };
    case 'removeTag':
      return { ...state, customTags: state.customTags.filter((t) => t.id !== action.tagId) };
    case 'replace':
      return action.data;
  }
}

export interface UseAppData {
  data: AppData;
  dispatch: React.Dispatch<AppAction>;
  allTags: Tag[];
  resolveTag: TagResolver;
}

export function useAppData(): UseAppData {
  const [data, dispatch] = useReducer(reducer, undefined, loadData);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const tagMap = useMemo(() => buildTagMap(data.customTags), [data.customTags]);
  const allTags = useMemo(() => [...DEFAULT_TAGS, ...data.customTags], [data.customTags]);
  const resolveTag = useCallback<TagResolver>((id) => resolveTagFrom(tagMap, id), [tagMap]);

  return { data, dispatch, allTags, resolveTag };
}
