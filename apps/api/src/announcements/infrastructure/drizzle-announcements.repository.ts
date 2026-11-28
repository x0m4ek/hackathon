import type { Announcement, CreateAnnouncementInput, LocalizedText } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DB, type Database, toAnnouncement } from '../../database';
import { announcements, sessions } from '../../database/schema';
import type { AnnouncementsRepository } from '../ports/announcements.repository';

@Injectable()
export class DrizzleAnnouncementsRepository implements AnnouncementsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(eventId: string, input: CreateAnnouncementInput): Promise<Announcement> {
    const [row] = await this.db
      .insert(announcements)
      .values({ ...input, eventId })
      .returning();
    return toAnnouncement(row!);
  }

  async delete(eventId: string, announcementId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(announcements)
      .where(and(eq(announcements.eventId, eventId), eq(announcements.id, announcementId)))
      .returning({ id: announcements.id });
    return deleted.length > 0;
  }

  async sessionTitle(eventId: string, sessionId: string): Promise<LocalizedText | null> {
    const [row] = await this.db
      .select({ title: sessions.title })
      .from(sessions)
      .where(and(eq(sessions.eventId, eventId), eq(sessions.id, sessionId)));
    return row?.title ?? null;
  }
}
