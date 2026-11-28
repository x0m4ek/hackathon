import { DomainError, NotFoundError } from '../../errors';

export class UserEmailTakenError extends DomainError {
  constructor() {
    super('EMAIL_TAKEN', 'An account with this email already exists', 409);
  }
}

export class UserInvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Wrong email or password', 401);
  }
}

export class GoogleDisabledError extends DomainError {
  constructor() {
    super('GOOGLE_DISABLED', 'Sign-in with Google is not configured', 503);
  }
}

export class InvalidGoogleTokenError extends DomainError {
  constructor() {
    super('INVALID_GOOGLE_TOKEN', 'Google sign-in failed, please try again', 401);
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super('USER_NOT_FOUND', 'User not found');
  }
}

export class CheckInInvalidError extends DomainError {
  constructor() {
    super('CHECKIN_INVALID', 'This check-in code is not valid', 400);
  }
}

export class CheckInClosedError extends DomainError {
  constructor() {
    super('CHECKIN_CLOSED', 'Check-in opens 2 hours before the start and closes at the end', 400);
  }
}
