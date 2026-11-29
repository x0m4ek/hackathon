import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CLOCK } from '../src/common/clock';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent } from './helpers';

const PASSWORD = 'correct horse battery';

describe('user accounts', () => {
  let app: NestFastifyApplication;
  let admin: string;
  const testDb = createTestDb();
  /** Pinned "now" for the check-in window; null = real time. */
  let fakeNow: Date | null = null;

  beforeAll(async () => {
    app = await createTestApp((b) =>
      b.overrideProvider(CLOCK).useValue({ now: () => fakeNow ?? new Date() }),
    );
    admin = await adminToken(app);
  });
  beforeEach(() => {
    fakeNow = null;
    return resetDb(testDb.db);
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
  const register = (email = 'Ada@Example.com', firstName = 'Ada') =>
    http().post('/auth/register').send({ email, password: PASSWORD, firstName, lastName: 'L' });
  const userToken = async (email?: string, firstName?: string) =>
    (await register(email, firstName).expect(201)).body.token as string;
  /** Pins the server clock so check-in windows are deterministic. */
  const setClock = async (_eventId: string, at: string | null) => {
    fakeNow = at ? new Date(at) : null;
  };
  const checkinCode = async (eventId: string) =>
    (await http().get(`/admin/events/${eventId}/check-in`).set(bearer(admin)).expect(200)).body
      .code as string;

  it('registers, logs in and rejects a duplicate email', async () => {
    const res = await register().expect(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'L',
      country: null,
      photoUrl: null,
      hasPassword: true,
      createdAt: expect.any(String),
      locale: 'en',
      remindersEnabled: true,
      marketingOptIn: false,
    });
    expect(res.body.token).toEqual(expect.any(String));

    expect((await register('ada@example.com').expect(409)).body.error.code).toBe('EMAIL_TAKEN');

    const login = await http()
      .post('/auth/login')
      .send({ email: 'ADA@example.com', password: PASSWORD })
      .expect(200);
    expect(login.body.user.id).toBe(res.body.user.id);
    const wrong = await http()
      .post('/auth/login')
      .send({ email: 'ada@example.com', password: 'nope-nope' })
      .expect(401);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    await http().post('/auth/login').send({ email: 'who@x.io', password: PASSWORD }).expect(401);
  });

  it('validates the sign-up body', async () => {
    await http().post('/auth/register').send({ email: 'x', password: 'short' }).expect(400);
  });

  it('answers 503 for Google sign-in when GOOGLE_CLIENT_ID is unset', async () => {
    const res = await http().post('/auth/google').send({ credential: 'x' }).expect(503);
    expect(res.body.error.code).toBe('GOOGLE_DISABLED');
  });

  it('reads and patches /me', async () => {
    const token = await userToken();
    await http().get('/me').expect(401);
    const patched = await http()
      .patch('/me')
      .set(bearer(token))
      .send({ firstName: 'Augusta', country: 'GB', photoUrl: '/assets/abc' })
      .expect(200);
    expect(patched.body).toMatchObject({ firstName: 'Augusta', lastName: 'L', country: 'GB' });
    expect(patched.body.photoUrl).toBe('/assets/abc');

    const cleared = await http().patch('/me').set(bearer(token)).send({ photoUrl: '' }).expect(200);
    expect(cleared.body).toMatchObject({ photoUrl: null, country: 'GB', firstName: 'Augusta' });
    await http().patch('/me').set(bearer(token)).send({ country: 'gbr' }).expect(400);
    expect((await http().get('/me').set(bearer(token)).expect(200)).body.firstName).toBe('Augusta');
    await http().patch('/me').set(bearer(token)).send({}).expect(200);

    const prefs = await http()
      .patch('/me')
      .set(bearer(token))
      .send({ locale: 'sk', remindersEnabled: false, marketingOptIn: true })
      .expect(200);
    expect(prefs.body).toMatchObject({
      locale: 'sk',
      remindersEnabled: false,
      marketingOptIn: true,
    });
    await http().patch('/me').set(bearer(token)).send({ locale: 'de' }).expect(400);
  });

  it('takes the email language and consent at sign-up', async () => {
    const res = await http()
      .post('/auth/register')
      .send({
        email: 'sk@x.io',
        password: PASSWORD,
        firstName: 'Jana',
        locale: 'sk',
        marketingOptIn: true,
      })
      .expect(201);
    expect(res.body.user).toMatchObject({
      locale: 'sk',
      marketingOptIn: true,
      remindersEnabled: true,
    });
  });

  it('uploads a profile photo but no 3D model', async () => {
    const token = await userToken();
    const png = Buffer.from('89504e470d0a1a0a', 'hex').toString('base64');
    const res = await http()
      .post('/me/assets')
      .set(bearer(token))
      .send({ mime: 'image/png', data: png })
      .expect(201);
    expect(res.body.url).toEqual(expect.any(String));
    const glb = Buffer.from('glTF0000').toString('base64');
    const model = await http()
      .post('/me/assets')
      .set(bearer(token))
      .send({ mime: 'model/gltf-binary', data: glb })
      .expect(400);
    expect(model.body.error.code).toBe('UNSUPPORTED_IMAGE');
  });

  it('saves and removes favorites; lists only published ones', async () => {
    const token = await userToken();
    const event = await createEvent(app, admin);
    const hidden = await createEvent(app, admin, { slug: 'hidden', published: false });

    await http().put(`/me/favorites/${event.id}`).set(bearer(token)).expect(204);
    await http().put(`/me/favorites/${event.id}`).set(bearer(token)).expect(204); // idempotent
    await http().put(`/me/favorites/${hidden.id}`).set(bearer(token)).expect(204);
    await http()
      .put('/me/favorites/00000000-0000-4000-8000-000000000000')
      .set(bearer(token))
      .expect(404);

    const list = (await http().get('/me/favorites').set(bearer(token)).expect(200)).body;
    expect(list).toEqual([{ event: expect.objectContaining({ id: event.id }), status: null }]);
    const state = await http().get(`/events/${event.slug}/me`).set(bearer(token)).expect(200);
    expect(state.body).toEqual({ favorite: true, attendance: null });

    await http().delete(`/me/favorites/${event.id}`).set(bearer(token)).expect(204);
    expect((await http().get('/me/favorites').set(bearer(token)).expect(200)).body).toEqual([]);
  });

  it('RSVPs and undoes it', async () => {
    const token = await userToken();
    const event = await createEvent(app, admin);
    const going = await http().put(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    expect(going.body).toEqual({ favorite: false, attendance: 'going' });
    const mine = (await http().get('/me/events').set(bearer(token)).expect(200)).body;
    expect(mine).toEqual([{ event: expect.objectContaining({ id: event.id }), status: 'going' }]);

    const undone = await http().delete(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    expect(undone.body.attendance).toBeNull();
    await http().put('/events/nope/rsvp').set(bearer(token)).expect(404);
  });

  it('checks in with the QR code inside the window only', async () => {
    const token = await userToken();
    // 09:00–17:00 Bratislava = 07:00–15:00 UTC; check-in opens at 05:00 UTC.
    const event = await createEvent(app, admin);
    const code = await checkinCode(event.id);
    expect(code.length).toBeGreaterThanOrEqual(10);
    const checkIn = (body: object) =>
      http().post(`/events/${event.slug}/check-in`).set(bearer(token)).send(body);

    await setClock(event.id, '2027-05-12T04:59:00Z');
    expect((await checkIn({ code }).expect(400)).body.error.code).toBe('CHECKIN_CLOSED');
    await setClock(event.id, '2027-05-12T15:01:00Z');
    expect((await checkIn({ code }).expect(400)).body.error.code).toBe('CHECKIN_CLOSED');

    await setClock(event.id, '2027-05-12T05:30:00Z');
    expect((await checkIn({ code: 'wrong-code' }).expect(400)).body.error.code).toBe(
      'CHECKIN_INVALID',
    );
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    const ok = await checkIn({ code }).expect(200);
    expect(ok.body).toEqual({ favorite: false, attendance: 'attended' });

    // Attended survives "going" toggles.
    await http().delete(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    const after = await http().put(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    expect(after.body.attendance).toBe('attended');
  });

  it('counts a QR scan without an account once per device, and once when it signs in', async () => {
    const event = await createEvent(app, admin);
    const code = await checkinCode(event.id);
    await setClock(event.id, '2027-05-12T08:00:00Z');
    const device = async () =>
      (await http().post(`/events/${event.slug}/attendees`).expect(201)).body.token as string;
    const scan = (attendeeToken: string, c = code) =>
      http().post(`/events/${event.slug}/check-in/device`).send({ code: c, attendeeToken });
    const attended = async () =>
      (await http().get(`/admin/events/${event.id}/check-in`).set(bearer(admin)).expect(200)).body
        .attended as number;

    const phone = await device();
    expect((await scan(phone).expect(200)).body).toEqual({ counted: true });
    expect((await scan(phone).expect(200)).body).toEqual({ counted: false });
    await scan(await device()).expect(200);
    expect(await attended()).toBe(2);

    expect((await scan(phone, 'wrong').expect(400)).body.error.code).toBe('CHECKIN_INVALID');
    await scan('not-a-device').expect(401);

    // The phone's owner signs up and checks in: still one person, now with an account.
    const token = await userToken('phone@x.io', 'Pho');
    await http()
      .post(`/events/${event.slug}/check-in`)
      .set(bearer(token))
      .send({ code, attendeeToken: phone })
      .expect(200);
    expect(await attended()).toBe(2);

    await setClock(event.id, '2027-05-12T16:00:00Z');
    expect((await scan(await device()).expect(400)).body.error.code).toBe('CHECKIN_CLOSED');
  });

  it('lists participants publicly without emails', async () => {
    const event = await createEvent(app, admin);
    const ada = await userToken('ada@x.io', 'Ada');
    const bob = await userToken('bob@x.io', 'Bob');
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(ada)).expect(200);
    await setClock(event.id, '2027-05-12T08:00:00Z');
    await http()
      .post(`/events/${event.slug}/check-in`)
      .set(bearer(bob))
      .send({ code: await checkinCode(event.id) })
      .expect(200);

    const res = await http().get(`/events/${event.slug}/participants`).expect(200);
    expect(res.body).toMatchObject({ going: 1, attended: 1 });
    expect(res.body.people.map((p: { firstName: string }) => p.firstName)).toEqual(['Bob', 'Ada']);
    expect(res.body.people[0]).not.toHaveProperty('email');
    await http().get('/events/nope/participants').expect(404);

    const admin1 = await http().get(`/admin/events/${event.id}/check-in`).set(bearer(admin));
    expect(admin1.body).toMatchObject({ going: 1, attended: 1 });
  });

  it('shows a public profile without email or unpublished events', async () => {
    const token = await userToken();
    const me = (await http().get('/me').set(bearer(token)).expect(200)).body;
    const event = await createEvent(app, admin);
    const hidden = await createEvent(app, admin, { slug: 'hidden', published: false });
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    await http().put(`/events/${hidden.slug}/rsvp`).set(bearer(token)).expect(200);

    const res = await http().get(`/users/${me.id}`).expect(200);
    expect(res.body.user).toEqual({
      id: me.id,
      firstName: 'Ada',
      lastName: 'L',
      country: null,
      photoUrl: null,
    });
    expect(res.body.memberSince).toBe(me.createdAt);
    expect(JSON.stringify(res.body)).not.toContain('example.com');
    expect(res.body.events).toEqual([
      { event: expect.objectContaining({ id: event.id }), status: 'going' },
    ]);
    await http().get('/users/00000000-0000-4000-8000-000000000000').expect(404);
    await http().get('/users/not-a-uuid').expect(400);
  });

  it('lets admins read and rotate the check-in code', async () => {
    const event = await createEvent(app, admin);
    const before = await checkinCode(event.id);
    const rotated = await http()
      .post(`/admin/events/${event.id}/check-in/rotate`)
      .set(bearer(admin))
      .expect(200);
    expect(rotated.body).toEqual({ code: expect.any(String), going: 0, attended: 0 });
    expect(rotated.body.code).not.toBe(before);
    expect(await checkinCode(event.id)).toBe(rotated.body.code);

    // The old code no longer checks anyone in.
    const token = await userToken();
    await setClock(event.id, '2027-05-12T08:00:00Z');
    await http()
      .post(`/events/${event.slug}/check-in`)
      .set(bearer(token))
      .send({ code: before })
      .expect(400);
    await http()
      .get('/admin/events/00000000-0000-4000-8000-000000000000/check-in')
      .set(bearer(admin))
      .expect(404);
  });

  it('lets admins list, inspect and delete users', async () => {
    const token = await userToken();
    const event = await createEvent(app, admin);
    const hidden = await createEvent(app, admin, { slug: 'hidden', published: false });
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(token)).expect(200);
    await http().put(`/me/favorites/${hidden.id}`).set(bearer(token)).expect(204);

    await http().get('/admin/users').set(bearer(token)).expect(401);
    const list = (await http().get('/admin/users').set(bearer(admin)).expect(200)).body;
    expect(list).toEqual([
      expect.objectContaining({
        email: 'ada@example.com',
        google: false,
        going: 1,
        attended: 0,
        favorites: 1,
      }),
    ]);

    const detail = (await http().get(`/admin/users/${list[0].id}`).set(bearer(admin)).expect(200))
      .body;
    expect(detail.events).toEqual([
      { event: expect.objectContaining({ id: event.id }), status: 'going' },
    ]);
    // Unpublished events still show for admins.
    expect(detail.favorites).toEqual([
      { event: expect.objectContaining({ id: hidden.id }), status: null },
    ]);

    await http().delete(`/admin/users/${list[0].id}`).set(bearer(admin)).expect(204);
    await http().delete(`/admin/users/${list[0].id}`).set(bearer(admin)).expect(404);
    expect((await http().get('/admin/users').set(bearer(admin)).expect(200)).body).toEqual([]);
    const counts = (
      await http().get(`/admin/events/${event.id}/check-in`).set(bearer(admin)).expect(200)
    ).body;
    expect(counts.going).toBe(0);
  });

  it('does not accept admin tokens as user tokens or vice versa', async () => {
    const token = await userToken();
    const event = await createEvent(app, admin);
    await http().get('/me').set(bearer(admin)).expect(401);
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(admin)).expect(401);
    await http().get('/admin/me').set(bearer(token)).expect(401);
    await http().get(`/admin/events/${event.id}/check-in`).set(bearer(token)).expect(401);
    await http().post(`/admin/events/${event.id}/check-in/rotate`).expect(401);
  });
});
