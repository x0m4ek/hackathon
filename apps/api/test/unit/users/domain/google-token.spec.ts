import { describe, expect, it, vi } from 'vitest';
import { verifyGoogleCredential } from '../../../../src/users/domain/google-token';

const CLIENT_ID = 'client-123.apps.googleusercontent.com';
const claims = {
  aud: CLIENT_ID,
  sub: '1098',
  email: 'Ada@Example.com',
  email_verified: 'true',
  given_name: 'Ada',
  family_name: 'Lovelace',
  picture: 'https://lh3.googleusercontent.com/a/x',
};
const fetchReturning = (body: unknown, ok = true) =>
  vi.fn(async () => ({ ok, json: async () => body }) as Response) as unknown as typeof fetch;

describe('verifyGoogleCredential', () => {
  it('returns the identity for a valid token and calls tokeninfo', async () => {
    const fetchFn = fetchReturning(claims);
    await expect(verifyGoogleCredential('tok/en', CLIENT_ID, fetchFn)).resolves.toEqual({
      sub: '1098',
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      picture: 'https://lh3.googleusercontent.com/a/x',
    });
    expect(fetchFn).toHaveBeenCalledWith(
      'https://oauth2.googleapis.com/tokeninfo?id_token=tok%2Fen',
    );
  });

  it.each([
    ['another audience', { ...claims, aud: 'someone-else' }],
    ['an unverified email', { ...claims, email_verified: 'false' }],
    ['no subject', { ...claims, sub: undefined }],
  ])('rejects %s', async (_name, body) => {
    await expect(
      verifyGoogleCredential('t', CLIENT_ID, fetchReturning(body)),
    ).rejects.toMatchObject({ code: 'INVALID_GOOGLE_TOKEN', status: 401 });
  });

  it('rejects when Google says the token is invalid or is unreachable', async () => {
    await expect(
      verifyGoogleCredential('t', CLIENT_ID, fetchReturning({ error: 'invalid_token' }, false)),
    ).rejects.toMatchObject({ code: 'INVALID_GOOGLE_TOKEN' });
    const down = vi.fn(async () => {
      throw new Error('network');
    }) as unknown as typeof fetch;
    await expect(verifyGoogleCredential('t', CLIENT_ID, down)).rejects.toMatchObject({
      code: 'INVALID_GOOGLE_TOKEN',
    });
  });

  it('falls back to the email name when Google sends no names', async () => {
    const body = { aud: CLIENT_ID, sub: '1', email: 'bob@x.io', email_verified: true };
    const identity = await verifyGoogleCredential('t', CLIENT_ID, fetchReturning(body));
    expect(identity).toMatchObject({ firstName: 'bob', lastName: '', picture: null });
  });
});
