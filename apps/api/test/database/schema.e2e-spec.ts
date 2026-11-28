import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb, resetDb } from '../db';
import { events, rooms, sessions } from '../../src/database/schema';

const { db, close } = createTestDb();

async function insertEvent() {
  const [event] = await db
    .insert(events)
    .values({
      slug: 'demo',
      name: { en: 'Demo', sk: '' },
      startsAt: new Date('2027-05-12T07:00:00Z'),
      endsAt: new Date('2027-05-12T15:00:00Z'),
      timezone: 'Europe/Bratislava',
      venueName: 'TUKE',
    })
    .returning();
  return event!;
}

describe('database schema', () => {
  beforeEach(() => resetDb(db));
  afterAll(() => close());

  it('rejects two rooms with the same key in one event', async () => {
    const event = await insertEvent();
    await db.insert(rooms).values({ eventId: event.id, key: 'hall', name: { en: 'Hall', sk: '' } });
    await expect(
      db.insert(rooms).values({ eventId: event.id, key: 'hall', name: { en: 'Hall 2', sk: '' } }),
    ).rejects.toThrow();
  });

  it('deletes sessions together with their event', async () => {
    const event = await insertEvent();
    const [room] = await db
      .insert(rooms)
      .values({ eventId: event.id, key: 'hall', name: { en: 'Hall', sk: '' } })
      .returning();
    await db.insert(sessions).values({
      eventId: event.id,
      key: 'keynote',
      roomId: room!.id,
      title: { en: 'Keynote', sk: '' },
      kind: 'keynote',
      startsAt: new Date('2027-05-12T07:00:00Z'),
      endsAt: new Date('2027-05-12T09:00:00Z'),
    });

    await db.delete(events).where(eq(events.id, event.id));

    expect(await db.select().from(sessions)).toHaveLength(0);
  });
});
