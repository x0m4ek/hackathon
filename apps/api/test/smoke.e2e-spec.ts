import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { joinEvent, nextMessage } from './socket';

describe('smoke: organizer moves a session, attendees see it live', () => {
  let app: NestFastifyApplication;
  const testDb = createTestDb();

  beforeAll(async () => {
    await resetDb(testDb.db);
    app = await createTestApp();
    await app.listen(0, '127.0.0.1');
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  it('login → import → join → move breakout → broadcast → public view updated', async () => {
    const http = request(app.getHttpServer());
    const { token } = (
      await http
        .post('/admin/login')
        .send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
        .expect(200)
    ).body;
    const auth = { Authorization: `Bearer ${token}` };
    const config = JSON.parse(
      readFileSync(resolve(__dirname, '../../../events/tech-forward-2027.json'), 'utf8'),
    );
    const { eventId } = (
      await request(app.getHttpServer())
        .post('/admin/events/import')
        .set(auth)
        .send(config)
        .expect(200)
    ).body;

    const before = (await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200))
      .body;
    const breakout = before.sessions.find((s: { key: string }) => s.key === 'breakout-1');
    const g031 = before.rooms.find((r: { key: string }) => r.key === 'g-0-31');

    const attendee = await joinEvent(app, eventId);
    const update = nextMessage(attendee, 'session.updated', 1000);
    await request(app.getHttpServer())
      .patch(`/admin/events/${eventId}/sessions/${breakout.id}`)
      .set(auth)
      .send({ roomId: g031.id })
      .expect(200);

    expect((await update).session).toMatchObject({ id: breakout.id, roomId: g031.id });
    attendee.disconnect();

    const after = (await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200))
      .body;
    expect(after.sessions.find((s: { id: string }) => s.id === breakout.id).roomId).toBe(g031.id);
  });
});
