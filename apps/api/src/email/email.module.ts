import { Logger, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG, type AppConfig } from '../config';
import { AdminEmailController } from './controllers/admin-email.controller';
import { UnsubscribeController } from './controllers/unsubscribe.controller';
import { DrizzleEmailRepository } from './infrastructure/drizzle-email.repository';
import { MailpitMailSender } from './infrastructure/mailpit-mail-sender';
import { ResendMailSender } from './infrastructure/resend-mail-sender';
import { EMAIL_REPOSITORY } from './ports/email.repository';
import { MAIL_SENDER } from './ports/mail-sender';
import { EmailService } from './services/email.service';
import { ReminderJob } from './services/reminder.job';

/** Emails to site users: Resend when RESEND_API_KEY is set, otherwise Mailpit. */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ secret: config.JWT_SECRET }),
    }),
  ],
  controllers: [AdminEmailController, UnsubscribeController],
  providers: [
    EmailService,
    ReminderJob,
    { provide: EMAIL_REPOSITORY, useClass: DrizzleEmailRepository },
    {
      provide: MAIL_SENDER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => {
        if (config.RESEND_API_KEY)
          return new ResendMailSender(config.RESEND_API_KEY, config.EMAIL_FROM);
        new Logger('EmailModule').log(
          `RESEND_API_KEY unset: emails go to Mailpit at ${config.MAILPIT_URL}`,
        );
        return new MailpitMailSender(config.MAILPIT_URL, config.EMAIL_FROM);
      },
    },
  ],
  exports: [EmailService],
})
export class EmailModule {}
