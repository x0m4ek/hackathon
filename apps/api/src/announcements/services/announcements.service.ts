import type { Announcement, CreateAnnouncementInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EmailService } from '../../email';
import { EventsService } from '../../events';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { AnnouncementNotFoundError } from '../errors/announcement-not-found.error';
import { AnnouncementSessionError } from '../errors/announcement-session.error';
import {
  ANNOUNCEMENTS_REPOSITORY,
  type AnnouncementsRepository,
} from '../ports/announcements.repository';

@Injectable()
export class AnnouncementsService {
  constructor(
    @Inject(ANNOUNCEMENTS_REPOSITORY) private readonly announcements: AnnouncementsRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
    private readonly email: EmailService,
  ) {}

  async create(eventId: string, input: CreateAnnouncementInput): Promise<Announcement> {
    await this.events.require(eventId);
    const sessionTitle = input.sessionId
      ? await this.announcements.sessionTitle(eventId, input.sessionId)
      : null;
    if (input.sessionId && !sessionTitle) throw new AnnouncementSessionError();
    const announcement = await this.announcements.create(eventId, input);
    this.realtime.toEvent(eventId, 'announcement.created', { announcement });
    // Not awaited: the email copy must never slow down or fail the live announcement.
    if (input.email)
      void this.email.emailAnnouncement(eventId, input.message, input.level, sessionTitle);
    return announcement;
  }

  async delete(eventId: string, announcementId: string): Promise<void> {
    if (!(await this.announcements.delete(eventId, announcementId)))
      throw new AnnouncementNotFoundError();
    this.realtime.toEvent(eventId, 'event.updated', { eventId });
  }
}
