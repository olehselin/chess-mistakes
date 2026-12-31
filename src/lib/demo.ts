import type { AppData, Game, GamePhase, GameResult, Mistake, Review, Tag, TimeClass } from '../types';
import { createEmptyData } from './storage';
import { customTagFromLabel } from './tags';

export const DEMO_USERNAME = 'demo_player';

/** Deterministic PRNG so the demo looks the same every time. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted<T>(rng: () => number, items: ReadonlyArray<readonly [T, number]>): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [item, w] of items) {
    roll -= w;
    if (roll <= 0) return item;
  }
  const last = items[items.length - 1];
  if (!last) throw new Error('weighted(): empty list');
  return last[0];
}

const OPPONENTS = [
  'knight_rider', 'PawnStorm88', 'e4_enjoyer', 'sicilian_dragon', 'BlunderBuss',
  'QueenGambitQ', 'zugzwang_z', 'rook_n_roll', 'CaroKannCat', 'endgame_ninja',
  'tactics_tom', 'FianchettoFox', 'LondonCaller', 'mate_in_three',
] as const;

const NOTES = [
  'Віддав коня на f7 — не побачив вилки',
  'Пропустив зв’язку по діагоналі',
  'Залишилось 8 секунд на 15 ходів',
  'Не знав відповіді на 3...Qa5',
  'Пішаковий ендшпіль — поспішив з королем',
  'Грав після трьох поразок поспіль',
  'Розміняв активного слона на пасивного коня',
  '',
  '',
  '',
] as const;

const CUSTOM_TAG: Tag = customTagFromLabel('Пасивна гра');

const TAG_WEIGHTS: ReadonlyArray<readonly [string, number]> = [
  ['missed-threat', 22],
  ['rushed', 18],
  ['missed-tactic', 15],
  ['time-trouble', 12],
  ['opening-gap', 9],
  ['endgame-error', 8],
  ['tilt', 7],
  ['bad-trade', 7],
  [CUSTOM_TAG.id, 4],
];

function phaseFor(tagId: string, rng: () => number): GamePhase {
  if (tagId === 'opening-gap') return 'opening';
  if (tagId === 'endgame-error') return 'endgame';
  if (tagId === 'time-trouble') return weighted(rng, [['endgame', 6], ['middlegame', 4]] as const);
  return weighted(rng, [['middlegame', 55], ['opening', 20], ['endgame', 25]] as const);
}

export function createDemoData(): AppData {
  const rng = mulberry32(20261231);
  const now = Date.now();
  const games: Record<string, Game> = {};
  const reviews: Record<string, Review> = {};
  const skipped: string[] = [];
  let t = now - 2 * 3600_000;

  for (let i = 0; i < 40; i++) {
    t -= Math.round((4 + rng() * 26) * 3600_000);
    const timeClass = weighted<TimeClass>(rng, [['blitz', 50], ['rapid', 35], ['bullet', 15]]);
    const result = weighted<GameResult>(rng, [['win', 45], ['loss', 42], ['draw', 13]]);
    const playerRating = 1240 + Math.round(rng() * 60);
    const url = `https://www.chess.com/game/live/${120000000000 + i * 7919 + Math.floor(rng() * 997)}`;
    const game: Game = {
      id: url,
      url,
      player: DEMO_USERNAME,
      color: rng() < 0.5 ? 'white' : 'black',
      result,
      opponent: OPPONENTS[Math.floor(rng() * OPPONENTS.length)] ?? 'opponent',
      opponentRating: playerRating - 80 + Math.round(rng() * 160),
      playerRating,
      timeClass,
      endTime: t,
    };
    games[url] = game;

    if (i % 9 === 4) {
      skipped.push(url);
      continue;
    }
    // Leave the very newest games and some old wins unreviewed.
    const shouldReview = i >= 3 && (result !== 'win' || rng() < 0.4);
    if (!shouldReview) continue;

    const count = weighted(rng, [[1, 45], [2, 35], [3, 20]] as const) + (game.color === 'black' && rng() < 0.3 ? 1 : 0);
    const mistakes: Mistake[] = [];
    for (let k = 0; k < Math.min(count, 3); k++) {
      let weights = TAG_WEIGHTS;
      if (timeClass === 'bullet') weights = weights.map(([id, w]) => [id, id === 'time-trouble' ? w * 3 : w] as const);
      const tagId = weighted(rng, weights);
      mistakes.push({
        id: `${url}#${k}`,
        tagId,
        phase: phaseFor(tagId, rng),
        note: NOTES[Math.floor(rng() * NOTES.length)] ?? '',
      });
    }
    reviews[url] = { gameId: url, game, mistakes, reviewedAt: t + 3600_000 };
  }

  return { ...createEmptyData(), username: DEMO_USERNAME, games, reviews, skipped, customTags: [CUSTOM_TAG] };
}
