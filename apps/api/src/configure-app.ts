import type { INestApplication } from '@nestjs/common';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { APP_CONFIG, type AppConfig } from './config';
import { CorsIoAdapter } from './realtime';

/** Uploads arrive as base64 JSON (≤ 25 MB GLB model ≈ 34 MB body). */
export const createFastifyAdapter = (): FastifyAdapter =>
  new FastifyAdapter({ bodyLimit: 40 * 1024 * 1024 });

/** Cross-cutting HTTP setup shared by `main.ts` and e2e tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get<AppConfig>(APP_CONFIG);
  const origins = config.WEB_ORIGIN.split(',');
  // Fastify's CORS allows only GET/HEAD/POST by default; the admin also edits with PATCH/PUT/DELETE.
  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  app.useWebSocketAdapter(new CorsIoAdapter(app, origins));
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('EventLoop API')
      .setDescription('Events, sessions, live updates and personal schedules')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('docs', app, cleanupOpenApiDoc(document));
}
