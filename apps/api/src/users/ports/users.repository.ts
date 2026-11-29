import type { AttendanceStatus, Locale, PublicUser, UserEvent } from '@eventloop/shared';

export interface UserActivity {
  going: number;
  attended: number;
  favorites: number;
}

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string | null;
  googleSub: string | null;
  firstName: string;
  lastName: string;
  country: string | null;
  photoUrl: string | null;
  locale: Locale;
  remindersEnabled: boolean;
  marketingOptIn: boolean;
  createdAt: Date;
}

export type NewUser = Pick<
  UserRecord,
  'email' | 'passwordHash' | 'googleSub' | 'firstName' | 'lastName' | 'photoUrl'
> &
  Partial<Pick<UserRecord, 'locale' | 'marketingOptIn'>>;
export type UserPatch = Partial<
  Pick<
    UserRecord,
    | 'firstName'
    | 'lastName'
    | 'country'
    | 'photoUrl'
    | 'googleSub'
    | 'locale'
    | 'remindersEnabled'
    | 'marketingOptIn'
  >
>;

export interface DeviceRecord {
  id: string;
  checkedInAt: Date | null;
  userId: string | null;
}

/** What check-in and RSVP need to know about an event. */
export interface ParticipationEvent {
  id: string;
  startsAt: Date;
  endsAt: Date;
  checkinCode: string;
}

export interface UsersRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByGoogleSub(sub: string): Promise<UserRecord | null>;
  /** Returns null when the email (or Google account) is taken. */
  create(input: NewUser): Promise<UserRecord | null>;
  update(id: string, patch: UserPatch): Promise<UserRecord | null>;

  findEventBySlug(slug: string): Promise<ParticipationEvent | null>;
  findEventById(id: string): Promise<ParticipationEvent | null>;
  setCheckinCode(eventId: string, code: string): Promise<void>;

  /** Returns false when the event does not exist. */
  addFavorite(userId: string, eventId: string): Promise<boolean>;
  removeFavorite(userId: string, eventId: string): Promise<void>;
  isFavorite(userId: string, eventId: string): Promise<boolean>;
  /** Published favorites, most recently saved first. */
  favoriteEvents(userId: string): Promise<UserEvent[]>;

  attendance(userId: string, eventId: string): Promise<AttendanceStatus | null>;
  /** Sets `going` unless the user already attended. */
  markGoing(userId: string, eventId: string): Promise<void>;
  /** Removes `going`; `attended` stays. */
  unmarkGoing(userId: string, eventId: string): Promise<void>;
  markAttended(userId: string, eventId: string): Promise<void>;
  /** Published events the user is going to or attended, newest event first. */
  attendedEvents(userId: string): Promise<UserEvent[]>;
  /** `attended` counts checked-in users plus devices that scanned without an account. */
  attendanceCounts(eventId: string): Promise<{ going: number; attended: number }>;
  /** This event's anonymous attendee (device) with that token hash. */
  findDevice(eventId: string, tokenHash: string): Promise<DeviceRecord | null>;
  /** Sets the device's check-in time unless it already has one; true when it was set now. */
  checkInDevice(deviceId: string): Promise<boolean>;
  /** The device's scan now belongs to this user (counted once, as the user). */
  linkDevice(deviceId: string, userId: string): Promise<void>;
  /** Most recent first. */
  participants(
    eventId: string,
    limit: number,
  ): Promise<Array<PublicUser & { status: AttendanceStatus }>>;

  /** Admin: every user, newest first, with activity counts. */
  listWithActivity(): Promise<Array<UserRecord & UserActivity>>;
  activity(userId: string): Promise<UserActivity>;
  /** Admin: like attendedEvents / favoriteEvents but unpublished events included. */
  allAttendance(userId: string): Promise<UserEvent[]>;
  allFavorites(userId: string): Promise<UserEvent[]>;
  /** Returns false when the user does not exist. */
  remove(userId: string): Promise<boolean>;
}
