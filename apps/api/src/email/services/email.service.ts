import {
  EMAIL_AUDIENCES,
  type EmailAudienceCounts,
  type EmailDraft,
  type EmailKind,
  type EmailLogEntry,
  type EmailPreview,
  type EmailTemplate,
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
import { EmailNoConsentError, InvalidUnsubscribeTokenError } from '../errors/email.errors';
import {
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
      locale: to.locale,
      firstName: to.firstName,
      event,
      webOrigin: this.webOrigin,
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

  async audienceCounts(eventId: string): Promise<EmailAudienceCounts> {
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
    return Object.fromEntries(entries) as EmailAudienceCounts;
  }

  /** The event in the path is attached to the email, whatever `draft.eventId` says. */
  async sendToEvent(eventId: string, { draft, audience }: EventEmailInput): Promise<SendResult> {
    const event = await this.requireEvent(eventId);
    const people = await this.repo.audience(eventId, audience);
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
      locale: d.to.locale,
      firstName: d.to.firstName,
      event: d.event,
      webOrigin: this.webOrigin,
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
    });
    return !error;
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

const adminRecipient = (admin: AdminRecord) => ({
  email: admin.email,
  firstName: admin.name.split(/\s+/)[0] || admin.name,
  lastName: '',
  locale: 'en' as const,
});
