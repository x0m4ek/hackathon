import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eventPhotos } from '../src/database/schema';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent, createRoom, sessionInput } from './helpers';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const PDF = Buffer.from('%PDF-1.4\n%%EOF\n').toString('base64');

describe('event materials', () => {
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

  async function setup() {
    const event = await createEvent(app, token);
    const room = await createRoom(app, token, event.id);
    const newSession = async (startsAt: string, endsAt: string) =>
      (
        await http()
          .post(`/admin/events/${event.id}/sessions`)
          .set(auth())
          .send(sessionInput(room.id, { startsAt, endsAt }))
          .expect(201)
      ).body as { id: string };
    const late = await newSession('2027-05-12T14:00:00+02:00', '2027-05-12T15:00:00+02:00');
    const early = await newSession('2027-05-12T10:00:00+02:00', '2027-05-12T11:00:00+02:00');
    return { event, late, early };
  }
  const addMaterial = (sessionId: string, body: object) =>
    http().post(`/admin/sessions/${sessionId}/materials`).set(auth()).send(body);

  it('accepts a real PDF upload and rejects a fake one; /me/assets refuses PDFs', async () => {
    const res = await http()
      .post('/admin/assets')
      .set(auth())
      .send({ mime: 'application/pdf', data: PDF })
      .expect(201);
    const file = await http().get(res.body.url).buffer(true).expect(200);
    expect(file.headers['content-type']).toBe('application/pdf');

    const fake = await http()
      .post('/admin/assets')
      .set(auth())
      .send({ mime: 'application/pdf', data: Buffer.from('hello').toString('base64') })
      .expect(400);
    expect(fake.body.error.code).toBe('UNSUPPORTED_PDF');

    const user = (
      await http()
        .post('/auth/register')
        .send({ email: 'a@b.co', password: 'correct horse battery', firstName: 'A', lastName: 'B' })
        .expect(201)
    ).body.token as string;
    const me = await http()
      .post('/me/assets')
      .set({ Authorization: `Bearer ${user}` })
      .send({ mime: 'application/pdf', data: PDF })
      .expect(400);
    expect(me.body.error.code).toBe('UNSUPPORTED_IMAGE');
  });

  it('creates, orders, updates and deletes session materials', async () => {
    const { event, late, early } = await setup();
    const slides = (
      await addMaterial(late.id, {
        kind: 'file',
        title: 'Slides',
        url: '/assets/abc',
        mime: 'application/pdf',
        sizeBytes: 1234,
      }).expect(201)
    ).body;
    expect(slides).toMatchObject({
      kind: 'file',
      sortOrder: 0,
      mime: 'application/pdf',
      sizeBytes: 1234,
    });

    const repo = (
      await addMaterial(late.id, {
        kind: 'link',
        title: 'Repo',
        url: 'https://github.com/x/y',
        mime: 'text/html',
        sizeBytes: 9,
      }).expect(201)
    ).body;
    expect(repo).toMatchObject({ kind: 'link', sortOrder: 1, mime: null, sizeBytes: null });
    const rec = (
      await addMaterial(early.id, {
        kind: 'link',
        title: 'Recording',
        url: 'https://youtu.be/x',
      }).expect(201)
    ).body;

    await addMaterial(late.id, { kind: 'link', title: '', url: 'https://x.y' }).expect(400);
    const missing = await addMaterial(UNKNOWN_ID, {
      kind: 'link',
      title: 'X',
      url: 'https://x.y',
    }).expect(404);
    expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');

    const renamed = await http()
      .patch(`/admin/materials/${repo.id}`)
      .set(auth())
      .send({ title: 'Workshop repo', sortOrder: -1 })
      .expect(200);
    expect(renamed.body).toMatchObject({ title: 'Workshop repo', sortOrder: -1 });

    const adminList = (
      await http().get(`/admin/sessions/${late.id}/materials`).set(auth()).expect(200)
    ).body;
    expect(adminList.map((m: { id: string }) => m.id)).toEqual([repo.id, slides.id]);

    // Public: by session start time, then sortOrder.
    const pub = (await http().get(`/events/${event.slug}/materials`).expect(200)).body;
    expect(pub.map((m: { id: string }) => m.id)).toEqual([rec.id, repo.id, slides.id]);
    await http().get('/events/nope/materials').expect(404);

    await http().delete(`/admin/materials/${slides.id}`).set(auth()).expect(204);
    const gone = await http().delete(`/admin/materials/${slides.id}`).set(auth()).expect(404);
    expect(gone.body.error.code).toBe('MATERIAL_NOT_FOUND');
    await http()
      .patch(`/admin/materials/${UNKNOWN_ID}`)
      .set(auth())
      .send({ title: 'X' })
      .expect(404);
    await http().get(`/admin/sessions/${UNKNOWN_ID}/materials`).set(auth()).expect(404);
    await http().get(`/admin/sessions/${late.id}/materials`).expect(401);

    // Deleting a session drops its materials.
    await http().delete(`/admin/events/${event.id}/sessions/${late.id}`).set(auth()).expect(204);
    const after = (await http().get(`/events/${event.slug}/materials`).expect(200)).body;
    expect(after.map((m: { id: string }) => m.id)).toEqual([rec.id]);
  });

  it('adds photos in batches, orders, updates and deletes them', async () => {
    const { event } = await setup();
    const first = (
      await http()
        .post(`/admin/events/${event.id}/photos`)
        .set(auth())
        .send({ photos: [{ url: '/assets/a', caption: 'Opening' }, { url: '/assets/b' }] })
        .expect(201)
    ).body;
    expect(first).toMatchObject([
      { url: '/assets/a', caption: 'Opening', sortOrder: 0 },
      { url: '/assets/b', caption: null, sortOrder: 1 },
    ]);
    const [third] = (
      await http()
        .post(`/admin/events/${event.id}/photos`)
        .set(auth())
        .send({ photos: [{ url: 'https://cdn.example.com/c.jpg' }] })
        .expect(201)
    ).body;
    expect(third.sortOrder).toBe(2);

    await http()
      .post(`/admin/events/${event.id}/photos`)
      .set(auth())
      .send({ photos: [] })
      .expect(400);
    const noEvent = await http()
      .post(`/admin/events/${UNKNOWN_ID}/photos`)
      .set(auth())
      .send({ photos: [{ url: '/assets/a' }] })
      .expect(404);
    expect(noEvent.body.error.code).toBe('EVENT_NOT_FOUND');

    await http()
      .patch(`/admin/photos/${third.id}`)
      .set(auth())
      .send({ caption: 'Awards', sortOrder: -1 })
      .expect(200);
    const pub = (await http().get(`/events/${event.slug}/photos`).expect(200)).body;
    expect(pub.map((p: { id: string }) => p.id)).toEqual([third.id, first[0].id, first[1].id]);
    expect(pub[0].caption).toBe('Awards');
    await http().get('/events/nope/photos').expect(404);
    expect(
      (await http().get(`/admin/events/${event.id}/photos`).set(auth()).expect(200)).body,
    ).toHaveLength(3);

    await http().delete(`/admin/photos/${third.id}`).set(auth()).expect(204);
    const gone = await http().delete(`/admin/photos/${third.id}`).set(auth()).expect(404);
    expect(gone.body.error.code).toBe('PHOTO_NOT_FOUND');

    // Deleting the event drops its photos.
    await http().delete(`/admin/events/${event.id}`).set(auth()).expect(204);
    expect(await testDb.db.select().from(eventPhotos)).toEqual([]);
  });
});
