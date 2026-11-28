export const ATTENDEES_REPOSITORY = Symbol('ATTENDEES_REPOSITORY');

export interface AttendeeIdentity {
  id: string;
  eventId: string;
}

export interface AttendeesRepository {
  create(eventId: string, tokenHash: string): Promise<AttendeeIdentity>;
  findByTokenHash(tokenHash: string): Promise<AttendeeIdentity | null>;
  sessionBelongsToEvent(eventId: string, sessionId: string): Promise<boolean>;
  listSchedule(attendeeId: string): Promise<string[]>;
  /** Idempotent. */
  addToSchedule(attendeeId: string, sessionId: string): Promise<void>;
  removeFromSchedule(attendeeId: string, sessionId: string): Promise<void>;
}
