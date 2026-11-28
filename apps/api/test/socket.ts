import type { ClientToServerEvents, ServerToClientEvents } from '@eventloop/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { io, type Socket } from 'socket.io-client';

export type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Connects a socket.io client to a listening test app and joins the given event room. */
export async function joinEvent(app: NestFastifyApplication, eventId: string): Promise<TestSocket> {
  const url = await app.getUrl();
  const socket: TestSocket = io(url, { transports: ['websocket'], forceNew: true });
  await (socket.timeout(3000) as unknown as Socket).emitWithAck('event:join', { eventId });
  return socket;
}

/** Resolves with the next payload of `event`, or rejects after `ms`. */
export function nextMessage<E extends keyof ServerToClientEvents>(
  socket: TestSocket,
  event: E,
  ms = 1000,
): Promise<Parameters<ServerToClientEvents[E]>[0]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no "${event}" within ${ms}ms`)), ms);
    socket.once(event, ((payload: Parameters<ServerToClientEvents[E]>[0]) => {
      clearTimeout(timer);
      resolve(payload);
    }) as never);
  });
}
