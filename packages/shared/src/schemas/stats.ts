import { z } from 'zod';
import { IdSchema } from './common.js';

export const EventStatsSchema = z.object({
  attendees: z.number().int(),
  /** Browser tabs connected to the event's live channel right now. */
  online: z.number().int(),
  /** Sessions with at least one star, most starred first. */
  stars: z.array(z.object({ sessionId: IdSchema, count: z.number().int() })),
});
export type EventStats = z.infer<typeof EventStatsSchema>;
