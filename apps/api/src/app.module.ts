import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { AdminAuthModule } from './admin-auth';
import { ConfigModule } from './config';
import { DbModule } from './database';
import { HttpExceptionFilter } from './errors';
import { HealthModule } from './health/health.module';

@Module({
  imports: [ConfigModule, DbModule, HealthModule, AdminAuthModule],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
