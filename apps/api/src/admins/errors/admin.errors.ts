import { DomainError, NotFoundError } from '../../errors';

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Wrong email or password', 401);
  }
}

export class EmailTakenError extends DomainError {
  constructor() {
    super('EMAIL_TAKEN', 'An admin with this email already exists', 409);
  }
}

export class CannotDeleteSelfError extends DomainError {
  constructor() {
    super('CANNOT_DELETE_SELF', 'You cannot remove your own account', 409);
  }
}

export class LastAdminError extends DomainError {
  constructor() {
    super('LAST_ADMIN', 'At least one admin must remain', 409);
  }
}

export class WrongPasswordError extends DomainError {
  constructor() {
    super('WRONG_PASSWORD', 'Your current password is not correct', 400);
  }
}

export class AdminNotFoundError extends NotFoundError {
  constructor() {
    super('ADMIN_NOT_FOUND', 'Admin not found');
  }
}
