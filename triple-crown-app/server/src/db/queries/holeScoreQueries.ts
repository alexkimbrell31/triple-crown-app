import { getDatabase } from '@/db';
import { HoleScore } from '@/types';

export interface HoleUpsertInput {
  holeNumber: number;
  strokes: number;
}

export class HoleScoreQueries {
  static getByScoreId(scoreId: string): HoleScore[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM hole_scores WHERE score_id = ? ORDER BY hole_number')
      .all(scoreId) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static upsertHole(scoreId: string, holeNumber: number, strokes: number): HoleScore {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT id, created_at FROM hole_scores WHERE score_id = ? AND hole_number = ?')
      .get(scoreId, holeNumber) as { id: string; created_at: string } | undefined;

    const id = existing?.id ?? globalThis.crypto.randomUUID();
    const createdAt = existing?.created_at ?? new Date().toISOString();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO hole_scores (id, score_id, hole_number, strokes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(score_id, hole_number)
      DO UPDATE SET
        strokes = excluded.strokes,
        updated_at = excluded.updated_at
    `).run(id, scoreId, holeNumber, strokes, createdAt, now);

    return {
      id,
      scoreId,
      holeNumber,
      strokes,
      createdAt: new Date(createdAt),
      updatedAt: new Date(now),
    };
  }

  static bulkUpsert(scoreId: string, holes: HoleUpsertInput[]): HoleScore[] {
    const db = getDatabase();
    const tx = db.transaction((rows: HoleUpsertInput[]) => {
      return rows.map(row => this.upsertHole(scoreId, row.holeNumber, row.strokes));
    });
    return tx(holes);
  }

  static deleteByScoreId(scoreId: string): number {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM hole_scores WHERE score_id = ?').run(scoreId);
    return result.changes;
  }

  static deleteHole(scoreId: string, holeNumber: number): boolean {
    const db = getDatabase();
    const result = db
      .prepare('DELETE FROM hole_scores WHERE score_id = ? AND hole_number = ?')
      .run(scoreId, holeNumber);
    return result.changes > 0;
  }

  static sumStrokes(scoreId: string): number {
    const db = getDatabase();
    const row = db
      .prepare('SELECT COALESCE(SUM(strokes), 0) AS total FROM hole_scores WHERE score_id = ?')
      .get(scoreId) as { total: number };
    return row.total;
  }

  private static mapRow(row: any): HoleScore {
    return {
      id: row.id,
      scoreId: row.score_id,
      holeNumber: row.hole_number,
      strokes: row.strokes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
