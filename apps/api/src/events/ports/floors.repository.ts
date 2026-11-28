import type { CreateFloorInput, Floor, UpdateFloorInput } from '@eventloop/shared';

export const FLOORS_REPOSITORY = Symbol('FLOORS_REPOSITORY');

export interface FloorsRepository {
  keysForEvent(eventId: string): Promise<Set<string>>;
  belongsToEvent(eventId: string, floorId: string): Promise<boolean>;
  create(eventId: string, key: string, input: CreateFloorInput): Promise<Floor>;
  update(eventId: string, floorId: string, input: UpdateFloorInput): Promise<Floor | null>;
  delete(eventId: string, floorId: string): Promise<boolean>;
}
