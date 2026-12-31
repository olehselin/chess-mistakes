/**
 * Builds a Firestore-safe document id from a Chess.com game URL.
 *
 *   https://www.chess.com/game/live/123456789   → live_123456789
 *   https://www.chess.com/game/daily/987654     → daily_987654
 *   https://www.chess.com/live/game/123456789   → live_123456789 (legacy format)
 *
 * Unknown formats fall back to a sanitized string (no `/`, never `.`/`..`/`__x__`).
 */
export function getGameKey(url: string): string {
  const match =
    /\/game\/(live|daily|computer)\/(\d+)/i.exec(url) ?? /\/(live|daily)\/game\/(\d+)/i.exec(url);
  if (match?.[1] && match[2]) return `${match[1].toLowerCase()}_${match[2]}`;

  const sanitized = url
    .replace(/^https?:\/\//i, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 400);
  return `url_${sanitized || 'unknown'}`;
}
