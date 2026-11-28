import type { Announcement, CreateAnnouncementInput } from '@eventloop/shared';

export const ANNOUNCEMENTS_REPOSITORY = Symbol('ANNOUNCEMENTS_REPOSITORY');

export interface AnnouncementsRepository {
  create(eventId: string, input: CreateAnnouncementInput): Promise<Announcement>;
  delete(eventId: string, announcementId: string): Promise<boolean>;
}
