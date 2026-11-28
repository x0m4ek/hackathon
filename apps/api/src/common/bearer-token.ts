/** Extracts the token from an `Authorization: Bearer <token>` header. */
export function bearerToken(headers: Record<string, string | string[] | undefined>): string | null {
  const header = headers.authorization;
  if (typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}
