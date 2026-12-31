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
import { isOneOf, isRecord } from './utils';

const STORAGE_KEY = 'chessmistakes:data:v1';

export const createEmptyData = (): AppData => ({
  version: 1,
  username: '',
  games: {},
  reviews: {},
  skipped: [],
  customTags: [],
});

// ---- Type guards (used for localStorage and JSON import) ----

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

function isMistake(v: unknown): v is Mistake {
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

function isTag(v: unknown): v is Tag {
  return isRecord(v) && isStr(v.id) && isStr(v.label) && v.custom === true;
}

/** Validates & sanitizes unknown JSON into AppData. Returns null if it is not our format. */
export function parseAppData(raw: unknown): AppData | null {
  if (!isRecord(raw) || (!isRecord(raw.games) && !isRecord(raw.reviews))) return null;

  const games: Record<string, Game> = {};
  if (isRecord(raw.games)) {
    for (const g of Object.values(raw.games)) if (isGame(g)) games[g.id] = g;
  }

  const reviews: Record<string, Review> = {};
  if (isRecord(raw.reviews)) {
    for (const r of Object.values(raw.reviews)) if (isReview(r)) reviews[r.gameId] = r;
  }

  return {
    version: 1,
    username: isStr(raw.username) ? raw.username : '',
    games,
    reviews,
    skipped: Array.isArray(raw.skipped) ? [...new Set(raw.skipped.filter(isStr))] : [],
    customTags: Array.isArray(raw.customTags) ? raw.customTags.filter(isTag) : [],
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    return parseAppData(JSON.parse(raw)) ?? createEmptyData();
  } catch {
    return createEmptyData();
  }
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error('ChessMistakes: failed to persist data', err);
    return false;
  }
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
