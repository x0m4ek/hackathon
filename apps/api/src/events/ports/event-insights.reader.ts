export const EVENT_INSIGHTS_READER = Symbol('EVENT_INSIGHTS_READER');

export interface EventInsightsReader {
  attendeeCount(eventId: string): Promise<number>;
  starCounts(eventId: string): Promise<{ sessionId: string; count: number }[]>;
}
