import type { Announcement, CreateAnnouncementInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventsService } from '../../events';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { AnnouncementNotFoundError } from '../errors/announcement-not-found.error';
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
  ) {}

  async create(eventId: string, input: CreateAnnouncementInput): Promise<Announcement> {
    await this.events.require(eventId);
    const announcement = await this.announcements.create(eventId, input);
    this.realtime.toEvent(eventId, 'announcement.created', { announcement });
    return announcement;
  }

  async delete(eventId: string, announcementId: string): Promise<void> {
    if (!(await this.announcements.delete(eventId, announcementId)))
      throw new AnnouncementNotFoundError();
    this.realtime.toEvent(eventId, 'event.updated', { eventId });
  }
}
