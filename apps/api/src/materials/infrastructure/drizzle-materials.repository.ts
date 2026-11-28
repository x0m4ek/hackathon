import type {
  EventPhoto,
  Material,
  UpdateMaterialInput,
  UpdatePhotoInput,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, getTableColumns, sql } from 'drizzle-orm';
import { DB, type Database, isForeignKeyViolation } from '../../database';
import {
  type EventPhotoRow,
  type SessionMaterialRow,
  eventPhotos,
  events,
  sessionMaterials,
  sessions,
} from '../../database/schema';
import type { MaterialsRepository, NewMaterial, NewPhoto } from '../ports/materials.repository';

const toMaterial = (row: SessionMaterialRow): Material => ({
  id: row.id,
  sessionId: row.sessionId,
  kind: row.kind,
  title: row.title,
  url: row.url,
  mime: row.mime,
  sizeBytes: row.sizeBytes,
  sortOrder: row.sortOrder,
  createdAt: row.createdAt.toISOString(),
});

const toPhoto = (row: EventPhotoRow): EventPhoto => ({
  id: row.id,
  eventId: row.eventId,
  url: row.url,
  caption: row.caption,
  sortOrder: row.sortOrder,
  createdAt: row.createdAt.toISOString(),
});

@Injectable()
export class DrizzleMaterialsRepository implements MaterialsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  private async eventIdForSlug(slug: string): Promise<string | null> {
    const [row] = await this.db.select({ id: events.id }).from(events).where(eq(events.slug, slug));
    return row?.id ?? null;
  }

  async listByEventSlug(slug: string): Promise<Material[] | null> {
    const eventId = await this.eventIdForSlug(slug);
    if (!eventId) return null;
    const rows = await this.db
      .select(getTableColumns(sessionMaterials))
      .from(sessionMaterials)
      .innerJoin(sessions, eq(sessions.id, sessionMaterials.sessionId))
      .where(eq(sessions.eventId, eventId))
      .orderBy(
        asc(sessions.startsAt),
        asc(sessions.id),
        asc(sessionMaterials.sortOrder),
        asc(sessionMaterials.createdAt),
      );
    return rows.map(toMaterial);
  }

  async listBySession(sessionId: string): Promise<Material[] | null> {
    const [session] = await this.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.id, sessionId));
    if (!session) return null;
    const rows = await this.db
      .select()
      .from(sessionMaterials)
      .where(eq(sessionMaterials.sessionId, sessionId))
      .orderBy(asc(sessionMaterials.sortOrder), asc(sessionMaterials.createdAt));
    return rows.map(toMaterial);
  }

  async create(sessionId: string, input: NewMaterial): Promise<Material | null> {
    try {
      const [row] = await this.db
        .insert(sessionMaterials)
        .values({
          ...input,
          sessionId,
          sortOrder: sql`(select coalesce(max(${sessionMaterials.sortOrder}) + 1, 0) from ${sessionMaterials} where ${sessionMaterials.sessionId} = ${sessionId})`,
        })
        .returning();
      return toMaterial(row!);
    } catch (error) {
      if (isForeignKeyViolation(error)) return null;
      throw error;
    }
  }

  async update(id: string, input: UpdateMaterialInput): Promise<Material | null> {
    if (Object.keys(input).length === 0) {
      const [row] = await this.db
        .select()
        .from(sessionMaterials)
        .where(eq(sessionMaterials.id, id));
      return row ? toMaterial(row) : null;
    }
    const [row] = await this.db
      .update(sessionMaterials)
      .set(input)
      .where(eq(sessionMaterials.id, id))
      .returning();
    return row ? toMaterial(row) : null;
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(sessionMaterials)
      .where(eq(sessionMaterials.id, id))
      .returning({ id: sessionMaterials.id });
    return deleted.length > 0;
  }

  async listPhotosByEventSlug(slug: string): Promise<EventPhoto[] | null> {
    const eventId = await this.eventIdForSlug(slug);
    return eventId ? this.photosOf(eventId) : null;
  }

  async listPhotos(eventId: string): Promise<EventPhoto[] | null> {
    const [event] = await this.db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.id, eventId));
    return event ? this.photosOf(eventId) : null;
  }

  private async photosOf(eventId: string): Promise<EventPhoto[]> {
    const rows = await this.db
      .select()
      .from(eventPhotos)
      .where(eq(eventPhotos.eventId, eventId))
      .orderBy(asc(eventPhotos.sortOrder), asc(eventPhotos.createdAt));
    return rows.map(toPhoto);
  }

  async addPhotos(eventId: string, photos: NewPhoto[]): Promise<EventPhoto[] | null> {
    // ponytail: concurrent batches can share sort orders; createdAt breaks the tie.
    const [{ next }] = (await this.db
      .select({ next: sql<number>`coalesce(max(${eventPhotos.sortOrder}) + 1, 0)::int` })
      .from(eventPhotos)
      .where(eq(eventPhotos.eventId, eventId))) as [{ next: number }];
    try {
      const rows = await this.db
        .insert(eventPhotos)
        .values(photos.map((p, i) => ({ ...p, eventId, sortOrder: next + i })))
        .returning();
      return rows.sort((a, b) => a.sortOrder - b.sortOrder).map(toPhoto);
    } catch (error) {
      if (isForeignKeyViolation(error)) return null;
      throw error;
    }
  }

  async updatePhoto(id: string, input: UpdatePhotoInput): Promise<EventPhoto | null> {
    if (Object.keys(input).length === 0) {
      const [row] = await this.db.select().from(eventPhotos).where(eq(eventPhotos.id, id));
      return row ? toPhoto(row) : null;
    }
    const [row] = await this.db
      .update(eventPhotos)
      .set(input)
      .where(eq(eventPhotos.id, id))
      .returning();
    return row ? toPhoto(row) : null;
  }

  async deletePhoto(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(eventPhotos)
      .where(eq(eventPhotos.id, id))
      .returning({ id: eventPhotos.id });
    return deleted.length > 0;
  }
}
