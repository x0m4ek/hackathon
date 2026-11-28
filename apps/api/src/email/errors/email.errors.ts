import { DomainError } from '../../errors';

export class EmailNoConsentError extends DomainError {
  constructor() {
    super('EMAIL_NO_CONSENT', 'This user has not agreed to emails from organizers', 409);
  }
}

export class InvalidUnsubscribeTokenError extends DomainError {
  constructor() {
    super('INVALID_UNSUBSCRIBE_TOKEN', 'This unsubscribe link is not valid', 400);
  }
}

export class EmailAutomationNotFoundError extends DomainError {
  constructor() {
    super('EMAIL_AUTOMATION_NOT_FOUND', 'Automation not found', 404);
  }
}
