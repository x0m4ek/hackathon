import type { CreateRoomInput, Room, UpdateRoomInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DB, type Database, isForeignKeyViolation, toRoom } from '../../database';
import { rooms } from '../../database/schema';
import type { RoomsRepository } from '../ports/rooms.repository';

@Injectable()
export class DrizzleRoomsRepository implements RoomsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async keysForEvent(eventId: string): Promise<Set<string>> {
    const rows = await this.db
      .select({ key: rooms.key })
      .from(rooms)
      .where(eq(rooms.eventId, eventId));
    return new Set(rows.map((r) => r.key));
  }

  async create(eventId: string, key: string, input: CreateRoomInput): Promise<Room> {
    const [row] = await this.db
      .insert(rooms)
      .values({ ...input, eventId, key })
      .returning();
    return toRoom(row!);
  }

  async update(eventId: string, roomId: string, input: UpdateRoomInput): Promise<Room | null> {
    const [row] = await this.db
      .update(rooms)
      .set(input)
      .where(and(eq(rooms.eventId, eventId), eq(rooms.id, roomId)))
      .returning();
    return row ? toRoom(row) : null;
  }

  async delete(eventId: string, roomId: string): Promise<'deleted' | 'not_found' | 'in_use'> {
    try {
      const deleted = await this.db
        .delete(rooms)
        .where(and(eq(rooms.eventId, eventId), eq(rooms.id, roomId)))
        .returning({ id: rooms.id });
      return deleted.length > 0 ? 'deleted' : 'not_found';
    } catch (error) {
      if (isForeignKeyViolation(error)) return 'in_use';
      throw error;
    }
  }
}
