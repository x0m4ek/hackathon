export type DomainErrorStatus = 400 | 401 | 403 | 404 | 409 | 503;

/** Base class for expected business errors; mapped to `{ error: { code, message } }` responses. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: DomainErrorStatus,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
