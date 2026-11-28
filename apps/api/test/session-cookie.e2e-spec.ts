import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';

/** The web app signs in with httpOnly cookies instead of keeping tokens in localStorage. */
describe('session cookies', () => {
  let app: NestFastifyApplication;
  const testDb = createTestDb();
  const http = () => request(app.getHttpServer());
  const cookieOf = (res: request.Response) => [res.headers['set-cookie']].flat()[0] as string;

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(testDb.db));
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  it('signs an admin in and out with an httpOnly cookie', async () => {
    const login = await http()
      .post('/admin/login')
      .send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
      .expect(200);
    const cookie = cookieOf(login);
    expect(cookie).toMatch(
      /^eventloop_admin=[^;]+; Path=\/; Max-Age=43200; HttpOnly; SameSite=Lax/,
    );

    const pair = cookie.split(';')[0]!;
    await http().get('/admin/me').set('Cookie', pair).expect(200);
    // The admin cookie is not a user session.
    await http().get('/me').set('Cookie', pair).expect(401);

    const logout = await http().post('/admin/logout').expect(204);
    expect(cookieOf(logout)).toMatch(/^eventloop_admin=; Path=\/; Max-Age=0/);
    await http().get('/admin/me').expect(401);
  });

  it('signs a user in on register and login', async () => {
    const body = { email: 'c@x.io', password: 'correct horse battery', firstName: 'C' };
    const reg = await http().post('/auth/register').send(body).expect(201);
    const pair = cookieOf(reg).split(';')[0]!;
    expect(pair).toMatch(/^eventloop_user=.+/);
    await http().get('/me').set('Cookie', pair).expect(200);
    await http().get('/admin/me').set('Cookie', pair).expect(401);

    const login = await http()
      .post('/auth/login')
      .send({ email: body.email, password: body.password })
      .expect(200);
    expect(cookieOf(login)).toMatch(/^eventloop_user=.+; HttpOnly|Max-Age=2592000/);
    expect(cookieOf(await http().post('/auth/logout').expect(204))).toMatch(/Max-Age=0/);
  });

  it('lets the web origin send credentials', async () => {
    const res = await http()
      .options('/me')
      .set('Origin', process.env.WEB_ORIGIN!.split(',')[0]!)
      .set('Access-Control-Request-Method', 'GET');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });
});
