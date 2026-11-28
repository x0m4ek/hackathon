import { describe, expect, it } from 'vitest';
import { NAME_MAX_LENGTH, RegisterInput } from '../../src/schemas/user.js';

const base = { email: 'a@b.co', password: 'password123', lastName: '' };

describe('user names', () => {
  it('accepts accented names, hyphens and apostrophes', () => {
    for (const firstName of ['Mária', "O'Neil", 'Anna-Lena', 'Ковальчук', 'J. R.'])
      expect(RegisterInput.safeParse({ ...base, firstName }).success).toBe(true);
  });
  it('rejects digits, symbols and over-long names', () => {
    for (const firstName of ['R2D2', '<script>', 'a'.repeat(NAME_MAX_LENGTH + 1), ' '])
      expect(RegisterInput.safeParse({ ...base, firstName }).success).toBe(false);
  });
});
