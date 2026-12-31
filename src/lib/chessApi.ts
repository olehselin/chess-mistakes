import { RECENT_SAMPLE_SIZE, TIME_CLASSES, type Game, type GameResult } from '../types';
import { isOneOf, isRecord } from './utils';

const API_BASE = 'https://api.chess.com/pub/player';

export type ChessApiErrorKind = 'not_found' | 'network' | 'rate_limit' | 'unknown';

export class ChessApiError extends Error {
  constructor(
    public readonly kind: ChessApiErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ChessApiError';
  }
}

const USERNAME_RE = /^[A-Za-z0-9_-]{2,30}$/;
export const isValidUsername = (u: string): boolean => USERNAME_RE.test(u.trim());

const DRAW_CODES = new Set([
  'agreed',
  'repetition',
  'stalemate',
  'insufficient',
  '50move',
  'timevsinsufficient',
]);

const toResult = (code: string): GameResult =>
  code === 'win' ? 'win' : DRAW_CODES.has(code) ? 'draw' : 'loss';

interface ApiPlayer {
  username: string;
  rating: number;
  result: string;
}

interface ApiGame {
  url: string;
  end_time: number;
  time_class: string;
  white: ApiPlayer;
  black: ApiPlayer;
}

const isApiPlayer = (v: unknown): v is ApiPlayer =>
  isRecord(v) &&
  typeof v.username === 'string' &&
  typeof v.rating === 'number' &&
  typeof v.result === 'string';

const isApiGame = (v: unknown): v is ApiGame =>
  isRecord(v) &&
  typeof v.url === 'string' &&
  typeof v.end_time === 'number' &&
  typeof v.time_class === 'string' &&
  isApiPlayer(v.white) &&
  isApiPlayer(v.black);

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ChessApiError('network', 'Network request failed');
  }
  if (res.status === 404) throw new ChessApiError('not_found', 'Player not found', 404);
  if (res.status === 429) throw new ChessApiError('rate_limit', 'Too many requests', 429);
  if (!res.ok) throw new ChessApiError('unknown', `HTTP ${res.status}`, res.status);
  try {
    return (await res.json()) as unknown;
  } catch {
    throw new ChessApiError('unknown', 'Invalid JSON', res.status);
  }
}

/** Normalizes a raw Chess.com game from the perspective of `username`. */
export function normalizeGame(raw: ApiGame, username: string): Game | null {
  if (!isOneOf(raw.time_class, TIME_CLASSES)) return null; // skip daily etc.
  const me = username.toLowerCase();
  const isWhite = raw.white.username.toLowerCase() === me;
  const isBlack = raw.black.username.toLowerCase() === me;
  if (!isWhite && !isBlack) return null;

  const self = isWhite ? raw.white : raw.black;
  const opp = isWhite ? raw.black : raw.white;
  return {
    id: raw.url,
    url: raw.url,
    player: me,
    color: isWhite ? 'white' : 'black',
    result: toResult(self.result),
    opponent: opp.username,
    opponentRating: opp.rating,
    playerRating: self.rating,
    timeClass: raw.time_class,
    endTime: raw.end_time * 1000,
  };
}

async function fetchMonth(url: string, username: string, signal?: AbortSignal): Promise<Game[]> {
  const json = await getJson(url, signal);
  if (!isRecord(json) || !Array.isArray(json.games)) {
    throw new ChessApiError('unknown', 'Unexpected archive format');
  }
  return json.games
    .filter(isApiGame)
    .map((g) => normalizeGame(g, username))
    .filter((g): g is Game => g !== null);
}

/**
 * Loads the latest monthly archive (plus the previous one if the latest has
 * fewer than 20 games). Returns games sorted newest → oldest.
 */
export async function fetchRecentGames(username: string, signal?: AbortSignal): Promise<Game[]> {
  const user = username.trim().toLowerCase();
  const json = await getJson(`${API_BASE}/${encodeURIComponent(user)}/games/archives`, signal);
  if (!isRecord(json) || !Array.isArray(json.archives)) {
    throw new ChessApiError('unknown', 'Unexpected archives format');
  }
  const archives = json.archives.filter((a): a is string => typeof a === 'string').sort();
  const latest = archives[archives.length - 1];
  if (!latest) return [];

  let games = await fetchMonth(latest, user, signal);
  const previous = archives[archives.length - 2];
  if (games.length < RECENT_SAMPLE_SIZE && previous) {
    games = games.concat(await fetchMonth(previous, user, signal));
  }

  const unique = new Map(games.map((g) => [g.id, g]));
  return [...unique.values()].sort((a, b) => b.endTime - a.endTime);
}
