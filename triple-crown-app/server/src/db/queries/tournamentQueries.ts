import { getDatabase } from '@/db';
import { Tournament, TournamentStatus } from '@/types';

export class TournamentQueries {
  static getTournamentById(id: string): Tournament | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static getAllTournaments(): Tournament[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM tournaments ORDER BY year DESC, date DESC').all() as any[];
    return rows.map(row => this.mapRow(row));
  }

  static getTournamentsByYear(year: number): Tournament[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM tournaments WHERE year = ? ORDER BY date DESC').all(year) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static createTournament(
    name: string,
    year: number,
    date: string,
    location: string,
    status: TournamentStatus = 'planning'
  ): Tournament {
    const db = getDatabase();
    const id = globalThis.crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO tournaments (id, name, year, date, location, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, year, date, location, status, now, now);

    return {
      id,
      name,
      year,
      date,
      location,
      status,
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
  }

  static updateTournamentStatus(id: string, status: TournamentStatus): Tournament | undefined {
    const db = getDatabase();
    const now = new Date().toISOString();

    db.prepare('UPDATE tournaments SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
    return this.getTournamentById(id);
  }

  private static mapRow(row: any): Tournament {
    return {
      id: row.id,
      name: row.name,
      year: row.year,
      date: row.date,
      location: row.location,
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
