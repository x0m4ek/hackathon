import type { Announcement } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../src/realtime';
import { createTestApp } from './app';
import { joinEvent, nextMessage, type TestSocket } from './socket';

const EVENT_X = '11111111-1111-4111-8111-111111111111';
const EVENT_Y = '22222222-2222-4222-8222-222222222222';

describe('realtime gateway', () => {
  let app: NestFastifyApplication;
  let sockets: TestSocket[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, '127.0.0.1');
  });
  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await app.close();
  });

  it('delivers a message only to clients that joined that event', async () => {
    const inX = await joinEvent(app, EVENT_X);
    const inY = await joinEvent(app, EVENT_Y);
    sockets = [inX, inY];
    const announcement: Announcement = {
      id: '33333333-3333-4333-8333-333333333333',
      eventId: EVENT_X,
      message: { en: 'Lunch moved', sk: '' },
      level: 'info',
      sessionId: null,
      createdAt: new Date().toISOString(),
    };

    const receivedX = nextMessage(inX, 'announcement.created');
    const receivedY = nextMessage(inY, 'announcement.created', 300);
    app
      .get<RealtimePublisher>(REALTIME_PUBLISHER)
      .toEvent(EVENT_X, 'announcement.created', { announcement });

    await expect(receivedX).resolves.toEqual({ announcement });
    await expect(receivedY).rejects.toThrow('no "announcement.created"');
  });

  it('stops delivering an event after the client leaves it', async () => {
    const socket = await joinEvent(app, EVENT_X);
    sockets.push(socket);
    await (socket.timeout(3000) as unknown as Socket).emitWithAck('event:leave', {
      eventId: EVENT_X,
    });

    const received = nextMessage(socket, 'event.updated', 300);
    app
      .get<RealtimePublisher>(REALTIME_PUBLISHER)
      .toEvent(EVENT_X, 'event.updated', { eventId: EVENT_X });

    await expect(received).rejects.toThrow('no "event.updated"');
  });
});
