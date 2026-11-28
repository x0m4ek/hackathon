import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent, createRoom, eventInput } from './helpers';

describe('events', () => {
  let app: NestFastifyApplication;
  let token: string;
  const testDb = createTestDb();

  beforeAll(async () => {
    app = await createTestApp();
    token = await adminToken(app);
  });
  beforeEach(() => resetDb(testDb.db));
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('publishes a newly created event by slug with empty collections', async () => {
    await createEvent(app, token);
    const res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.event).toMatchObject({
      slug: 'tech-forward-2027',
      name: { en: 'TECH FORWARD' },
    });
    expect(res.body).toMatchObject({ rooms: [], speakers: [], sessions: [], announcements: [] });
  });

  it('returns 404 for an unknown slug', async () => {
    const res = await http().get('/events/nope').expect(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('rejects a duplicate slug with 409', async () => {
    await createEvent(app, token);
    const res = await http().post('/admin/events').set(auth()).send(eventInput()).expect(409);
    expect(res.body.error.code).toBe('SLUG_TAKEN');
  });

  it('requires an admin token to create events', async () => {
    await http().post('/admin/events').send(eventInput()).expect(401);
  });

  it('rejects an event that ends before it starts', async () => {
    const res = await http()
      .post('/admin/events')
      .set(auth())
      .send(eventInput({ endsAt: '2027-05-12T08:00:00+02:00' }))
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('updates event details', async () => {
    const event = await createEvent(app, token);
    const res = await http()
      .patch(`/admin/events/${event.id}`)
      .set(auth())
      .send({ venueName: 'University Library' })
      .expect(200);
    expect(res.body.venueName).toBe('University Library');
  });

  it('returns 400 for a malformed event id', async () => {
    await http().get('/admin/events/not-a-uuid').set(auth()).expect(400);
  });

  it('stores and clears the simulated clock', async () => {
    const event = await createEvent(app, token);
    await http()
      .put(`/admin/events/${event.id}/clock`)
      .set(auth())
      .send({ simulatedNow: '2027-05-12T09:30:00+02:00' })
      .expect(200);
    let res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.event.simulatedNow).toBe('2027-05-12T07:30:00.000Z');
    expect(res.body.event.simulatedSetAt).toEqual(expect.any(String));

    await http()
      .put(`/admin/events/${event.id}/clock`)
      .set(auth())
      .send({ simulatedNow: null })
      .expect(200);
    res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.event.simulatedNow).toBeNull();
  });

  it('creates rooms with generated unique keys and lists them publicly', async () => {
    const event = await createEvent(app, token);
    const first = await createRoom(app, token, event.id, 'Congress Hall');
    const second = await createRoom(app, token, event.id, 'Congress Hall');
    expect([first.key, second.key]).toEqual(['congress-hall', 'congress-hall-2']);
    const res = await http().get('/events/tech-forward-2027').expect(200);
    expect(res.body.rooms).toHaveLength(2);
  });

  it('deletes an unused room', async () => {
    const event = await createEvent(app, token);
    const room = await createRoom(app, token, event.id);
    await http().delete(`/admin/events/${event.id}/rooms/${room.id}`).set(auth()).expect(204);
    await http().delete(`/admin/events/${event.id}/rooms/${room.id}`).set(auth()).expect(404);
  });
});
