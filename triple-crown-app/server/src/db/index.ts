import Database from 'better-sqlite3';
import path from 'path';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/triple_crown.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

function columnExists(database: Database.Database, table: string, column: string): boolean {
  const rows = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some(row => row.name === column);
}

export async function initializeDatabase(): Promise<void> {
  const database = getDatabase();
  
  // Create tables if they don't exist
  database.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'player',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

    -- Tournaments table
    CREATE TABLE IF NOT EXISTS tournaments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      year INTEGER NOT NULL,
      date TEXT NOT NULL,
      location TEXT,
      status TEXT NOT NULL DEFAULT 'planning',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_tournaments_year ON tournaments(year);
    CREATE INDEX IF NOT EXISTS idx_tournaments_status ON tournaments(status);

    -- Events table
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      order_num INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      course_par INTEGER NOT NULL,
      hole_pars TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_events_tournament ON events(tournament_id);

    -- Scores table
    CREATE TABLE IF NOT EXISTS scores (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_by TEXT NOT NULL,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES users(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      UNIQUE(tournament_id, event_id, player_id)
    );

    CREATE INDEX IF NOT EXISTS idx_scores_tournament_event ON scores(tournament_id, event_id);
    CREATE INDEX IF NOT EXISTS idx_scores_player ON scores(player_id);

    -- Hole scores table (per-hole strokes for a given score row)
    CREATE TABLE IF NOT EXISTS hole_scores (
      id TEXT PRIMARY KEY,
      score_id TEXT NOT NULL,
      hole_number INTEGER NOT NULL,
      strokes INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (score_id) REFERENCES scores(id) ON DELETE CASCADE,
      UNIQUE(score_id, hole_number)
    );

    CREATE INDEX IF NOT EXISTS idx_hole_scores_score ON hole_scores(score_id);
  `);

  // Idempotent migration for existing DBs: ensure events.hole_pars exists.
  if (!columnExists(database, 'events', 'hole_pars')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_pars TEXT');
  }
}
