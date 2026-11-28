import { Module } from '@nestjs/common';
import { EventsModule } from '../events';
import { AttendeesController } from './controllers/attendees.controller';
import { ScheduleController } from './controllers/schedule.controller';
import { AttendeeGuard } from './guards/attendee.guard';
import { DrizzleAttendeesRepository } from './infrastructure/drizzle-attendees.repository';
import { ATTENDEES_REPOSITORY } from './ports/attendees.repository';
import { AttendeesService } from './services/attendees.service';
import { ScheduleService } from './services/schedule.service';

@Module({
  imports: [EventsModule],
  controllers: [AttendeesController, ScheduleController],
  providers: [
    AttendeesService,
    ScheduleService,
    AttendeeGuard,
    { provide: ATTENDEES_REPOSITORY, useClass: DrizzleAttendeesRepository },
  ],
})
export class AttendeesModule {}
