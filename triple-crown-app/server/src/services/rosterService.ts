import { RosterQueries, TournamentQueries, UserQueries } from '@/db/queries';

export class ServiceError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ServiceError';
  }
}

/** Expected number of players in a Triple Crown roster. Two 6-person teams. */
const EXPECTED_ROSTER_SIZE = 12;

export class RosterService {
  listRoster(tournamentId: string): string[] {
    if (!TournamentQueries.getTournamentById(tournamentId)) {
      throw new ServiceError(404, 'Tournament not found');
    }
    return RosterQueries.listUserIds(tournamentId);
  }

  /**
   * Sets the roster to the given user ids. Enforces:
   * - Tournament exists.
   * - No duplicate ids.
   * - Every id maps to an existing user.
   * The `EXPECTED_ROSTER_SIZE` count is a soft target — we log a warning but do not block,
   * so the superadmin can add players incrementally.
   */
  setRoster(tournamentId: string, userIds: string[]): string[] {
    if (!TournamentQueries.getTournamentById(tournamentId)) {
      throw new ServiceError(404, 'Tournament not found');
    }

    const unique = Array.from(new Set(userIds));
    if (unique.length !== userIds.length) {
      throw new ServiceError(400, 'Roster contains duplicate user ids');
    }

    for (const uid of unique) {
      if (!UserQueries.getUserById(uid)) {
        throw new ServiceError(400, `User not found: ${uid}`);
      }
    }

    RosterQueries.replace(tournamentId, unique);

    if (unique.length !== EXPECTED_ROSTER_SIZE) {
      // Advisory only — do not throw. Team validation catches truly invalid configurations.
      console.warn(
        `[rosterService] Roster for ${tournamentId} has ${unique.length} players (expected ${EXPECTED_ROSTER_SIZE}).`
      );
    }

    return unique;
  }
}

export const rosterService = new RosterService();
