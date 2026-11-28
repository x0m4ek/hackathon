import { describe, expect, it } from 'vitest';
import { toKey, uniqueKey } from '../../../../src/events/domain/slug';

describe('toKey', () => {
  it('turns any title into a url-safe key without diacritics', () => {
    expect(toKey('Congress Hall – Sála č. 1')).toBe('congress-hall-sala-c-1');
  });

  it('falls back to "item" when nothing usable is left', () => {
    expect(toKey('—')).toBe('item');
  });
});

describe('uniqueKey', () => {
  it('returns the base key when it is free', () => {
    expect(uniqueKey('hall', new Set())).toBe('hall');
  });

  it('adds the first free numeric suffix', () => {
    expect(uniqueKey('hall', new Set(['hall', 'hall-2']))).toBe('hall-3');
  });
});
