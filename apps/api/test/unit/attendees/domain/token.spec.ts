import { describe, expect, it } from 'vitest';
import { generateToken, hashToken } from '../../../../src/attendees/domain/token';

describe('attendee tokens', () => {
  it('generates a long random token and stores only its hash', () => {
    const { token, hash } = generateToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(hash).not.toBe(token);
    expect(hashToken(token)).toBe(hash);
  });

  it('never repeats tokens', () => {
    expect(generateToken().token).not.toBe(generateToken().token);
  });
});
