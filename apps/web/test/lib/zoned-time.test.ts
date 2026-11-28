import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';

describe('datetime-local values in the event time zone', () => {
  const originalTz = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = 'Asia/Tokyo'; // the admin's laptop is elsewhere
  });
  afterAll(() => {
    process.env.TZ = originalTz;
  });

  it('shows an instant as event-local wall time', () => {
    expect(toZonedInput('2027-05-12T07:00:00.000Z', 'Europe/Bratislava')).toBe('2027-05-12T09:00');
  });

  it('reads event-local wall time back into an instant (summer time)', () => {
    expect(fromZonedInput('2027-05-12T09:00', 'Europe/Bratislava')).toBe(
      '2027-05-12T07:00:00.000Z',
    );
  });

  it('reads event-local wall time back into an instant (winter time)', () => {
    expect(fromZonedInput('2027-01-10T09:00', 'Europe/Bratislava')).toBe(
      '2027-01-10T08:00:00.000Z',
    );
  });

  it('round-trips', () => {
    const iso = '2027-05-12T14:15:00.000Z';
    expect(fromZonedInput(toZonedInput(iso, 'Europe/Bratislava'), 'Europe/Bratislava')).toBe(iso);
  });
});
