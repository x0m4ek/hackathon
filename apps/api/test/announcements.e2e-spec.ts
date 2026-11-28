import type { Event } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent, createRoom, sessionInput } from './helpers';
import { joinEvent, nextMessage, type TestSocket } from './socket';

describe('announcements', () => {
  let app: NestFastifyApplication;
  let token: string;
  let event: Event;
  let socket: TestSocket | undefined;
  const testDb = createTestDb();

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, '127.0.0.1');
    token = await adminToken(app);
  });
  beforeEach(async () => {
    await resetDb(testDb.db);
    event = await createEvent(app, token);
  });
  afterEach(() => socket?.disconnect());
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const url = () => `/admin/events/${event.id}/announcements`;
  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('broadcasts a new announcement and lists it first', async () => {
    socket = await joinEvent(app, event.id);
    const received = nextMessage(socket, 'announcement.created');

    await request(app.getHttpServer())
      .post(url())
      .set(auth())
      .send({ message: { en: 'Welcome!' } })
      .expect(201);
    const res = await request(app.getHttpServer())
      .post(url())
      .set(auth())
      .send({ message: { en: 'Lunch is served', sk: 'Obed je podávaný' }, level: 'warning' })
      .expect(201);

    expect((await received).announcement.message.en).toBe('Welcome!');
    const pub = await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200);
    expect(pub.body.announcements.map((a: { id: string }) => a.id)[0]).toBe(res.body.id);
  });

  it('deletes an announcement', async () => {
    const res = await request(app.getHttpServer())
      .post(url())
      .set(auth())
      .send({ message: { en: 'Oops' } })
      .expect(201);
    await request(app.getHttpServer()).delete(`${url()}/${res.body.id}`).set(auth()).expect(204);
    const pub = await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200);
    expect(pub.body.announcements).toHaveLength(0);
  });

  it('returns 404 when posting to an unknown event', async () => {
    await request(app.getHttpServer())
      .post('/admin/events/55555555-5555-4555-8555-555555555555/announcements')
      .set(auth())
      .send({ message: { en: 'Hi' } })
      .expect(404);
  });

  it('can be about one session of the event, never of another event', async () => {
    const room = await createRoom(app, token, event.id);
    const session = (
      await request(app.getHttpServer())
        .post(`/admin/events/${event.id}/sessions`)
        .set(auth())
        .send(sessionInput(room.id))
        .expect(201)
    ).body;
    const res = await request(app.getHttpServer())
      .post(url())
      .set(auth())
      .send({ message: { en: 'Moved to room 2' }, sessionId: session.id })
      .expect(201);
    expect(res.body.sessionId).toBe(session.id);
    const pub = await request(app.getHttpServer()).get(`/events/${event.slug}`).expect(200);
    expect(pub.body.announcements[0].sessionId).toBe(session.id);

    const other = await createEvent(app, token, { slug: 'other-event' });
    const res2 = await request(app.getHttpServer())
      .post(`/admin/events/${other.id}/announcements`)
      .set(auth())
      .send({ message: { en: 'Nope' }, sessionId: session.id })
      .expect(400);
    expect(res2.body.error.code).toBe('INVALID_REFERENCE');
  });
});
