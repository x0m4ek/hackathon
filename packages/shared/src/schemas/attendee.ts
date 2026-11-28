import { z } from 'zod';
import { IdSchema } from './common.js';

export const CreateAttendeeResult = z.object({ attendeeId: IdSchema, token: z.string() });
export type CreateAttendeeResult = z.infer<typeof CreateAttendeeResult>;

export const ScheduleResult = z.object({ sessionIds: z.array(IdSchema) });
export type ScheduleResult = z.infer<typeof ScheduleResult>;
