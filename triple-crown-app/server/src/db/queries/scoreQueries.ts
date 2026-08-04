import { getDatabase } from '@/db';
import { HoleScoreQueries } from '@/db/queries/holeScoreQueries';
import { EventType, Score } from '@/types';

export interface EventLeaderboardRow {
  playerId: string;
  playerName: string;
  score: number;
  holesPlayed: number;
}

export interface TournamentAggregateRow {
  playerId: string;
  playerName: string;
  eventId: string;
  eventType: EventType;
  eventOrder: number;
  eventName: string;
  holeParsJson: string;
  score: number;
  holesPlayed: number;
}

/** One row per (player, event, hole) across an entire tournament. */
export interface TournamentHoleRow {
  playerId: string;
  eventId: string;
  holeNumber: number;
  strokes: number;
}

export class ScoreQueries {
  static getScoreById(id: string): Score | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM scores WHERE id = ?').get(id) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static findByPlayerEvent(tournamentId: string, eventId: string, playerId: string): Score | undefined {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM scores WHERE tournament_id = ? AND event_id = ? AND player_id = ?')
      .get(tournamentId, eventId, playerId) as any;
    return row ? this.mapRow(row) : undefined;
  }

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

  /**
   * Ensures a parent scores row exists for the given (tournament, event, player) triple and
   * returns its id. Does NOT touch hole rows. Callers should follow up by upserting holes and
   * then calling {@link recomputeTotal}.
   */
  static ensureScoreRow(
    tournamentId: string,
    eventId: string,
    playerId: string,
    createdBy: string
  ): { id: string; createdAt: string } {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT id, created_at FROM scores WHERE tournament_id = ? AND event_id = ? AND player_id = ?')
      .get(tournamentId, eventId, playerId) as { id: string; created_at: string } | undefined;

    if (existing) return { id: existing.id, createdAt: existing.created_at };

    const id = globalThis.crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO scores (id, tournament_id, event_id, player_id, score, created_at, updated_at, created_by)
      VALUES (?, ?, ?, ?, 0, ?, ?, ?)
    `).run(id, tournamentId, eventId, playerId, now, now, createdBy);

    return { id, createdAt: now };
  }

  /** Recomputes total score from hole rows and updates the parent row's `score` + `updated_at`. */
  static recomputeTotal(scoreId: string): number {
    const db = getDatabase();
    const total = HoleScoreQueries.sumStrokes(scoreId);
    const now = new Date().toISOString();
    db.prepare('UPDATE scores SET score = ?, updated_at = ? WHERE id = ?').run(total, now, scoreId);
    return total;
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

  /**
   * Returns one row per player who has a score row for the given event, excluding players
   * with no holes played AND a total score of 0 (unstarted).
   */
  static getEventLeaderboardRows(tournamentId: string, eventId: string): EventLeaderboardRow[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `
        SELECT
          s.player_id  AS playerId,
          u.name       AS playerName,
          s.score      AS score,
          (SELECT COUNT(*) FROM hole_scores h WHERE h.score_id = s.id) AS holesPlayed
        FROM scores s
        JOIN users u ON u.id = s.player_id
        WHERE s.tournament_id = ? AND s.event_id = ?
      `
      )
      .all(tournamentId, eventId) as EventLeaderboardRow[];

    return rows.filter(row => !(row.holesPlayed === 0 && row.score === 0));
  }

  /**
   * Returns one row per (player, event) across every event in the tournament, joined with
   * event metadata so the service can compute overall totals and per-event breakdowns
   * without additional round trips. Excludes (player, event) rows that are entirely
   * unstarted (0 holes AND score of 0).
   */
  static getTournamentAggregateRows(tournamentId: string): TournamentAggregateRow[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `
        SELECT
          s.player_id   AS playerId,
          u.name        AS playerName,
          s.event_id    AS eventId,
          e.type        AS eventType,
          e.order_num   AS eventOrder,
          e.name        AS eventName,
          e.hole_pars   AS holeParsJson,
          s.score       AS score,
          (SELECT COUNT(*) FROM hole_scores h WHERE h.score_id = s.id) AS holesPlayed
        FROM scores s
        JOIN users u  ON u.id = s.player_id
        JOIN events e ON e.id = s.event_id
        WHERE s.tournament_id = ?
      `
      )
      .all(tournamentId) as TournamentAggregateRow[];

    return rows.filter(row => !(row.holesPlayed === 0 && row.score === 0));
  }

  /**
   * Returns every recorded hole stroke across the tournament, joined so the caller can
   * group by (playerId, eventId) without touching the scores table again.
   */
  static getTournamentHoleRows(tournamentId: string): TournamentHoleRow[] {
    const db = getDatabase();
    return db
      .prepare(
        `SELECT s.player_id  AS playerId,
                s.event_id   AS eventId,
                h.hole_number AS holeNumber,
                h.strokes    AS strokes
         FROM scores s
         JOIN hole_scores h ON h.score_id = s.id
         WHERE s.tournament_id = ?`
      )
      .all(tournamentId) as TournamentHoleRow[];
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
