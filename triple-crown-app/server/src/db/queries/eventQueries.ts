import { getDatabase } from '@/db';
import { Event, EventStatus, EventType } from '@/types';

export class EventQueries {
  static getEventById(id: string): Event | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static getEventsByTournament(tournamentId: string): Event[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM events WHERE tournament_id = ? ORDER BY order_num')
      .all(tournamentId) as any[];

    return rows.map(row => this.mapRow(row));
  }

  static createEvent(
    tournamentId: string,
    type: EventType,
    name: string,
    order: number,
    coursePar: number,
    status: EventStatus = 'pending',
    holePars: number[] = []
  ): Event {
    const db = getDatabase();
    const id = globalThis.crypto.randomUUID();
    const now = new Date().toISOString();
    const holeParsJson = JSON.stringify(holePars);

    db.prepare(`
      INSERT INTO events (id, tournament_id, type, name, order_num, status, course_par, hole_pars, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, tournamentId, type, name, order, status, coursePar, holeParsJson, now);

    return {
      id,
      tournamentId,
      type,
      name,
      order,
      status,
      coursePar,
      holePars,
      createdAt: new Date(now),
    };
  }

  static updateEventStatus(id: string, status: EventStatus): Event | undefined {
    const db = getDatabase();
    db.prepare('UPDATE events SET status = ? WHERE id = ?').run(status, id);
    return this.getEventById(id);
  }

  private static mapRow(row: any): Event {
    return {
      id: row.id,
      tournamentId: row.tournament_id,
      type: row.type,
      name: row.name,
      order: row.order_num,
      status: row.status,
      coursePar: row.course_par,
      holePars: parseHolePars(row.hole_pars),
      createdAt: new Date(row.created_at),
    };
  }
}

function parseHolePars(raw: unknown): number[] {
  if (typeof raw !== 'string' || raw.length === 0) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(v => typeof v === 'number')) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return [];
}
