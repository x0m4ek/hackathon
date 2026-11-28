import { describe, expect, it } from 'vitest';
import { eventNavHref, navItemActive } from '@/features/admin/shell/nav';

describe('admin navigation', () => {
  it('marks the current event page as active', () => {
    expect(navItemActive('/en/admin/e/abc/sessions', 'abc', 'sessions')).toBe(true);
    expect(navItemActive('/en/admin/e/abc/sessions', 'abc', 'rooms')).toBe(false);
  });

  it('treats overview as active only on the event root', () => {
    expect(navItemActive('/en/admin/e/abc', 'abc', 'overview')).toBe(true);
    expect(navItemActive('/en/admin/e/abc/live', 'abc', 'overview')).toBe(false);
  });

  it('has nothing active outside an event', () => {
    expect(navItemActive('/en/admin', 'abc', 'overview')).toBe(false);
  });

  it('builds hrefs for every page', () => {
    expect(eventNavHref('abc', 'overview')).toBe('/admin/e/abc');
    expect(eventNavHref('abc', 'map')).toBe('/admin/e/abc/map');
  });
});
