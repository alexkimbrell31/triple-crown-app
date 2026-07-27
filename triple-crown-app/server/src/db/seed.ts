/**
 * Idempotent seed script for local development.
 *
 * Creates (if missing) a single active tournament with three events populated with per-hole
 * pars matching the frontend defaults. Safe to re-run — will not duplicate rows.
 *
 * Run with: `yarn seed` (or `npm run seed`).
 */
import dotenv from 'dotenv';
import { EventQueries, TournamentQueries } from '@/db/queries';
import { initializeDatabase } from '@/db';

dotenv.config();

const GOLF_PARS = [4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 4, 3, 5, 4, 3, 4, 5, 4];
const DISC_GOLF_PARS = [3, 3, 4, 3, 3, 3, 4, 3, 3, 3, 4, 3, 3, 3, 4, 3, 3, 3];
const PUTT_PUTT_PARS = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];

const SEED_YEAR = 2026;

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

  console.log('\nSeed complete.');
  process.exit(0);
}

main().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
