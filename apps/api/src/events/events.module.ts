import { Module } from '@nestjs/common';
import { AdminEventsController } from './controllers/admin-events.controller';
import { AdminRoomsController } from './controllers/admin-rooms.controller';
import { PublicEventsController } from './controllers/public-events.controller';
import { DrizzleEventsRepository } from './infrastructure/drizzle-events.repository';
import { DrizzlePublicEventReader } from './infrastructure/drizzle-public-event.reader';
import { DrizzleRoomsRepository } from './infrastructure/drizzle-rooms.repository';
import { EVENTS_REPOSITORY } from './ports/events.repository';
import { PUBLIC_EVENT_READER } from './ports/public-event.reader';
import { ROOMS_REPOSITORY } from './ports/rooms.repository';
import { EventsService } from './services/events.service';
import { PublicEventService } from './services/public-event.service';
import { RoomsService } from './services/rooms.service';

@Module({
  controllers: [PublicEventsController, AdminEventsController, AdminRoomsController],
  providers: [
    EventsService,
    RoomsService,
    PublicEventService,
    { provide: EVENTS_REPOSITORY, useClass: DrizzleEventsRepository },
    { provide: ROOMS_REPOSITORY, useClass: DrizzleRoomsRepository },
    { provide: PUBLIC_EVENT_READER, useClass: DrizzlePublicEventReader },
  ],
  exports: [EventsService, PublicEventService],
})
export class EventsModule {}
