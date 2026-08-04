import { getDatabase } from '@/db';
import { TournamentRosterEntry } from '@/types';

export class RosterQueries {
  static listByTournament(tournamentId: string): TournamentRosterEntry[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM tournament_rosters WHERE tournament_id = ?')
      .all(tournamentId) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static listUserIds(tournamentId: string): string[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT user_id FROM tournament_rosters WHERE tournament_id = ?')
      .all(tournamentId) as Array<{ user_id: string }>;
    return rows.map(r => r.user_id);
  }

  static isMember(tournamentId: string, userId: string): boolean {
    const db = getDatabase();
    const row = db
      .prepare(
        'SELECT 1 AS present FROM tournament_rosters WHERE tournament_id = ? AND user_id = ?'
      )
      .get(tournamentId, userId) as { present: number } | undefined;
    return Boolean(row);
  }

  /** Replaces the roster for a tournament atomically. */
  static replace(tournamentId: string, userIds: string[]): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    const tx = db.transaction((ids: string[]) => {
      db.prepare('DELETE FROM tournament_rosters WHERE tournament_id = ?').run(tournamentId);
      const insert = db.prepare(
        'INSERT INTO tournament_rosters (tournament_id, user_id, created_at) VALUES (?, ?, ?)'
      );
      for (const uid of ids) insert.run(tournamentId, uid, now);
    });
    tx(userIds);
  }

  private static mapRow(row: any): TournamentRosterEntry {
    return {
      tournamentId: row.tournament_id,
      userId: row.user_id,
      createdAt: new Date(row.created_at),
    };
  }
}
