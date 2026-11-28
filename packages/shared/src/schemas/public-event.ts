import { z } from 'zod';
import { AnnouncementSchema } from './announcement.js';
import { EventSchema } from './event.js';
import { FloorSchema } from './map.js';
import { RoomSchema } from './room.js';
import { SessionSchema } from './session.js';
import { SpeakerSchema } from './speaker.js';

/** Everything an attendee screen needs, fetched in one request. */
export const PublicEventSchema = z.object({
  event: EventSchema,
  floors: z.array(FloorSchema),
  rooms: z.array(RoomSchema),
  speakers: z.array(SpeakerSchema),
  sessions: z.array(SessionSchema),
  announcements: z.array(AnnouncementSchema),
});
export type PublicEvent = z.infer<typeof PublicEventSchema>;
