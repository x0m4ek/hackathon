import type { CreateRoomInput, Room, UpdateRoomInput } from '@eventloop/shared';

export const ROOMS_REPOSITORY = Symbol('ROOMS_REPOSITORY');

export interface RoomsRepository {
  keysForEvent(eventId: string): Promise<Set<string>>;
  create(eventId: string, key: string, input: CreateRoomInput): Promise<Room>;
  update(eventId: string, roomId: string, input: UpdateRoomInput): Promise<Room | null>;
  delete(eventId: string, roomId: string): Promise<'deleted' | 'not_found' | 'in_use'>;
}
