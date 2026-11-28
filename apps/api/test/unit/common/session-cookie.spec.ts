import { describe, expect, it } from 'vitest';
import { readCookie, sessionCookie } from '../../../src/common/session-cookie';

describe('session cookies', () => {
  it('reads one cookie out of the header', () => {
    const headers = { cookie: 'a=1; eventloop_user=tok%2Ben; b=2' };
    expect(readCookie(headers, 'eventloop_user')).toBe('tok+en');
    expect(readCookie(headers, 'missing')).toBeNull();
    expect(readCookie({}, 'a')).toBeNull();
  });

  it('builds an httpOnly Lax cookie, Secure only over https', () => {
    expect(sessionCookie('x', 't', 60, true)).toBe(
      'x=t; Path=/; Max-Age=60; HttpOnly; SameSite=Lax; Secure',
    );
    expect(sessionCookie('x', '', 0, false)).toBe('x=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  });
});
