import type { Announcement, Event, Floor, Room, Session, Speaker } from '@eventloop/shared';
import type {
  AnnouncementRow,
  EventRow,
  FloorRow,
  RoomRow,
  SessionRow,
  SpeakerRow,
} from './schema';

const iso = (date: Date): string => date.toISOString();
const isoOrNull = (date: Date | null): string | null => (date ? date.toISOString() : null);

/** Row → API shape mappers, shared by every module's infrastructure layer. */
export const toEvent = (row: EventRow): Event => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  description: row.description,
  startsAt: iso(row.startsAt),
  endsAt: iso(row.endsAt),
  timezone: row.timezone,
  venueName: row.venueName,
  venueAddress: row.venueAddress,
  defaultLocale: row.defaultLocale,
  simulatedNow: isoOrNull(row.simulatedNow),
  simulatedSetAt: isoOrNull(row.simulatedSetAt),
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

export const toRoom = (row: RoomRow): Room => ({
  id: row.id,
  eventId: row.eventId,
  key: row.key,
  name: row.name,
  building: row.building,
  floor: row.floor,
  capacity: row.capacity,
  zone: row.zone,
  floorId: row.floorId,
  area: row.area,
});

export const toFloor = (row: FloorRow): Floor => ({
  id: row.id,
  eventId: row.eventId,
  key: row.key,
  name: row.name,
  level: row.level,
  planUrl: row.planUrl,
  aspect: row.aspect,
});

export const toSpeaker = (row: SpeakerRow): Speaker => ({
  id: row.id,
  eventId: row.eventId,
  key: row.key,
  name: row.name,
  title: row.title,
  company: row.company,
  bio: row.bio,
  photoUrl: row.photoUrl,
});

export const toSession = (row: SessionRow, speakerIds: string[]): Session => ({
  id: row.id,
  eventId: row.eventId,
  key: row.key,
  roomId: row.roomId,
  title: row.title,
  description: row.description,
  kind: row.kind,
  track: row.track,
  status: row.status,
  startsAt: iso(row.startsAt),
  endsAt: iso(row.endsAt),
  speakerIds,
  updatedAt: iso(row.updatedAt),
});

export const toAnnouncement = (row: AnnouncementRow): Announcement => ({
  id: row.id,
  eventId: row.eventId,
  message: row.message,
  level: row.level,
  createdAt: iso(row.createdAt),
});
