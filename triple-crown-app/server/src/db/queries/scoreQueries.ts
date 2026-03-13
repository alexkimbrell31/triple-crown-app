import { getDatabase } from '@/db';
import { Score } from '@/types';

export class ScoreQueries {
  static getScoresByTournament(tournamentId: string): Score[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM scores WHERE tournament_id = ?').all(tournamentId) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static getScoresByEvent(eventId: string): Score[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM scores WHERE event_id = ?').all(eventId) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static upsertScore(
    tournamentId: string,
    eventId: string,
    playerId: string,
    score: number,
    createdBy: string
  ): Score {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT id, created_at FROM scores WHERE tournament_id = ? AND event_id = ? AND player_id = ?')
      .get(tournamentId, eventId, playerId) as { id: string; created_at: string } | undefined;

    const id = existing?.id ?? globalThis.crypto.randomUUID();
    const createdAt = existing?.created_at ?? new Date().toISOString();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO scores (id, tournament_id, event_id, player_id, score, created_at, updated_at, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(tournament_id, event_id, player_id)
      DO UPDATE SET
        score = excluded.score,
        updated_at = excluded.updated_at,
        created_by = excluded.created_by
    `).run(id, tournamentId, eventId, playerId, score, createdAt, now, createdBy);

    return {
      id,
      tournamentId,
      eventId,
      playerId,
      score,
      createdAt: new Date(createdAt),
      updatedAt: new Date(now),
      createdBy,
    };
  }

  static deleteScore(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM scores WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private static mapRow(row: any): Score {
    return {
      id: row.id,
      tournamentId: row.tournament_id,
      eventId: row.event_id,
      playerId: row.player_id,
      score: row.score,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      createdBy: row.created_by,
    };
  }
}
