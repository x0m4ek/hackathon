import type { ClientToServerEvents, ServerToClientEvents } from '@eventloop/shared';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from './config';

export type LiveSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: LiveSocket | null = null;

/** One shared socket per browser tab. */
export function getSocket(): LiveSocket {
  socket ??= io(API_URL, { transports: ['websocket'], autoConnect: true });
  return socket;
}
