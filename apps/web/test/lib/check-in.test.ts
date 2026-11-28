import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api';
import { checkInFailure, readCheckInCode, stripCheckIn } from '@/lib/check-in';

describe('check-in param', () => {
  it('reads the code', () => {
    expect(readCheckInCode(new URLSearchParams('checkin=abc123'))).toBe('abc123');
    expect(readCheckInCode(new URLSearchParams('checkin=%20'))).toBeNull();
    expect(readCheckInCode(new URLSearchParams('x=1'))).toBeNull();
  });

  it('strips only the code', () => {
    expect(stripCheckIn(new URLSearchParams('checkin=abc'))).toBe('');
    expect(stripCheckIn(new URLSearchParams('room=1&checkin=abc'))).toBe('?room=1');
  });

  it('maps API errors', () => {
    expect(checkInFailure(new ApiError('CHECKIN_INVALID', '', 400))).toBe('invalid');
    expect(checkInFailure(new ApiError('CHECKIN_CLOSED', '', 400))).toBe('closed');
    expect(checkInFailure(new Error('x'))).toBe('failed');
  });
});
