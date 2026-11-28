import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES, countryName, countryOptions, flagEmoji, matchesCountry } from '@/lib/country';

describe('country helpers', () => {
  it('builds flag emoji from the code', () => {
    expect(flagEmoji('SK')).toBe('🇸🇰');
    expect(flagEmoji('us')).toBe('🇺🇸');
    expect(flagEmoji('SVK')).toBe('');
  });

  it('has unique two-letter codes', () => {
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
    expect(COUNTRY_CODES.every((c) => /^[A-Z]{2}$/.test(c))).toBe(true);
    expect(COUNTRY_CODES.length).toBeGreaterThan(240);
  });

  it('names and sorts by locale', () => {
    expect(countryName('SK', 'sk')).toBe('Slovensko');
    const names = countryOptions('en').map((o) => o.name);
    expect(names.indexOf('Austria')).toBeLessThan(names.indexOf('Slovakia'));
  });

  it('matches without accents or by code', () => {
    const sk = { code: 'SK', name: 'Slovensko' };
    const cz = { code: 'CZ', name: 'Česko' };
    expect(matchesCountry(cz, 'cesk')).toBe(true);
    expect(matchesCountry(sk, 'sk')).toBe(true);
    expect(matchesCountry(sk, 'germ')).toBe(false);
    expect(matchesCountry(sk, '')).toBe(true);
  });
});
