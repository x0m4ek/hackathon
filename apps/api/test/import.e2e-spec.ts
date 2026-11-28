import type { EventConfig } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { importEvent } from './helpers';

const loadConfig = (): EventConfig =>
  JSON.parse(
    readFileSync(resolve(__dirname, '../../../events/tech-forward-2027.json'), 'utf8'),
  ) as EventConfig;

describe('event import', () => {
  let app: NestFastifyApplication;
  const testDb = createTestDb();

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(testDb.db));
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const importConfig = (config: object) => importEvent(app, config);
  const publicEvent = async () =>
    (await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(200)).body;

  it('creates the whole event from the config file', async () => {
    const res = await importConfig(loadConfig());
    expect(res).toMatchObject({ created: 1 + 4 + 5 + 9, updated: 0, deleted: 0 });
    const event = await publicEvent();
    expect(event.rooms).toHaveLength(4);
    expect(event.sessions).toHaveLength(9);
    const panel = event.sessions.find((s: { key: string }) => s.key === 'future-of-work-panel');
    expect(panel.speakerIds).toHaveLength(3);
  });

  it('keeps ids stable when the same file is imported again', async () => {
    await importConfig(loadConfig());
    const before = await publicEvent();
    const res = await importConfig(loadConfig());
    expect(res).toMatchObject({ created: 0, deleted: 0 });
    const after = await publicEvent();
    expect(after.sessions.map((s: { id: string }) => s.id)).toEqual(
      before.sessions.map((s: { id: string }) => s.id),
    );
  });

  it('applies edits and removes entities missing from the file', async () => {
    await importConfig(loadConfig());
    const edited = loadConfig();
    edited.sessions = edited.sessions.filter((s) => s.key !== 'breakout-2');
    edited.sessions[0]!.title = { en: 'Opening', sk: 'Otvorenie' };

    const res = await importConfig(edited);

    expect(res.deleted).toBe(1);
    const event = await publicEvent();
    expect(event.sessions.map((s: { key: string }) => s.key)).not.toContain('breakout-2');
    expect(event.sessions[0].title).toEqual({ en: 'Opening', sk: 'Otvorenie' });
  });

  it('resolves categorySlug and imports covers, logo and published', async () => {
    const config = {
      ...loadConfig(),
      coverUrl: 'https://cdn.example.com/cover.jpg',
      logoUrl: '/assets/00000000-0000-4000-8000-000000000000',
      published: false,
    };
    config.sessions[0]!.coverUrl = 'https://cdn.example.com/keynote.jpg';
    await importConfig(config);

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
  });

  it('rejects an unknown categorySlug', async () => {
    await expect(importConfig({ ...loadConfig(), categorySlug: 'nope' })).rejects.toMatchObject({
      code: 'UNKNOWN_CATEGORY',
    });
    await request(app.getHttpServer()).get('/events/tech-forward-2027').expect(404);
  });

  it('reports where an invalid config is wrong', async () => {
    const bad = loadConfig();
    bad.sessions[0]!.roomKey = 'nowhere';
    await expect(importConfig(bad)).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ path: ['sessions', 0, 'roomKey'] }),
      ]),
    });
  });
});
