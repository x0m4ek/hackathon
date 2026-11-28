import type { Dashboard, EventConfig } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { eq, sql } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { attendees } from '../src/database/schema';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken } from './helpers';

const config = (slug: string): EventConfig => ({
  ...(JSON.parse(
    readFileSync(resolve(__dirname, '../../../events/tech-forward-2027.json'), 'utf8'),
  ) as EventConfig),
  slug,
});

describe('admin dashboard', () => {
  let app: NestFastifyApplication;
  let admin: string;
  const testDb = createTestDb();
  let eventIds: Record<string, string>;
  let sessionIds: Record<string, string>;

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${admin}` });
  const dashboard = async (query: Record<string, string> = {}) =>
    (await http().get('/admin/dashboard').query(query).set(auth()).expect(200)).body as Dashboard;
  const newAttendee = async (slug: string) =>
    (await http().post(`/events/${slug}/attendees`).expect(201)).body as {
      attendeeId: string;
      token: string;
    };
  const star = (slug: string, token: string, key: string) =>
    http()
      .put(`/events/${slug}/me/schedule/${sessionIds[key]}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  const backdate = (attendeeId: string, days: number) =>
    testDb.db
      .update(attendees)
      .set({ createdAt: sql`now() - make_interval(days => ${days})` })
      .where(eq(attendees.id, attendeeId));

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
  });
  beforeEach(async () => {
    await resetDb(testDb.db);
    eventIds = {};
    for (const slug of ['alpha', 'beta']) {
      const res = await http().post('/admin/events/import').set(auth()).send(config(slug));
      eventIds[slug] = res.body.eventId;
    }
    const pub = (await http().get('/events/alpha').expect(200)).body;
    sessionIds = Object.fromEntries(
      pub.sessions.map((s: { key: string; id: string }) => [s.key, s.id]),
    );
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  it('is admin only', async () => {
    await http().get('/admin/dashboard').expect(401);
  });

  it('sums everything across events for all time', async () => {
    const a = await newAttendee('alpha');
    const b = await newAttendee('alpha');
    await newAttendee('beta');
    await star('alpha', a.token, 'breakout-1');
    await star('alpha', b.token, 'breakout-1');
    await star('alpha', b.token, 'lunch');
    await http()
      .post(`/admin/events/${eventIds.alpha}/announcements`)
      .set(auth())
      .send({ message: { en: 'Welcome!' } })
      .expect(201);

    const d = await dashboard();
    expect(d.range).toMatchObject({ preset: 'all' });
    expect(d.totals).toEqual({
      events: 2,
      sessions: 18,
      attendees: 3,
      stars: 3,
      announcements: 1,
      online: 0,
    });
    expect(d.previous).toBeNull();
    const alpha = d.events.find((e) => e.slug === 'alpha')!;
    expect(alpha).toMatchObject({ attendees: 2, stars: 3, sessions: 9 });
    expect(d.topSessions[0]).toMatchObject({ sessionId: sessionIds['breakout-1'], stars: 2 });
    expect(d.kinds.reduce((n, k) => n + k.count, 0)).toBe(18);
    expect(d.series.reduce((n, p) => n + p.attendees, 0)).toBe(3);
    expect(d.series.reduce((n, p) => n + p.stars, 0)).toBe(3);

    expect(d.engagement).toEqual({ attendees: 3, withSaves: 2 });
    expect(d.heatmap.reduce((n, c) => n + c.count, 0)).toBe(3);
    expect(d.tracks).toContainEqual({ track: 'AI', sessions: 2, stars: 2 });
    // breakout-1: 2 saves for 120 seats; lunch: 1 save for 250 seats.
    expect(d.capacity.map((c) => [c.stars, c.capacity])).toEqual([
      [2, 120],
      [1, 250],
    ]);
  });

  it('lists sessions running now or starting within three hours', async () => {
    const now = Date.now();
    const at = (min: number) => new Date(now + min * 60_000).toISOString();
    await http()
      .patch(`/admin/events/${eventIds.alpha}/sessions/${sessionIds['breakout-1']}`)
      .set(auth())
      .send({ startsAt: at(-10), endsAt: at(50) })
      .expect(200);
    await http()
      .patch(`/admin/events/${eventIds.alpha}/sessions/${sessionIds['lunch']}`)
      .set(auth())
      .send({ startsAt: at(60), endsAt: at(120) })
      .expect(200);
    const d = await dashboard({ eventId: eventIds.alpha! });
    expect(d.upNext.map((s) => [s.sessionId, s.live])).toEqual([
      [sessionIds['breakout-1'], true],
      [sessionIds['lunch'], false],
    ]);
  });

  it('counts only activity inside the chosen range and compares with the previous one', async () => {
    const old = await newAttendee('alpha');
    await backdate(old.attendeeId, 60);
    await newAttendee('alpha');

    const today = await dashboard({ preset: 'today', tz: 'UTC' });
    expect(today.range.bucket).toBe('hour');
    expect(today.totals.attendees).toBe(1);
    expect(today.previous).toEqual(expect.objectContaining({ attendees: 0 }));
    // Hours still ahead are left out, so the line never fakes a drop to zero.
    expect(today.series).toHaveLength(new Date().getUTCHours() + 1);

    const day = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
    const custom = await dashboard({ from: day, to: day, tz: 'UTC' });
    expect(custom.range.preset).toBe('custom');
    expect(custom.totals.attendees).toBe(1);
  });

  it('narrows to one event', async () => {
    await newAttendee('alpha');
    await newAttendee('beta');
    const d = await dashboard({ eventId: eventIds.beta! });
    expect(d.totals).toMatchObject({ events: 1, attendees: 1, sessions: 9 });
    expect(d.events.map((e) => e.slug)).toEqual(['beta']);
  });

  it('rejects an unknown preset or time zone', async () => {
    await http().get('/admin/dashboard').query({ preset: 'forever' }).set(auth()).expect(400);
    await http().get('/admin/dashboard').query({ tz: 'Mars/Base' }).set(auth()).expect(400);
  });
});
