import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { APP_CONFIG, type AppConfig } from './config';
import { configureApp, createFastifyAdapter } from './configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, createFastifyAdapter());
  configureApp(app);
  const { PORT } = app.get<AppConfig>(APP_CONFIG);
  await app.listen(PORT, '0.0.0.0');
  Logger.log(`API on http://localhost:${PORT} · docs at /docs`, 'Bootstrap');
}

void bootstrap();
