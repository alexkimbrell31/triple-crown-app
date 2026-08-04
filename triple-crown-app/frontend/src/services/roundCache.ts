/**
 * Small localStorage helper for the in-progress scorecard round.
 *
 * Stores a minimal per-round snapshot keyed by (tournamentId, eventId, playerId) so a page
 * reload during a network hiccup doesn't lose entries the user just tapped.
 */

const PREFIX = 'tc:round:';

export interface CachedRound {
  scores: (number | null)[];
  /** Hole numbers (1-based) that had NOT yet successfully synced when written. */
  pendingHoles: number[];
  updatedAt: number;
}

function keyFor(tournamentId: string, eventId: string, playerId: string): string {
  return `${PREFIX}${tournamentId}:${eventId}:${playerId}`;
}

export function readCachedRound(
  tournamentId: string,
  eventId: string,
  playerId: string
): CachedRound | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(keyFor(tournamentId, eventId, playerId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRound;
    if (!Array.isArray(parsed.scores) || parsed.scores.length < 1 || parsed.scores.length > 36) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedRound(
  tournamentId: string,
  eventId: string,
  playerId: string,
  round: Omit<CachedRound, 'updatedAt'>
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedRound = { ...round, updatedAt: Date.now() };
    window.localStorage.setItem(keyFor(tournamentId, eventId, playerId), JSON.stringify(payload));
  } catch {
    // Quota errors etc. — non-fatal.
  }
}

export function clearCachedRound(
  tournamentId: string,
  eventId: string,
  playerId: string
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(keyFor(tournamentId, eventId, playerId));
  } catch {
    // ignore
  }
}
