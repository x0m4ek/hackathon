import type { ServerEventName, ServerEventPayload } from '@eventloop/shared';

export const REALTIME_PUBLISHER = Symbol('REALTIME_PUBLISHER');

/** How feature modules broadcast live changes without knowing about Socket.IO. */
export interface RealtimePublisher {
  toEvent<E extends ServerEventName>(
    eventId: string,
    name: E,
    payload: ServerEventPayload<E>,
  ): void;
}
