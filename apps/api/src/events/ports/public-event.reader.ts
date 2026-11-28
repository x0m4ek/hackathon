import type { PublicEvent } from '@eventloop/shared';

export const PUBLIC_EVENT_READER = Symbol('PUBLIC_EVENT_READER');

/** Read model: the whole attendee view of an event in one query batch. */
export interface PublicEventReader {
  getBySlug(slug: string): Promise<PublicEvent | null>;
}
