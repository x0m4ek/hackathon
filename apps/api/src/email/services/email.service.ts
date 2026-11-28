import {
  AUTOMATION_GRACE_MINUTES,
  EMAIL_AUDIENCES,
  type EmailAudience,
  type EmailAutomation,
  type EmailAutomationInput,
  type Locale,
  automationFireAt,
  automationKind,
  type EmailAudienceCounts,
  type EmailDraft,
  type EmailKind,
  type EmailLogEntry,
  type EmailPreview,
  type EmailTemplate,
  type AnnouncementLevel,
  type EventEmailInput,
  type LocalizedText,
  type SendResult,
} from '@eventloop/shared';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AdminRecord } from '../../admins/ports/admins.repository';
import { APP_CONFIG, type AppConfig } from '../../config';
import { EventNotFoundError } from '../../events';
import { UserNotFoundError } from '../../users/errors/user.errors';
import { renderEmail } from '../domain/render';
import { DEFAULT_TEMPLATES } from '../domain/templates';
import {
  EmailAutomationNotFoundError,
  EmailNoConsentError,
  InvalidUnsubscribeTokenError,
} from '../errors/email.errors';
import {
  type AutomationRecord,
  EMAIL_REPOSITORY,
  type EmailEvent,
  type EmailRepository,
  type Recipient,
} from '../ports/email.repository';
import { MAIL_SENDER, type MailSender } from '../ports/mail-sender';

/** JWT `typ` of the links in email footers (no expiry, they must keep working). */
const UNSUBSCRIBE_TOKEN_TYPE = 'unsub';

export interface Delivery {
  kind: EmailKind;
  automatic: boolean;
  /** Null for the admin's test send. */
  userId: string | null;
  to: Pick<Recipient, 'email' | 'firstName' | 'lastName' | 'locale'>;
  event: EmailEvent | null;
  subject: LocalizedText;
  body: LocalizedText;
  /** Overrides the recipient's language. */
  locale?: Locale | null;
  automationId?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly webOrigin: string;

  constructor(
    @Inject(EMAIL_REPOSITORY) private readonly repo: EmailRepository,
    @Inject(MAIL_SENDER) private readonly sender: MailSender,
    @Inject(APP_CONFIG) private readonly config: Pick<AppConfig, 'WEB_ORIGIN' | 'API_PUBLIC_URL'>,
    private readonly jwt: JwtService,
  ) {
    this.webOrigin = config.WEB_ORIGIN.split(',')[0]!.trim().replace(/\/+$/, '');
  }

  /** Defaults keep the placeholders; they are filled per recipient when sending. */
  template(kind: EmailKind): EmailTemplate {
    return DEFAULT_TEMPLATES[kind];
  }

  /** As `userId` would get it, else as the admin would (in English). */
  async preview(
    draft: EmailDraft,
    userId: string | null,
    admin: AdminRecord,
  ): Promise<EmailPreview> {
    const [event, to] = await Promise.all([
      this.event(draft.eventId),
      userId ? this.user(userId) : adminRecipient(admin),
    ]);
    const { subject, html } = renderEmail({
      ...draft,
      locale: draft.locale ?? to.locale,
      firstName: to.firstName,
      event,
      webOrigin: this.webOrigin,
      apiOrigin: this.config.API_PUBLIC_URL,
      unsubscribeUrl: '#',
    });
    return { subject, html };
  }

  async sendTest(draft: EmailDraft, admin: AdminRecord): Promise<SendResult> {
    const event = await this.event(draft.eventId);
    return this.result(
      [
        await this.deliver({
          ...draft,
          automatic: false,
          userId: null,
          to: adminRecipient(admin),
          event,
        }),
      ],
      0,
    );
  }

  async sendToUser(userId: string, draft: EmailDraft): Promise<SendResult> {
    const [user, event] = await Promise.all([this.user(userId), this.event(draft.eventId)]);
    if (!user.marketingOptIn) throw new EmailNoConsentError();
    return this.result(
      [await this.deliver({ ...draft, automatic: false, userId: user.id, to: user, event })],
      0,
    );
  }

  async audienceCounts(eventId: string, selected?: EmailAudience[]): Promise<EmailAudienceCounts> {
    await this.requireEvent(eventId);
    const entries = await Promise.all(
      EMAIL_AUDIENCES.map(async (audience) => {
        const people = await this.repo.audience(eventId, audience);
        return [
          audience,
          { total: people.length, reachable: people.filter((p) => p.marketingOptIn).length },
        ] as const;
      }),
    );
    const counts = Object.fromEntries(entries) as EmailAudienceCounts;
    if (selected?.length) {
      const people = await this.peopleIn(eventId, selected);
      counts.selected = {
        total: people.length,
        reachable: people.filter((p) => p.marketingOptIn).length,
      };
    }
    return counts;
  }

  /** The event in the path is attached to the email, whatever `draft.eventId` says. */
  async sendToEvent(eventId: string, { draft, audiences }: EventEmailInput): Promise<SendResult> {
    const event = await this.requireEvent(eventId);
    const people = await this.peopleIn(eventId, audiences);
    const reachable = people.filter((p) => p.marketingOptIn);
    // ponytail: sequential sends, fine for event-sized audiences; Resend batch API if they grow.
    const outcomes: boolean[] = [];
    for (const user of reachable) {
      outcomes.push(
        await this.deliver({ ...draft, automatic: false, userId: user.id, to: user, event }),
      );
    }
    return this.result(outcomes, people.length - reachable.length);
  }

  async listAutomations(eventId: string): Promise<EmailAutomation[]> {
    const event = await this.requireEvent(eventId);
    return (await this.repo.listAutomations(eventId)).map((a) => toAutomation(a, event));
  }

  async createAutomation(eventId: string, input: EmailAutomationInput): Promise<EmailAutomation> {
    const event = await this.requireEvent(eventId);
    return toAutomation(await this.repo.createAutomation(eventId, input), event);
  }

  async updateAutomation(id: string, input: EmailAutomationInput): Promise<EmailAutomation> {
    const a = await this.repo.updateAutomation(id, input);
    if (!a) throw new EmailAutomationNotFoundError();
    return toAutomation(a, await this.requireEvent(a.eventId));
  }

  async deleteAutomation(id: string): Promise<void> {
    if (!(await this.repo.deleteAutomation(id))) throw new EmailAutomationNotFoundError();
  }

  /**
   * Sends every automation whose moment has come (within the grace window) to the people it
   * has not emailed yet. Reminders need reminders on; the thank-you needs organizer consent.
   */
  async runAutomations(now: Date): Promise<number> {
    let sent = 0;
    for (const { automation, event } of await this.repo.activeAutomations()) {
      const fireAt = automationFireAt(automation, event).getTime();
      if (now.getTime() < fireAt || now.getTime() > fireAt + AUTOMATION_GRACE_MINUTES * 60_000)
        continue;
      const kind = automationKind(automation.trigger);
      for (const user of await this.repo.automationRecipients(automation)) {
        if (!(kind === 'thanks' ? user.marketingOptIn : user.remindersEnabled)) continue;
        const ok = await this.deliver({
          kind,
          automatic: true,
          userId: user.id,
          to: user,
          event,
          subject: automation.subject,
          body: automation.body,
          automationId: automation.id,
        });
        if (ok) sent++;
      }
    }
    return sent;
  }

  /**
   * Emails an announcement to everyone who saved the event or checked in and has reminders on.
   * Never throws: failures are logged per recipient and the rest still go out.
   */
  async emailAnnouncement(
    eventId: string,
    message: LocalizedText,
    level: AnnouncementLevel,
    /** Set when the announcement is about one session: it names the session in the subject. */
    sessionTitle: LocalizedText | null = null,
  ): Promise<number> {
    try {
      const event = await this.requireEvent(eventId);
      let sent = 0;
      for (const user of await this.peopleIn(eventId, ['favorites', 'attended'])) {
        if (!user.remindersEnabled) continue;
        const ok = await this.deliver({
          kind: 'custom',
          automatic: true,
          userId: user.id,
          to: user,
          event,
          subject: announcementSubject(level, sessionTitle),
          body: message,
        });
        if (ok) sent++;
      }
      return sent;
    } catch (e) {
      this.logger.error(
        `Announcement email for event ${eventId} failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      return 0;
    }
  }

  listLog(filter: { eventId?: string; userId?: string; limit: number }): Promise<EmailLogEntry[]> {
    return this.repo.listLog(filter);
  }

  /** Turns both flags off; returns where to send the browser. */
  async unsubscribe(token: string): Promise<string> {
    let claims: { sub?: string; typ?: string };
    try {
      claims = await this.jwt.verifyAsync(token);
    } catch {
      throw new InvalidUnsubscribeTokenError();
    }
    if (claims.typ !== UNSUBSCRIBE_TOKEN_TYPE || !claims.sub) {
      throw new InvalidUnsubscribeTokenError();
    }
    const locale = (await this.repo.unsubscribe(claims.sub)) ?? 'en';
    return `${this.webOrigin}/${locale}/unsubscribed`;
  }

  /** Renders, sends and logs one email. Never throws on delivery errors; returns success. */
  async deliver(d: Delivery): Promise<boolean> {
    const unsubscribeUrl = d.userId ? this.unsubscribeUrl(d.userId) : null;
    const rendered = renderEmail({
      kind: d.kind,
      subject: d.subject,
      body: d.body,
      locale: d.locale ?? d.to.locale,
      firstName: d.to.firstName,
      event: d.event,
      webOrigin: this.webOrigin,
      apiOrigin: this.config.API_PUBLIC_URL,
      unsubscribeUrl,
    });
    const name = `${d.to.firstName} ${d.to.lastName}`.trim();
    let error: string | null = null;
    try {
      await this.sender.send({
        to: { email: d.to.email, name },
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        unsubscribeUrl,
      });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      this.logger.warn(`Email "${d.kind}" to user ${d.userId ?? '(admin test)'} failed: ${error}`);
    }
    await this.repo.log({
      kind: d.kind,
      automatic: d.automatic,
      userId: d.userId,
      toEmail: d.to.email,
      recipientName: name,
      eventId: d.event?.id ?? null,
      subject: rendered.subject,
      status: error ? 'failed' : 'sent',
      error: error?.slice(0, 1000) ?? null,
      automationId: d.automationId ?? null,
    });
    return !error;
  }

  /** Everyone in any of the groups, each person once. */
  private async peopleIn(eventId: string, audiences: EmailAudience[]): Promise<Recipient[]> {
    const groups = await Promise.all(audiences.map((a) => this.repo.audience(eventId, a)));
    return [...new Map(groups.flat().map((p) => [p.id, p])).values()];
  }

  private unsubscribeUrl(userId: string): string {
    const token = this.jwt.sign({ sub: userId, typ: UNSUBSCRIBE_TOKEN_TYPE });
    return `${this.config.API_PUBLIC_URL}/email/unsubscribe?token=${encodeURIComponent(token)}`;
  }

  private result(outcomes: boolean[], skipped: number): SendResult {
    const sent = outcomes.filter(Boolean).length;
    return { sent, skipped, failed: outcomes.length - sent };
  }

  private async user(id: string): Promise<Recipient> {
    const user = await this.repo.findUser(id);
    if (!user) throw new UserNotFoundError();
    return user;
  }

  private event(id: string | null): Promise<EmailEvent | null> {
    return id ? this.requireEvent(id) : Promise.resolve(null);
  }

  private async requireEvent(id: string): Promise<EmailEvent> {
    const event = await this.repo.findEvent(id);
    if (!event) throw new EventNotFoundError();
    return event;
  }
}

/** "Important: Lunch · DT IT Hackathon" for a session, "Update from DT IT Hackathon" otherwise. */
function announcementSubject(
  level: AnnouncementLevel,
  session: LocalizedText | null,
): LocalizedText {
  const [en, sk] = level === 'warning' ? ['Important', 'Dôležité'] : ['Update', 'Novinka'];
  if (session)
    return {
      en: `${en}: ${session.en} · {{eventName}}`,
      sk: `${sk}: ${session.sk || session.en} · {{eventName}}`,
    };
  return level === 'warning'
    ? { en: 'Important: {{eventName}}', sk: 'Dôležité: {{eventName}}' }
    : { en: 'Update from {{eventName}}', sk: 'Novinka z {{eventName}}' };
}

const toAutomation = ({ sent, ...a }: AutomationRecord, event: EmailEvent): EmailAutomation => ({
  ...a,
  sent,
  fireAt: automationFireAt(a, event).toISOString(),
});

const adminRecipient = (admin: AdminRecord) => ({
  email: admin.email,
  firstName: admin.name.split(/\s+/)[0] || admin.name,
  lastName: '',
  locale: 'en' as const,
});
