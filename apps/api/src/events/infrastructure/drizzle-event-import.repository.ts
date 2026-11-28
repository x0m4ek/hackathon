import type { EventConfig } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, notInArray } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { DB, type Database } from '../../database';
import { events, rooms, sessionSpeakers, sessions, speakers } from '../../database/schema';
import type { EventImportRepository, ImportResult } from '../ports/event-import.repository';

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
type KeyedTable = PgTable & { id: PgColumn; key: PgColumn; eventId: PgColumn };

@Injectable()
export class DrizzleEventImportRepository implements EventImportRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  importConfig(config: EventConfig): Promise<ImportResult> {
    return this.db.transaction(async (tx) => {
      const counts = { created: 0, updated: 0, deleted: 0 };
      const track = (existed: boolean) => (existed ? counts.updated++ : counts.created++);

      const {
        rooms: roomConfigs,
        speakers: speakerConfigs,
        sessions: sessionConfigs,
        ...eventFields
      } = config;
      const eventValues = {
        ...eventFields,
        startsAt: new Date(eventFields.startsAt),
        endsAt: new Date(eventFields.endsAt),
      };
      const [existingEvent] = await tx
        .select({ id: events.id })
        .from(events)
        .where(eq(events.slug, config.slug));
      track(Boolean(existingEvent));
      const [event] = await tx
        .insert(events)
        .values(eventValues)
        .onConflictDoUpdate({ target: events.slug, set: { ...eventValues, updatedAt: new Date() } })
        .returning({ id: events.id });
      const eventId = event!.id;

      const roomIds = await this.existingKeys(tx, rooms, eventId);
      for (const { key, ...room } of roomConfigs) {
        track(roomIds.has(key));
        const [row] = await tx
          .insert(rooms)
          .values({ ...room, eventId, key })
          .onConflictDoUpdate({ target: [rooms.eventId, rooms.key], set: room })
          .returning({ id: rooms.id });
        roomIds.set(key, row!.id);
      }

      const speakerIds = await this.existingKeys(tx, speakers, eventId);
      for (const { key, ...speaker } of speakerConfigs) {
        track(speakerIds.has(key));
        const [row] = await tx
          .insert(speakers)
          .values({ ...speaker, eventId, key })
          .onConflictDoUpdate({ target: [speakers.eventId, speakers.key], set: speaker })
          .returning({ id: speakers.id });
        speakerIds.set(key, row!.id);
      }

      const sessionIds = await this.existingKeys(tx, sessions, eventId);
      for (const { key, roomKey, speakerKeys, startsAt, endsAt, ...session } of sessionConfigs) {
        track(sessionIds.has(key));
        const values = {
          ...session,
          roomId: roomIds.get(roomKey)!,
          startsAt: new Date(startsAt),
          endsAt: new Date(endsAt),
        };
        const [row] = await tx
          .insert(sessions)
          .values({ ...values, eventId, key })
          .onConflictDoUpdate({
            target: [sessions.eventId, sessions.key],
            set: { ...values, updatedAt: new Date() },
          })
          .returning({ id: sessions.id });
        await tx.delete(sessionSpeakers).where(eq(sessionSpeakers.sessionId, row!.id));
        const links = [...new Set(speakerKeys)].map((k) => ({
          sessionId: row!.id,
          speakerId: speakerIds.get(k)!,
        }));
        if (links.length) await tx.insert(sessionSpeakers).values(links);
      }

      // Sessions go first: rooms cannot be deleted while sessions still point at them.
      counts.deleted += await this.deleteMissing(
        tx,
        sessions,
        eventId,
        sessionConfigs.map((s) => s.key),
      );
      counts.deleted += await this.deleteMissing(
        tx,
        speakers,
        eventId,
        speakerConfigs.map((s) => s.key),
      );
      counts.deleted += await this.deleteMissing(
        tx,
        rooms,
        eventId,
        roomConfigs.map((r) => r.key),
      );

      return { eventId, ...counts };
    });
  }

  private async existingKeys(
    tx: Tx,
    table: KeyedTable,
    eventId: string,
  ): Promise<Map<string, string>> {
    const rows = (await tx
      .select({ id: table.id, key: table.key })
      .from(table)
      .where(eq(table.eventId, eventId))) as { id: string; key: string }[];
    return new Map(rows.map((r) => [r.key, r.id]));
  }

  private async deleteMissing(
    tx: Tx,
    table: KeyedTable,
    eventId: string,
    keepKeys: string[],
  ): Promise<number> {
    const condition = keepKeys.length
      ? and(eq(table.eventId, eventId), notInArray(table.key, keepKeys))
      : eq(table.eventId, eventId);
    const deleted = await tx.delete(table).where(condition).returning({ id: table.id });
    return deleted.length;
  }
}
