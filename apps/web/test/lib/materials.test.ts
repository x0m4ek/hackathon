import { describe, expect, it } from 'vitest';
import { formatBytes, linkDomain, materialType, wrapIndex } from '@/lib/materials';

describe('formatBytes', () => {
  it('formats with a sensible unit', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(250 * 1024)).toBe('250 KB');
    expect(formatBytes(20 * 1024 * 1024)).toBe('20 MB');
    expect(formatBytes(3.25 * 1024 * 1024)).toBe('3.3 MB');
  });
});

describe('linkDomain', () => {
  it('strips www and ignores the path', () => {
    expect(linkDomain('https://www.youtube.com/watch?v=x')).toBe('youtube.com');
    expect(linkDomain('https://docs.google.com/presentation/d/1')).toBe('docs.google.com');
    expect(linkDomain('/assets/abc')).toBe('');
  });
});

describe('wrapIndex', () => {
  it('wraps around both ends', () => {
    expect(wrapIndex(0, -1, 5)).toBe(4);
    expect(wrapIndex(4, 1, 5)).toBe(0);
    expect(wrapIndex(2, 1, 5)).toBe(3);
    expect(wrapIndex(0, 1, 0)).toBe(0);
  });
});

describe('materialType', () => {
  it('tells pdf, image and link apart', () => {
    expect(materialType({ kind: 'link', mime: null })).toBe('link');
    expect(materialType({ kind: 'file', mime: 'application/pdf' })).toBe('pdf');
    expect(materialType({ kind: 'file', mime: 'image/png' })).toBe('image');
  });
});
