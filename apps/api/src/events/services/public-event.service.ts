import type { PublicEvent } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventNotFoundError } from '../errors/event.errors';
import { PUBLIC_EVENT_READER, type PublicEventReader } from '../ports/public-event.reader';

@Injectable()
export class PublicEventService {
  constructor(@Inject(PUBLIC_EVENT_READER) private readonly reader: PublicEventReader) {}

  async getBySlug(slug: string): Promise<PublicEvent> {
    const event = await this.reader.getBySlug(slug);
    if (!event) throw new EventNotFoundError();
    return event;
  }
}
