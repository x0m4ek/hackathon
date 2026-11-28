import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './app';

describe('POST /admin/login', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  it('returns 401 for a wrong password', async () => {
    const res = await request(app.getHttpServer())
      .post('/admin/login')
      .send({ password: 'wrong' })
      .expect(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns 400 when the password is missing', async () => {
    const res = await request(app.getHttpServer()).post('/admin/login').send({}).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('returns a token for the right password', async () => {
    const res = await request(app.getHttpServer())
      .post('/admin/login')
      .send({ password: process.env.ADMIN_PASSWORD })
      .expect(200);
    expect(res.body.token).toEqual(expect.any(String));
  });
});
