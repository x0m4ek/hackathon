import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api';
import { fieldIssues, isValidName } from '@/lib/name';

describe('isValidName', () => {
  it.each(['Jana', 'Ľubomír', 'Anne-Marie', "O'Brien", 'O’Neil', 'St. John', 'Дмитро', ''])(
    'accepts %s',
    (name) => expect(isValidName(name)).toBe(true),
  );
  it.each(['Jana1', 'a@b', 'x_y', '<b>', 'Hi!'])('rejects %s', (name) =>
    expect(isValidName(name)).toBe(false),
  );
});

describe('fieldIssues', () => {
  it('picks the first message per known field', () => {
    const error = new ApiError('VALIDATION_FAILED', 'bad', 400, [
      { path: ['firstName'], message: 'A' },
      { path: ['firstName'], message: 'B' },
      { path: ['email'], message: 'C' },
    ]);
    expect(fieldIssues(error, ['firstName', 'lastName'])).toEqual({ firstName: 'A' });
  });
  it('is empty for other errors', () => {
    expect(fieldIssues(new Error('x'), ['firstName'])).toEqual({});
  });
});
