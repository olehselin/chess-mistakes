import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore';
import { MAX_MISTAKES_PER_GAME, type AppData, type Game, type Mistake, type Review } from '../types';
import { firebaseServices } from './firebase';
import { getGameKey } from './gameKey';
import { isGame, isMistake, type UserState } from './storage';
import { isRecord } from './utils';

/*
 * Firestore layout
 *   users/{uid}                 { chessUsername, customTags: string[], updatedAt }
 *   users/{uid}/games/{gameKey} { gameUrl, status, mistakes, color, result, timeClass,
 *                                 opponent, opponentRating, playerRating, player,
 *                                 endTime, reviewedAt, updatedAt }
 */

export interface CloudProfile {
  chessUsername: string;
  customTags: string[];
}

export type GameDocStatus = 'reviewed' | 'skipped';

export interface GameDoc {
  key: string;
  status: GameDocStatus;
  game: Game;
  mistakes: Mistake[];
  reviewedAt: number | null;
}

function requireDb(): Firestore {
  if (!firebaseServices) throw new Error('Firebase is not configured');
  return firebaseServices.db;
}

const userRef = (db: Firestore, uid: string) => doc(db, 'users', uid);
const gamesCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'games');
const gameRef = (db: Firestore, uid: string, gameUrl: string) =>
  doc(db, 'users', uid, 'games', getGameKey(gameUrl));

// ---- Converters ----

function toGameDocData(
  status: GameDocStatus,
  game: Game,
  mistakes: readonly Mistake[],
  reviewedAt: number | null,
): DocumentData {
  return {
    gameUrl: game.url,
    status,
    mistakes: mistakes.map(({ id, tagId, phase, note }) => ({ id, tagId, phase, note })),
    color: game.color,
    result: game.result,
    timeClass: game.timeClass,
    opponent: game.opponent,
    opponentRating: game.opponentRating,
    playerRating: game.playerRating,
    player: game.player,
    endTime: game.endTime,
    reviewedAt,
    updatedAt: serverTimestamp(),
  };
}

function parseGameDoc(key: string, raw: unknown): GameDoc | null {
  if (!isRecord(raw)) return null;
  const { status } = raw;
  if (status !== 'reviewed' && status !== 'skipped') return null;

  const game: unknown = {
    id: raw.gameUrl,
    url: raw.gameUrl,
    player: raw.player ?? '',
    color: raw.color,
    result: raw.result,
    opponent: raw.opponent,
    opponentRating: raw.opponentRating ?? 0,
    playerRating: raw.playerRating ?? 0,
    timeClass: raw.timeClass,
    endTime: raw.endTime,
  };
  if (!isGame(game)) return null;

  const mistakes = Array.isArray(raw.mistakes) ? raw.mistakes.filter(isMistake) : [];
  if (status === 'reviewed' && (mistakes.length < 1 || mistakes.length > MAX_MISTAKES_PER_GAME)) return null;

  return {
    key,
    status,
    game,
    mistakes,
    reviewedAt: typeof raw.reviewedAt === 'number' ? raw.reviewedAt : null,
  };
}

function parseProfile(raw: unknown): CloudProfile {
  if (!isRecord(raw)) return { chessUsername: '', customTags: [] };
  return {
    chessUsername: typeof raw.chessUsername === 'string' ? raw.chessUsername : '',
    customTags: Array.isArray(raw.customTags)
      ? raw.customTags.filter((t): t is string => typeof t === 'string')
      : [],
  };
}

/** GameDoc → Review (only for reviewed docs). */
export const gameDocToReview = (d: GameDoc): Review => ({
  gameId: d.game.id,
  game: d.game,
  mistakes: d.mistakes,
  reviewedAt: d.reviewedAt ?? d.game.endTime,
});

// ---- Real-time subscription ----

export interface CloudHandlers {
  onProfile: (profile: CloudProfile, pending: boolean) => void;
  onGames: (docs: GameDoc[], pending: boolean) => void;
  onError: (err: Error) => void;
}

export function subscribeUserData(uid: string, h: CloudHandlers): () => void {
  const db = requireDb();
  const unsubProfile = onSnapshot(
    userRef(db, uid),
    { includeMetadataChanges: true },
    (snap) => h.onProfile(parseProfile(snap.data()), snap.metadata.hasPendingWrites),
    h.onError,
  );
  const unsubGames = onSnapshot(
    gamesCol(db, uid),
    { includeMetadataChanges: true },
    (snap) =>
      h.onGames(
        snap.docs.map((d) => parseGameDoc(d.id, d.data())).filter((d): d is GameDoc => d !== null),
        snap.metadata.hasPendingWrites,
      ),
    h.onError,
  );
  return () => {
    unsubProfile();
    unsubGames();
  };
}

// ---- Single writes ----

export const cloudSetUsername = (uid: string, chessUsername: string) =>
  setDoc(userRef(requireDb(), uid), { chessUsername, updatedAt: serverTimestamp() }, { merge: true });

export const cloudAddTag = (uid: string, label: string) =>
  setDoc(userRef(requireDb(), uid), { customTags: arrayUnion(label), updatedAt: serverTimestamp() }, { merge: true });

export const cloudRemoveTag = (uid: string, label: string) =>
  setDoc(userRef(requireDb(), uid), { customTags: arrayRemove(label), updatedAt: serverTimestamp() }, { merge: true });

export const cloudSaveReview = (uid: string, review: Review) =>
  setDoc(
    gameRef(requireDb(), uid, review.game.url),
    toGameDocData('reviewed', review.game, review.mistakes, review.reviewedAt),
  );

export const cloudSkipGame = (uid: string, game: Game) =>
  setDoc(gameRef(requireDb(), uid, game.url), toGameDocData('skipped', game, [], null));

/** Unskip / delete review — both simply remove the game document. */
export const cloudDeleteGame = (uid: string, gameUrl: string) => deleteDoc(gameRef(requireDb(), uid, gameUrl));

// ---- Batch operations ----

type BatchOp = (batch: WriteBatch) => void;
const BATCH_LIMIT = 450; // Firestore hard limit is 500 writes per batch

async function commitInChunks(db: Firestore, ops: readonly BatchOp[]): Promise<void> {
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + BATCH_LIMIT)) op(batch);
    await batch.commit();
  }
}

/** Builds set-ops for reviews & skipped games, skipping keys in `exclude`. */
function buildGameOps(
  db: Firestore,
  uid: string,
  state: Pick<UserState, 'reviews' | 'skipped'>,
  games: Record<string, Game>,
  exclude: Set<string>,
): { ops: BatchOp[]; keys: Set<string> } {
  const ops: BatchOp[] = [];
  const keys = new Set<string>();
  for (const r of Object.values(state.reviews)) {
    const key = getGameKey(r.game.url);
    if (exclude.has(key) || keys.has(key)) continue;
    keys.add(key);
    ops.push((b) => b.set(doc(gamesCol(db, uid), key), toGameDocData('reviewed', r.game, r.mistakes, r.reviewedAt)));
  }
  for (const id of state.skipped) {
    const game = games[id];
    if (!game) continue; // no metadata → can't build a document
    const key = getGameKey(game.url);
    if (exclude.has(key) || keys.has(key)) continue;
    keys.add(key);
    ops.push((b) => b.set(doc(gamesCol(db, uid), key), toGameDocData('skipped', game, [], null)));
  }
  return { ops, keys };
}

/**
 * First-login migration: copies guest data to Firestore without overwriting
 * documents that already exist in the cloud. Reads from the server only, so it
 * never decides based on a stale/empty offline cache. Returns migrated item count.
 */
export async function cloudMigrateLocal(
  uid: string,
  local: UserState,
  gamesCache: Record<string, Game>,
): Promise<number> {
  const db = requireDb();
  const [profileSnap, gamesSnap] = await Promise.all([
    getDocFromServer(userRef(db, uid)),
    getDocsFromServer(gamesCol(db, uid)),
  ]);
  const existing = new Set(gamesSnap.docs.map((d) => d.id));
  const { ops, keys } = buildGameOps(db, uid, local, gamesCache, existing);

  const profile = parseProfile(profileSnap.data());
  const known = new Set(profile.customTags.map((t) => t.toLowerCase()));
  const newTags = local.customTags.map((t) => t.label).filter((l) => !known.has(l.toLowerCase()));
  const setUsername = !profile.chessUsername && local.username.trim() !== '';

  if (newTags.length > 0 || setUsername) {
    const patch: DocumentData = { updatedAt: serverTimestamp() };
    if (newTags.length > 0) patch.customTags = arrayUnion(...newTags);
    if (setUsername) patch.chessUsername = local.username.trim();
    ops.push((b) => b.set(userRef(db, uid), patch, { merge: true }));
  }

  await commitInChunks(db, ops);
  return keys.size + newTags.length;
}

async function deleteOps(db: Firestore, uid: string, keep: Set<string>): Promise<BatchOp[]> {
  const snap = await getDocs(gamesCol(db, uid));
  return snap.docs.filter((d) => !keep.has(d.id)).map((d) => (b: WriteBatch) => b.delete(d.ref));
}

/** JSON import while signed in: cloud data becomes exactly the imported data. */
export async function cloudReplaceAll(uid: string, data: AppData): Promise<void> {
  const db = requireDb();
  const { ops, keys } = buildGameOps(db, uid, data, data.games, new Set());
  const removals = await deleteOps(db, uid, keys);
  const profileOp: BatchOp = (b) =>
    b.set(userRef(db, uid), {
      chessUsername: data.username,
      customTags: data.customTags.map((t) => t.label),
      updatedAt: serverTimestamp(),
    });
  await commitInChunks(db, [...removals, ...ops, profileOp]);
}

/** Wipes all cloud data of the user. */
export async function cloudClearAll(uid: string): Promise<void> {
  const db = requireDb();
  const removals = await deleteOps(db, uid, new Set());
  const profileOp: BatchOp = (b) =>
    b.set(userRef(db, uid), { chessUsername: '', customTags: [], updatedAt: serverTimestamp() });
  await commitInChunks(db, [...removals, profileOp]);
}
