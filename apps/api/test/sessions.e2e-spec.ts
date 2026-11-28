import type { Event } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent, createRoom, createSpeaker, sessionInput } from './helpers';
import { joinEvent, nextMessage, type TestSocket } from './socket';

describe('sessions and speakers', () => {
  let app: NestFastifyApplication;
  let token: string;
  let event: Event;
  let room: { id: string };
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
    room = await createRoom(app, token, event.id);
  });
  afterEach(() => socket?.disconnect());
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const sessionsUrl = () => `/admin/events/${event.id}/sessions`;
  const createSession = async (overrides: Record<string, unknown> = {}) =>
    (
      await http()
        .post(sessionsUrl())
        .set(auth())
        .send(sessionInput(room.id, overrides))
        .expect(201)
    ).body;

  it('publishes a created session with its speakers', async () => {
    const speaker = await createSpeaker(app, token, event.id);
    const session = await createSession({ speakerIds: [speaker.id] });
    expect(session.key).toBe('breakout-room-session-1');

    const res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.sessions).toHaveLength(1);
    expect(res.body.sessions[0]).toMatchObject({
      id: session.id,
      speakerIds: [speaker.id],
      status: 'scheduled',
    });
  });

  it('stores and clears a session cover', async () => {
    const session = await createSession({ coverUrl: 'https://cdn.example.com/talk.jpg' });
    expect(session.coverUrl).toBe('https://cdn.example.com/talk.jpg');
    const pub = await http().get('/events/tech-forward-2027').expect(200);
    expect(pub.body.sessions[0].coverUrl).toBe('https://cdn.example.com/talk.jpg');
    const res = await http()
      .patch(`${sessionsUrl()}/${session.id}`)
      .set(auth())
      .send({ coverUrl: null })
      .expect(200);
    expect(res.body.coverUrl).toBeNull();
  });

  it('keeps speakers and description when only the time changes', async () => {
    const speaker = await createSpeaker(app, token, event.id);
    const session = await createSession({
      speakerIds: [speaker.id],
      description: { en: 'About AI', sk: 'O AI' },
    });
    const res = await http()
      .patch(`${sessionsUrl()}/${session.id}`)
      .set(auth())
      .send({ startsAt: '2027-05-12T11:10:00+02:00', endsAt: '2027-05-12T12:10:00+02:00' })
      .expect(200);
    expect(res.body.speakerIds).toEqual([speaker.id]);
    expect(res.body.description).toEqual({ en: 'About AI', sk: 'O AI' });
  });

  it('rejects a partial update that would end the session before it starts', async () => {
    const session = await createSession();
    const res = await http()
      .patch(`${sessionsUrl()}/${session.id}`)
      .set(auth())
      .send({ endsAt: '2027-05-12T10:00:00+02:00' })
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_TIME_RANGE');
  });

  it('rejects a room that belongs to another event', async () => {
    const other = await createEvent(app, token, { slug: 'other-event' });
    const foreignRoom = await createRoom(app, token, other.id);
    const res = await http()
      .post(sessionsUrl())
      .set(auth())
      .send(sessionInput(foreignRoom.id))
      .expect(400);
    expect(res.body.error).toMatchObject({ code: 'INVALID_REFERENCE' });
    expect(res.body.error.message).toContain('roomId');
  });

  it('rejects an unknown speaker', async () => {
    const res = await http()
      .post(sessionsUrl())
      .set(auth())
      .send(sessionInput(room.id, { speakerIds: ['44444444-4444-4444-8444-444444444444'] }))
      .expect(400);
    expect(res.body.error.message).toContain('speakerIds');
  });

  it('broadcasts a moved session to attendees', async () => {
    const session = await createSession();
    const g031 = await createRoom(app, token, event.id, 'G.0.31');
    socket = await joinEvent(app, event.id);
    const received = nextMessage(socket, 'session.updated');

    await http()
      .patch(`${sessionsUrl()}/${session.id}`)
      .set(auth())
      .send({ roomId: g031.id })
      .expect(200);

    expect((await received).session).toMatchObject({ id: session.id, roomId: g031.id });
  });

  it('cancels and restores a session live', async () => {
    const session = await createSession();
    socket = await joinEvent(app, event.id);
    const cancelled = nextMessage(socket, 'session.updated');
    await http().post(`${sessionsUrl()}/${session.id}/cancel`).set(auth()).expect(200);
    expect((await cancelled).session.status).toBe('cancelled');

    const res = await http().post(`${sessionsUrl()}/${session.id}/restore`).set(auth()).expect(200);
    expect(res.body.status).toBe('scheduled');
  });

  it('broadcasts session deletion', async () => {
    const session = await createSession();
    socket = await joinEvent(app, event.id);
    const deleted = nextMessage(socket, 'session.deleted');
    await http().delete(`${sessionsUrl()}/${session.id}`).set(auth()).expect(204);
    expect(await deleted).toEqual({ sessionId: session.id });
  });

  it('refuses to delete a room that still hosts sessions', async () => {
    await createSession();
    const res = await http()
      .delete(`/admin/events/${event.id}/rooms/${room.id}`)
      .set(auth())
      .expect(409);
    expect(res.body.error.code).toBe('ROOM_IN_USE');
  });

  it('removes a deleted speaker from sessions', async () => {
    const speaker = await createSpeaker(app, token, event.id);
    await createSession({ speakerIds: [speaker.id] });
    await http().delete(`/admin/events/${event.id}/speakers/${speaker.id}`).set(auth()).expect(204);
    const res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.speakers).toHaveLength(0);
    expect(res.body.sessions[0].speakerIds).toEqual([]);
  });

  it('updates a speaker', async () => {
    const speaker = await createSpeaker(app, token, event.id);
    const res = await http()
      .patch(`/admin/events/${event.id}/speakers/${speaker.id}`)
      .set(auth())
      .send({ company: 'Deutsche Telekom IT Solutions' })
      .expect(200);
    expect(res.body.company).toBe('Deutsche Telekom IT Solutions');
  });
});
