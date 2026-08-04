/**
 * Wipes the local SQLite database and re-seeds only the superadmin account.
 *
 * Intended to be run right before the real Triple Crown to clear all test data.
 * Deletes the DB file plus its WAL/SHM sidecars, recreates the schema, and
 * creates a single superadmin user. Real players sign up via /signup afterward.
 *
 * Run with: `yarn reset:testdata`.
 *
 * Overridable via env: SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_NAME, SEED_SUPERADMIN_PASSWORD.
 */
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { initializeDatabase } from '@/db';
import { UserQueries } from '@/db/queries';

dotenv.config();

const DEFAULT_SUPERADMIN_EMAIL = 'superadmin@triplecrown.dev';
const DEFAULT_SUPERADMIN_NAME = 'Super Admin';
const DEFAULT_SUPERADMIN_PASSWORD = 'password123';

async function main() {
  const dbPath =
    process.env.DATABASE_PATH || path.join(__dirname, '../../data/triple_crown.db');

  const filesToRemove = [dbPath, `${dbPath}-wal`, `${dbPath}-shm`];
  for (const file of filesToRemove) {
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
      console.log(`Deleted: ${file}`);
    }
  }

  await initializeDatabase();
  console.log(`Initialized fresh schema at: ${dbPath}`);

  const email = process.env.SEED_SUPERADMIN_EMAIL || DEFAULT_SUPERADMIN_EMAIL;
  const name = process.env.SEED_SUPERADMIN_NAME || DEFAULT_SUPERADMIN_NAME;
  const password = process.env.SEED_SUPERADMIN_PASSWORD || DEFAULT_SUPERADMIN_PASSWORD;

  const passwordHash = await bcrypt.hash(password, 10);
  UserQueries.createUser(email, passwordHash, name, 'superadmin');

  console.log('\nSuperadmin created:');
  console.log(`  Email:    ${email}`);
  console.log(`  Name:     ${name}`);
  console.log(`  Password: ${password}`);
  console.log('\nReset complete.');
  process.exit(0);
}

main().catch(err => {
  console.error('Reset failed:', err);
  process.exit(1);
});
