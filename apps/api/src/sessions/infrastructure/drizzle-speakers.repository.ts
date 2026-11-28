import type { CreateSpeakerInput, Speaker, UpdateSpeakerInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DB, type Database, toSpeaker } from '../../database';
import { speakers } from '../../database/schema';
import type { SpeakersRepository } from '../ports/speakers.repository';

@Injectable()
export class DrizzleSpeakersRepository implements SpeakersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async keysForEvent(eventId: string): Promise<Set<string>> {
    const rows = await this.db
      .select({ key: speakers.key })
      .from(speakers)
      .where(eq(speakers.eventId, eventId));
    return new Set(rows.map((r) => r.key));
  }

  async create(eventId: string, key: string, input: CreateSpeakerInput): Promise<Speaker> {
    const [row] = await this.db
      .insert(speakers)
      .values({ ...input, eventId, key })
      .returning();
    return toSpeaker(row!);
  }

  async update(
    eventId: string,
    speakerId: string,
    input: UpdateSpeakerInput,
  ): Promise<Speaker | null> {
    const [row] = await this.db
      .update(speakers)
      .set(input)
      .where(and(eq(speakers.eventId, eventId), eq(speakers.id, speakerId)))
      .returning();
    return row ? toSpeaker(row) : null;
  }

  async delete(eventId: string, speakerId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(speakers)
      .where(and(eq(speakers.eventId, eventId), eq(speakers.id, speakerId)))
      .returning({ id: speakers.id });
    return deleted.length > 0;
  }
}
