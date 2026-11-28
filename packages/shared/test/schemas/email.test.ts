import { describe, expect, it } from 'vitest';
import { automationFireAt, automationKind } from '../../src/schemas/email.js';

const event = { startsAt: '2027-05-12T09:00:00Z', endsAt: '2027-05-12T17:00:00Z' };

describe('automationFireAt', () => {
  it('fires before the start, at the start, or after the end', () => {
    const at = (trigger: 'before_start' | 'at_start' | 'after_end', offsetMinutes: number) =>
      automationFireAt({ trigger, offsetMinutes }, event).toISOString();
    expect(at('before_start', 120)).toBe('2027-05-12T07:00:00.000Z');
    expect(at('at_start', 120)).toBe('2027-05-12T09:00:00.000Z');
    expect(at('after_end', 60)).toBe('2027-05-12T18:00:00.000Z');
  });

  it('labels the end email as a thank-you and the rest as reminders', () => {
    expect(automationKind('after_end')).toBe('thanks');
    expect(automationKind('at_start')).toBe('reminder');
  });
});
