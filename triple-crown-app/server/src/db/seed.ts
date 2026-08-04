/**
 * Idempotent seed script for local development.
 *
 * Creates (if missing) a single active tournament with three events populated with per-hole
 * pars matching the frontend defaults, a 12-player roster, two teams, and per-event matchups.
 * Safe to re-run — will not duplicate rows.
 *
 * Run with: `yarn seed` (or `npm run seed`).
 */
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import {
  EventQueries,
  TournamentQueries,
  UserQueries,
  RosterQueries,
  TeamQueries,
  MatchupQueries,
} from '@/db/queries';
import { initializeDatabase } from '@/db';

dotenv.config();

const GOLF_PARS = [4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 4, 3, 5, 4, 3, 4, 5, 4];
const DISC_GOLF_PARS = [3, 3, 4, 3, 3, 3, 4, 3, 3, 3, 4, 3, 3, 3, 4, 3, 3, 3];
const PUTT_PUTT_PARS = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];

const SEED_YEAR = 2026;
const DEFAULT_PASSWORD = 'password123';

// 12 seed players (Team A = 1..6, Team B = 7..12) plus one superadmin.
const SEED_PLAYERS: Array<{ email: string; name: string }> = [
  { email: 'alice@triplecrown.dev', name: 'Alice Anderson' },
  { email: 'bob@triplecrown.dev', name: 'Bob Baker' },
  { email: 'carol@triplecrown.dev', name: 'Carol Chen' },
  { email: 'dan@triplecrown.dev', name: 'Dan Diaz' },
  { email: 'evan@triplecrown.dev', name: 'Evan Ellis' },
  { email: 'fiona@triplecrown.dev', name: 'Fiona Fox' },
  { email: 'greg@triplecrown.dev', name: 'Greg Green' },
  { email: 'hank@triplecrown.dev', name: 'Hank Ho' },
  { email: 'ivy@triplecrown.dev', name: 'Ivy Ito' },
  { email: 'jack@triplecrown.dev', name: 'Jack Jones' },
  { email: 'kim@triplecrown.dev', name: 'Kim Kelley' },
  { email: 'leo@triplecrown.dev', name: 'Leo Lopez' },
];

const SEED_SUPERADMIN = { email: 'superadmin@triplecrown.dev', name: 'Super Admin' };

async function main() {
  await initializeDatabase();

  const existing = TournamentQueries.getTournamentsByYear(SEED_YEAR).find(
    t => t.name === 'Triple Crown 2026'
  );

  const tournament =
    existing ??
    TournamentQueries.createTournament(
      'Triple Crown 2026',
      SEED_YEAR,
      '2026-08-15',
      'Kailua, HI',
      'active'
    );

  if (existing) {
    console.log(`Tournament already present: ${tournament.id} (${tournament.name})`);
  } else {
    console.log(`Created tournament: ${tournament.id} (${tournament.name})`);
  }

  const currentEvents = EventQueries.getEventsByTournament(tournament.id);
  const byType = new Map(currentEvents.map(e => [e.type, e]));

  const wanted: Array<{
    type: 'golf' | 'disc-golf' | 'putt-putt';
    name: string;
    order: number;
    holePars: number[];
  }> = [
    { type: 'golf', name: 'Golf', order: 1, holePars: GOLF_PARS },
    { type: 'disc-golf', name: 'Disc Golf', order: 2, holePars: DISC_GOLF_PARS },
    { type: 'putt-putt', name: 'Putt Putt', order: 3, holePars: PUTT_PUTT_PARS },
  ];

  for (const spec of wanted) {
    const coursePar = spec.holePars.reduce((sum, p) => sum + p, 0);
    if (byType.has(spec.type)) {
      console.log(`  Event exists: ${spec.name} (${byType.get(spec.type)!.id})`);
      continue;
    }
    const event = EventQueries.createEvent(
      tournament.id,
      spec.type,
      spec.name,
      spec.order,
      coursePar,
      'pending',
      spec.holePars
    );
    console.log(`  Created event: ${spec.name} (${event.id}) — par ${coursePar}`);
  }

  // --- Users -------------------------------------------------------------
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  function ensureUser(email: string, name: string, role: 'player' | 'superadmin' = 'player') {
    const existingUser = UserQueries.getUserByEmail(email);
    if (existingUser) {
      console.log(`  User exists: ${email}`);
      return existingUser;
    }
    const user = UserQueries.createUser(email, passwordHash, name, role);
    console.log(`  Created user: ${email} (${role})`);
    return user;
  }

  console.log('\nSeeding users...');
  ensureUser(SEED_SUPERADMIN.email, SEED_SUPERADMIN.name, 'superadmin');
  const players = SEED_PLAYERS.map(p => ensureUser(p.email, p.name, 'player'));

  // --- Roster ------------------------------------------------------------
  console.log('\nSeeding roster...');
  const currentRoster = new Set(RosterQueries.listUserIds(tournament.id));
  const targetRoster = players.map(p => p.id);
  const rosterMatches =
    currentRoster.size === targetRoster.length &&
    targetRoster.every(id => currentRoster.has(id));

  if (rosterMatches) {
    console.log(`  Roster already contains ${currentRoster.size} players`);
  } else {
    RosterQueries.replace(tournament.id, targetRoster);
    console.log(`  Set roster to ${targetRoster.length} players`);
  }

  // --- Teams -------------------------------------------------------------
  console.log('\nSeeding teams...');
  const existingTeams = TeamQueries.listWithMembers(tournament.id);
  if (existingTeams.length === 2) {
    console.log(
      `  Teams already present: ${existingTeams.map(t => `${t.name} (${t.memberIds.length})`).join(', ')}`
    );
  } else {
    const savedTeams = TeamQueries.replaceTeams(tournament.id, [
      {
        name: 'Team Alpha',
        color: '#1976d2',
        memberIds: players.slice(0, 6).map(p => p.id),
      },
      {
        name: 'Team Bravo',
        color: '#dc004e',
        memberIds: players.slice(6, 12).map(p => p.id),
      },
    ]);
    console.log(`  Created teams: ${savedTeams.map(t => t.name).join(', ')}`);
  }

  // --- Matchups ----------------------------------------------------------
  console.log('\nSeeding matchups...');
  const teams = TeamQueries.listByTournament(tournament.id);
  if (teams.length !== 2) {
    console.warn('  Skipping matchup seed: teams missing');
  } else {
    const [teamA, teamB] = teams;
    const teamAMembers = TeamQueries.listMembers(teamA.id);
    const teamBMembers = TeamQueries.listMembers(teamB.id);
    const eventsNow = EventQueries.getEventsByTournament(tournament.id);

    for (const event of eventsNow) {
      const existingMatchups = MatchupQueries.listByEvent(event.id);
      if (existingMatchups.length > 0) {
        console.log(`  ${event.name}: ${existingMatchups.length} matchup(s) already present`);
        continue;
      }
      if (event.type === 'putt-putt') {
        MatchupQueries.replaceForEvent(
          tournament.id,
          event.id,
          Array.from({ length: 6 }, (_, i) => ({
            matchupNumber: i + 1,
            format: '1v1' as const,
            teamAId: teamA.id,
            teamBId: teamB.id,
            teamAPlayerIds: [teamAMembers[i]],
            teamBPlayerIds: [teamBMembers[i]],
          }))
        );
        console.log(`  ${event.name}: created 6 x 1v1 matchups`);
      } else {
        // 3 x 2v2 for golf & disc-golf. Pair up team members: (0,1), (2,3), (4,5).
        MatchupQueries.replaceForEvent(
          tournament.id,
          event.id,
          Array.from({ length: 3 }, (_, i) => ({
            matchupNumber: i + 1,
            format: '2v2-best-ball' as const,
            teamAId: teamA.id,
            teamBId: teamB.id,
            teamAPlayerIds: [teamAMembers[i * 2], teamAMembers[i * 2 + 1]],
            teamBPlayerIds: [teamBMembers[i * 2], teamBMembers[i * 2 + 1]],
          }))
        );
        console.log(`  ${event.name}: created 3 x 2v2 matchups`);
      }
    }
  }

  console.log('\nSeed complete.');
  console.log(`\nDefault password for all seeded users: "${DEFAULT_PASSWORD}"`);
  process.exit(0);
}

main().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
