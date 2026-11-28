import { describe, expect, it } from 'vitest';
import { LocalizedTextSchema, localize } from '../src/i18n.js';

describe('localize', () => {
  it('falls back to English when the Slovak text is empty', () => {
    expect(localize({ en: 'Hall', sk: '' }, 'sk')).toBe('Hall');
  });

  it('uses the Slovak text when present', () => {
    expect(localize({ en: 'Hall', sk: 'Sála' }, 'sk')).toBe('Sála');
  });

  it('uses English for the English locale', () => {
    expect(localize({ en: 'Hall', sk: 'Sála' }, 'en')).toBe('Hall');
  });
});

describe('LocalizedTextSchema', () => {
  it('defaults missing Slovak text to an empty string', () => {
    expect(LocalizedTextSchema.parse({ en: 'Lunch' })).toEqual({ en: 'Lunch', sk: '' });
  });

  it('rejects an empty English text', () => {
    expect(LocalizedTextSchema.safeParse({ en: '  ', sk: 'Obed' }).success).toBe(false);
  });
});
