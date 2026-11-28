import { z } from 'zod';
import { LocalizedTextSchema } from '../i18n.js';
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

/** Bulk send for one event: everyone in the audience who consented to organizer emails. */
export const EventEmailInput = z.object({
  draft: EmailDraftSchema,
  audience: EmailAudienceSchema,
});
export type EventEmailInput = z.infer<typeof EventEmailInput>;

export const EmailAudienceCountsSchema = z.object({
  /** Per audience: total people, and how many of them can receive organizer emails. */
  favorites: z.object({ total: z.number().int(), reachable: z.number().int() }),
  going: z.object({ total: z.number().int(), reachable: z.number().int() }),
  attended: z.object({ total: z.number().int(), reachable: z.number().int() }),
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
