import type { EventConfig } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, importEvent } from './helpers';
import { joinEvent } from './socket';

const loadConfig = (): EventConfig =>
  JSON.parse(
    readFileSync(resolve(__dirname, '../../../events/tech-forward-2027.json'), 'utf8'),
  ) as EventConfig;

describe('admin insights', () => {
  let app: NestFastifyApplication;
  let token: string;
  let eventId: string;
  let ids: Record<string, string>;
  const testDb = createTestDb();

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, '127.0.0.1');
    token = await adminToken(app);
  });
  beforeEach(async () => {
    await resetDb(testDb.db);
    eventId = (await importEvent(app, loadConfig())).eventId;
    const event = (await http().get('/events/tech-forward-2027').expect(200)).body;
    ids = Object.fromEntries(event.sessions.map((s: { key: string; id: string }) => [s.key, s.id]));
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const star = async (attendeeToken: string, key: string) =>
    http()
      .put(`/events/tech-forward-2027/me/schedule/${ids[key]}`)
      .set('Authorization', `Bearer ${attendeeToken}`)
      .expect(204);

  it('counts attendees, online sockets and stars per session', async () => {
    const a = (await http().post('/events/tech-forward-2027/attendees').expect(201)).body.token;
    const b = (await http().post('/events/tech-forward-2027/attendees').expect(201)).body.token;
    await star(a, 'breakout-1');
    await star(b, 'breakout-1');
    await star(b, 'lunch');
    const socket = await joinEvent(app, eventId);

    const res = await http().get(`/admin/events/${eventId}/stats`).set(auth()).expect(200);
    socket.disconnect();

    expect(res.body).toEqual({
      attendees: 2,
      online: 1,
      stars: [
        { sessionId: ids['breakout-1'], count: 2 },
        { sessionId: ids['lunch'], count: 1 },
      ],
    });
  });

  it('requires an admin', async () => {
    await http().get(`/admin/events/${eventId}/stats`).expect(401);
  });
});
