import type { Announcement } from './schemas/announcement.js';
import type { Session } from './schemas/session.js';

export const SOCKET_EVENTS = {
  join: 'event:join',
  leave: 'event:leave',
  sessionUpdated: 'session.updated',
  sessionDeleted: 'session.deleted',
  announcementCreated: 'announcement.created',
  clockUpdated: 'clock.updated',
  eventUpdated: 'event.updated',
} as const;

export interface ServerToClientEvents {
  'session.updated': (payload: { session: Session }) => void;
  'session.deleted': (payload: { sessionId: string }) => void;
  'announcement.created': (payload: { announcement: Announcement }) => void;
  'clock.updated': (payload: {
    eventId: string;
    simulatedNow: string | null;
    simulatedSetAt: string | null;
  }) => void;
  /** Rooms, speakers, event details or announcements changed: clients refetch the event. */
  'event.updated': (payload: { eventId: string }) => void;
}

export interface ClientToServerEvents {
  'event:join': (payload: { eventId: string }) => void;
  'event:leave': (payload: { eventId: string }) => void;
}

export type ServerEventName = keyof ServerToClientEvents;
export type ServerEventPayload<E extends ServerEventName> = Parameters<ServerToClientEvents[E]>[0];

export const eventRoom = (eventId: string): string => `event:${eventId}`;
