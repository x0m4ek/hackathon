import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories';
import { AdminEventInsightsController } from './controllers/admin-event-insights.controller';
import { AdminFloorsController } from './controllers/admin-floors.controller';
import { AdminEventsController } from './controllers/admin-events.controller';
import { AdminImportController } from './controllers/admin-import.controller';
import { AdminRoomsController } from './controllers/admin-rooms.controller';
import { PublicEventsController } from './controllers/public-events.controller';
import { DrizzleEventInsightsReader } from './infrastructure/drizzle-event-insights.reader';
import { DrizzleEventImportRepository } from './infrastructure/drizzle-event-import.repository';
import { DrizzleFloorsRepository } from './infrastructure/drizzle-floors.repository';
import { DrizzleEventsRepository } from './infrastructure/drizzle-events.repository';
import { DrizzlePublicEventReader } from './infrastructure/drizzle-public-event.reader';
import { DrizzleRoomsRepository } from './infrastructure/drizzle-rooms.repository';
import { EVENT_INSIGHTS_READER } from './ports/event-insights.reader';
import { EVENT_IMPORT_REPOSITORY } from './ports/event-import.repository';
import { FLOORS_REPOSITORY } from './ports/floors.repository';
import { EVENTS_REPOSITORY } from './ports/events.repository';
import { PUBLIC_EVENT_READER } from './ports/public-event.reader';
import { ROOMS_REPOSITORY } from './ports/rooms.repository';
import { EventInsightsService } from './services/event-insights.service';
import { EventImportService } from './services/event-import.service';
import { EventsService } from './services/events.service';
import { FloorsService } from './services/floors.service';
import { PublicEventService } from './services/public-event.service';
import { RoomsService } from './services/rooms.service';

@Module({
  imports: [CategoriesModule],
  // AdminImportController first: its static path must win over `admin/events/:id`.
  controllers: [
    AdminImportController,
    PublicEventsController,
    AdminEventsController,
    AdminRoomsController,
    AdminEventInsightsController,
    AdminFloorsController,
  ],
  providers: [
    EventsService,
    RoomsService,
    PublicEventService,
    EventImportService,
    EventInsightsService,
    FloorsService,
    { provide: FLOORS_REPOSITORY, useClass: DrizzleFloorsRepository },
    { provide: EVENT_INSIGHTS_READER, useClass: DrizzleEventInsightsReader },
    { provide: EVENT_IMPORT_REPOSITORY, useClass: DrizzleEventImportRepository },
    { provide: EVENTS_REPOSITORY, useClass: DrizzleEventsRepository },
    { provide: ROOMS_REPOSITORY, useClass: DrizzleRoomsRepository },
    { provide: PUBLIC_EVENT_READER, useClass: DrizzlePublicEventReader },
  ],
  exports: [EventsService, PublicEventService, EventImportService],
})
export class EventsModule {}
