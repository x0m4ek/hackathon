import type { Announcement, CreateAnnouncementInput, LocalizedText } from '@eventloop/shared';

export const ANNOUNCEMENTS_REPOSITORY = Symbol('ANNOUNCEMENTS_REPOSITORY');

export interface AnnouncementsRepository {
  create(eventId: string, input: CreateAnnouncementInput): Promise<Announcement>;
  delete(eventId: string, announcementId: string): Promise<boolean>;
  /** The session's title when it belongs to the event, else null. */
  sessionTitle(eventId: string, sessionId: string): Promise<LocalizedText | null>;
}
