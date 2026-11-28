import { REMINDER_HOURS_BEFORE } from '@eventloop/shared';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../../config';
import { DEFAULT_TEMPLATES } from '../domain/templates';
import { EMAIL_REPOSITORY, type EmailRepository } from '../ports/email.repository';
import { EmailService } from './email.service';

const EVERY_MS = 60 * 1000;

/**
 * Emails a reminder REMINDER_HOURS_BEFORE an event starts to everyone who favorited it, once,
 * and runs the per-event automations (EmailService.runAutomations) on the same tick.
 * Real time on purpose: the simulated event clock is a demo tool, not a reason to email people.
 * ponytail: in-process timer, single API instance assumed; two instances could double-send
 * (the log insert dedupes only after the send). Move to a DB-claimed queue when scaling out.
 */
@Injectable()
export class ReminderJob implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ReminderJob.name);
  private timer: NodeJS.Timeout | undefined;
  private running = false;

  constructor(
    @Inject(EMAIL_REPOSITORY) private readonly repo: EmailRepository,
    @Inject(APP_CONFIG) private readonly config: Pick<AppConfig, 'EMAIL_JOBS'>,
    private readonly email: EmailService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.EMAIL_JOBS === 'off') return;
    this.timer = setInterval(() => void this.tick(), EVERY_MS);
    this.timer.unref();
    void this.tick();
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  /** One pass; returns how many reminders were sent. Failed ones are logged and not retried. */
  async runOnce(now: Date): Promise<number> {
    const until = new Date(now.getTime() + REMINDER_HOURS_BEFORE * 60 * 60 * 1000);
    const due = await this.repo.dueReminders(now, until);
    let sent = 0;
    for (const { user, event } of due) {
      const ok = await this.email.deliver({
        kind: 'reminder',
        automatic: true,
        userId: user.id,
        to: user,
        event,
        ...DEFAULT_TEMPLATES.reminder,
      });
      if (ok) sent++;
    }
    return sent;
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const sent = await this.runOnce(now);
      if (sent) this.logger.log(`Sent ${sent} event reminder(s)`);
      const automated = await this.email.runAutomations(now);
      if (automated) this.logger.log(`Sent ${automated} automated email(s)`);
    } catch (e) {
      this.logger.error(`Reminder job failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      this.running = false;
    }
  }
}
