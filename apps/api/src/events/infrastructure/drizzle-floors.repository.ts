import type { CreateFloorInput, Floor, UpdateFloorInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import { DB, type Database, toFloor } from '../../database';
import { floors, rooms } from '../../database/schema';
import type { FloorsRepository } from '../ports/floors.repository';

@Injectable()
export class DrizzleFloorsRepository implements FloorsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async keysForEvent(eventId: string): Promise<Set<string>> {
    const rows = await this.db
      .select({ key: floors.key })
      .from(floors)
      .where(eq(floors.eventId, eventId));
    return new Set(rows.map((r) => r.key));
  }

  async belongsToEvent(eventId: string, floorId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ n: count() })
      .from(floors)
      .where(and(eq(floors.eventId, eventId), eq(floors.id, floorId)));
    return (row?.n ?? 0) > 0;
  }

  async create(eventId: string, key: string, input: CreateFloorInput): Promise<Floor> {
    const [row] = await this.db
      .insert(floors)
      .values({ ...input, eventId, key })
      .returning();
    return toFloor(row!);
  }

  async update(eventId: string, floorId: string, input: UpdateFloorInput): Promise<Floor | null> {
    const [row] = await this.db
      .update(floors)
      .set(input)
      .where(and(eq(floors.eventId, eventId), eq(floors.id, floorId)))
      .returning();
    return row ? toFloor(row) : null;
  }

  /** Deletes the floor and un-places its rooms (an area without a floor would be meaningless). */
  delete(eventId: string, floorId: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await tx
        .update(rooms)
        .set({ floorId: null, area: null })
        .where(and(eq(rooms.eventId, eventId), eq(rooms.floorId, floorId)));
      const deleted = await tx
        .delete(floors)
        .where(and(eq(floors.eventId, eventId), eq(floors.id, floorId)))
        .returning({ id: floors.id });
      return deleted.length > 0;
    });
  }
}
