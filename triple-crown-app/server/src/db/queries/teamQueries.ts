import { getDatabase } from '@/db';
import { Team, TeamWithMembers } from '@/types';

export interface TeamUpsertInput {
  /** If present, updates an existing team; if absent, creates a new one. */
  id?: string;
  name: string;
  color: string;
  memberIds: string[];
}

export class TeamQueries {
  static getById(id: string): Team | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM teams WHERE id = ?').get(id) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static listByTournament(tournamentId: string): Team[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM teams WHERE tournament_id = ? ORDER BY created_at ASC')
      .all(tournamentId) as any[];
    return rows.map(row => this.mapRow(row));
  }

  static listWithMembers(tournamentId: string): TeamWithMembers[] {
    const db = getDatabase();
    const teams = this.listByTournament(tournamentId);
    if (teams.length === 0) return [];
    const memberRows = db
      .prepare(
        `SELECT tm.team_id AS teamId, tm.user_id AS userId
         FROM team_members tm
         JOIN teams t ON t.id = tm.team_id
         WHERE t.tournament_id = ?`
      )
      .all(tournamentId) as Array<{ teamId: string; userId: string }>;
    const byTeam = new Map<string, string[]>();
    for (const t of teams) byTeam.set(t.id, []);
    for (const row of memberRows) {
      byTeam.get(row.teamId)?.push(row.userId);
    }
    return teams.map(t => ({ ...t, memberIds: byTeam.get(t.id) ?? [] }));
  }

  /** Returns a map { userId -> teamId } for all members across the tournament's teams. */
  static getPlayerTeamMap(tournamentId: string): Map<string, string> {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT tm.user_id AS userId, tm.team_id AS teamId
         FROM team_members tm
         JOIN teams t ON t.id = tm.team_id
         WHERE t.tournament_id = ?`
      )
      .all(tournamentId) as Array<{ userId: string; teamId: string }>;
    return new Map(rows.map(r => [r.userId, r.teamId]));
  }

  static listMembers(teamId: string): string[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT user_id FROM team_members WHERE team_id = ?')
      .all(teamId) as Array<{ user_id: string }>;
    return rows.map(r => r.user_id);
  }

  /**
   * Replaces the tournament's teams atomically. Existing teams referenced by id are
   * updated in place (preserving id + created_at); teams without an id are created.
   * Any pre-existing team on the tournament that isn't included is deleted.
   */
  static replaceTeams(tournamentId: string, teams: TeamUpsertInput[]): TeamWithMembers[] {
    const db = getDatabase();
    const now = new Date().toISOString();

    const tx = db.transaction((inputs: TeamUpsertInput[]) => {
      const keptIds: string[] = [];

      const existing = this.listByTournament(tournamentId);
      const existingById = new Map(existing.map(t => [t.id, t]));

      for (const input of inputs) {
        let teamId: string;
        if (input.id && existingById.has(input.id)) {
          teamId = input.id;
          db.prepare(
            'UPDATE teams SET name = ?, color = ?, updated_at = ? WHERE id = ?'
          ).run(input.name, input.color, now, teamId);
        } else {
          teamId = globalThis.crypto.randomUUID();
          db.prepare(
            `INSERT INTO teams (id, tournament_id, name, color, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).run(teamId, tournamentId, input.name, input.color, now, now);
        }
        keptIds.push(teamId);

        // Reset members for this team.
        db.prepare('DELETE FROM team_members WHERE team_id = ?').run(teamId);
        const insertMember = db.prepare(
          'INSERT INTO team_members (team_id, user_id, created_at) VALUES (?, ?, ?)'
        );
        for (const uid of input.memberIds) insertMember.run(teamId, uid, now);
      }

      // Delete any team that existed before but isn't in `keptIds`.
      const kept = new Set(keptIds);
      for (const team of existing) {
        if (!kept.has(team.id)) {
          db.prepare('DELETE FROM teams WHERE id = ?').run(team.id);
        }
      }
    });

    tx(teams);
    return this.listWithMembers(tournamentId);
  }

  private static mapRow(row: any): Team {
    return {
      id: row.id,
      tournamentId: row.tournament_id,
      name: row.name,
      color: row.color,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
