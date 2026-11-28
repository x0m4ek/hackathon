import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DEFAULT_CATEGORIES } from '../src/categories/default-categories';
import type { Database } from '../src/database';
import * as schema from '../src/database/schema';

export function createTestDb(): { db: Database; close: () => Promise<void> } {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return { db: drizzle(pool, { schema, casing: 'snake_case' }), close: () => pool.end() };
}

export async function resetDb(db: Database): Promise<void> {
  await db.execute(
    sql`TRUNCATE TABLE events, attendees, announcements, assets, categories, users RESTART IDENTITY CASCADE`,
  );
  // The demo config files reference these by slug.
  await db.insert(schema.categories).values(DEFAULT_CATEGORIES);
}
