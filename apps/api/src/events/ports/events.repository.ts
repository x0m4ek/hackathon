import type { CreateEventInput, Event, UpdateEventInput } from '@eventloop/shared';

export const EVENTS_REPOSITORY = Symbol('EVENTS_REPOSITORY');

export interface EventsRepository {
  list(opts?: { publishedOnly?: boolean }): Promise<Event[]>;
  findById(id: string): Promise<Event | null>;
  findBySlug(slug: string): Promise<Event | null>;
  /** Returns null when the slug is already taken. */
  create(input: CreateEventInput): Promise<Event | null>;
  /** Returns null when the event does not exist, `slug_taken` on a slug conflict. */
  update(id: string, input: UpdateEventInput): Promise<Event | null | 'slug_taken'>;
  delete(id: string): Promise<boolean>;
  setClock(
    id: string,
    clock: { simulatedNow: Date | null; simulatedSetAt: Date | null },
  ): Promise<Event | null>;
}
