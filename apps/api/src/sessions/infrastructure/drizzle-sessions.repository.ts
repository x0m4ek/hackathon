import type { CreateSessionInput, Session } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, inArray } from 'drizzle-orm';
import { DB, type Database, toSession } from '../../database';
import { rooms, sessionSpeakers, sessions, speakers } from '../../database/schema';
import type { SessionPatch, SessionsRepository } from '../ports/sessions.repository';

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

@Injectable()
export class DrizzleSessionsRepository implements SessionsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async keysForEvent(eventId: string): Promise<Set<string>> {
    const rows = await this.db
      .select({ key: sessions.key })
      .from(sessions)
      .where(eq(sessions.eventId, eventId));
    return new Set(rows.map((r) => r.key));
  }

  findById(eventId: string, sessionId: string): Promise<Session | null> {
    return this.load(this.db, eventId, sessionId);
  }

  async roomBelongsToEvent(eventId: string, roomId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ n: count() })
      .from(rooms)
      .where(and(eq(rooms.eventId, eventId), eq(rooms.id, roomId)));
    return (row?.n ?? 0) > 0;
  }

  async speakersBelongToEvent(eventId: string, speakerIds: string[]): Promise<boolean> {
    const unique = [...new Set(speakerIds)];
    if (unique.length === 0) return true;
    const [row] = await this.db
      .select({ n: count() })
      .from(speakers)
      .where(and(eq(speakers.eventId, eventId), inArray(speakers.id, unique)));
    return row?.n === unique.length;
  }

  create(eventId: string, key: string, input: CreateSessionInput): Promise<Session> {
    const { speakerIds, startsAt, endsAt, ...fields } = input;
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(sessions)
        .values({ ...fields, eventId, key, startsAt: new Date(startsAt), endsAt: new Date(endsAt) })
        .returning();
      await this.replaceSpeakers(tx, row!.id, speakerIds);
      return toSession(row!, [...new Set(speakerIds)]);
    });
  }

  update(eventId: string, sessionId: string, patch: SessionPatch): Promise<Session | null> {
    const { speakerIds, startsAt, endsAt, ...fields } = patch;
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(sessions)
        .set({
          ...fields,
          ...(startsAt && { startsAt: new Date(startsAt) }),
          ...(endsAt && { endsAt: new Date(endsAt) }),
          updatedAt: new Date(),
        })
        .where(and(eq(sessions.eventId, eventId), eq(sessions.id, sessionId)))
        .returning({ id: sessions.id });
      if (!row) return null;
      if (speakerIds) await this.replaceSpeakers(tx, sessionId, speakerIds);
      return this.load(tx, eventId, sessionId);
    });
  }

  async delete(eventId: string, sessionId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(sessions)
      .where(and(eq(sessions.eventId, eventId), eq(sessions.id, sessionId)))
      .returning({ id: sessions.id });
    return deleted.length > 0;
  }

  private async replaceSpeakers(tx: Tx, sessionId: string, speakerIds: string[]): Promise<void> {
    await tx.delete(sessionSpeakers).where(eq(sessionSpeakers.sessionId, sessionId));
    const unique = [...new Set(speakerIds)];
    if (unique.length) {
      await tx
        .insert(sessionSpeakers)
        .values(unique.map((speakerId) => ({ sessionId, speakerId })));
    }
  }

  private async load(
    db: Database | Tx,
    eventId: string,
    sessionId: string,
  ): Promise<Session | null> {
    const [row] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.eventId, eventId), eq(sessions.id, sessionId)));
    if (!row) return null;
    const links = await db
      .select({ speakerId: sessionSpeakers.speakerId })
      .from(sessionSpeakers)
      .where(eq(sessionSpeakers.sessionId, sessionId));
    return toSession(
      row,
      links.map((l) => l.speakerId),
    );
  }
}
