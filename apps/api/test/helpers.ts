import { type CreateEventInput, type Event, EventConfigSchema } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { EventImportService } from '../src/events';
import type { ImportResult } from '../src/events/ports/event-import.repository';

/** Creates or updates a whole event from a config file, like the seed script does. */
export async function importEvent(
  app: NestFastifyApplication,
  config: unknown,
): Promise<ImportResult> {
  return app.get(EventImportService).import(EventConfigSchema.parse(config));
}

export async function adminToken(app: NestFastifyApplication): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/admin/login')
    .send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
    .expect(200);
  return res.body.token as string;
}

export const eventInput = (overrides: Partial<CreateEventInput> = {}) => ({
  slug: 'tech-forward-2027',
  name: { en: 'TECH FORWARD', sk: 'TECH FORWARD' },
  startsAt: '2027-05-12T09:00:00+02:00',
  endsAt: '2027-05-12T17:00:00+02:00',
  timezone: 'Europe/Bratislava',
  venueName: 'TUKE',
  ...overrides,
});

export async function createEvent(
  app: NestFastifyApplication,
  token: string,
  overrides: Partial<CreateEventInput> = {},
): Promise<Event> {
  const res = await request(app.getHttpServer())
    .post('/admin/events')
    .set('Authorization', `Bearer ${token}`)
    .send(eventInput(overrides))
    .expect(201);
  return res.body as Event;
}

export async function createRoom(
  app: NestFastifyApplication,
  token: string,
  eventId: string,
  name = 'Congress Hall',
): Promise<{ id: string; key: string }> {
  const res = await request(app.getHttpServer())
    .post(`/admin/events/${eventId}/rooms`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: { en: name } })
    .expect(201);
  return res.body as { id: string; key: string };
}

export async function createSpeaker(
  app: NestFastifyApplication,
  token: string,
  eventId: string,
  name = 'Jane Doe',
): Promise<{ id: string; key: string }> {
  const res = await request(app.getHttpServer())
    .post(`/admin/events/${eventId}/speakers`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name })
    .expect(201);
  return res.body as { id: string; key: string };
}

export const sessionInput = (roomId: string, overrides: Record<string, unknown> = {}) => ({
  roomId,
  title: { en: 'Breakout room session 1', sk: 'Breakout sekcia 1' },
  kind: 'breakout',
  startsAt: '2027-05-12T11:00:00+02:00',
  endsAt: '2027-05-12T12:00:00+02:00',
  ...overrides,
});
