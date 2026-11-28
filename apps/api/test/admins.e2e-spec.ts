import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AdminBootstrapService } from '../src/admins';
import { createTestApp } from './app';
import { createTestDb } from './db';

const EMAIL = process.env.ADMIN_EMAIL!;
const PASSWORD = process.env.ADMIN_PASSWORD!;

describe('admin accounts', () => {
  let app: NestFastifyApplication;
  const testDb = createTestDb();

  const resetAdmins = async () => {
    await testDb.db.execute(sql`TRUNCATE TABLE admins`);
    await app.get(AdminBootstrapService).onApplicationBootstrap();
  };

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetAdmins());
  afterEach(() => resetAdmins());
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const login = (email: string, password: string) =>
    http().post('/admin/login').send({ email, password });
  const tokenFor = async (email: string, password: string) =>
    (await login(email, password).expect(200)).body.token as string;
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('lets the bootstrap admin sign in and see themselves', async () => {
    const res = await login(EMAIL.toUpperCase(), PASSWORD).expect(200);
    expect(res.body.admin.email).toBe(EMAIL);
    const me = await http().get('/admin/me').set(auth(res.body.token)).expect(200);
    expect(me.body.lastLoginAt).toEqual(expect.any(String));
  });

  it('answers the same way for an unknown email and a wrong password', async () => {
    const unknown = await login('nobody@x.io', PASSWORD).expect(401);
    const wrong = await login(EMAIL, 'wrong-password').expect(401);
    expect(unknown.body.error).toEqual(wrong.body.error);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('creates an admin who can sign in, and rejects a duplicate email', async () => {
    const token = await tokenFor(EMAIL, PASSWORD);
    await http()
      .post('/admin/admins')
      .set(auth(token))
      .send({ email: 'Colleague@X.io', name: 'Colleague', password: 'colleague-pass' })
      .expect(201);
    await tokenFor('colleague@x.io', 'colleague-pass');
    const dup = await http()
      .post('/admin/admins')
      .set(auth(token))
      .send({ email: 'colleague@x.io', name: 'Again', password: 'another-pass' })
      .expect(409);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('revokes access for a deleted admin and blocks deleting yourself', async () => {
    const tokenA = await tokenFor(EMAIL, PASSWORD);
    const b = await http()
      .post('/admin/admins')
      .set(auth(tokenA))
      .send({ email: 'b@x.io', name: 'B', password: 'b-password' })
      .expect(201);
    const tokenB = await tokenFor('b@x.io', 'b-password');
    const meA = await http().get('/admin/me').set(auth(tokenA)).expect(200);

    await http().delete(`/admin/admins/${meA.body.id}`).set(auth(tokenB)).expect(204);
    await http().get('/admin/me').set(auth(tokenA)).expect(401);

    const self = await http().delete(`/admin/admins/${b.body.id}`).set(auth(tokenB)).expect(409);
    expect(self.body.error.code).toBe('CANNOT_DELETE_SELF');
  });

  it('changes the password only with the current one', async () => {
    const token = await tokenFor(EMAIL, PASSWORD);
    const wrong = await http()
      .put('/admin/me/password')
      .set(auth(token))
      .send({ currentPassword: 'nope', newPassword: 'brand-new-pass' })
      .expect(400);
    expect(wrong.body.error.code).toBe('WRONG_PASSWORD');

    await http()
      .put('/admin/me/password')
      .set(auth(token))
      .send({ currentPassword: PASSWORD, newPassword: 'brand-new-pass' })
      .expect(204);
    await login(EMAIL, PASSWORD).expect(401);
    await tokenFor(EMAIL, 'brand-new-pass');
  });

  it('requires a session for admin endpoints', async () => {
    await http().get('/admin/admins').expect(401);
  });
});
