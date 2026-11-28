import type { EventConfig } from '@eventloop/shared';

export const EVENT_INSIGHTS_READER = Symbol('EVENT_INSIGHTS_READER');

export interface EventInsightsReader {
  attendeeCount(eventId: string): Promise<number>;
  starCounts(eventId: string): Promise<{ sessionId: string; count: number }[]>;
  /** The event as a re-importable config, or null when it does not exist. */
  exportConfig(eventId: string): Promise<EventConfig | null>;
}
