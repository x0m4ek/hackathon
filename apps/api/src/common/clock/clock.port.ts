export const CLOCK = Symbol('CLOCK');

/** Source of "now" for services; inject it instead of calling `new Date()` so time is controllable. */
export interface Clock {
  now(): Date;
}
