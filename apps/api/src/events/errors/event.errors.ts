import { DomainError, NotFoundError } from '../../errors';

export class EventNotFoundError extends NotFoundError {
  constructor() {
    super('EVENT_NOT_FOUND', 'Event not found');
  }
}

export class SlugTakenError extends DomainError {
  constructor(slug: string) {
    super('SLUG_TAKEN', `An event with slug "${slug}" already exists`, 409);
  }
}

export class RoomNotFoundError extends NotFoundError {
  constructor() {
    super('ROOM_NOT_FOUND', 'Room not found');
  }
}

export class RoomInUseError extends DomainError {
  constructor() {
    super('ROOM_IN_USE', 'This room still hosts sessions. Move or delete them first.', 409);
  }
}

export class FloorNotFoundError extends NotFoundError {
  constructor() {
    super('FLOOR_NOT_FOUND', 'Floor not found');
  }
}

export class InvalidFloorReferenceError extends DomainError {
  constructor() {
    super('INVALID_REFERENCE', 'floorId must reference a floor of this event', 400);
  }
}
