import { DomainError } from '../../errors';

export class AnnouncementSessionError extends DomainError {
  constructor() {
    super('INVALID_REFERENCE', 'sessionId must reference a session of this event', 400);
  }
}
