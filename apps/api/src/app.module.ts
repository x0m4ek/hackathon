import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { AdminsModule } from './admins';
import { AnnouncementsModule } from './announcements';
import { AssetsModule } from './assets';
import { AttendeesModule } from './attendees';
import { CategoriesModule } from './categories';
import { ClockModule } from './common/clock';
import { ConfigModule } from './config';
import { DashboardModule } from './dashboard';
import { DbModule } from './database';
import { EmailModule } from './email';
import { HttpExceptionFilter } from './errors';
import { EventsModule } from './events';
import { MaterialsModule } from './materials';
import { HealthModule } from './health/health.module';
import { RealtimeModule } from './realtime';
import { SessionsModule } from './sessions';
import { UsersModule } from './users';

@Module({
  imports: [
    ConfigModule,
    DbModule,
    ClockModule,
    RealtimeModule,
    HealthModule,
    AdminsModule,
    CategoriesModule,
    EventsModule,
    SessionsModule,
    AnnouncementsModule,
    AttendeesModule,
    AssetsModule,
    DashboardModule,
    UsersModule,
    EmailModule,
    MaterialsModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
