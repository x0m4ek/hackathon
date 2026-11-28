import { DomainError, NotFoundError } from '../../errors';

export class SessionNotFoundError extends NotFoundError {
  constructor() {
    super('SESSION_NOT_FOUND', 'Session not found');
  }
}

export class SpeakerNotFoundError extends NotFoundError {
  constructor() {
    super('SPEAKER_NOT_FOUND', 'Speaker not found');
  }
}

export class InvalidReferenceError extends DomainError {
  constructor(field: 'roomId' | 'speakerIds') {
    super('INVALID_REFERENCE', `${field} must reference items of this event`, 400);
  }
}

export class InvalidTimeRangeError extends DomainError {
  constructor() {
    super('INVALID_TIME_RANGE', 'Session must end after it starts', 400);
  }
}
