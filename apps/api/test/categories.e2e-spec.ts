import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent } from './helpers';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('categories', () => {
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
  const create = (body: object) => http().post('/admin/categories').set(auth()).send(body);

  it('lists categories publicly by sort order, then English name', async () => {
    await create({ slug: 'expo', name: { en: 'Expos' }, sortOrder: 1 }).expect(201);
    const res = await http().get('/categories').expect(200);
    expect(res.body.map((c: { slug: string }) => c.slug)).toEqual([
      'hackathon',
      'conference',
      'expo',
      'workshop',
      'meetup',
    ]);
    expect(res.body[0]).toEqual({
      id: expect.any(String),
      slug: 'hackathon',
      name: { en: 'Hackathons', sk: 'Hackathony' },
      icon: 'code',
      sortOrder: 0,
    });
  });

  it('creates with defaults, updates and deletes', async () => {
    const created = (await create({ slug: 'expo', name: { en: 'Expos' } }).expect(201)).body;
    expect(created).toMatchObject({ slug: 'expo', icon: 'sparkles', sortOrder: 0 });

    const updated = await http()
      .patch(`/admin/categories/${created.id}`)
      .set(auth())
      .send({ icon: 'trophy', name: { en: 'Expos', sk: 'Výstavy' } })
      .expect(200);
    expect(updated.body).toMatchObject({ slug: 'expo', icon: 'trophy', name: { sk: 'Výstavy' } });

    await http().delete(`/admin/categories/${created.id}`).set(auth()).expect(204);
    const list = (await http().get('/admin/categories').set(auth()).expect(200)).body;
    expect(list.map((c: { slug: string }) => c.slug)).not.toContain('expo');
  });

  it('rejects a duplicate slug with 409', async () => {
    const res = await create({ slug: 'hackathon', name: { en: 'Again' } }).expect(409);
    expect(res.body.error.code).toBe('CATEGORY_SLUG_TAKEN');
    const expo = (await create({ slug: 'expo', name: { en: 'Expos' } }).expect(201)).body;
    await http()
      .patch(`/admin/categories/${expo.id}`)
      .set(auth())
      .send({ slug: 'meetup' })
      .expect(409);
  });

  it('returns 404 for an unknown id', async () => {
    const patch = await http()
      .patch(`/admin/categories/${UNKNOWN_ID}`)
      .set(auth())
      .send({ sortOrder: 2 })
      .expect(404);
    expect(patch.body.error.code).toBe('CATEGORY_NOT_FOUND');
    await http().delete(`/admin/categories/${UNKNOWN_ID}`).set(auth()).expect(404);
  });

  it('rejects an unknown icon', async () => {
    await create({ slug: 'expo', name: { en: 'Expos' }, icon: 'rocket-ship' }).expect(400);
  });

  it('leaves events uncategorized when their category is deleted', async () => {
    const expo = (await create({ slug: 'expo', name: { en: 'Expos' } }).expect(201)).body;
    const event = await createEvent(app, token, { categoryId: expo.id });
    expect(event.categoryId).toBe(expo.id);
    await http().delete(`/admin/categories/${expo.id}`).set(auth()).expect(204);
    const res = await http().get(`/admin/events/${event.id}`).set(auth()).expect(200);
    expect(res.body.categoryId).toBeNull();
  });

  it('requires an admin for writes', async () => {
    await http().get('/admin/categories').expect(401);
    await http()
      .post('/admin/categories')
      .send({ slug: 'x', name: { en: 'X' } })
      .expect(401);
  });
});
