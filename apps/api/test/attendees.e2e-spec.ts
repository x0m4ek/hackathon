import type { EventConfig } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken } from './helpers';

const loadConfig = (): EventConfig =>
  JSON.parse(
    readFileSync(resolve(__dirname, '../../../events/tech-forward-2027.json'), 'utf8'),
  ) as EventConfig;

describe('attendees and personal schedule', () => {
  let app: NestFastifyApplication;
  let admin: string;
  let sessionIds: Record<string, string>;
  const testDb = createTestDb();

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
  });
  beforeEach(async () => {
    await resetDb(testDb.db);
    await importConfig(loadConfig());
    const res = await http().get('/events/tech-forward-2027').expect(200);
    sessionIds = Object.fromEntries(
      res.body.sessions.map((s: { key: string; id: string }) => [s.key, s.id]),
    );
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const importConfig = (config: object) =>
    http()
      .post('/admin/events/import')
      .set('Authorization', `Bearer ${admin}`)
      .send(config)
      .expect(200);
  const newAttendee = async (slug = 'tech-forward-2027') =>
    (await http().post(`/events/${slug}/attendees`).expect(201)).body as {
      attendeeId: string;
      token: string;
    };
  const schedule = (token: string, slug = 'tech-forward-2027') =>
    http().get(`/events/${slug}/me/schedule`).set('Authorization', `Bearer ${token}`);
  const star = (token: string, sessionId: string) =>
    http()
      .put(`/events/tech-forward-2027/me/schedule/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);

  it('adds, lists and removes sessions in my schedule', async () => {
    const { token } = await newAttendee();
    await star(token, sessionIds['breakout-1']!).expect(204);
    await star(token, sessionIds['lunch']!).expect(204);
    expect((await schedule(token).expect(200)).body.sessionIds.sort()).toEqual(
      [sessionIds['breakout-1'], sessionIds['lunch']].sort(),
    );

    await http()
      .delete(`/events/tech-forward-2027/me/schedule/${sessionIds['lunch']}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    expect((await schedule(token)).body.sessionIds).toEqual([sessionIds['breakout-1']]);
  });

  it('keeps one entry when the same session is starred twice', async () => {
    const { token } = await newAttendee();
    await star(token, sessionIds['breakout-1']!).expect(204);
    await star(token, sessionIds['breakout-1']!).expect(204);
    expect((await schedule(token)).body.sessionIds).toHaveLength(1);
  });

  it('rejects a token from another event', async () => {
    const other = loadConfig();
    other.slug = 'other-event';
    await importConfig(other);
    const { token } = await newAttendee('other-event');
    const res = await schedule(token).expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects requests without a token', async () => {
    await http().get('/events/tech-forward-2027/me/schedule').expect(401);
  });

  it('returns 404 for a session that is not part of the event', async () => {
    const { token } = await newAttendee();
    const res = await star(token, '66666666-6666-4666-8666-666666666666').expect(404);
    expect(res.body.error.code).toBe('SESSION_NOT_FOUND');
  });

  it('drops a starred session that disappears on re-import and keeps the schedule working', async () => {
    const { token } = await newAttendee();
    await star(token, sessionIds['breakout-2']!).expect(204);
    await star(token, sessionIds['breakout-1']!).expect(204);

    const edited = loadConfig();
    edited.sessions = edited.sessions.filter((s) => s.key !== 'breakout-2');
    await importConfig(edited);

    expect((await schedule(token).expect(200)).body.sessionIds).toEqual([sessionIds['breakout-1']]);
  });

  it('returns 404 when creating an attendee for an unknown event', async () => {
    await http().post('/events/nope/attendees').expect(404);
  });
});
