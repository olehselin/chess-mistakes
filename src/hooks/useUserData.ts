import { FirebaseError } from 'firebase/app';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_TAGS } from '../constants/labels';
import {
  cloudAddTag,
  cloudClearAll,
  cloudDeleteGame,
  cloudMigrateLocal,
  cloudRemoveTag,
  cloudReplaceAll,
  cloudSaveReview,
  cloudSetUsername,
  cloudSkipGame,
} from '../lib/cloudRepo';
import { createEmptyUserState, hasLocalUserData, type UserState } from '../lib/storage';
import { buildTagMap, customTagFromLabel, normalizeTagLabel, resolveTagFrom, type TagResolver } from '../lib/tags';
import { pluralUk } from '../lib/utils';
import type { AppData, Game, Review, Tag } from '../types';
import type { AuthState } from './useAuth';
import { useCloudStore, useGamesCache, useLocalStore } from './useDataSources';
import type { ToastTone } from './useToast';

export type DataMode = 'local' | 'cloud';
export type SyncStatus = 'local' | 'connecting' | 'saving' | 'synced' | 'error';

/** Storage-agnostic operations used by the UI. */
export interface UserDataActions {
  applyFetchedGames: (username: string, games: Game[]) => void;
  saveReview: (review: Review) => void;
  deleteReview: (gameId: string) => void;
  skip: (game: Game) => void;
  unskip: (gameId: string) => void;
  addTag: (label: string) => Tag | null;
  removeTag: (tagId: string) => void;
  replaceAll: (data: AppData) => Promise<void>;
  clearAll: () => Promise<void>;
}

export interface UserDataApi {
  mode: DataMode;
  syncStatus: SyncStatus;
  data: AppData;
  /** Device-local Chess.com games cache (without cloud-only skipped games). */
  cachedGames: Record<string, Game>;
  allTags: Tag[];
  resolveTag: TagResolver;
  actions: UserDataActions;
}

type Notify = (text: string, tone: ToastTone) => void;

function cloudErrorMessage(err: unknown): string {
  if (err instanceof FirebaseError && err.code === 'permission-denied') {
    return 'Firestore відхилив запис — перевір Security Rules.';
  }
  return 'Не вдалося зберегти зміни у хмару.';
}

export function useUserData(auth: AuthState, notify: Notify): UserDataApi {
  const cache = useGamesCache();
  const local = useLocalStore();
  const uid = auth.status === 'signedIn' ? auth.user.uid : null;
  const cloud = useCloudStore(uid);
  const mode: DataMode = uid ? 'cloud' : 'local';

  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const [writeFailed, setWriteFailed] = useState(false);

  /** Fire-and-forget cloud write with error reporting. */
  const run = useCallback((p: Promise<unknown>) => {
    p.then(
      () => setWriteFailed(false),
      (err: unknown) => {
        console.error('[ChessMistakes] Firestore write failed', err);
        setWriteFailed(true);
        notifyRef.current(cloudErrorMessage(err), 'error');
      },
    );
  }, []);

  // ---- Auto-migration of guest data on sign-in ----
  const localRef = useRef(local.state);
  localRef.current = local.state;
  const cacheRef = useRef(cache.games);
  cacheRef.current = cache.games;
  const migratedFor = useRef<string | null>(null);
  const { dispatch: localDispatch } = local;

  useEffect(() => {
    if (!uid) {
      migratedFor.current = null;
      return;
    }
    if (migratedFor.current === uid) return;
    migratedFor.current = uid;
    const snapshot = localRef.current;
    if (!hasLocalUserData(snapshot)) return;

    cloudMigrateLocal(uid, snapshot, cacheRef.current)
      .then((count) => {
        localDispatch({ type: 'clearMigrated' });
        notifyRef.current(
          count > 0
            ? `Локальні дані перенесено в хмару: ${count} ${pluralUk(count, ['запис', 'записи', 'записів'])}`
            : 'Локальні дані вже є у хмарі',
          'success',
        );
      })
      .catch((err: unknown) => {
        console.error('[ChessMistakes] Migration failed', err);
        migratedFor.current = null;
        notifyRef.current('Не вдалося перенести локальні дані в хмару — спробуємо при наступному вході.', 'error');
      });
  }, [uid, localDispatch]);

  // Report subscription errors once.
  useEffect(() => {
    if (cloud.error) notifyRef.current('Немає доступу до хмари. Перевір налаштування Firestore.', 'error');
  }, [cloud.error]);

  // ---- Compose the data seen by the UI ----
  const userState: UserState =
    mode === 'cloud' ? cloud.userState : auth.status === 'loading' ? EMPTY_USER_STATE : local.state;

  const games = useMemo(() => {
    if (mode !== 'cloud' || cloud.skippedGames.length === 0) return cache.games;
    const extra = Object.fromEntries(cloud.skippedGames.map((g) => [g.id, g]));
    return { ...extra, ...cache.games };
  }, [mode, cloud.skippedGames, cache.games]);

  const data = useMemo<AppData>(() => ({ version: 1, games, ...userState }), [games, userState]);

  const tagMap = useMemo(() => buildTagMap(userState.customTags), [userState.customTags]);
  const allTags = useMemo(() => [...DEFAULT_TAGS, ...userState.customTags], [userState.customTags]);
  const resolveTag = useCallback<TagResolver>((id) => resolveTagFrom(tagMap, id), [tagMap]);

  let syncStatus: SyncStatus;
  if (auth.status === 'disabled' || auth.status === 'signedOut') syncStatus = 'local';
  else if (auth.status === 'loading') syncStatus = 'connecting';
  else if (cloud.error || writeFailed) syncStatus = 'error';
  else if (!cloud.loaded) syncStatus = 'connecting';
  else syncStatus = cloud.pending ? 'saving' : 'synced';

  // ---- Actions ----
  const { mergeGames, clearGames } = cache;
  const actions = useMemo<UserDataActions>(
    () => ({
      applyFetchedGames: (username, fetched) => {
        mergeGames(fetched);
        if (uid) {
          if (username !== userState.username) run(cloudSetUsername(uid, username));
        } else localDispatch({ type: 'setUsername', username });
      },
      saveReview: (review) =>
        uid ? run(cloudSaveReview(uid, review)) : localDispatch({ type: 'saveReview', review }),
      deleteReview: (gameId) =>
        uid ? run(cloudDeleteGame(uid, gameId)) : localDispatch({ type: 'deleteReview', gameId }),
      skip: (game) => (uid ? run(cloudSkipGame(uid, game)) : localDispatch({ type: 'skip', gameId: game.id })),
      unskip: (gameId) => (uid ? run(cloudDeleteGame(uid, gameId)) : localDispatch({ type: 'unskip', gameId })),
      addTag: (rawLabel) => {
        const label = normalizeTagLabel(rawLabel);
        if (!label) return null;
        const existing = allTags.find((t) => t.label.toLowerCase() === label.toLowerCase());
        if (existing) return existing;
        const tag = customTagFromLabel(label);
        if (uid) run(cloudAddTag(uid, tag.label));
        else localDispatch({ type: 'addTag', tag });
        return tag;
      },
      removeTag: (tagId) => {
        const tag = userState.customTags.find((t) => t.id === tagId);
        if (!tag) return;
        if (uid) run(cloudRemoveTag(uid, tag.label));
        else localDispatch({ type: 'removeTag', tagId });
      },
      replaceAll: async (next) => {
        mergeGames(Object.values(next.games));
        const { username, reviews, skipped, customTags } = next;
        if (uid) await cloudReplaceAll(uid, next);
        else localDispatch({ type: 'replace', state: { username, reviews, skipped, customTags } });
      },
      clearAll: async () => {
        clearGames();
        if (uid) await cloudClearAll(uid);
        else localDispatch({ type: 'replace', state: createEmptyUserState() });
      },
    }),
    [uid, userState, allTags, mergeGames, clearGames, localDispatch, run],
  );

  return { mode, syncStatus, data, cachedGames: cache.games, allTags, resolveTag, actions };
}

const EMPTY_USER_STATE: UserState = createEmptyUserState();
