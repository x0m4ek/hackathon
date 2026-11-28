import type { CreateEventInput, Event, UpdateEventInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DB, type Database, isUniqueViolation, toEvent } from '../../database';
import { events } from '../../database/schema';
import type { EventsRepository } from '../ports/events.repository';

const toDates = (input: UpdateEventInput) => ({
  ...input,
  startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
  endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
});

@Injectable()
export class DrizzleEventsRepository implements EventsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list({ publishedOnly = false } = {}): Promise<Event[]> {
    const rows = await this.db
      .select()
      .from(events)
      .where(publishedOnly ? eq(events.published, true) : undefined)
      .orderBy(asc(events.startsAt));
    return rows.map(toEvent);
  }

  async findById(id: string): Promise<Event | null> {
    const [row] = await this.db.select().from(events).where(eq(events.id, id));
    return row ? toEvent(row) : null;
  }

  async findBySlug(slug: string): Promise<Event | null> {
    const [row] = await this.db.select().from(events).where(eq(events.slug, slug));
    return row ? toEvent(row) : null;
  }

  async create(input: CreateEventInput): Promise<Event | null> {
    try {
      const [row] = await this.db
        .insert(events)
        .values({ ...input, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt) })
        .returning();
      return toEvent(row!);
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  async update(id: string, input: UpdateEventInput): Promise<Event | null | 'slug_taken'> {
    try {
      const [row] = await this.db
        .update(events)
        .set(toDates(input))
        .where(eq(events.id, id))
        .returning();
      return row ? toEvent(row) : null;
    } catch (error) {
      if (isUniqueViolation(error)) return 'slug_taken';
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(events)
      .where(eq(events.id, id))
      .returning({ id: events.id });
    return deleted.length > 0;
  }

  async setClock(
    id: string,
    clock: { simulatedNow: Date | null; simulatedSetAt: Date | null },
  ): Promise<Event | null> {
    const [row] = await this.db.update(events).set(clock).where(eq(events.id, id)).returning();
    return row ? toEvent(row) : null;
  }
}
