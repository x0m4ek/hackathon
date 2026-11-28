import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './app';

describe('CORS for the web app', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  it.each(['PATCH', 'PUT', 'DELETE'])('allows %s from the web origin', async (method) => {
    const res = await request(app.getHttpServer())
      .options('/admin/events/x')
      .set('Origin', process.env.WEB_ORIGIN!)
      .set('Access-Control-Request-Method', method)
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(res.headers['access-control-allow-origin']).toBe(process.env.WEB_ORIGIN);
    expect(res.headers['access-control-allow-methods']).toContain(method);
  });
});
