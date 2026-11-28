import {
  type ClientToServerEvents,
  type ServerEventName,
  type ServerEventPayload,
  type ServerToClientEvents,
  IdSchema,
  SOCKET_EVENTS,
  eventRoom,
} from '@eventloop/shared';
import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { RealtimePublisher } from '../ports/realtime-publisher.port';

const JoinPayload = z.object({ eventId: IdSchema });

/** Socket.IO entry point. Clients only join rooms; all writes go through REST. */
@WebSocketGateway()
export class EventsGateway implements RealtimePublisher {
  private readonly logger = new Logger(EventsGateway.name);

  @WebSocketServer()
  private readonly server!: Server<ClientToServerEvents, ServerToClientEvents>;

  @SubscribeMessage(SOCKET_EVENTS.join)
  async join(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown,
  ): Promise<{ ok: boolean }> {
    const parsed = JoinPayload.safeParse(body);
    if (!parsed.success) return { ok: false };
    await client.join(eventRoom(parsed.data.eventId));
    return { ok: true };
  }

  @SubscribeMessage(SOCKET_EVENTS.leave)
  async leave(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown,
  ): Promise<{ ok: boolean }> {
    const parsed = JoinPayload.safeParse(body);
    if (!parsed.success) return { ok: false };
    await client.leave(eventRoom(parsed.data.eventId));
    return { ok: true };
  }

  toEvent<E extends ServerEventName>(
    eventId: string,
    name: E,
    payload: ServerEventPayload<E>,
  ): void {
    // No socket server in CLI contexts (e.g. the seed script): nothing to broadcast to.
    if (!this.server) return;
    this.logger.debug(`${name} → ${eventRoom(eventId)}`);
    (this.server.to(eventRoom(eventId)).emit as (ev: E, p: ServerEventPayload<E>) => boolean)(
      name,
      payload,
    );
  }

  async onlineCount(eventId: string): Promise<number> {
    if (!this.server) return 0;
    return (await this.server.in(eventRoom(eventId)).fetchSockets()).length;
  }
}
