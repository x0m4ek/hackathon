import type { CreateEventInput, Event, SetClockInput, UpdateEventInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { CategoriesService } from '../../categories';
import { CLOCK, type Clock } from '../../common/clock';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { EventNotFoundError, SlugTakenError } from '../errors/event.errors';
import { EVENTS_REPOSITORY, type EventsRepository } from '../ports/events.repository';

@Injectable()
export class EventsService {
  constructor(
    @Inject(EVENTS_REPOSITORY) private readonly events: EventsRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly categories: CategoriesService,
  ) {}

  list(): Promise<Event[]> {
    return this.events.list();
  }

  /** The public directory: unpublished events stay reachable by slug only. */
  listPublished(): Promise<Event[]> {
    return this.events.list({ publishedOnly: true });
  }

  /** Loads an event or throws `EVENT_NOT_FOUND`; other modules use it to guard nested routes. */
  async require(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async requireBySlug(slug: string): Promise<Event> {
    const event = await this.events.findBySlug(slug);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async create(input: CreateEventInput): Promise<Event> {
    await this.categories.assertExists(input.categoryId);
    const event = await this.events.create(input);
    if (!event) throw new SlugTakenError(input.slug);
    return event;
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    await this.categories.assertExists(input.categoryId);
    const result = await this.events.update(id, input);
    if (result === 'slug_taken') throw new SlugTakenError(input.slug ?? '');
    if (!result) throw new EventNotFoundError();
    this.realtime.toEvent(id, 'event.updated', { eventId: id });
    return result;
  }

  async delete(id: string): Promise<void> {
    if (!(await this.events.delete(id))) throw new EventNotFoundError();
  }

  async setClock(id: string, input: SetClockInput): Promise<Event> {
    const simulatedNow = input.simulatedNow ? new Date(input.simulatedNow) : null;
    const event = await this.events.setClock(id, {
      simulatedNow,
      simulatedSetAt: simulatedNow ? this.clock.now() : null,
    });
    if (!event) throw new EventNotFoundError();
    this.realtime.toEvent(id, 'clock.updated', {
      eventId: id,
      simulatedNow: event.simulatedNow,
      simulatedSetAt: event.simulatedSetAt,
    });
    return event;
  }
}
