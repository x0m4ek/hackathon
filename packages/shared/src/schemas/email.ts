import { z } from 'zod';
import { LocaleSchema, LocalizedTextSchema } from '../i18n.js';
import { IdSchema, IsoDateTimeSchema } from './common.js';

/**
 * Email to site users (Resend in production, Mailpit locally).
 * Templates are bilingual; each recipient gets their own `locale`. Placeholders in subject and
 * body: {{firstName}}, {{eventName}}, {{eventDate}}, {{eventVenue}}, {{eventLink}}.
 */
export const EMAIL_KINDS = ['invitation', 'reminder', 'thanks', 'custom'] as const;
export const EmailKindSchema = z.enum(EMAIL_KINDS);
export type EmailKind = z.infer<typeof EmailKindSchema>;

/** Kinds that are about one event and therefore need `eventId`. */
export const EVENT_EMAIL_KINDS: readonly EmailKind[] = ['invitation', 'reminder', 'thanks'];

/** How many hours before the start the automatic reminder goes out. */
export const REMINDER_HOURS_BEFORE = 24;

export const EmailDraftSchema = z
  .object({
    kind: EmailKindSchema,
    eventId: IdSchema.nullable(),
    subject: LocalizedTextSchema,
    /** Plain text with blank lines between paragraphs; rendered into the branded HTML layout. */
    body: LocalizedTextSchema,
    /** Send this language to everyone; unset means each recipient's own. */
    locale: LocaleSchema.nullish(),
  })
  .refine((d) => !EVENT_EMAIL_KINDS.includes(d.kind) || d.eventId !== null, {
    message: 'Pick an event for this kind of email',
    path: ['eventId'],
  });
export type EmailDraft = z.infer<typeof EmailDraftSchema>;

/** Default subject and body for a kind (and event), for the composer to start from. */
export const EmailTemplateSchema = z.object({
  subject: LocalizedTextSchema,
  body: LocalizedTextSchema,
});
export type EmailTemplate = z.infer<typeof EmailTemplateSchema>;

export const EMAIL_AUDIENCES = ['favorites', 'going', 'attended'] as const;
export const EmailAudienceSchema = z.enum(EMAIL_AUDIENCES);
export type EmailAudience = z.infer<typeof EmailAudienceSchema>;

/** One or more groups; someone in several counts (and gets the email) once. */
export const EmailAudiencesSchema = z
  .array(EmailAudienceSchema)
  .min(1, 'Pick at least one group')
  .transform((a) => [...new Set(a)]);

/** Bulk send for one event: everyone in the groups who consented to organizer emails. */
export const EventEmailInput = z.object({
  draft: EmailDraftSchema,
  audiences: EmailAudiencesSchema,
});
export type EventEmailInput = z.infer<typeof EventEmailInput>;

export const EmailAudienceCountsSchema = z.object({
  /** Per audience: total people, and how many of them can receive organizer emails. */
  favorites: z.object({ total: z.number().int(), reachable: z.number().int() }),
  going: z.object({ total: z.number().int(), reachable: z.number().int() }),
  attended: z.object({ total: z.number().int(), reachable: z.number().int() }),
  /** The union of the groups asked for with `?audiences=`, when given. */
  selected: z.object({ total: z.number().int(), reachable: z.number().int() }).optional(),
});
export type EmailAudienceCounts = z.infer<typeof EmailAudienceCountsSchema>;

export const SendResultSchema = z.object({
  sent: z.number().int(),
  /** Recipients left out because they did not opt in to organizer emails. */
  skipped: z.number().int(),
  failed: z.number().int(),
});
export type SendResult = z.infer<typeof SendResultSchema>;

/** Rendered email for the preview pane (as the first recipient / the admin would get it). */
export const EmailPreviewSchema = z.object({ subject: z.string(), html: z.string() });
export type EmailPreview = z.infer<typeof EmailPreviewSchema>;

export const EmailLogEntrySchema = z.object({
  id: IdSchema,
  kind: EmailKindSchema,
  /** True for the automatic reminder job, false for emails sent by an admin. */
  automatic: z.boolean(),
  userId: IdSchema.nullable(),
  to: z.string(),
  recipientName: z.string(),
  eventId: IdSchema.nullable(),
  subject: z.string(),
  status: z.enum(['sent', 'failed']),
  error: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
});
export type EmailLogEntry = z.infer<typeof EmailLogEntrySchema>;

/**
 * Automatic emails for one event, fired by the clock: `offsetMinutes` before the start, at the
 * start, or after the end. Each recipient gets each automation once.
 */
export const EMAIL_TRIGGERS = ['before_start', 'at_start', 'after_end'] as const;
export const EmailTriggerSchema = z.enum(EMAIL_TRIGGERS);
export type EmailTrigger = z.infer<typeof EmailTriggerSchema>;

/** Late sends are dropped after this: an automation created after its moment never blasts. */
export const AUTOMATION_GRACE_MINUTES = 120;

export const EmailAutomationInput = z.object({
  trigger: EmailTriggerSchema,
  /** Before the start for `before_start`, after the end for `after_end`; ignored at the start. */
  offsetMinutes: z.number().int().min(0).max(14 * 24 * 60),
  audiences: EmailAudiencesSchema,
  subject: LocalizedTextSchema,
  body: LocalizedTextSchema,
  enabled: z.boolean(),
});
export type EmailAutomationInput = z.infer<typeof EmailAutomationInput>;

export const EmailAutomationSchema = EmailAutomationInput.extend({
  id: IdSchema,
  eventId: IdSchema,
  /** When it fires (or fired). */
  fireAt: IsoDateTimeSchema,
  sent: z.number().int(),
});
export type EmailAutomation = z.infer<typeof EmailAutomationSchema>;

/** Kind used for the label and log of an automation's emails. */
export const automationKind = (trigger: EmailTrigger): EmailKind =>
  trigger === 'after_end' ? 'thanks' : 'reminder';

/** The moment an automation fires for an event. */
export function automationFireAt(
  a: Pick<EmailAutomationInput, 'trigger' | 'offsetMinutes'>,
  event: { startsAt: Date | string; endsAt: Date | string },
): Date {
  const start = new Date(event.startsAt).getTime();
  const end = new Date(event.endsAt).getTime();
  const min = a.offsetMinutes * 60_000;
  return new Date(
    a.trigger === 'before_start' ? start - min : a.trigger === 'at_start' ? start : end + min,
  );
}
