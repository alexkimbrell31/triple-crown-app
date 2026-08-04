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

    -- Tournament roster: which users are participating in a given tournament.
    CREATE TABLE IF NOT EXISTS tournament_rosters (
      tournament_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (tournament_id, user_id),
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tournament_rosters_user ON tournament_rosters(user_id);

    -- Teams for the 6v6 team competition. Two per tournament.
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_teams_tournament ON teams(tournament_id);

    -- Team membership: which users are on which team. A user may be on at most one
    -- team per tournament — enforced in the service layer via the tournament roster.
    CREATE TABLE IF NOT EXISTS team_members (
      team_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, user_id),
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);

    -- Matchups: per-event, ordered slots the two teams compete in.
    -- format='2v2-best-ball' for golf/disc-golf (2 players per team); format='1v1' for putt-putt.
    CREATE TABLE IF NOT EXISTS matchups (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      matchup_number INTEGER NOT NULL,
      format TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      UNIQUE(event_id, matchup_number)
    );

    CREATE INDEX IF NOT EXISTS idx_matchups_tournament ON matchups(tournament_id);
    CREATE INDEX IF NOT EXISTS idx_matchups_event ON matchups(event_id);

    -- Players in a matchup, grouped by team. For 2v2 each (matchup_id, team_id) has 2 rows;
    -- for 1v1 each (matchup_id, team_id) has 1 row.
    CREATE TABLE IF NOT EXISTS matchup_players (
      matchup_id TEXT NOT NULL,
      team_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      PRIMARY KEY (matchup_id, user_id),
      FOREIGN KEY (matchup_id) REFERENCES matchups(id) ON DELETE CASCADE,
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_matchup_players_team ON matchup_players(team_id);
    CREATE INDEX IF NOT EXISTS idx_matchup_players_user ON matchup_players(user_id);
  `);

  // Idempotent migration for existing DBs: ensure events.hole_pars exists.
  if (!columnExists(database, 'events', 'hole_pars')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_pars TEXT');
  }
  // Course-editing extension: per-hole optional metadata stored as JSON arrays.
  if (!columnExists(database, 'events', 'hole_yardages')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_yardages TEXT');
  }
  if (!columnExists(database, 'events', 'hole_stroke_index')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_stroke_index TEXT');
  }
  if (!columnExists(database, 'events', 'hole_descriptions')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_descriptions TEXT');
  }
  if (!columnExists(database, 'events', 'hole_photo_urls')) {
    database.exec('ALTER TABLE events ADD COLUMN hole_photo_urls TEXT');
  }
}
