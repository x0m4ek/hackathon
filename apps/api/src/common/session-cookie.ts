/** httpOnly session cookies, so the web app never holds the tokens in script-readable storage. */
export const ADMIN_COOKIE = 'eventloop_admin';
export const USER_COOKIE = 'eventloop_user';

/** Value of cookie `name` from the request headers, or null. */
export function readCookie(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | null {
  const header = headers.cookie;
  if (typeof header !== 'string') return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq !== -1 && part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim()) || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Set-Cookie value. SameSite=Lax: the web app and the API share a site (api.<domain> and
 * <domain>, or localhost ports), so fetches carry it while cross-site forms do not.
 * `maxAgeSeconds` 0 clears it.
 */
export function sessionCookie(
  name: string,
  token: string,
  maxAgeSeconds: number,
  secure: boolean,
): string {
  return [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}
