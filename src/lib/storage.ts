import {
  GAME_PHASES,
  GAME_RESULTS,
  MAX_MISTAKES_PER_GAME,
  PLAYER_COLORS,
  TIME_CLASSES,
  type AppData,
  type Game,
  type Mistake,
  type Review,
  type Tag,
} from '../types';
import { customTagFromLabel } from './tags';
import { isOneOf, isRecord } from './utils';

/** Guest (not signed-in) user data. */
const USER_KEY = 'chessmistakes:data:v1';
/** Cache of games fetched from Chess.com — device-local in both modes. */
const GAMES_KEY = 'chessmistakes:games:v1';

/** User-owned data (everything except the public games cache). */
export type UserState = Pick<AppData, 'username' | 'reviews' | 'skipped' | 'customTags'>;

export const createEmptyUserState = (): UserState => ({
  username: '',
  reviews: {},
  skipped: [],
  customTags: [],
});

export const createEmptyData = (): AppData => ({ version: 1, games: {}, ...createEmptyUserState() });

export const hasLocalUserData = (s: UserState): boolean =>
  Object.keys(s.reviews).length > 0 || s.skipped.length > 0 || s.customTags.length > 0;

// ---- Type guards (localStorage, JSON import, Firestore docs) ----

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function isGame(v: unknown): v is Game {
  return (
    isRecord(v) &&
    isStr(v.id) &&
    isStr(v.url) &&
    isStr(v.player) &&
    isOneOf(v.color, PLAYER_COLORS) &&
    isOneOf(v.result, GAME_RESULTS) &&
    isStr(v.opponent) &&
    isNum(v.opponentRating) &&
    isNum(v.playerRating) &&
    isOneOf(v.timeClass, TIME_CLASSES) &&
    isNum(v.endTime)
  );
}

export function isMistake(v: unknown): v is Mistake {
  return (
    isRecord(v) && isStr(v.id) && isStr(v.tagId) && isOneOf(v.phase, GAME_PHASES) && isStr(v.note)
  );
}

function isReview(v: unknown): v is Review {
  return (
    isRecord(v) &&
    isStr(v.gameId) &&
    isGame(v.game) &&
    isNum(v.reviewedAt) &&
    Array.isArray(v.mistakes) &&
    v.mistakes.length >= 1 &&
    v.mistakes.length <= MAX_MISTAKES_PER_GAME &&
    v.mistakes.every(isMistake)
  );
}

const isTag = (v: unknown): v is Tag => isRecord(v) && isStr(v.id) && isStr(v.label);

/**
 * Validates & sanitizes unknown JSON into AppData (null if not our format).
 * Also migrates legacy random custom-tag ids to label-derived ids.
 */
export function parseAppData(raw: unknown): AppData | null {
  if (!isRecord(raw) || (!isRecord(raw.games) && !isRecord(raw.reviews))) return null;

  const tagIdMap = new Map<string, string>();
  const customTags: Tag[] = [];
  if (Array.isArray(raw.customTags)) {
    for (const t of raw.customTags) {
      if (!isTag(t)) continue;
      const tag = customTagFromLabel(t.label);
      if (!tag.label) continue;
      tagIdMap.set(t.id, tag.id);
      if (!customTags.some((x) => x.id === tag.id)) customTags.push(tag);
    }
  }

  const games: Record<string, Game> = {};
  if (isRecord(raw.games)) {
    for (const g of Object.values(raw.games)) if (isGame(g)) games[g.id] = g;
  }

  const reviews: Record<string, Review> = {};
  if (isRecord(raw.reviews)) {
    for (const r of Object.values(raw.reviews)) {
      if (!isReview(r)) continue;
      reviews[r.gameId] = {
        ...r,
        mistakes: r.mistakes.map((m) => ({ ...m, tagId: tagIdMap.get(m.tagId) ?? m.tagId })),
      };
    }
  }

  return {
    version: 1,
    username: isStr(raw.username) ? raw.username : '',
    games,
    reviews,
    skipped: Array.isArray(raw.skipped) ? [...new Set(raw.skipped.filter(isStr))] : [],
    customTags,
  };
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`ChessMistakes: failed to persist ${key}`, err);
  }
}

export function loadLocalUserState(): UserState {
  const data = parseAppData(readJson(USER_KEY));
  if (!data) return createEmptyUserState();
  const { username, reviews, skipped, customTags } = data;
  return { username, reviews, skipped, customTags };
}

export function saveLocalUserState(state: UserState): void {
  writeJson(USER_KEY, { version: 1, games: {}, ...state });
}

export function loadGamesCache(): Record<string, Game> {
  const raw = readJson(GAMES_KEY);
  const games: Record<string, Game> = {};
  if (isRecord(raw)) {
    for (const g of Object.values(raw)) if (isGame(g)) games[g.id] = g;
    return games;
  }
  // Legacy: games used to live inside the user data blob.
  return parseAppData(readJson(USER_KEY))?.games ?? games;
}

export function saveGamesCache(games: Record<string, Game>): void {
  writeJson(GAMES_KEY, games);
}

export function downloadBackup(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chessmistakes-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
