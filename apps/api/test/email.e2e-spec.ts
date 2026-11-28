import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eventAttendance, users } from '../src/database/schema';
import { EmailService, MAIL_SENDER, type MailMessage, ReminderJob } from '../src/email';
import { createTestApp } from './app';
import { createTestDb, resetDb } from './db';
import { adminToken, createEvent } from './helpers';

const PASSWORD = 'correct horse battery';
const HOUR = 60 * 60 * 1000;

describe('email', () => {
  let app: NestFastifyApplication;
  let admin: string;
  const testDb = createTestDb();
  const sent: MailMessage[] = [];
  let failNext = false;
  const fakeSender = {
    send: async (m: MailMessage) => {
      if (failNext) {
        failNext = false;
        throw new Error('mailbox on fire');
      }
      sent.push(m);
    },
  };

  beforeAll(async () => {
    app = await createTestApp((b) => b.overrideProvider(MAIL_SENDER).useValue(fakeSender));
    admin = await adminToken(app);
  });
  beforeEach(async () => {
    sent.length = 0;
    failNext = false;
    await resetDb(testDb.db);
  });
  afterAll(async () => {
    await app.close();
    await testDb.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
  const register = async (email: string, extra: Record<string, unknown> = {}) => {
    const res = await http()
      .post('/auth/register')
      .send({ email, password: PASSWORD, firstName: email.split('@')[0], ...extra })
      .expect(201);
    return { id: res.body.user.id as string, token: res.body.token as string };
  };
  const favorite = (token: string, eventId: string) =>
    http().put(`/me/favorites/${eventId}`).set(bearer(token)).expect(204);
  const draft = (over: Record<string, unknown> = {}) => ({
    kind: 'custom',
    eventId: null,
    subject: { en: 'Hello {{firstName}}', sk: 'Ahoj {{firstName}}' },
    body: { en: 'Body for {{firstName}}', sk: '' },
    ...over,
  });
  const soonEvent = (slug: string, hoursAhead: number, extra: Record<string, unknown> = {}) =>
    createEvent(app, admin, {
      slug,
      startsAt: new Date(Date.now() + hoursAhead * HOUR).toISOString(),
      endsAt: new Date(Date.now() + (hoursAhead + 2) * HOUR).toISOString(),
      ...extra,
    });

  it('is admin only', async () => {
    await http().get('/admin/email/template?kind=custom').expect(401);
    const user = await register('u@x.io');
    await http().get('/admin/email/template?kind=custom').set(bearer(user.token)).expect(401);
  });

  it('returns default templates with placeholders', async () => {
    const res = await http()
      .get('/admin/email/template?kind=invitation')
      .set(bearer(admin))
      .expect(200);
    expect(res.body.subject.en).toContain('{{eventName}}');
    expect(res.body.body.sk).toContain('{{firstName}}');
    await http().get('/admin/email/template?kind=spam').set(bearer(admin)).expect(400);
  });

  it('previews for a user in their language, or for the admin in English', async () => {
    const event = await createEvent(app, admin, { name: { en: 'Tech <Forward>', sk: 'Tech SK' } });
    const user = await register('jana@x.io', { locale: 'sk' });
    const body = {
      draft: draft({
        kind: 'invitation',
        eventId: event.id,
        subject: { en: 'Join {{eventName}}', sk: 'Príď na {{eventName}}' },
      }),
    };

    const forUser = await http()
      .post('/admin/email/preview')
      .set(bearer(admin))
      .send({ ...body, userId: user.id })
      .expect(200);
    expect(forUser.body.subject).toBe('Príď na Tech SK');
    expect(forUser.body.html).toContain('/sk/e/tech-forward-2027');

    const forAdmin = await http()
      .post('/admin/email/preview')
      .set(bearer(admin))
      .send(body)
      .expect(200);
    expect(forAdmin.body.subject).toBe('Join Tech <Forward>');
    expect(forAdmin.body.html).toContain('Tech &lt;Forward&gt;');
    expect(sent).toHaveLength(0);

    // Event kinds need an event.
    await http()
      .post('/admin/email/preview')
      .set(bearer(admin))
      .send({ draft: draft({ kind: 'invitation' }) })
      .expect(400);
  });

  it('sends a test to the signed-in admin', async () => {
    const res = await http()
      .post('/admin/email/test')
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(200);
    expect(res.body).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(sent[0]!.to.email).toBe(process.env.ADMIN_EMAIL);
    expect(sent[0]!.unsubscribeUrl).toBeNull();
  });

  it('sends to one user only with consent, and logs failures', async () => {
    const no = await register('no@x.io');
    const yes = await register('yes@x.io', { marketingOptIn: true });

    const refused = await http()
      .post(`/admin/users/${no.id}/email`)
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(409);
    expect(refused.body.error.code).toBe('EMAIL_NO_CONSENT');
    await http()
      .post('/admin/users/00000000-0000-4000-8000-000000000000/email')
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(404);

    const ok = await http()
      .post(`/admin/users/${yes.id}/email`)
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(200);
    expect(ok.body).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(sent[0]).toMatchObject({ to: { email: 'yes@x.io' }, subject: 'Hello yes' });
    expect(sent[0]!.html).toContain('Body for yes');
    expect(sent[0]!.unsubscribeUrl).toMatch(/\/email\/unsubscribe\?token=/);

    failNext = true;
    const failed = await http()
      .post(`/admin/users/${yes.id}/email`)
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(200);
    expect(failed.body).toEqual({ sent: 0, skipped: 0, failed: 1 });

    const log = await http()
      .get(`/admin/email/log?userId=${yes.id}`)
      .set(bearer(admin))
      .expect(200);
    expect(log.body).toHaveLength(2);
    expect(log.body[0]).toMatchObject({
      status: 'failed',
      error: 'mailbox on fire',
      automatic: false,
    });
    expect(log.body[1]).toMatchObject({
      kind: 'custom',
      status: 'sent',
      to: 'yes@x.io',
      recipientName: 'yes',
      userId: yes.id,
      eventId: null,
      subject: 'Hello yes',
      error: null,
    });
    const limited = await http().get('/admin/email/log?limit=1').set(bearer(admin)).expect(200);
    expect(limited.body).toHaveLength(1);
  });

  it('counts event audiences and sends to the reachable ones', async () => {
    const event = await createEvent(app, admin);
    const a = await register('a@x.io', { marketingOptIn: true });
    const b = await register('b@x.io');
    const c = await register('c@x.io', { marketingOptIn: true });
    await favorite(a.token, event.id);
    await favorite(b.token, event.id);
    await http().put(`/events/${event.slug}/rsvp`).set(bearer(b.token)).expect(200);
    await testDb.db
      .insert(eventAttendance)
      .values({ userId: c.id, eventId: event.id, status: 'attended' });

    const counts = await http()
      .get(`/admin/events/${event.id}/email/audiences`)
      .set(bearer(admin))
      .expect(200);
    expect(counts.body).toEqual({
      favorites: { total: 2, reachable: 1 },
      going: { total: 1, reachable: 0 },
      attended: { total: 1, reachable: 1 },
    });

    // b is both a favorite and going: counted once in the union.
    const union = await http()
      .get(`/admin/events/${event.id}/email/audiences?audiences=favorites,going`)
      .set(bearer(admin))
      .expect(200);
    expect(union.body.selected).toEqual({ total: 2, reachable: 1 });

    const res = await http()
      .post(`/admin/events/${event.id}/email`)
      .set(bearer(admin))
      .send({
        audiences: ['favorites', 'going'],
        draft: draft({ kind: 'invitation', eventId: event.id }),
      })
      .expect(200);
    expect(res.body).toEqual({ sent: 1, skipped: 1, failed: 0 });
    expect(sent.map((m) => m.to.email)).toEqual(['a@x.io']);
    await http()
      .post(`/admin/events/${event.id}/email`)
      .set(bearer(admin))
      .send({ audiences: [], draft: draft() })
      .expect(400);

    const log = await http()
      .get(`/admin/email/log?eventId=${event.id}`)
      .set(bearer(admin))
      .expect(200);
    expect(log.body).toEqual([expect.objectContaining({ kind: 'invitation', userId: a.id })]);
    await http()
      .get('/admin/events/00000000-0000-4000-8000-000000000000/email/audiences')
      .set(bearer(admin))
      .expect(404);
  });

  it('unsubscribes with the footer link and redirects to the web page', async () => {
    const user = await register('bye@x.io', { marketingOptIn: true, locale: 'sk' });
    await http()
      .post(`/admin/users/${user.id}/email`)
      .set(bearer(admin))
      .send({ draft: draft() })
      .expect(200);
    const url = new URL(sent[0]!.unsubscribeUrl!);

    const res = await http().get(`${url.pathname}${url.search}`).expect(302);
    expect(res.headers.location).toBe(`${process.env.WEB_ORIGIN!.split(',')[0]}/sk/unsubscribed`);
    const me = await http().get('/me').set(bearer(user.token)).expect(200);
    expect(me.body).toMatchObject({ remindersEnabled: false, marketingOptIn: false });

    await http().get('/email/unsubscribe?token=nope').expect(400);
    // A login token is not an unsubscribe token.
    await http().get(`/email/unsubscribe?token=${user.token}`).expect(400);
  });

  it('reminds favorites once before the start, honoring the setting', async () => {
    const job = app.get(ReminderJob);
    const soon = await soonEvent('soon', 3);
    const later = await soonEvent('later', 48);
    const hidden = await soonEvent('hidden', 3, { published: false });
    const started = await soonEvent('started', -1);
    const keen = await register('keen@x.io', { locale: 'sk' });
    const quiet = await register('quiet@x.io');
    await testDb.db.update(users).set({ remindersEnabled: false }).where(eq(users.id, quiet.id));
    for (const e of [soon, later, hidden, started]) await favorite(keen.token, e.id);
    await favorite(quiet.token, soon.id);

    expect(await job.runOnce(new Date())).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to.email).toBe('keen@x.io');
    expect(sent[0]!.subject).toContain('Pripomienka');
    expect(await job.runOnce(new Date())).toBe(0);
    expect(sent).toHaveLength(1);

    const log = await http()
      .get(`/admin/email/log?eventId=${soon.id}`)
      .set(bearer(admin))
      .expect(200);
    expect(log.body).toEqual([expect.objectContaining({ kind: 'reminder', automatic: true })]);

    // An admin-sent reminder does not block the automatic one, and the 48h event comes due later.
    expect(await job.runOnce(new Date(Date.now() + 30 * HOUR))).toBe(1);
    expect(sent[1]!.html).toContain('/sk/e/later');
  });

  it('sends a forced language to everyone', async () => {
    const user = await register('sk@x.io', { locale: 'sk', marketingOptIn: true });
    await http()
      .post(`/admin/users/${user.id}/email`)
      .set(bearer(admin))
      .send({ draft: draft({ locale: 'en' }) })
      .expect(200);
    expect(sent[0]!.subject).toBe('Hello sk');
  });

  it('runs event automations once per person, in their window, to the chosen audience', async () => {
    const service = app.get(EmailService);
    const event = await soonEvent('auto', 1);
    const fan = await register('fan@x.io');
    const guest = await register('guest@x.io', { marketingOptIn: true });
    await favorite(fan.token, event.id);
    await testDb.db
      .insert(eventAttendance)
      .values({ userId: guest.id, eventId: event.id, status: 'attended' });
    const automation = (over: Record<string, unknown>) =>
      http()
        .post(`/admin/events/${event.id}/email/automations`)
        .set(bearer(admin))
        .send({
          trigger: 'before_start',
          offsetMinutes: 120,
          audiences: ['favorites'],
          subject: { en: 'Soon: {{eventName}}', sk: '' },
          body: { en: 'See you, {{firstName}}', sk: '' },
          enabled: true,
          ...over,
        })
        .expect(201);
    const before = (await automation({})).body;
    await automation({
      trigger: 'after_end',
      offsetMinutes: 0,
      audiences: ['attended', 'favorites'],
    });

    // 2 h before a start 1 h away: due now, once.
    expect(await service.runAutomations(new Date())).toBe(1);
    expect(sent.map((m) => m.to.email)).toEqual(['fan@x.io']);
    expect(await service.runAutomations(new Date())).toBe(0);

    // After the end (3 h from now) the thank-you goes to the checked-in guest only.
    expect(await service.runAutomations(new Date(Date.now() + 3.5 * HOUR))).toBe(1);
    expect(sent[1]!.to.email).toBe('guest@x.io');
    // Long past the grace window nothing more is sent.
    expect(await service.runAutomations(new Date(Date.now() + 30 * HOUR))).toBe(0);

    const list = await http()
      .get(`/admin/events/${event.id}/email/automations`)
      .set(bearer(admin))
      .expect(200);
    expect(list.body.map((a: { sent: number }) => a.sent)).toEqual([1, 1]);

    await http()
      .put(`/admin/email/automations/${before.id}`)
      .set(bearer(admin))
      .send({
        ...before,
        id: undefined,
        eventId: undefined,
        fireAt: undefined,
        sent: undefined,
        enabled: false,
      })
      .expect(200);
    await http().delete(`/admin/email/automations/${before.id}`).set(bearer(admin)).expect(204);
    await http().delete(`/admin/email/automations/${before.id}`).set(bearer(admin)).expect(404);
  });

  it('copies an announcement to email in the background; a failed send does not fail it', async () => {
    const event = await soonEvent('news', 1);
    const fan = await register('fan@x.io');
    const quiet = await register('quiet@x.io');
    await testDb.db.update(users).set({ remindersEnabled: false }).where(eq(users.id, quiet.id));
    await favorite(fan.token, event.id);
    await favorite(quiet.token, event.id);

    failNext = true;
    await http()
      .post(`/admin/events/${event.id}/announcements`)
      .set(bearer(admin))
      .send({ message: { en: 'Lunch moved to 13:00' }, level: 'warning', email: true })
      .expect(201);
    const logged = async () =>
      (await http().get(`/admin/email/log?eventId=${event.id}`).set(bearer(admin))).body as {
        status: string;
      }[];
    await expect.poll(logged).toEqual([expect.objectContaining({ status: 'failed' })]);

    await http()
      .post(`/admin/events/${event.id}/announcements`)
      .set(bearer(admin))
      .send({ message: { en: 'Doors open' }, email: true })
      .expect(201);
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]!.to.email).toBe('fan@x.io');
    expect(sent[0]!.text).toContain('Doors open');

    // Without the flag nothing is emailed.
    await http()
      .post(`/admin/events/${event.id}/announcements`)
      .set(bearer(admin))
      .send({ message: { en: 'Quiet one' } })
      .expect(201);
    expect(sent).toHaveLength(1);
  });
});
