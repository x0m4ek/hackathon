import { describe, expect, it } from 'vitest';
import { describeSendResult, insertAt } from '@/features/admin/email/draft-text';

describe('insertAt', () => {
  it('inserts at the caret', () => {
    expect(insertAt('Hi !', 3, 3, '{{firstName}}')).toEqual({
      text: 'Hi {{firstName}}!',
      caret: 16,
    });
  });
  it('replaces the selection', () => {
    expect(insertAt('Hi you!', 3, 6, 'X')).toEqual({ text: 'Hi X!', caret: 4 });
  });
  it('clamps out-of-range positions to the end', () => {
    expect(insertAt('ab', 9, 9, 'c')).toEqual({ text: 'abc', caret: 3 });
  });
});

describe('describeSendResult', () => {
  it('omits zero counts', () => {
    expect(describeSendResult({ sent: 1, skipped: 0, failed: 0 })).toBe('Sent to 1 person');
  });
  it('lists skipped and failed', () => {
    expect(describeSendResult({ sent: 3, skipped: 2, failed: 1 })).toBe(
      'Sent to 3 people · 2 skipped (no consent) · 1 failed',
    );
  });
});
