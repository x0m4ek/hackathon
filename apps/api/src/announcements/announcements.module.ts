import { Module } from '@nestjs/common';
import { EmailModule } from '../email';
import { EventsModule } from '../events';
import { AdminAnnouncementsController } from './controllers/admin-announcements.controller';
import { DrizzleAnnouncementsRepository } from './infrastructure/drizzle-announcements.repository';
import { ANNOUNCEMENTS_REPOSITORY } from './ports/announcements.repository';
import { AnnouncementsService } from './services/announcements.service';

@Module({
  imports: [EventsModule, EmailModule],
  controllers: [AdminAnnouncementsController],
  providers: [
    AnnouncementsService,
    { provide: ANNOUNCEMENTS_REPOSITORY, useClass: DrizzleAnnouncementsRepository },
  ],
})
export class AnnouncementsModule {}
