/**
 * Fills the dashboard with SYNTHETIC attendee activity for demos — never run it against real data.
 * Rows are tagged (`demo:` token hash) and replaced on every run; `--clear` only removes them.
 * Usage: pnpm --filter api seed:demo [--clear]
 */
import { randomUUID } from 'node:crypto';
import { and, eq, like, ne } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../database/schema';
import { attendees, events, scheduleItems, sessions } from '../database/schema';

const DAY = 86_400_000;
/** Per event slug: attendees and how many days before now they start arriving. */
const PLAN: Record<string, { attendees: number; days: number }> = {
  'dt-it-hackathon-2026': { attendees: 220, days: 14 },
  'tech-forward-2027': { attendees: 480, days: 90 },
};
/** Relative chance of someone opening the app at each local hour (evenings and lunch peak). */
const HOURS = [
  1, 0.5, 0.3, 0.2, 0.2, 0.3, 0.8, 1.5, 2.5, 3, 3, 3.5, 4, 3, 2.5, 2.5, 3, 3.5, 4.5, 5, 5, 4, 3, 2,
];

// Deterministic, so every demo run draws the same charts.
let state = 42;
const rand = () => (state = (state * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31;
const weighted = <T>(items: T[], weight: (t: T) => number): T => {
  let r = rand() * items.reduce((n, t) => n + weight(t), 0);
  for (const t of items) if ((r -= weight(t)) <= 0) return t;
  return items.at(-1)!;
};

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema, casing: 'snake_case' });
  try {
    await db.delete(attendees).where(like(attendees.tokenHash, 'demo:%'));
    if (process.argv.includes('--clear')) return console.log('Removed demo activity');

    const now = Date.now();
    for (const [slug, plan] of Object.entries(PLAN)) {
      const [event] = await db.select().from(events).where(eq(events.slug, slug));
      if (!event) {
        console.warn(`Skipped "${slug}": not seeded`);
        continue;
      }
      const program = await db
        .select({ id: sessions.id, kind: sessions.kind })
        .from(sessions)
        .where(and(eq(sessions.eventId, event.id), ne(sessions.status, 'cancelled')));
      // Some sessions are simply more popular: keynotes most, breaks least.
      const appeal = new Map(
        program.map((s) => [
          s.id,
          (s.kind === 'keynote' ? 4 : s.kind === 'break' ? 0.4 : 1) * (0.5 + rand() * 2),
        ]),
      );

      const people = Array.from({ length: plan.attendees }, () => {
        // Arrivals ramp up towards now (√ skews toward recent days).
        const daysAgo = Math.floor(plan.days * (1 - Math.sqrt(rand())));
        const hour = HOURS.indexOf(weighted(HOURS, (w) => w));
        const at = new Date(now - daysAgo * DAY);
        at.setHours(hour, Math.floor(rand() * 60), 0, 0);
        return {
          id: randomUUID(),
          eventId: event.id,
          tokenHash: `demo:${randomUUID()}`,
          createdAt: new Date(Math.min(at.getTime(), now - 60_000)),
        };
      });
      await db.insert(attendees).values(people);

      const saves = people.flatMap((p) => {
        const count = rand() < 0.3 ? 0 : 1 + Math.floor(rand() * 5);
        const picked = new Set<string>();
        for (let i = 0; i < count && program.length; i++)
          picked.add(weighted(program, (s) => appeal.get(s.id)!).id);
        return [...picked].map((sessionId) => ({
          attendeeId: p.id,
          sessionId,
          createdAt: new Date(Math.min(p.createdAt.getTime() + rand() * 2 * DAY, now - 30_000)),
        }));
      });
      if (saves.length) await db.insert(scheduleItems).values(saves);
      console.log(`"${slug}": ${people.length} demo attendees, ${saves.length} saves`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
