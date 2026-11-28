import type { EventStats } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { EVENT_INSIGHTS_READER, type EventInsightsReader } from '../ports/event-insights.reader';
import { EventsService } from './events.service';

@Injectable()
export class EventInsightsService {
  constructor(
    @Inject(EVENT_INSIGHTS_READER) private readonly reader: EventInsightsReader,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
  ) {}

  async stats(eventId: string): Promise<EventStats> {
    await this.events.require(eventId);
    const [attendees, online, stars] = await Promise.all([
      this.reader.attendeeCount(eventId),
      this.realtime.onlineCount(eventId),
      this.reader.starCounts(eventId),
    ]);
    return { attendees, online, stars };
  }
}
