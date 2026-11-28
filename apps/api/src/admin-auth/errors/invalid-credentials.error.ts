import { DomainError } from '../../errors';

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Wrong password', 401);
  }
}
