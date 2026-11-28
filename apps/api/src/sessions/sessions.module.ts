import { Module } from '@nestjs/common';
import { EventsModule } from '../events';
import { AdminSessionsController } from './controllers/admin-sessions.controller';
import { AdminSpeakersController } from './controllers/admin-speakers.controller';
import { DrizzleSessionsRepository } from './infrastructure/drizzle-sessions.repository';
import { DrizzleSpeakersRepository } from './infrastructure/drizzle-speakers.repository';
import { SESSIONS_REPOSITORY } from './ports/sessions.repository';
import { SPEAKERS_REPOSITORY } from './ports/speakers.repository';
import { SessionsService } from './services/sessions.service';
import { SpeakersService } from './services/speakers.service';

@Module({
  imports: [EventsModule],
  controllers: [AdminSessionsController, AdminSpeakersController],
  providers: [
    SessionsService,
    SpeakersService,
    { provide: SESSIONS_REPOSITORY, useClass: DrizzleSessionsRepository },
    { provide: SPEAKERS_REPOSITORY, useClass: DrizzleSpeakersRepository },
  ],
})
export class SessionsModule {}
