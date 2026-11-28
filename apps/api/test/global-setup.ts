import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { resolve } from 'node:path';

const TEST_DATABASE_URL = 'postgres://eventloop:eventloop@localhost:5433/eventloop_test';

/** Brings the test database to the latest migration once per e2e run. */
export default async function setup(): Promise<void> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? TEST_DATABASE_URL });
  try {
    await migrate(drizzle(pool), {
      migrationsFolder: resolve(__dirname, '../src/database/migrations'),
    });
  } finally {
    await pool.end();
  }
}
