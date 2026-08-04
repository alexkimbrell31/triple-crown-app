import { getDatabase } from '@/db';
import { Matchup, MatchupFormat } from '@/types';

export interface MatchupUpsertInput {
  matchupNumber: number;
  format: MatchupFormat;
  teamAId: string;
  teamBId: string;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
}

export interface MatchupWithPlayersRow extends Matchup {
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
}

/**
 * A denormalized matchup player row used by the leaderboard aggregation query — one row
 * per (matchup, team, user) tagged with event metadata for one-trip joining.
 */
export interface MatchupPlayerRow {
  matchupId: string;
  tournamentId: string;
  eventId: string;
  matchupNumber: number;
  format: MatchupFormat;
  teamId: string;
  userId: string;
}

export class MatchupQueries {
  static listByEvent(eventId: string): Matchup[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM matchups WHERE event_id = ? ORDER BY matchup_number ASC')
      .all(eventId) as any[];
    return rows.map(r => this.mapRow(r));
  }

  static listByTournament(tournamentId: string): Matchup[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM matchups WHERE tournament_id = ?')
      .all(tournamentId) as any[];
    return rows.map(r => this.mapRow(r));
  }

  static listByEventWithPlayers(
    eventId: string,
    teamAId?: string
  ): MatchupWithPlayersRow[] {
    const matchups = this.listByEvent(eventId);
    if (matchups.length === 0) return [];
    const db = getDatabase();
    const playerRows = db
      .prepare(
        `SELECT mp.matchup_id AS matchupId, mp.team_id AS teamId, mp.user_id AS userId
         FROM matchup_players mp
         JOIN matchups m ON m.id = mp.matchup_id
         WHERE m.event_id = ?`
      )
      .all(eventId) as Array<{ matchupId: string; teamId: string; userId: string }>;

    // If teamAId wasn't provided, guess team A as the team_id that appears first in the earliest
    // matchup — good enough because the service always passes teamAId explicitly.
    const teamAGuess =
      teamAId ??
      (playerRows[0]?.teamId ?? undefined);

    return matchups.map(m => {
      const rowsForMatchup = playerRows.filter(p => p.matchupId === m.id);
      const teamAPlayerIds = rowsForMatchup
        .filter(p => p.teamId === teamAGuess)
        .map(p => p.userId);
      const teamBPlayerIds = rowsForMatchup
        .filter(p => p.teamId !== teamAGuess)
        .map(p => p.userId);
      return { ...m, teamAPlayerIds, teamBPlayerIds };
    });
  }

  /** All matchup_players rows across the tournament joined with matchup + event ids. */
  static listAllPlayersForTournament(tournamentId: string): MatchupPlayerRow[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT mp.matchup_id AS matchupId,
                m.tournament_id AS tournamentId,
                m.event_id AS eventId,
                m.matchup_number AS matchupNumber,
                m.format AS format,
                mp.team_id AS teamId,
                mp.user_id AS userId
         FROM matchup_players mp
         JOIN matchups m ON m.id = mp.matchup_id
         WHERE m.tournament_id = ?
         ORDER BY m.event_id, m.matchup_number, mp.team_id`
      )
      .all(tournamentId) as MatchupPlayerRow[];
    return rows;
  }

  /** Atomically replaces all matchups for an event. */
  static replaceForEvent(
    tournamentId: string,
    eventId: string,
    matchups: MatchupUpsertInput[]
  ): void {
    const db = getDatabase();
    const now = new Date().toISOString();

    const tx = db.transaction((inputs: MatchupUpsertInput[]) => {
      // Existing matchups cascade-delete their players.
      db.prepare('DELETE FROM matchups WHERE event_id = ?').run(eventId);

      const insertMatchup = db.prepare(
        `INSERT INTO matchups (id, tournament_id, event_id, matchup_number, format, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      const insertPlayer = db.prepare(
        'INSERT INTO matchup_players (matchup_id, team_id, user_id) VALUES (?, ?, ?)'
      );

      for (const input of inputs) {
        const matchupId = globalThis.crypto.randomUUID();
        insertMatchup.run(
          matchupId,
          tournamentId,
          eventId,
          input.matchupNumber,
          input.format,
          now,
          now
        );
        for (const uid of input.teamAPlayerIds) {
          insertPlayer.run(matchupId, input.teamAId, uid);
        }
        for (const uid of input.teamBPlayerIds) {
          insertPlayer.run(matchupId, input.teamBId, uid);
        }
      }
    });

    tx(matchups);
  }

  private static mapRow(row: any): Matchup {
    return {
      id: row.id,
      tournamentId: row.tournament_id,
      eventId: row.event_id,
      matchupNumber: row.matchup_number,
      format: row.format,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
