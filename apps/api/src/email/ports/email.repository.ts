import type { EmailAudience, EmailKind, EmailLogEntry, Locale } from '@eventloop/shared';
import type { EmailEventInfo } from '../domain/render';

export const EMAIL_REPOSITORY = Symbol('EMAIL_REPOSITORY');

export interface Recipient {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  locale: Locale;
  marketingOptIn: boolean;
}

export type EmailEvent = EmailEventInfo & { id: string };

export interface NewEmailLog {
  kind: EmailKind;
  automatic: boolean;
  userId: string | null;
  toEmail: string;
  recipientName: string;
  eventId: string | null;
  subject: string;
  status: 'sent' | 'failed';
  error: string | null;
}

export interface EmailRepository {
  findEvent(id: string): Promise<EmailEvent | null>;
  findUser(id: string): Promise<Recipient | null>;
  /** Everyone in the audience, consented or not. */
  audience(eventId: string, audience: EmailAudience): Promise<Recipient[]>;
  /** A second automatic reminder for the same user+event is silently dropped. */
  log(entry: NewEmailLog): Promise<void>;
  listLog(filter: { eventId?: string; userId?: string; limit: number }): Promise<EmailLogEntry[]>;
  /** Turns off reminders and organizer emails; returns the user's locale, null when unknown. */
  unsubscribe(userId: string): Promise<Locale | null>;
  /**
   * Favorites of published events starting in (now, until] whose user has reminders on and
   * has not had the automatic reminder for that event yet.
   */
  dueReminders(now: Date, until: Date): Promise<Array<{ user: Recipient; event: EmailEvent }>>;
}
