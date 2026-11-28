import { InvalidGoogleTokenError } from '../errors/user.errors';

export interface GoogleIdentity {
  sub: string;
  email: string;
  firstName: string;
  lastName: string;
  picture: string | null;
}

const TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo';

/**
 * Verifies a Google Identity Services ID token via Google's tokeninfo endpoint (it checks the
 * signature and expiry); we check the audience and that the email is verified.
 */
export async function verifyGoogleCredential(
  credential: string,
  clientId: string,
  fetchFn: typeof fetch = fetch,
): Promise<GoogleIdentity> {
  let claims: Record<string, unknown>;
  try {
    const res = await fetchFn(`${TOKENINFO_URL}?id_token=${encodeURIComponent(credential)}`);
    if (!res.ok) throw new InvalidGoogleTokenError();
    claims = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new InvalidGoogleTokenError();
  }
  const str = (key: string) => (typeof claims[key] === 'string' ? (claims[key] as string) : '');
  // tokeninfo returns booleans as strings ("true").
  const verified = claims.email_verified === true || claims.email_verified === 'true';
  if (str('aud') !== clientId || !verified || !str('sub') || !str('email'))
    throw new InvalidGoogleTokenError();

  const email = str('email').toLowerCase();
  return {
    sub: str('sub'),
    email,
    firstName: (str('given_name') || str('name') || email.split('@')[0]!).slice(0, 60),
    lastName: str('family_name').slice(0, 60),
    picture: str('picture') || null,
  };
}
