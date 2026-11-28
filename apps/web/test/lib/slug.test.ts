import { describe, expect, it } from 'vitest';
import { toSlug } from '@/lib/slug';

describe('toSlug', () => {
  it('lowercases, strips diacritics and dashes everything else', () => {
    expect(toSlug('Tech Fórum 2027')).toBe('tech-forum-2027');
    expect(toSlug('  DT IT — Hackathon!! ')).toBe('dt-it-hackathon-');
    expect(toSlug('T')).toBe('t');
  });
});
