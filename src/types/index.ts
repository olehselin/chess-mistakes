// ---- Domain enums (values + derived types) ----

export const PLAYER_COLORS = ['white', 'black'] as const;
export type PlayerColor = (typeof PLAYER_COLORS)[number];

export const GAME_RESULTS = ['win', 'loss', 'draw'] as const;
export type GameResult = (typeof GAME_RESULTS)[number];

export const TIME_CLASSES = ['rapid', 'blitz', 'bullet'] as const;
export type TimeClass = (typeof TIME_CLASSES)[number];

export const GAME_PHASES = ['opening', 'middlegame', 'endgame'] as const;
export type GamePhase = (typeof GAME_PHASES)[number];

// ---- Entities ----

/** A game imported from Chess.com (normalized from the perspective of `player`). */
export interface Game {
  /** Unique id — the Chess.com game URL (prevents duplicates on re-sync). */
  id: string;
  url: string;
  /** Lowercased Chess.com username this game belongs to. */
  player: string;
  color: PlayerColor;
  result: GameResult;
  opponent: string;
  opponentRating: number;
  playerRating: number;
  timeClass: TimeClass;
  /** Game end timestamp, ms since epoch. */
  endTime: number;
}

export interface Tag {
  id: string;
  label: string;
  custom: boolean;
}

export interface Mistake {
  id: string;
  tagId: string;
  phase: GamePhase;
  /** Memory-only note; never used for grouping. */
  note: string;
}

export interface Review {
  gameId: string;
  /** Snapshot of the game so stats work even without the games cache. */
  game: Game;
  /** 1..3 mistakes. */
  mistakes: Mistake[];
  reviewedAt: number;
}

/** Everything persisted in localStorage (and in JSON export). */
export interface AppData {
  version: 1;
  username: string;
  games: Record<string, Game>;
  reviews: Record<string, Review>;
  skipped: string[];
  customTags: Tag[];
}

// ---- UI filters ----

export type ListFilter = 'all' | 'unreviewed' | 'reviewed' | 'skipped';
export type TimeFilter = 'any' | TimeClass;
export type StatsPeriod = 'last20' | 'all';
export type ColorFilter = 'any' | PlayerColor;
export type PhaseFilter = 'any' | GamePhase;

export const MAX_MISTAKES_PER_GAME = 3;
export const RECENT_SAMPLE_SIZE = 20;
