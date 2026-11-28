import type {
  CreateSessionInput,
  Session,
  SessionStatus,
  UpdateSessionInput,
} from '@eventloop/shared';

export const SESSIONS_REPOSITORY = Symbol('SESSIONS_REPOSITORY');

export type SessionPatch = UpdateSessionInput & { status?: SessionStatus };

export interface SessionsRepository {
  keysForEvent(eventId: string): Promise<Set<string>>;
  findById(eventId: string, sessionId: string): Promise<Session | null>;
  roomBelongsToEvent(eventId: string, roomId: string): Promise<boolean>;
  /** True when every id is a speaker of this event. */
  speakersBelongToEvent(eventId: string, speakerIds: string[]): Promise<boolean>;
  /** Inserts the session and its speaker links atomically. */
  create(eventId: string, key: string, input: CreateSessionInput): Promise<Session>;
  /** Updates fields; replaces speaker links when `speakerIds` is given. */
  update(eventId: string, sessionId: string, patch: SessionPatch): Promise<Session | null>;
  delete(eventId: string, sessionId: string): Promise<boolean>;
}
