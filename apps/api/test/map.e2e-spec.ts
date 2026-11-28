import { type EventConfig, EventConfigSchema } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent, createRoom } from './helpers';

// 1×1 transparent PNG
const PNG_1PX =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

describe('venue map', () => {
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

  it('stores an uploaded plan image and serves it back', async () => {
    const res = await http()
      .post('/admin/assets')
      .set(auth())
      .send({ mime: 'image/png', data: PNG_1PX })
      .expect(201);
    expect(res.body.url).toBe(`/assets/${res.body.id}`);
    const image = await http().get(res.body.url).buffer(true).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toContain('immutable');
    expect(Buffer.compare(image.body as Buffer, Buffer.from(PNG_1PX, 'base64'))).toBe(0);
  });

  it('rejects files that are not images', async () => {
    const res = await http()
      .post('/admin/assets')
      .set(auth())
      .send({ mime: 'text/plain', data: 'aGVsbG8=' })
      .expect(400);
    expect(res.body.error.code).toBe('UNSUPPORTED_IMAGE');
  });

  it('rejects images larger than 8 MB', async () => {
    const data = Buffer.alloc(9 * 1024 * 1024).toString('base64');
    const res = await http()
      .post('/admin/assets')
      .set(auth())
      .send({ mime: 'image/png', data })
      .expect(400);
    expect(res.body.error.code).toBe('IMAGE_TOO_LARGE');
  });

  it('places a room on a floor', async () => {
    const event = await createEvent(app, token);
    const floor = await http()
      .post(`/admin/events/${event.id}/floors`)
      .set(auth())
      .send({ name: { en: 'Ground floor' }, planUrl: '/maps/ground.png', aspect: 1.6 })
      .expect(201);
    const room = await createRoom(app, token, event.id);
    await http()
      .patch(`/admin/events/${event.id}/rooms/${room.id}`)
      .set(auth())
      .send({ zone: 'stage', floorId: floor.body.id, area: { x: 0.1, y: 0.2, w: 0.3, h: 0.25 } })
      .expect(200);

    const pub = (await http().get('/events/tech-forward-2027').expect(200)).body;
    expect(pub.floors).toEqual([
      expect.objectContaining({ key: 'ground-floor', level: 0, aspect: 1.6 }),
    ]);
    expect(pub.rooms[0]).toMatchObject({
      zone: 'stage',
      floorId: floor.body.id,
      area: { x: 0.1, y: 0.2, w: 0.3, h: 0.25 },
    });
  });

  it('rejects a floor from another event', async () => {
    const event = await createEvent(app, token);
    const other = await createEvent(app, token, { slug: 'other' });
    const floor = await http()
      .post(`/admin/events/${other.id}/floors`)
      .set(auth())
      .send({ name: { en: 'Roof' } })
      .expect(201);
    const room = await createRoom(app, token, event.id);
    const res = await http()
      .patch(`/admin/events/${event.id}/rooms/${room.id}`)
      .set(auth())
      .send({ floorId: floor.body.id })
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_REFERENCE');
  });

  it('imports floors and zones and exports them back', async () => {
    const config: EventConfig = EventConfigSchema.parse({
      slug: 'map-demo',
      name: { en: 'Map demo' },
      startsAt: '2026-11-28T09:00:00+01:00',
      endsAt: '2026-11-28T18:00:00+01:00',
      timezone: 'Europe/Bratislava',
      venueName: 'Library',
      floors: [
        {
          key: 'ground',
          name: { en: 'Ground floor' },
          level: 0,
          planUrl: '/maps/ground.png',
          aspect: 1.6,
        },
      ],
      rooms: [
        {
          key: 'catering',
          name: { en: 'Catering' },
          zone: 'food',
          floorKey: 'ground',
          area: { x: 0.6, y: 0.1, w: 0.2, h: 0.3 },
        },
        { key: 'main-stage', name: { en: 'Main stage' }, zone: 'stage' },
      ],
    });
    const { eventId } = (
      await http().post('/admin/events/import').set(auth()).send(config).expect(200)
    ).body;
    const exported = (await http().get(`/admin/events/${eventId}/export`).set(auth()).expect(200))
      .body;
    const normalized = EventConfigSchema.parse(exported);
    expect(normalized.floors).toEqual(config.floors);
    expect([...normalized.rooms].sort((a, b) => a.key.localeCompare(b.key))).toEqual(config.rooms);
  });

  it('can re-import its own export after a floor was deleted', async () => {
    const config = EventConfigSchema.parse({
      slug: 'map-demo',
      name: { en: 'Map demo' },
      startsAt: '2026-11-28T09:00:00+01:00',
      endsAt: '2026-11-28T18:00:00+01:00',
      timezone: 'Europe/Bratislava',
      venueName: 'Library',
      floors: [{ key: 'ground', name: { en: 'Ground floor' }, aspect: 1.6 }],
      rooms: [
        {
          key: 'catering',
          name: { en: 'Catering' },
          zone: 'food',
          floorKey: 'ground',
          area: { x: 0.6, y: 0.1, w: 0.2, h: 0.3 },
        },
      ],
    });
    const { eventId } = (
      await http().post('/admin/events/import').set(auth()).send(config).expect(200)
    ).body;
    const floorId = (await http().get('/events/map-demo').expect(200)).body.floors[0].id;
    await http().delete(`/admin/events/${eventId}/floors/${floorId}`).set(auth()).expect(204);

    const pub = (await http().get('/events/map-demo').expect(200)).body;
    expect(pub.rooms[0]).toMatchObject({ floorId: null, area: null });

    const exported = (await http().get(`/admin/events/${eventId}/export`).set(auth()).expect(200))
      .body;
    await http().post('/admin/events/import').set(auth()).send(exported).expect(200);
  });

  it('un-places rooms when an import drops their floor', async () => {
    const base = {
      slug: 'map-demo',
      name: { en: 'Map demo' },
      startsAt: '2026-11-28T09:00:00+01:00',
      endsAt: '2026-11-28T18:00:00+01:00',
      timezone: 'Europe/Bratislava',
      venueName: 'Library',
    };
    await http()
      .post('/admin/events/import')
      .set(auth())
      .send({
        ...base,
        floors: [{ key: 'ground', name: { en: 'Ground floor' } }],
        rooms: [
          {
            key: 'hall',
            name: { en: 'Hall' },
            floorKey: 'ground',
            area: { x: 0, y: 0, w: 0.5, h: 0.5 },
          },
        ],
      })
      .expect(200);
    await http()
      .post('/admin/events/import')
      .set(auth())
      .send({ ...base, rooms: [{ key: 'hall', name: { en: 'Hall' } }] })
      .expect(200);
    const pub = (await http().get('/events/map-demo').expect(200)).body;
    expect(pub.rooms[0]).toMatchObject({ floorId: null, area: null });
  });
});
