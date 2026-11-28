import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { AdminAuthModule } from './admin-auth';
import { AnnouncementsModule } from './announcements';
import { AttendeesModule } from './attendees';
import { ClockModule } from './common/clock';
import { ConfigModule } from './config';
import { DbModule } from './database';
import { HttpExceptionFilter } from './errors';
import { EventsModule } from './events';
import { HealthModule } from './health/health.module';
import { RealtimeModule } from './realtime';
import { SessionsModule } from './sessions';

@Module({
  imports: [
    ConfigModule,
    DbModule,
    ClockModule,
    RealtimeModule,
    HealthModule,
    AdminAuthModule,
    EventsModule,
    SessionsModule,
    AnnouncementsModule,
    AttendeesModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
