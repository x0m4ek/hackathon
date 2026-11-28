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

describe('event import', () => {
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

  const importConfig = (config: object) =>
    request(app.getHttpServer())
      .post('/admin/events/import')
      .set('Authorization', `Bearer ${token}`)
      .send(config);
  const publicEvent = async () =>
    (await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200)).body;

  it('creates the whole event from the config file', async () => {
    const res = await importConfig(loadConfig()).expect(200);
    expect(res.body).toMatchObject({ created: 1 + 4 + 5 + 9, updated: 0, deleted: 0 });
    const event = await publicEvent();
    expect(event.rooms).toHaveLength(4);
    expect(event.sessions).toHaveLength(9);
    const panel = event.sessions.find((s: { key: string }) => s.key === 'future-of-work-panel');
    expect(panel.speakerIds).toHaveLength(3);
  });

  it('keeps ids stable when the same file is imported again', async () => {
    await importConfig(loadConfig()).expect(200);
    const before = await publicEvent();
    const res = await importConfig(loadConfig()).expect(200);
    expect(res.body).toMatchObject({ created: 0, deleted: 0 });
    const after = await publicEvent();
    expect(after.sessions.map((s: { id: string }) => s.id)).toEqual(
      before.sessions.map((s: { id: string }) => s.id),
    );
  });

  it('applies edits and removes entities missing from the file', async () => {
    await importConfig(loadConfig()).expect(200);
    const edited = loadConfig();
    edited.sessions = edited.sessions.filter((s) => s.key !== 'breakout-2');
    edited.sessions[0]!.title = { en: 'Opening', sk: 'Otvorenie' };

    const res = await importConfig(edited).expect(200);

    expect(res.body.deleted).toBe(1);
    const event = await publicEvent();
    expect(event.sessions.map((s: { key: string }) => s.key)).not.toContain('breakout-2');
    expect(event.sessions[0].title).toEqual({ en: 'Opening', sk: 'Otvorenie' });
  });

  it('resolves categorySlug and round-trips covers, logo and published through export', async () => {
    const config = {
      ...loadConfig(),
      coverUrl: 'https://cdn.example.com/cover.jpg',
      logoUrl: '/assets/00000000-0000-4000-8000-000000000000',
      published: false,
    };
    config.sessions[0]!.coverUrl = 'https://cdn.example.com/keynote.jpg';
    const { eventId } = (await importConfig(config).expect(200)).body;

    const conference = (
      await request(app.getHttpServer()).get('/categories').expect(200)
    ).body.find((c: { slug: string }) => c.slug === 'conference');
    const { event, sessions } = await publicEvent();
    expect(event).toMatchObject({
      categoryId: conference.id,
      coverUrl: config.coverUrl,
      logoUrl: config.logoUrl,
      published: false,
    });
    expect(sessions.find((s: { key: string }) => s.key === config.sessions[0]!.key).coverUrl).toBe(
      'https://cdn.example.com/keynote.jpg',
    );

    const exported = (
      await request(app.getHttpServer())
        .get(`/admin/events/${eventId}/export`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
    ).body;
    expect(exported).toMatchObject({
      categorySlug: 'conference',
      coverUrl: config.coverUrl,
      logoUrl: config.logoUrl,
      published: false,
    });
    expect(
      exported.sessions.find((s: { key: string }) => s.key === config.sessions[0]!.key),
    ).toMatchObject({
      coverUrl: 'https://cdn.example.com/keynote.jpg',
    });
  });

  it('rejects an unknown categorySlug', async () => {
    const res = await importConfig({ ...loadConfig(), categorySlug: 'nope' }).expect(400);
    expect(res.body.error.code).toBe('UNKNOWN_CATEGORY');
    await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(404);
  });

  it('reports where an invalid config is wrong', async () => {
    const bad = loadConfig();
    bad.sessions[0]!.roomKey = 'nowhere';
    const res = await importConfig(bad).expect(400);
    expect(res.body.error.issues).toContainEqual(
      expect.objectContaining({ path: ['sessions', 0, 'roomKey'] }),
    );
  });

  it('requires an admin token', async () => {
    await request(app.getHttpServer()).post('/admin/events/import').send(loadConfig()).expect(401);
  });
});
