import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema, OptionalImageUrlSchema } from './common.js';
import { EventSchema } from './event.js';
import { LocaleSchema } from '../i18n.js';

/**
 * Public site accounts (attendees), separate from admins. Sign-up by email + password or Google.
 * Schedules stay per-device and anonymous; accounts add favorites, RSVP / check-in and profiles.
 */

const EmailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const NewPasswordSchema = z.string().min(8, 'Use at least 8 characters').max(200);
/** Max length of a first or last name; the web inputs use it as maxLength too. */
export const NAME_MAX_LENGTH = 50;
/** Letters in any script (with accents), spaces, hyphens, apostrophes and dots. */
const NAME_PATTERN = /^[\p{L}\p{M}' .\u2019-]*$/u;
const NamePart = z
  .string()
  .trim()
  .max(NAME_MAX_LENGTH, `Use at most ${NAME_MAX_LENGTH} characters`)
  .regex(NAME_PATTERN, 'Use letters, spaces, hyphens or apostrophes only');

/** ISO 3166-1 alpha-2, e.g. "SK". Display names come from Intl.DisplayNames on the client. */
export const CountryCodeSchema = z
  .string()
  .regex(/^[A-Z]{2}$/, 'Use a two-letter country code');

/** What anyone can see about a user. Never includes the email. */
export const PublicUserSchema = z.object({
  id: IdSchema,
  firstName: z.string(),
  lastName: z.string(),
  country: CountryCodeSchema.nullable(),
  photoUrl: z.string().nullable(),
});
export type PublicUser = z.infer<typeof PublicUserSchema>;

/** The signed-in user's own record. */
export const UserSchema = PublicUserSchema.extend({
  email: z.string(),
  /** True when the account can sign in with a password (false for Google-only accounts). */
  hasPassword: z.boolean(),
  createdAt: IsoDateTimeSchema,
  /** Language of the emails we send them. */
  locale: LocaleSchema,
  /** Automatic reminders before events they favorited (on by default, one-click unsubscribe). */
  remindersEnabled: z.boolean(),
  /** Consent to emails sent by organizers (invitations, news). Off by default (GDPR). */
  marketingOptIn: z.boolean(),
});
export type User = z.infer<typeof UserSchema>;

export const RegisterInput = z.object({
  email: EmailSchema,
  password: NewPasswordSchema,
  firstName: NamePart.min(1, 'First name is required'),
  lastName: NamePart.default(''),
  locale: LocaleSchema.default('en'),
  marketingOptIn: z.boolean().default(false),
});
export type RegisterInput = z.input<typeof RegisterInput>;

export const UserLoginInput = z.object({ email: EmailSchema, password: z.string().min(1) });
export type UserLoginInput = z.infer<typeof UserLoginInput>;

/** `credential` is the ID token from Google Identity Services ("Sign in with Google" button). */
export const GoogleLoginInput = z.object({ credential: z.string().min(1) });
export type GoogleLoginInput = z.infer<typeof GoogleLoginInput>;

export const UserAuthResult = z.object({
  token: z.string(),
  expiresAt: IsoDateTimeSchema,
  user: UserSchema,
});
export type UserAuthResult = z.infer<typeof UserAuthResult>;

export const UpdateProfileInput = z
  .object({
    firstName: NamePart.min(1, 'First name is required'),
    lastName: NamePart,
    country: CountryCodeSchema.nullable(),
    photoUrl: OptionalImageUrlSchema,
    locale: LocaleSchema,
    remindersEnabled: z.boolean(),
    marketingOptIn: z.boolean(),
  })
  .partial();
export type UpdateProfileInput = z.input<typeof UpdateProfileInput>;

/** going = said "I'm going"; attended = checked in at the venue with the event's QR code. */
export const ATTENDANCE_STATUSES = ['going', 'attended'] as const;
export const AttendanceStatusSchema = z.enum(ATTENDANCE_STATUSES);
export type AttendanceStatus = z.infer<typeof AttendanceStatusSchema>;

/** The signed-in user's relation to one event. */
export const MyEventStateSchema = z.object({
  favorite: z.boolean(),
  attendance: AttendanceStatusSchema.nullable(),
});
export type MyEventState = z.infer<typeof MyEventStateSchema>;

export const CheckInInput = z.object({
  code: z.string().min(1),
  /** This device's anonymous attendee token: its earlier scan moves onto the account. */
  attendeeToken: z.string().min(1).optional(),
});
export type CheckInInput = z.infer<typeof CheckInInput>;

/** QR check-in without an account: counted once per device (its anonymous attendee). */
export const DeviceCheckInInput = z.object({
  code: z.string().min(1),
  attendeeToken: z.string().min(1),
});
export type DeviceCheckInInput = z.infer<typeof DeviceCheckInInput>;

export const DeviceCheckInResultSchema = z.object({
  /** False when this device had already checked in (nothing was counted again). */
  counted: z.boolean(),
});
export type DeviceCheckInResult = z.infer<typeof DeviceCheckInResultSchema>;

/** People going to / at an event, for the avatar stack on the event page. */
export const EventParticipantsSchema = z.object({
  going: z.number().int(),
  attended: z.number().int(),
  /** Most recent first, at most 24. */
  people: z.array(PublicUserSchema.extend({ status: AttendanceStatusSchema })),
});
export type EventParticipants = z.infer<typeof EventParticipantsSchema>;

/** A user's event, as listed on a profile or in favorites. Only published events are listed. */
export const UserEventSchema = z.object({
  event: EventSchema,
  status: AttendanceStatusSchema.nullable(),
});
export type UserEvent = z.infer<typeof UserEventSchema>;

export const PublicProfileSchema = z.object({
  user: PublicUserSchema,
  memberSince: IsoDateTimeSchema,
  /** Events the user is going to or attended, newest event first. */
  events: z.array(UserEventSchema),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

/** Admin view of an event's check-in: the secret QR code and the counts. */
export const EventCheckInAdminSchema = z.object({
  code: z.string(),
  going: z.number().int(),
  attended: z.number().int(),
});
export type EventCheckInAdmin = z.infer<typeof EventCheckInAdminSchema>;

/** Hours before the start when QR check-in already counts. */
export const CHECK_IN_EARLY_HOURS = 2;

/** Admin list row: the full user record plus activity counts. */
export const AdminUserSchema = UserSchema.extend({
  /** Signed in with Google at least once. */
  google: z.boolean(),
  going: z.number().int(),
  attended: z.number().int(),
  favorites: z.number().int(),
});
export type AdminUser = z.infer<typeof AdminUserSchema>;

/** Admin detail: the row plus every event relation (unpublished events included). */
export const AdminUserDetailSchema = z.object({
  user: AdminUserSchema,
  events: z.array(UserEventSchema),
  favorites: z.array(UserEventSchema),
});
export type AdminUserDetail = z.infer<typeof AdminUserDetailSchema>;
